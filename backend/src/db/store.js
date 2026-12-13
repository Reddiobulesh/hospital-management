import dns from "node:dns";
import { EventEmitter } from "node:events";
import mongoose from "mongoose";
import { hashPassword } from "../utils/auth.js";
import { MODELS } from "./models.js";
import { initialSeedData } from "./seedData.js";

export const hospitalEvents = new EventEmitter();
hospitalEvents.setMaxListeners(100);

let lastSeqId = 0;
function nextUniqueId() {
    const now = Date.now();
    lastSeqId = now > lastSeqId ? now : lastSeqId + 1;
    return lastSeqId;
}

function getModel(name) {
    const model = MODELS[name];
    if (!model) {
        throw new Error(`Unknown collection: ${name}`);
    }
    return model;
}

function buildIdFilter(rawId) {
    const strId = String(rawId);
    const numId = Number(strId);
    if (!Number.isNaN(numId) && String(numId) === strId) {
        return { $or: [{ id: numId }, { id: strId }] };
    }
    return { id: strId };
}

function sanitizeDoc(doc) {
    if (!doc) return null;
    const obj = typeof doc.toObject === "function" ? doc.toObject() : { ...doc };
    delete obj._id;
    delete obj.__v;
    delete obj.passwordHash;
    return obj;
}

export async function emitCollectionChange(resource, action, item) {
    const stats = await getStats();
    hospitalEvents.emit("change", {
        resource,
        action,
        item: sanitizeDoc(item),
        stats,
        timestamp: new Date().toISOString()
    });
}

export async function logActivity({
    source = "website",
    actor = "Visitor",
    action,
    resource,
    itemId = "",
    summary
}) {
    const entry = await MODELS.activities.create({
        id: nextUniqueId(),
        source,
        actor,
        action,
        resource,
        itemId: String(itemId || ""),
        summary
    });
    const clean = sanitizeDoc(entry);
    await emitCollectionChange("activities", "log", clean);
    return clean;
}

export async function connectDatabase() {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
        throw new Error("MONGO_URI environment variable is missing in backend/.env");
    }

    mongoose.connection.on("error", (err) => {
        console.error("MongoDB connection warning:", err?.message || err);
    });
    mongoose.connection.on("disconnected", () => {
        console.warn("MongoDB disconnected; driver will reconnect automatically.");
    });

    const connectOpts = {
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
        heartbeatFrequencyMS: 10000,
        maxPoolSize: 10,
        minPoolSize: 1
    };

    try {
        await mongoose.connect(mongoUri, connectOpts);
    } catch {
        dns.setServers(["8.8.8.8", "1.1.1.1"]);
        await mongoose.connect(mongoUri, connectOpts);
    }

    for (const [name, seedItems] of Object.entries(initialSeedData)) {
        const Model = MODELS[name];
        if (!Model) continue;
        const count = await Model.countDocuments();
        if (count === 0 && Array.isArray(seedItems) && seedItems.length > 0) {
            await Model.insertMany(seedItems);
            console.log(`Seeded MongoDB collection: ${name} (${seedItems.length} records)`);
        }
    }

    const adminUsername = String(process.env.ADMIN_USERNAME || "admin1").trim().toLowerCase();
    const adminEmail = String(process.env.ADMIN_EMAIL || "admin@medicare.com").trim().toLowerCase();
    const adminName = String(process.env.ADMIN_NAME || "Dr. Admin Superintendent").trim();
    const adminPassword = String(process.env.ADMIN_PASSWORD || "").trim();

    if (adminUsername && adminPassword) {
        await MODELS.admins.findOneAndUpdate(
            { id: "ADM001" },
            {
                id: "ADM001",
                username: adminUsername,
                email: adminEmail,
                name: adminName,
                role: "Hospital Administrator",
                passwordHash: hashPassword(adminPassword)
            },
            { upsert: true, returnDocument: "after" }
        );
        console.log("Synced MongoDB Admin account from backend/.env");
    }

    const activityCount = await MODELS.activities.countDocuments();
    if (activityCount === 0) {
        await MODELS.activities.create({
            id: Date.now(),
            source: "admin",
            actor: "System",
            action: "Database Connected",
            resource: "system",
            itemId: "MONGO",
            summary: "Initialized MediCare Hospital MongoDB database and seed data."
        });
    }

    return mongoose.connection;
}

export async function getCollection(name, limit = 0) {
    const Model = getModel(name);
    const query = Model.find().sort({ createdAt: -1, id: 1 }).lean();
    if (limit > 0) {
        query.limit(limit);
    }
    const docs = await query;
    return docs.map(sanitizeDoc);
}

export async function getItemById(name, id) {
    const Model = getModel(name);
    const doc = await Model.findOne(buildIdFilter(id)).lean();
    return sanitizeDoc(doc);
}

function summarizeMutation(resource, action, doc) {
    const label =
        doc.name || doc.patient || doc.doctor || doc.invoice || doc.orderId || doc.patientId || doc.id;
    return `${action.toUpperCase()} ${resource}: ${label}`;
}

export async function createItem(name, payload, actorMeta = { source: "admin", actor: "Admin" }) {
    const Model = getModel(name);
    const created = await Model.create({
        id: payload.id ?? nextUniqueId(),
        source: actorMeta.source,
        ...payload
    });
    const clean = sanitizeDoc(created);
    await emitCollectionChange(name, "create", clean);
    await logActivity({
        source: actorMeta.source,
        actor: actorMeta.actor,
        action: `${name} created`,
        resource: name,
        itemId: clean.id,
        summary: actorMeta.summary || summarizeMutation(name, "Created", clean)
    });
    return clean;
}

export async function updateItem(name, id, updates, actorMeta = { source: "admin", actor: "Admin" }) {
    const Model = getModel(name);
    const nextUpdates = { ...updates };
    delete nextUpdates.id;
    delete nextUpdates._id;

    const updated = await Model.findOneAndUpdate(
        buildIdFilter(id),
        { $set: nextUpdates },
        { returnDocument: "after", runValidators: true }
    ).lean();

    if (!updated) return null;
    const clean = sanitizeDoc(updated);
    await emitCollectionChange(name, "update", clean);
    await logActivity({
        source: actorMeta.source,
        actor: actorMeta.actor,
        action: `${name} updated`,
        resource: name,
        itemId: clean.id,
        summary: actorMeta.summary || summarizeMutation(name, "Updated", clean)
    });
    return clean;
}

export async function deleteItem(name, id, actorMeta = { source: "admin", actor: "Admin" }) {
    const Model = getModel(name);
    const deleted = await Model.findOneAndDelete(buildIdFilter(id)).lean();
    if (!deleted) return null;
    const clean = sanitizeDoc(deleted);
    await emitCollectionChange(name, "delete", clean);
    await logActivity({
        source: actorMeta.source,
        actor: actorMeta.actor,
        action: `${name} deleted`,
        resource: name,
        itemId: clean.id,
        summary: actorMeta.summary || summarizeMutation(name, "Deleted", clean)
    });
    return clean;
}

export async function getStats() {
    const [
        patients,
        doctors,
        appointments,
        records,
        schedules,
        bills,
        history,
        activitiesCount,
        payments,
        mailsCount
    ] = await Promise.all([
        MODELS.patients.find({}, "id status").lean(),
        MODELS.doctors.find({}, "available").lean(),
        MODELS.appointments.find({}, "status source").lean(),
        MODELS.records.countDocuments(),
        MODELS.schedules.find({}, "status").lean(),
        MODELS.bills.find({}, "total paid status").lean(),
        MODELS.history.countDocuments(),
        MODELS.activities.countDocuments(),
        MODELS.payments.find({}, "amount verified").lean(),
        MODELS.mails.countDocuments()
    ]);

    return {
        patientsCount: patients.length,
        patientsDisplayTotal: 50000 + Math.max(0, patients.length - 10),
        activeAdmissions: patients.filter((p) => p.status !== "Recovered").length,
        doctorsCount: doctors.length,
        doctorsOnDuty: doctors.filter((d) => d.available).length,
        appointmentsCount: appointments.length,
        confirmedAppointments: appointments.filter((a) => a.status === "Confirmed").length,
        pendingAppointments: appointments.filter(
            (a) => a.status === "Pending" || a.status === "Pending Admin Approval"
        ).length,
        websiteBookings: appointments.filter((a) => a.source === "website").length,
        recordsCount: records,
        schedulesCount: schedules.length,
        availableSchedules: schedules.filter((s) => s.status === "Available").length,
        billsCount: bills.length,
        totalRevenue: bills.reduce((sum, b) => sum + Number(b.total || 0), 0),
        collectedRevenue: bills.reduce((sum, b) => sum + Number(b.paid || 0), 0),
        historyCount: history,
        activitiesCount,
        paymentsCount: payments.length,
        verifiedPaymentsCount: payments.filter((p) => p.verified).length,
        mailsCount
    };
}
