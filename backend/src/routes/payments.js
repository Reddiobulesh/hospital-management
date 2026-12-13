import crypto from "node:crypto";
import { Router } from "express";
import { MODELS } from "../db/models.js";
import {
    createItem,
    getCollection,
    logActivity,
    updateItem
} from "../db/store.js";
import { extractAdmin } from "../utils/auth.js";
import {
    getGatewayConfig,
    isValidRazorpayConfig,
    sendHospitalMail
} from "../utils/mailer.js";
import { createCrudRouter } from "./createCrudRouter.js";

const router = Router();
const SANDBOX_KEY_ID = "rzp_test_MediCareSandbox2026";
const SANDBOX_SECRET = process.env.ADMIN_SECRET || "medicare_sandbox_razorpay_secret";

function nextInvoiceNumber(items) {
    const maxNum = items.reduce((max, b) => {
        const parsed = parseInt(String(b.invoice).replace(/\D/g, ""), 10);
        return Number.isNaN(parsed) ? max : Math.max(max, parsed);
    }, 0);
    return `INV${String(maxNum + 1).padStart(3, "0")}`;
}

// Create Razorpay Order: uses real Razorpay Orders API when merchant keys are provided, or Built-In Test Sandbox immediately
router.post("/razorpay/create-order", async (req, res, next) => {
    try {
        const cfg = await getGatewayConfig();
        const useOfficialSdk = isValidRazorpayConfig(cfg);

        const patient = String(req.body.patient || req.body.patientName || "").trim();
        const patientEmail = String(req.body.patientEmail || "").trim().toLowerCase();
        const phone = String(req.body.phone || "").trim();
        const doctorName = String(req.body.doctor || "").trim();
        const department = String(req.body.department || "General").trim();

        if (!patient || !/^[0-9]{10}$/.test(phone)) {
            return res.status(400).json({
                error: "Valid patient name and 10-digit mobile number are required."
            });
        }

        let amount = Number(req.body.amount || 0);
        let doctorDoc = null;
        if (doctorName) {
            doctorDoc = await MODELS.doctors.findOne({ name: doctorName }).lean();
            if (!doctorDoc || !doctorDoc.email) {
                return res.status(400).json({
                    error: "Selected doctor is not registered with an email in the hospital directory."
                });
            }
            if (!amount || amount <= 0) {
                amount = Number(doctorDoc.fee || 500);
            }
        }
        if (!amount || amount <= 0) {
            amount = 500;
        }

        const amountPaise = Math.round(amount * 100);
        const receipt = `rcpt_${Date.now()}`;

        let orderId = "";
        let keyId = SANDBOX_KEY_ID;
        let checkoutMode = "builtin-sandbox";
        let dbMode = "RAZORPAY_TEST_SANDBOX_ZERO_DEDUCTION";

        if (useOfficialSdk) {
            const basicAuth = Buffer.from(`${cfg.razorpayKeyId}:${cfg.razorpayKeySecret}`).toString("base64");
            const rzpResponse = await fetch("https://api.razorpay.com/v1/orders", {
                method: "POST",
                headers: {
                    Authorization: `Basic ${basicAuth}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    amount: amountPaise,
                    currency: "INR",
                    receipt,
                    notes: {
                        patient,
                        doctor: doctorDoc?.name || doctorName || "General",
                        department
                    }
                })
            });

            const rzpData = await rzpResponse.json();
            if (!rzpResponse.ok || !rzpData?.id) {
                return res.status(400).json({
                    error: rzpData?.error?.description || "Razorpay order creation failed. Verify your rzp_test_ keys."
                });
            }

            orderId = rzpData.id;
            keyId = cfg.razorpayKeyId;
            checkoutMode = "official-sdk";
            dbMode = cfg.razorpayKeyId.startsWith("rzp_test_")
                ? "RAZORPAY_TEST_CHECKOUT"
                : "RAZORPAY_LIVE_CHECKOUT";
        } else {
            orderId = `order_test_${crypto.randomBytes(6).toString("hex")}`;
        }

        const admin = extractAdmin(req);
        const created = await createItem(
            "payments",
            {
                orderId,
                patient,
                patientEmail,
                phone,
                doctor: doctorDoc?.name || doctorName,
                department: doctorDoc?.department || department,
                bookingId: String(req.body.bookingId || ""),
                amount,
                currency: "INR",
                method: req.body.method || "Razorpay Test",
                status: "Created",
                mode: dbMode,
                verified: false
            },
            {
                source: admin ? "admin" : "website",
                actor: admin ? admin.name : patient,
                summary: `Razorpay Test order ${orderId} created for ${patient} (₹${amount}).`
            }
        );

        res.status(201).json({
            data: {
                checkoutMode,
                keyId,
                orderId,
                amount,
                amountPaise,
                currency: "INR",
                paymentRecord: created
            }
        });
    } catch (err) {
        next(err);
    }
});

// Verify Razorpay Payment (official HMAC signature OR built-in sandbox test signature)
router.post("/razorpay/verify", async (req, res, next) => {
    try {
        const cfg = await getGatewayConfig();
        const orderId = String(req.body.razorpay_order_id || req.body.orderId || "").trim();
        let paymentId = String(req.body.razorpay_payment_id || req.body.paymentId || "").trim();
        let signature = String(req.body.razorpay_signature || req.body.signature || "").trim();
        const method = String(req.body.method || "UPI (Razorpay Test)").trim();

        if (!orderId) {
            return res.status(400).json({ error: "orderId is required." });
        }

        const orderDoc = await MODELS.payments.findOne({ orderId }).lean();
        if (!orderDoc) {
            return res.status(404).json({ error: "Razorpay order not found in database." });
        }
        if (orderDoc.verified) {
            const existingBill = orderDoc.paymentId
                ? await MODELS.bills.findOne({ paymentId: orderDoc.paymentId }).lean()
                : null;
            return res.json({
                verified: true,
                payment: orderDoc,
                bill: existingBill
            });
        }

        const isSandboxOrder = orderDoc.mode === "RAZORPAY_TEST_SANDBOX_ZERO_DEDUCTION";
        const isBuiltInTestConfirm =
            orderDoc.mode === "RAZORPAY_TEST_CHECKOUT" && req.body.sandboxTestConfirm === true;

        if (isSandboxOrder || isBuiltInTestConfirm) {
            const hmacKey = isBuiltInTestConfirm && cfg.razorpayKeySecret
                ? cfg.razorpayKeySecret
                : SANDBOX_SECRET;
            if (!paymentId) {
                paymentId = `pay_test_${crypto.randomBytes(6).toString("hex")}`;
            }
            const expectedTestSig = crypto
                .createHmac("sha256", hmacKey)
                .update(`${orderId}|${paymentId}`)
                .digest("hex");
            if (signature && signature !== "SANDBOX_TEST_AUTH" && signature !== expectedTestSig) {
                return res.status(400).json({ error: "Invalid Razorpay Sandbox test signature." });
            }
            signature = expectedTestSig;
        } else {
            if (!paymentId || !signature) {
                return res.status(400).json({
                    error: "razorpay_payment_id and razorpay_signature are required."
                });
            }
            const expectedSignature = crypto
                .createHmac("sha256", cfg.razorpayKeySecret)
                .update(`${orderId}|${paymentId}`)
                .digest("hex");
            if (signature !== expectedSignature) {
                return res.status(400).json({ error: "Razorpay payment signature verification failed." });
            }
        }

        const admin = extractAdmin(req);
        const actorMeta = {
            source: admin ? "admin" : "website",
            actor: admin ? admin.name : orderDoc.patient
        };

        const updatedPayment = await updateItem(
            "payments",
            orderDoc.id,
            {
                paymentId,
                signature,
                method,
                status: "Captured (₹0 Test Mode)",
                verified: true
            },
            {
                ...actorMeta,
                summary: `Razorpay Test payment ${paymentId} captured for ${orderDoc.patient} (₹${orderDoc.amount}, ₹0 real cut).`
            }
        );

        const existingBills = await getCollection("bills");
        const invoice = nextInvoiceNumber(existingBills);
        const bill = await createItem(
            "bills",
            {
                invoice,
                patient: orderDoc.patient,
                date: new Date().toISOString().slice(0, 10),
                consultation: orderDoc.amount,
                treatment: 0,
                medicine: 0,
                total: orderDoc.amount,
                paid: orderDoc.amount,
                method: `Razorpay Test (${method})`,
                status: "Paid",
                paymentId
            },
            {
                ...actorMeta,
                summary: `Paid invoice ${invoice} recorded via Razorpay (${paymentId}) for ${orderDoc.patient}.`
            }
        );

        if (orderDoc.patientEmail) {
            await sendHospitalMail({
                to: orderDoc.patientEmail,
                recipientRole: "patient",
                doctor: orderDoc.doctor,
                patient: orderDoc.patient,
                bookingId: orderDoc.bookingId,
                subject: `MediCare Receipt ${invoice} — Razorpay Test Payment Confirmed`,
                body: `Dear ${orderDoc.patient},\n\nYour Razorpay Test payment of ₹${orderDoc.amount} has been verified (Test Mode: ₹0 real money deducted).\n- Payment ID: ${paymentId}\n- Order ID: ${orderId}\n- Method: ${method}\n- Invoice: ${invoice}\n\nThank you for choosing MediCare Hospital.`
            }).catch(() => {});
        }

        await logActivity({
            ...actorMeta,
            action: "Razorpay Payment Verified",
            resource: "payments",
            itemId: paymentId,
            summary: `Verified Razorpay Test payment ${paymentId} (Order ${orderId}, ₹${orderDoc.amount}).`
        });

        res.json({
            verified: true,
            payment: updatedPayment,
            bill
        });
    } catch (err) {
        next(err);
    }
});

// Admin CRUD for Payment Transactions
const crud = createCrudRouter("payments", {
    protectReads: true,
    protectCreate: true,
    protectUpdate: true,
    protectDelete: true,
    beforeCreate: (body) => {
        if (!body.patient || !body.amount) {
            return { error: "Patient name and amount are required." };
        }
        return {
            data: {
                orderId: body.orderId || `order_test_${crypto.randomBytes(5).toString("hex")}`,
                paymentId: body.paymentId || `pay_test_${crypto.randomBytes(5).toString("hex")}`,
                patient: body.patient,
                patientEmail: body.patientEmail || "",
                phone: body.phone || "",
                doctor: body.doctor || "",
                department: body.department || "General",
                amount: Number(body.amount),
                currency: "INR",
                method: body.method || "Razorpay Test",
                status: body.status || "Captured (₹0 Test Mode)",
                mode: "RAZORPAY_TEST_SANDBOX_ZERO_DEDUCTION",
                verified: body.verified !== false
            }
        };
    }
});

router.use("/", crud);

export default router;
