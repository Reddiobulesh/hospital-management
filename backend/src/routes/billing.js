import { Router } from "express";
import { createItem, getCollection } from "../db/store.js";
import { createCrudRouter } from "./createCrudRouter.js";

function computeBillFields(body, fallback = {}) {
    const consultation = Number(body.consultation ?? fallback.consultation ?? 0);
    const treatment = Number(body.treatment ?? fallback.treatment ?? 0);
    const medicine = Number(body.medicine ?? fallback.medicine ?? 0);
    const paid = Number(body.paid ?? fallback.paid ?? 0);
    const total = consultation + treatment + medicine;

    if (paid > total) {
        return { error: "Paid amount cannot exceed total bill." };
    }

    const status = total - paid === 0 ? "Paid" : paid > 0 ? "Partial" : "Pending";
    return {
        data: {
            ...body,
            consultation,
            treatment,
            medicine,
            paid,
            total,
            status
        }
    };
}

function nextInvoiceNumber(items) {
    const maxNum = items.reduce((max, b) => {
        const parsed = parseInt(String(b.invoice).replace(/\D/g, ""), 10);
        return Number.isNaN(parsed) ? max : Math.max(max, parsed);
    }, 0);
    return `INV${String(maxNum + 1).padStart(3, "0")}`;
}

const router = Router();

// Public endpoint so customer estimator / package inquiries store directly in MongoDB + Admin
router.post("/estimate", async (req, res, next) => {
    try {
        const patient = String(req.body.patient || "").trim();
        const phone = String(req.body.phone || "").trim();
        const packageTitle = String(req.body.packageTitle || "Custom Health Estimate").trim();
        const total = Number(req.body.total || 0);

        if (!patient || !/^[0-9]{10}$/.test(phone) || total <= 0) {
            return res.status(400).json({
                error: "Patient name, valid 10-digit phone number, and positive amount are required."
            });
        }

        const existingBills = await getCollection("bills");
        const invoice = nextInvoiceNumber(existingBills);

        const created = await createItem(
            "bills",
            {
                invoice,
                patient: `${patient} (${phone})`,
                date: new Date().toISOString().slice(0, 10),
                consultation: Math.round(total * 0.35),
                treatment: Math.round(total * 0.45),
                medicine: Math.max(0, total - Math.round(total * 0.35) - Math.round(total * 0.45)),
                total,
                paid: 0,
                method: "Pending Request",
                status: "Pending"
            },
            {
                source: "website",
                actor: patient,
                summary: `Website package/estimate request "${packageTitle}" (₹${total}) saved under ${invoice}.`
            }
        );

        res.status(201).json({ data: created });
    } catch (err) {
        next(err);
    }
});

const crud = createCrudRouter("bills", {
    protectReads: true,
    protectCreate: true,
    protectUpdate: true,
    protectDelete: true,
    beforeCreate: (body, items) => {
        if (!body.patient) {
            return { error: "Patient name is required." };
        }
        const computed = computeBillFields(body);
        if (computed.error) return computed;

        const invoice = body.invoice || nextInvoiceNumber(items);
        return {
            data: {
                ...computed.data,
                invoice,
                date: body.date || new Date().toISOString().slice(0, 10),
                method: body.method || "UPI"
            }
        };
    },
    beforeUpdate: (body, existing) => computeBillFields(body, existing)
});

router.use("/", crud);

export default router;
