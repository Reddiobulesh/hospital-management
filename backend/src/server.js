import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { connectDatabase, getStats, hospitalEvents } from "./db/store.js";
import adminRouter from "./routes/admin.js";
import patientsRouter from "./routes/patients.js";
import doctorsRouter from "./routes/doctors.js";
import appointmentsRouter from "./routes/appointments.js";
import recordsRouter from "./routes/records.js";
import availabilityRouter from "./routes/availability.js";
import billingRouter from "./routes/billing.js";
import historyRouter from "./routes/history.js";
import paymentsRouter from "./routes/payments.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIST_DIR = path.resolve(__dirname, "../../frontend/dist");
const FRONTEND_PUBLIC_DIR = path.resolve(__dirname, "../../frontend/public");

const app = express();
const PORT = process.env.PORT || 5000;
const sseClients = new Set();

// Disable weak ETags and browser caching on REST API routes so clients always get fresh 200 OK data instead of 304
app.set("etag", false);
app.use(cors());
app.use(express.json());

app.use("/api", (req, res, next) => {
    delete req.headers["if-none-match"];
    delete req.headers["if-modified-since"];
    if (req.path !== "/events") {
        res.set({
            "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
            Pragma: "no-cache",
            Expires: "0",
            "Surrogate-Control": "no-store"
        });
    }
    next();
});

const dbReadyPromise = connectDatabase().catch((err) => {
    console.error("Failed to connect MongoDB:", err);
    throw err;
});

// Ensure incoming requests wait briefly for MongoDB initialization during watch restarts instead of 502 ECONNREFUSED
app.use("/api", async (req, res, next) => {
    if (req.path === "/health") return next();
    try {
        await dbReadyPromise;
        next();
    } catch (err) {
        res.status(503).json({ error: err?.message || "Database connecting, please retry." });
    }
});

app.get("/api/health", (_req, res) => {
    res.json({
        status: "ok",
        service: "MediCare Hospital REST API",
        database: mongoose.connection.readyState === 1 ? "mongodb-connected" : "connecting",
        timestamp: new Date().toISOString()
    });
});

app.get("/api/stats", async (_req, res, next) => {
    try {
        const stats = await getStats();
        res.json({ data: stats });
    } catch (err) {
        next(err);
    }
});

app.get("/api/events", async (req, res, next) => {
    try {
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("Connection", "keep-alive");
        res.flushHeaders?.();
        sseClients.add(res);

        const sendEvent = (eventName, payload) => {
            if (!res.writableEnded) {
                res.write(`event: ${eventName}\n`);
                res.write(`data: ${JSON.stringify(payload)}\n\n`);
            }
        };

        const initialStats = await getStats();
        sendEvent("connected", { stats: initialStats });

        const onChange = (payload) => {
            sendEvent("hospital-update", payload);
        };

        const heartbeat = setInterval(() => {
            if (!res.writableEnded) {
                res.write(": ping\n\n");
            }
        }, 25000);

        hospitalEvents.on("change", onChange);

        req.on("close", () => {
            clearInterval(heartbeat);
            hospitalEvents.off("change", onChange);
            sseClients.delete(res);
        });
    } catch (err) {
        next(err);
    }
});

app.use("/api/admin", adminRouter);
app.use("/api/patients", patientsRouter);
app.use("/api/doctors", doctorsRouter);
app.use("/api/appointments", appointmentsRouter);
app.use("/api/records", recordsRouter);
app.use("/api/availability", availabilityRouter);
app.use("/api/billing", billingRouter);
app.use("/api/history", historyRouter);
app.use("/api/payments", paymentsRouter);

app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
});

app.get("/favicon.ico", (_req, res) => {
    const icoPath = path.join(FRONTEND_PUBLIC_DIR, "favicon.ico");
    const logoPath = path.join(FRONTEND_PUBLIC_DIR, "hospital-logo.jpg");
    if (fs.existsSync(icoPath)) return res.sendFile(icoPath);
    if (fs.existsSync(logoPath)) return res.sendFile(logoPath);
    res.status(204).end();
});

if (fs.existsSync(path.join(FRONTEND_DIST_DIR, "index.html"))) {
    app.use(
        express.static(FRONTEND_DIST_DIR, {
            etag: false,
            lastModified: false,
            setHeaders: (res) => {
                res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
            }
        })
    );
    app.get(/^\/(?!api(?:\/|$)).*/, (_req, res) => {
        res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
        res.sendFile(path.join(FRONTEND_DIST_DIR, "index.html"));
    });
} else {
    app.get("/", (_req, res) => {
        res.json({
            status: "ok",
            service: "MediCare Hospital REST API",
            message: "API running. Open the Vite frontend URL (http://localhost:5173) or run `npm run build` in frontend."
        });
    });
}

app.use((err, _req, res, _next) => {
    console.error("API Error:", err);
    res.status(500).json({ error: err?.message || "Internal server error." });
});

const server = app.listen(PORT, () => {
    console.log(`MediCare Backend API running at http://localhost:${PORT}`);
});

dbReadyPromise
    .then(() => {
        console.log("MongoDB connected and collections ready.");
    })
    .catch(() => {
        process.exit(1);
    });

server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
        console.error(`Port ${PORT} is already in use. Close the other backend process first.`);
        process.exit(1);
    }
    console.error("Server error:", err);
});

process.on("unhandledRejection", (err) => {
    console.error("Unhandled promise rejection (kept server alive):", err?.message || err);
});

process.on("uncaughtException", (err) => {
    if (err?.code === "EADDRINUSE") {
        process.exit(1);
    }
    console.error("Uncaught exception (kept server alive):", err?.message || err);
});

const shutdown = async () => {
    for (const client of sseClients) {
        client.end();
    }
    sseClients.clear();
    server.closeAllConnections?.();
    server.close(async () => {
        await mongoose.disconnect().catch(() => {});
        process.exit(0);
    });
    setTimeout(() => process.exit(0), 600);
};

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
process.once("SIGUSR2", shutdown);
