import { Router } from "express";
import { getCollection, logActivity } from "../db/store.js";
import { extractAdmin } from "../utils/auth.js";
import { createCrudRouter } from "./createCrudRouter.js";

const router = Router();

function escapeCsv(value) {
    const str = String(value ?? "");
    if (/[",\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

router.get("/export/csv", async (req, res, next) => {
    try {
        const patients = await getCollection("patients");
        const headers = [
            "Patient ID",
            "Patient Name",
            "Age",
            "Gender",
            "Phone Number",
            "Blood Group",
            "Address",
            "Health Problem",
            "Consulting Doctor",
            "Date of Joining",
            "Status"
        ];

        const rows = patients.map((p) =>
            [
                p.id,
                p.name,
                p.age,
                p.gender,
                p.phone,
                p.bloodGroup,
                p.address,
                p.healthProblem,
                p.doctor,
                p.dateOfJoining,
                p.status
            ]
                .map(escapeCsv)
                .join(",")
        );

        const admin = extractAdmin(req);
        await logActivity({
            source: admin ? "admin" : "website",
            actor: admin ? admin.name : "Website Visitor",
            action: "Patient List CSV Export",
            resource: "patients",
            summary: `${admin ? admin.name : "Website visitor"} exported ${patients.length} patient records as CSV.`
        });

        const csv = "\uFEFF" + [headers.join(","), ...rows].join("\r\n");
        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", 'attachment; filename="medicare-patient-list.csv"');
        res.send(csv);
    } catch (err) {
        next(err);
    }
});

const crud = createCrudRouter("patients", {
    protectReads: true,
    protectCreate: false,
    protectUpdate: true,
    protectDelete: true,
    beforeCreate: (body, items) => {
        if (!body.name || !body.phone) {
            return { error: "Patient name and phone number are required." };
        }
        if (!/^[0-9]{10}$/.test(String(body.phone))) {
            return { error: "Phone number must be 10 digits." };
        }
        const maxNum = items.reduce((max, p) => {
            const parsed = parseInt(String(p.id).replace(/\D/g, ""), 10);
            return Number.isNaN(parsed) ? max : Math.max(max, parsed);
        }, 0);
        const id = body.id || `PAT${String(maxNum + 1).padStart(3, "0")}`;
        return {
            data: {
                id,
                name: body.name,
                age: Number(body.age || 30),
                gender: body.gender || "Other",
                phone: String(body.phone),
                bloodGroup: body.bloodGroup || "O+",
                address: body.address || "",
                healthProblem: body.healthProblem || "General Consultation",
                doctor: body.doctor || "Dr. Arjun Kumar",
                dateOfJoining: body.dateOfJoining || new Date().toISOString().slice(0, 10),
                status: body.status || "Active Treatment"
            }
        };
    },
    beforeUpdate: (body) => {
        if (body.phone && !/^[0-9]{10}$/.test(String(body.phone))) {
            return { error: "Phone number must be 10 digits." };
        }
        return { data: body };
    }
});

router.use("/", crud);

export default router;
