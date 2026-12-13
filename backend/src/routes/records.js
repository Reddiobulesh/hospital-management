import { Router } from "express";
import { MODELS } from "../db/models.js";
import { createItem, getCollection, logActivity, updateItem } from "../db/store.js";
import { extractAdmin, requireAdmin } from "../utils/auth.js";
import { createCrudRouter } from "./createCrudRouter.js";

const router = Router();
const HOSPITAL_NAME = "MediCare Hospital & Research Center";

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function nextInvoiceNumber(bills) {
    const maxNum = bills.reduce((max, b) => {
        const parsed = parseInt(String(b.invoice).replace(/\D/g, ""), 10);
        return Number.isNaN(parsed) ? max : Math.max(max, parsed);
    }, 0);
    return `INV${String(maxNum + 1).padStart(3, "0")}`;
}

async function buildEnrichedReport(rawPatientId) {
    const cleanId = String(rawPatientId || "").trim();
    const regex = new RegExp(`^${cleanId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");

    const [recordDoc, patientDoc] = await Promise.all([
        MODELS.records.findOne({ patientId: regex }).sort({ createdAt: -1 }).lean(),
        MODELS.patients.findOne({ id: regex }).lean()
    ]);

    if (!recordDoc && !patientDoc) {
        return null;
    }

    const patientName = recordDoc?.patient || patientDoc?.name || "";
    const patientRegex = patientName
        ? new RegExp(patientName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")
        : null;

    const matchingBills = patientRegex
        ? await MODELS.bills.find({ patient: patientRegex }).sort({ createdAt: -1 }).lean()
        : [];

    const latestBill = matchingBills[0] || null;
    const totalAmount = matchingBills.reduce((s, b) => s + Number(b.total || 0), 0) || Number(recordDoc?.amount || 0);
    const paidAmount = matchingBills.reduce((s, b) => s + Number(b.paid || 0), 0);
    const balanceAmount = Math.max(0, totalAmount - paidAmount);

    const paymentStatus =
        recordDoc?.paymentStatus ||
        latestBill?.status ||
        (totalAmount > 0 ? (balanceAmount === 0 ? "Paid" : paidAmount > 0 ? "Partial" : "Pending") : "No Charges Logged");

    return {
        id: recordDoc?.id || Date.now(),
        patientId: recordDoc?.patientId || patientDoc?.id || cleanId.toUpperCase(),
        patient: patientName,
        hospitalName: recordDoc?.hospitalName || HOSPITAL_NAME,
        hospitalAddress: "Jubilee Health District, Hyderabad • NABH Accredited",
        hospitalPhone: "+91 1800-425-9000",
        age: recordDoc?.age ?? patientDoc?.age ?? 30,
        gender: patientDoc?.gender || "",
        bloodGroup: recordDoc?.bloodGroup || patientDoc?.bloodGroup || "O+",
        phone: patientDoc?.phone || "",
        address: patientDoc?.address || "",
        department: recordDoc?.department || "General Medicine",
        doctor: recordDoc?.doctor || patientDoc?.doctor || "Dr. Arjun Kumar",
        healthProblem:
            recordDoc?.healthProblem ||
            patientDoc?.healthProblem ||
            recordDoc?.symptoms ||
            recordDoc?.diagnosis ||
            "General Checkup",
        testName: recordDoc?.testName || recordDoc?.diagnosis || "Clinical Consultation & Screening",
        diagnosis: recordDoc?.diagnosis || patientDoc?.healthProblem || "Clinical Evaluation",
        symptoms: recordDoc?.symptoms || patientDoc?.healthProblem || "—",
        medicine: recordDoc?.medicine || "As advised by consulting doctor",
        date: recordDoc?.date || patientDoc?.dateOfJoining || new Date().toISOString().slice(0, 10),
        status: recordDoc?.status || "Verified & Ready",
        notes: recordDoc?.notes || "Clinical assessment recorded in MediCare Hospital System.",
        amount: totalAmount,
        paidAmount,
        balanceAmount,
        invoiceNumber: latestBill?.invoice || "",
        paymentMethod: latestBill?.method || "Hospital Desk / Razorpay",
        paymentStatus,
        generatedAt: new Date().toISOString()
    };
}

function renderPrintableReportHtml(report) {
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(report.hospitalName)} - Medical & Billing Report (${escapeHtml(report.patientId)})</title>
<style>
  * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
  body { margin: 0; padding: 32px; background: #f8fafc; color: #0f172a; }
  .sheet { max-width: 820px; margin: 0 auto; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 16px; overflow: hidden; box-shadow: 0 12px 32px rgba(15, 41, 66, 0.08); }
  .head { background: linear-gradient(135deg, #0b2239 0%, #0d9488 100%); color: #ffffff; padding: 26px 30px; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
  .head h1 { margin: 0 0 6px; font-size: 24px; }
  .head p { margin: 2px 0; font-size: 13px; color: #cbd5e1; }
  .badge { background: #ecfdf5; color: #047857; padding: 6px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; white-space: nowrap; }
  .body { padding: 26px 30px; }
  .section-title { font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em; color: #0f766e; font-weight: 800; margin: 20px 0 10px; border-bottom: 2px solid #e2e8f0; padding-bottom: 6px; }
  .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 11px 14px; }
  .box span { display: block; font-size: 11px; color: #64748b; margin-bottom: 3px; text-transform: uppercase; }
  .box strong { font-size: 14px; color: #0f2942; }
  .problem-box { background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 12px; padding: 14px 16px; margin-top: 8px; }
  .problem-box p { margin: 6px 0; font-size: 14px; line-height: 1.55; }
  .amount-bar { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-top: 10px; }
  .amt { background: #0f2942; color: #ffffff; border-radius: 12px; padding: 14px; text-align: center; }
  .amt span { display: block; font-size: 11px; color: #94a3b8; }
  .amt strong { font-size: 18px; color: #5eead4; }
  .foot { margin-top: 26px; padding-top: 14px; border-top: 1px dashed #cbd5e1; display: flex; justify-content: space-between; font-size: 12px; color: #64748b; }
  @media print { body { background: #ffffff; padding: 0; } .sheet { box-shadow: none; border: none; } }
</style>
</head>
<body>
  <div class="sheet">
    <div class="head">
      <div>
        <h1>${escapeHtml(report.hospitalName)}</h1>
        <p>${escapeHtml(report.hospitalAddress)}</p>
        <p>Helpline: ${escapeHtml(report.hospitalPhone)} • Official Diagnostic &amp; Billing Report</p>
      </div>
      <span class="badge">${escapeHtml(report.status)}</span>
    </div>
    <div class="body">
      <div class="section-title">Patient Information</div>
      <div class="grid">
        <div class="box"><span>Patient ID</span><strong>${escapeHtml(report.patientId)}</strong></div>
        <div class="box"><span>Patient Name</span><strong>${escapeHtml(report.patient)}</strong></div>
        <div class="box"><span>Age / Blood Group</span><strong>${escapeHtml(report.age)} yrs • ${escapeHtml(report.bloodGroup)}</strong></div>
        <div class="box"><span>Consulting Doctor</span><strong>${escapeHtml(report.doctor)}</strong></div>
        <div class="box"><span>Department</span><strong>${escapeHtml(report.department)}</strong></div>
        <div class="box"><span>Report Date</span><strong>${escapeHtml(report.date)}</strong></div>
        ${report.phone ? `<div class="box"><span>Phone</span><strong>${escapeHtml(report.phone)}</strong></div>` : ""}
        ${report.address ? `<div class="box" style="grid-column: span 2;"><span>Address</span><strong>${escapeHtml(report.address)}</strong></div>` : ""}
      </div>

      <div class="section-title">Health Problems, Diagnosis &amp; Treatment</div>
      <div class="problem-box">
        <p><strong>Primary Health Problem:</strong> ${escapeHtml(report.healthProblem)}</p>
        <p><strong>Test / Procedure:</strong> ${escapeHtml(report.testName)}</p>
        <p><strong>Diagnosis:</strong> ${escapeHtml(report.diagnosis)}</p>
        <p><strong>Observed Symptoms:</strong> ${escapeHtml(report.symptoms)}</p>
        <p><strong>Prescribed Medicines:</strong> ${escapeHtml(report.medicine)}</p>
        <p><strong>Doctor Clinical Notes:</strong> ${escapeHtml(report.notes)}</p>
      </div>

      <div class="section-title">Hospital Billing &amp; Amount Summary</div>
      <div class="amount-bar">
        <div class="amt"><span>Total Amount</span><strong>₹${Number(report.amount || 0).toLocaleString("en-IN")}</strong></div>
        <div class="amt"><span>Paid Amount</span><strong>₹${Number(report.paidAmount || 0).toLocaleString("en-IN")}</strong></div>
        <div class="amt"><span>Balance Due</span><strong>₹${Number(report.balanceAmount || 0).toLocaleString("en-IN")}</strong></div>
        <div class="amt"><span>Payment Status</span><strong>${escapeHtml(report.paymentStatus)}${report.invoiceNumber ? ` (${escapeHtml(report.invoiceNumber)})` : ""}</strong></div>
      </div>

      <div class="foot">
        <span>Generated Real-Time via ${escapeHtml(report.hospitalName)}</span>
        <span>Issued At: ${escapeHtml(new Date(report.generatedAt).toLocaleString("en-IN"))}</span>
      </div>
    </div>
  </div>
</body>
</html>`;
}

// Non-sensitive list of published Patient IDs for real-time public quick-pick buttons
router.get("/public-ids", async (_req, res, next) => {
    try {
        const docs = await MODELS.records.find({}, "patientId").sort({ createdAt: -1 }).limit(8).lean();
        const ids = Array.from(new Set(docs.map((d) => d.patientId).filter(Boolean)));
        res.json({ data: ids });
    } catch (err) {
        next(err);
    }
});

// Public lookup: returns live merged report (Hospital Name + Problems + Diagnosis + Amount)
router.get("/patient/:patientId", async (req, res, next) => {
    try {
        const enriched = await buildEnrichedReport(req.params.patientId);
        if (!enriched) {
            return res.json({
                data: null,
                found: false,
                message: "No medical record found for this Patient ID."
            });
        }

        if (!extractAdmin(req)) {
            await logActivity({
                source: "website",
                actor: enriched.patient || req.params.patientId,
                action: "Lab Report Viewed",
                resource: "records",
                itemId: enriched.patientId,
                summary: `Website visitor viewed real-time report for ${enriched.patient} (${enriched.patientId}).`
            });
        }

        res.json({ data: enriched });
    } catch (err) {
        next(err);
    }
});

// Download full formatted Hospital Report (HTML document ready for download/print/PDF)
router.get("/patient/:patientId/download", async (req, res, next) => {
    try {
        const enriched = await buildEnrichedReport(req.params.patientId);
        if (!enriched) {
            return res.status(404).json({ error: "No report available to download for this Patient ID." });
        }

        const admin = extractAdmin(req);
        await logActivity({
            source: admin ? "admin" : "website",
            actor: admin ? admin.name : enriched.patient,
            action: "Hospital Report Downloaded",
            resource: "records",
            itemId: enriched.patientId,
            summary: `${admin ? admin.name : enriched.patient} downloaded full hospital report for ${enriched.patientId} (₹${enriched.amount}).`
        });

        const html = renderPrintableReportHtml(enriched);
        if (req.query.format === "json") {
            return res.json({ data: enriched, html });
        }

        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader(
            "Content-Disposition",
            `attachment; filename="MediCare-Report-${enriched.patientId}.html"`
        );
        res.send(html);
    } catch (err) {
        next(err);
    }
});

// Admin-only Real-Time Report Generator (saves record + optional bill into MongoDB + broadcasts SSE)
router.post("/generate", requireAdmin, async (req, res, next) => {
    try {
        const patientId = String(req.body.patientId || "").trim().toUpperCase();
        const patient = String(req.body.patient || "").trim();
        const diagnosis = String(req.body.diagnosis || "").trim();

        if (!patientId || !patient || !diagnosis) {
            return res.status(400).json({
                error: "Patient ID, patient name, and diagnosis are required to generate a report."
            });
        }

        const amount = Number(req.body.amount || 0);
        const paid = Number(req.body.paid ?? amount);
        const paymentStatus =
            amount <= 0 ? "Paid" : paid >= amount ? "Paid" : paid > 0 ? "Partial" : "Pending";

        const existing = await MODELS.records.findOne({ patientId });
        const payload = {
            patientId,
            patient,
            hospitalName: String(req.body.hospitalName || HOSPITAL_NAME).trim(),
            age: Number(req.body.age || 30),
            bloodGroup: req.body.bloodGroup || "O+",
            department: req.body.department || "General Medicine",
            testName: req.body.testName || diagnosis,
            healthProblem: req.body.healthProblem || req.body.symptoms || diagnosis,
            diagnosis,
            symptoms: req.body.symptoms || req.body.healthProblem || diagnosis,
            medicine: req.body.medicine || "As prescribed",
            doctor: req.body.doctor || "Dr. Arjun Kumar",
            date: req.body.date || new Date().toISOString().slice(0, 10),
            amount,
            paymentStatus,
            status: req.body.status || "Verified & Ready",
            notes: req.body.notes || "Report generated and verified by MediCare Admin Desk."
        };

        let savedRecord;
        if (existing) {
            savedRecord = await updateItem("records", existing.id, payload, {
                source: "admin",
                actor: req.admin.name,
                summary: `Admin regenerated real-time hospital report for ${patient} (${patientId}) — ₹${amount}.`
            });
        } else {
            savedRecord = await createItem("records", payload, {
                source: "admin",
                actor: req.admin.name,
                summary: `Admin generated new real-time hospital report for ${patient} (${patientId}) — ₹${amount}.`
            });
        }

        if (req.body.createBill !== false && amount > 0) {
            const existingBills = await getCollection("bills");
            const invoice = nextInvoiceNumber(existingBills);
            await createItem(
                "bills",
                {
                    invoice,
                    patient,
                    date: payload.date,
                    consultation: Math.round(amount * 0.4),
                    treatment: amount - Math.round(amount * 0.4),
                    medicine: 0,
                    total: amount,
                    paid: Math.min(paid, amount),
                    method: req.body.paymentMethod || "Hospital Desk",
                    status: paymentStatus
                },
                {
                    source: "admin",
                    actor: req.admin.name,
                    summary: `Generated report invoice ${invoice} (₹${amount}) for ${patient}.`
                }
            );
        }

        const enriched = await buildEnrichedReport(patientId);
        res.status(201).json({ data: enriched || savedRecord });
    } catch (err) {
        next(err);
    }
});

const crud = createCrudRouter("records", {
    protectReads: true,
    protectCreate: true,
    protectUpdate: true,
    protectDelete: true,
    beforeCreate: (body) => {
        if (!body.patientId || !body.patient || !body.diagnosis) {
            return { error: "Patient ID, patient name, and diagnosis are required." };
        }
        return {
            data: {
                ...body,
                hospitalName: body.hospitalName || HOSPITAL_NAME,
                age: Number(body.age || 30),
                amount: Number(body.amount || 0),
                healthProblem: body.healthProblem || body.symptoms || body.diagnosis,
                testName: body.testName || body.diagnosis,
                status: body.status || "Verified & Ready"
            }
        };
    },
    beforeUpdate: (body) => ({
        data: {
            ...body,
            ...(body.age !== undefined ? { age: Number(body.age) } : {}),
            ...(body.amount !== undefined ? { amount: Number(body.amount) } : {})
        }
    })
});

router.use("/", crud);

export default router;
