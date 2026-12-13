import dns from "node:dns/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import nodemailer from "nodemailer";
import { MODELS } from "../db/models.js";
import { emitCollectionChange } from "../db/store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.resolve(__dirname, "../../.env");

let cachedEthereal = null;

export async function getGatewayConfig() {
    dotenv.config({ path: ENV_PATH, override: true, quiet: true });
    const dbConfig = await MODELS.settings.findOne({ key: "integrations" }).lean();
    const smtpPassRaw = String(dbConfig?.smtpPass || process.env.SMTP_PASS || "").trim();
    return {
        smtpHost: dbConfig?.smtpHost || process.env.SMTP_HOST || "smtp.gmail.com",
        smtpPort: Number(dbConfig?.smtpPort || process.env.SMTP_PORT || 465),
        smtpUser: String(dbConfig?.smtpUser || process.env.SMTP_USER || "").trim(),
        smtpPass: smtpPassRaw.replace(/\s+/g, ""),
        smtpFrom: String(dbConfig?.smtpFrom || process.env.SMTP_FROM || "").trim(),
        razorpayKeyId: String(dbConfig?.razorpayKeyId || process.env.RAZORPAY_KEY_ID || "").trim(),
        razorpayKeySecret: String(
            dbConfig?.razorpayKeySecret || process.env.RAZORPAY_KEY_SECRET || ""
        ).trim()
    };
}

export function isValidRazorpayConfig(cfg) {
    return (
        /^rzp_(test|live)_[A-Za-z0-9]+$/.test(cfg.razorpayKeyId) &&
        !cfg.razorpayKeyId.includes("MediCareDemo") &&
        !cfg.razorpayKeyId.includes("Sandbox") &&
        cfg.razorpayKeySecret.length >= 8 &&
        !cfg.razorpayKeySecret.includes("zero_deduction")
    );
}

async function resolveIpv4Host(hostname) {
    try {
        const res = await dns.lookup(hostname, { family: 4 });
        return res?.address || hostname;
    } catch {
        return hostname;
    }
}

async function resolveTransporter() {
    const cfg = await getGatewayConfig();

    if (cfg.smtpHost && cfg.smtpUser && cfg.smtpPass) {
        const resolvedIp = await resolveIpv4Host(cfg.smtpHost);
        return {
            mode: "smtp",
            smtpUser: cfg.smtpUser,
            from: cfg.smtpFrom || `MediCare Hospital <${cfg.smtpUser}>`,
            transporter: nodemailer.createTransport({
                host: resolvedIp,
                port: cfg.smtpPort,
                secure: cfg.smtpPort === 465,
                servername: cfg.smtpHost,
                tls: { servername: cfg.smtpHost },
                connectionTimeout: 15000,
                greetingTimeout: 15000,
                socketTimeout: 20000,
                auth: {
                    user: cfg.smtpUser,
                    pass: cfg.smtpPass
                }
            })
        };
    }

    try {
        if (!cachedEthereal) {
            cachedEthereal = await nodemailer.createTestAccount();
        }
        return {
            mode: "ethereal",
            smtpUser: "",
            from: "MediCare Hospital <noreply@medicare.ethereal.email>",
            transporter: nodemailer.createTransport({
                host: "smtp.ethereal.email",
                port: 587,
                secure: false,
                auth: {
                    user: cachedEthereal.user,
                    pass: cachedEthereal.pass
                }
            })
        };
    } catch {
        return {
            mode: "local-log",
            smtpUser: "",
            from: "MediCare Hospital <noreply@medicare.com>",
            transporter: nodemailer.createTransport({ jsonTransport: true })
        };
    }
}

export async function sendHospitalMail({
    to,
    recipientRole = "doctor",
    doctor = "",
    patient = "",
    bookingId = "",
    subject,
    body,
    html = ""
}) {
    const { mode, smtpUser, from, transporter } = await resolveTransporter();

    let status = mode === "smtp" ? "Delivered via Real SMTP" : `Sent (${mode})`;
    let messageId = "";
    let previewUrl = "";

    const cc =
        mode === "smtp" &&
        smtpUser &&
        String(to).toLowerCase().endsWith("@medicare.com")
            ? smtpUser
            : undefined;

    try {
        const info = await transporter.sendMail({
            from,
            to,
            ...(cc ? { cc } : {}),
            subject,
            text: cc
                ? `${body}\n\n[Note: Seeded demo email ${to} copied to ${cc}. Edit doctor email in Admin -> Doctors to send directly to a personal doctor inbox.]`
                : body,
            ...(html ? { html } : {})
        });
        messageId = info?.messageId || `msg_${Date.now()}`;
        if (mode === "ethereal") {
            previewUrl = nodemailer.getTestMessageUrl(info) || "";
            status = previewUrl ? "Sent (Ethereal Live Preview)" : "Sent (Ethereal)";
        } else if (cc) {
            status = `Delivered via SMTP (CC: ${cc})`;
        }
    } catch (err) {
        throw new Error(`Email delivery failed (${mode}): ${err.message}`);
    }

    const mailDoc = await MODELS.mails.create({
        id: Date.now() + Math.floor(Math.random() * 1000),
        to: cc ? `${to} (CC: ${cc})` : to,
        recipientRole,
        doctor,
        patient,
        bookingId,
        subject,
        body: previewUrl ? `${body}\n\nEthereal Preview: ${previewUrl}` : body,
        status,
        transportMode: mode,
        messageId
    });

    const clean = mailDoc.toJSON();
    await emitCollectionChange("mails", "create", clean);
    return { ...clean, previewUrl };
}
