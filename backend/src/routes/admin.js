import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { Router } from "express";
import { MODELS } from "../db/models.js";
import { deleteItem, getCollection, logActivity } from "../db/store.js";
import { hashPassword, requireAdmin, signAdminToken, verifyPassword } from "../utils/auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.resolve(__dirname, "../../.env");

const router = Router();

router.post("/login", async (req, res, next) => {
    try {
        dotenv.config({ path: ENV_PATH, override: true, quiet: true });

        const identifier = String(req.body.identifier || req.body.username || req.body.email || "")
            .trim()
            .toLowerCase();
        const password = String(req.body.password || "");

        if (!identifier || !password) {
            return res.status(400).json({ error: "Username/email and password are required." });
        }

        // Sync primary admin record from .env if configured
        const envUser = String(process.env.ADMIN_USERNAME || "").trim().toLowerCase();
        const envEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
        const envPass = String(process.env.ADMIN_PASSWORD || "").trim();
        const envName = String(process.env.ADMIN_NAME || "Hospital Administrator").trim();

        if (envUser && envPass) {
            await MODELS.admins.findOneAndUpdate(
                { id: "ADM001" },
                {
                    id: "ADM001",
                    username: envUser,
                    email: envEmail || `${envUser}@medicare.com`,
                    name: envName,
                    role: "Hospital Administrator",
                    passwordHash: hashPassword(envPass)
                },
                { upsert: true }
            );
        }

        const adminDoc = await MODELS.admins.findOne({
            $or: [{ username: identifier }, { email: identifier }]
        });

        if (!adminDoc || !verifyPassword(password, adminDoc.passwordHash)) {
            return res.status(401).json({ error: "Invalid admin username or password." });
        }

        const admin = {
            id: adminDoc.id,
            username: adminDoc.username,
            email: adminDoc.email,
            name: adminDoc.name,
            role: adminDoc.role
        };

        const token = signAdminToken(admin);

        await logActivity({
            source: "admin",
            actor: admin.name,
            action: "Admin Sign-In",
            resource: "auth",
            itemId: admin.id,
            summary: `${admin.name} signed in to the Hospital Admin Portal.`
        });

        res.json({ token, admin });
    } catch (err) {
        next(err);
    }
});

router.get("/me", requireAdmin, (req, res) => {
    res.json({ admin: req.admin });
});

router.post("/logout", requireAdmin, async (req, res, next) => {
    try {
        await logActivity({
            source: "admin",
            actor: req.admin.name,
            action: "Admin Sign-Out",
            resource: "auth",
            itemId: req.admin.sub,
            summary: `${req.admin.name} signed out.`
        });
        res.json({ ok: true });
    } catch (err) {
        next(err);
    }
});

router.get("/activities", requireAdmin, async (req, res, next) => {
    try {
        const limit = Math.min(Number(req.query.limit || 80), 200);
        const activities = await getCollection("activities", limit);
        res.json({ data: activities, count: activities.length });
    } catch (err) {
        next(err);
    }
});

router.delete("/activities/:id", requireAdmin, async (req, res, next) => {
    try {
        const deleted = await deleteItem("activities", req.params.id, {
            source: "admin",
            actor: req.admin.name,
            summary: `Removed activity log ${req.params.id}.`
        });
        if (!deleted) {
            return res.status(404).json({ error: "Activity log not found." });
        }
        res.json({ deleted: true, id: deleted.id });
    } catch (err) {
        next(err);
    }
});

router.get("/mails", requireAdmin, async (req, res, next) => {
    try {
        const limit = Math.min(Number(req.query.limit || 80), 200);
        const mails = await getCollection("mails", limit);
        res.json({ data: mails, count: mails.length });
    } catch (err) {
        next(err);
    }
});

router.delete("/mails/:id", requireAdmin, async (req, res, next) => {
    try {
        const deleted = await deleteItem("mails", req.params.id, {
            source: "admin",
            actor: req.admin.name,
            summary: `Removed doctor mail record ${req.params.id}.`
        });
        if (!deleted) {
            return res.status(404).json({ error: "Mail log not found." });
        }
        res.json({ deleted: true, id: deleted.id });
    } catch (err) {
        next(err);
    }
});

export default router;
