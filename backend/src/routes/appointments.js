import { Router } from "express";
import { MODELS } from "../db/models.js";
import { createItem, logActivity } from "../db/store.js";
import { extractAdmin } from "../utils/auth.js";
import { sendHospitalMail } from "../utils/mailer.js";
import { createCrudRouter } from "./createCrudRouter.js";

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Step 1: Send 6-digit OTP to patient's email & verify selected doctor is registered
router.post("/send-verification", async (req, res, next) => {
    try {
        const email = String(req.body.email || req.body.patientEmail || "")
            .trim()
            .toLowerCase();
        const doctorName = String(req.body.doctor || "").trim();

        if (!EMAIL_RE.test(email)) {
            return res.status(400).json({ error: "Please enter a valid patient email address." });
        }

        let doctorDoc = null;
        if (doctorName) {
            doctorDoc = await MODELS.doctors.findOne({ name: doctorName }).lean();
            if (!doctorDoc || !doctorDoc.email) {
                return res.status(400).json({
                    error: `Doctor "${doctorName}" is not registered with a valid email in MongoDB.`
                });
            }
        }

        const code = String(Math.floor(100000 + Math.random() * 900000));
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

        await MODELS.verifications.findOneAndUpdate(
            { email },
            { email, code, verified: false, expiresAt },
            { upsert: true, returnDocument: "after" }
        );

        const mailResult = await sendHospitalMail({
            to: email,
            recipientRole: "patient-otp",
            doctor: doctorDoc?.name || doctorName,
            patient: req.body.patientName || email,
            subject: "MediCare Hospital — Your Appointment Verification OTP",
            body: `Your 6-digit MediCare email verification OTP is: ${code}\n\nThis code is valid for 10 minutes. Enter this code on the booking form to confirm your appointment.`,
            html: `<div style="font-family:sans-serif;padding:18px;border:1px solid #e2e8f0;border-radius:12px;"><h2 style="color:#0f2942;margin:0 0 8px;">MediCare Email Verification</h2><p>Use this 6-digit OTP to verify your email for appointment booking:</p><div style="font-size:28px;font-weight:800;letter-spacing:6px;color:#0d9488;margin:14px 0;">${code}</div><p style="color:#64748b;font-size:12px;">Valid for 10 minutes.</p></div>`
        });

        await logActivity({
            source: "website",
            actor: req.body.patientName || email,
            action: "Email OTP Sent",
            resource: "appointments",
            summary: `OTP dispatched (${mailResult.transportMode}) to ${email}.`
        });

        res.json({
            sent: true,
            email,
            mode: mailResult.transportMode,
            previewUrl: mailResult.previewUrl || "",
            doctorEmail: doctorDoc?.email || "",
            doctorVerified: Boolean(doctorDoc?.email),
            expiresInSeconds: 600
        });
    } catch (err) {
        next(err);
    }
});

// Step 2: Verify manually typed 6-digit OTP
router.post("/verify-email", async (req, res, next) => {
    try {
        const email = String(req.body.email || req.body.patientEmail || "")
            .trim()
            .toLowerCase();
        const code = String(req.body.code || "").trim();

        if (!EMAIL_RE.test(email) || !code) {
            return res.status(400).json({ error: "Valid email and 6-digit OTP code are required." });
        }

        const record = await MODELS.verifications.findOne({ email });
        if (!record) {
            return res.status(404).json({ error: "No verification OTP found. Click Send OTP first." });
        }
        if (record.expiresAt < new Date()) {
            return res.status(400).json({ error: "OTP expired. Please click Resend OTP." });
        }
        if (record.code !== code) {
            return res.status(400).json({ error: "Invalid OTP code. Check your email inbox and try again." });
        }

        record.verified = true;
        await record.save();

        await logActivity({
            source: "website",
            actor: email,
            action: "Email Verified",
            resource: "appointments",
            summary: `Patient email ${email} verified cleanly via OTP.`
        });

        res.json({ verified: true, email });
    } catch (err) {
        next(err);
    }
});

// Step 3: Submit booking -> store in MongoDB + forward to Admin + email Registered Doctor + Patient
router.post("/", async (req, res, next) => {
    try {
        const admin = extractAdmin(req);
        const patient = String(req.body.patient || req.body.patientName || "").trim();
        const patientEmail = String(req.body.patientEmail || "").trim().toLowerCase();
        const phone = String(req.body.phone || "").trim();
        const doctorName = String(req.body.doctor || "").trim();
        const date = String(req.body.date || "").trim();

        if (!patient || !doctorName || !date) {
            return res.status(400).json({ error: "Patient name, registered doctor, and date are required." });
        }
        if (phone && !/^[0-9]{10}$/.test(phone)) {
            return res.status(400).json({ error: "Phone number must be 10 digits." });
        }

        const doctorDoc = await MODELS.doctors.findOne({ name: doctorName }).lean();
        if (!doctorDoc || !doctorDoc.email) {
            return res.status(400).json({
                error: "Selected doctor is not registered with a valid email address in MongoDB."
            });
        }

        let isEmailVerified = Boolean(admin);
        if (!admin) {
            if (!EMAIL_RE.test(patientEmail)) {
                return res.status(400).json({
                    error: "A verified patient email address is required."
                });
            }
            const verDoc = await MODELS.verifications.findOne({ email: patientEmail }).lean();
            if (!verDoc || !verDoc.verified) {
                return res.status(400).json({
                    error: "Please enter and verify your email OTP before booking."
                });
            }
            isEmailVerified = true;
        }

        const bookingId = req.body.bookingId || `MC-${Math.floor(1000 + Math.random() * 9000)}`;
        const amount = Number(req.body.amount || doctorDoc.fee || 0);
        const paymentId = String(req.body.paymentId || "").trim();
        const orderId = String(req.body.orderId || "").trim();
        const paymentStatus = paymentId ? "Paid (Razorpay Test)" : (req.body.paymentStatus || "Pay at Desk");

        const created = await createItem(
            "appointments",
            {
                bookingId,
                patient,
                patientEmail,
                emailVerified: isEmailVerified,
                phone,
                department: req.body.department || doctorDoc.department || "General",
                doctor: doctorDoc.name,
                doctorEmail: doctorDoc.email,
                doctorNotified: true,
                date,
                time: req.body.time || req.body.slot || "09:30 AM",
                type: req.body.type || req.body.visitType || "In-Person Consultation",
                status: req.body.status || (admin ? "Confirmed" : "Pending Admin Approval"),
                amount,
                paymentStatus,
                paymentId,
                orderId
            },
            {
                source: admin ? "admin" : "website",
                actor: admin ? admin.name : patient,
                summary: `${admin ? "Admin scheduled" : "Website booking"} ${bookingId} for ${patient} with ${doctorDoc.name} (${doctorDoc.email}) — ${paymentStatus}.`
            }
        );

        if (orderId) {
            await MODELS.payments.findOneAndUpdate(
                { orderId },
                { $set: { bookingId: created.bookingId } }
            );
        }

        // Send notification email directly to the registered Doctor's email address
        const doctorMail = await sendHospitalMail({
            to: doctorDoc.email,
            recipientRole: "doctor",
            doctor: doctorDoc.name,
            patient,
            bookingId: created.bookingId,
            subject: `New Appointment Booking ${created.bookingId} — ${patient}`,
            body: `Hello ${doctorDoc.name},\n\nA new patient appointment has been booked and sent to the Backend Admin Queue:\n- Booking Token: ${created.bookingId}\n- Patient: ${patient}\n- Patient Email: ${patientEmail || "N/A"}\n- Phone: ${phone || "N/A"}\n- Department: ${created.department}\n- Date & Slot: ${created.date} at ${created.time}\n- Payment Status: ${created.paymentStatus} (₹${created.amount})\n\nMediCare Hospital Management System`
        });

        // Also send booking confirmation to the patient's verified email
        if (patientEmail) {
            await sendHospitalMail({
                to: patientEmail,
                recipientRole: "patient",
                doctor: doctorDoc.name,
                patient,
                bookingId: created.bookingId,
                subject: `Booking Request ${created.bookingId} Confirmed — ${doctorDoc.name}`,
                body: `Dear ${patient},\n\nYour appointment booking (${created.bookingId}) with ${doctorDoc.name} on ${created.date} at ${created.time} has been forwarded to the Hospital Admin Desk and emailed to your doctor.\nPayment Status: ${created.paymentStatus}`
            }).catch(() => {});
        }

        await logActivity({
            source: admin ? "admin" : "website",
            actor: doctorDoc.name,
            action: "Doctor Email Sent",
            resource: "mails",
            itemId: doctorMail.id,
            summary: `Booking email dispatched (${doctorMail.transportMode}) to registered doctor ${doctorDoc.name} (${doctorDoc.email}).`
        });

        res.status(201).json({
            data: created,
            doctorMail: {
                to: doctorMail.to,
                status: doctorMail.status,
                transportMode: doctorMail.transportMode,
                previewUrl: doctorMail.previewUrl || "",
                id: doctorMail.id
            }
        });
    } catch (err) {
        next(err);
    }
});

const crud = createCrudRouter("appointments", {
    protectReads: true,
    protectCreate: true,
    protectUpdate: true,
    protectDelete: true
});

router.use("/", crud);

export default router;
