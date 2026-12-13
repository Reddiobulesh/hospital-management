import mongoose from "mongoose";

function cleanJsonTransform(_doc, ret) {
    delete ret._id;
    delete ret.__v;
    return ret;
}

const schemaOptions = {
    timestamps: true,
    toJSON: { transform: cleanJsonTransform },
    toObject: { transform: cleanJsonTransform }
};

const patientSchema = new mongoose.Schema(
    {
        id: { type: String, required: true, unique: true },
        name: { type: String, required: true, trim: true },
        age: { type: Number, default: 30 },
        gender: { type: String, default: "Other" },
        phone: { type: String, required: true },
        bloodGroup: { type: String, default: "O+" },
        address: { type: String, default: "" },
        healthProblem: { type: String, default: "General Consultation" },
        doctor: { type: String, default: "Dr. Arjun Kumar" },
        dateOfJoining: { type: String, default: "" },
        status: { type: String, default: "Active Treatment" },
        source: { type: String, default: "admin" }
    },
    { ...schemaOptions, collection: "patients" }
);

const doctorSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true },
        name: { type: String, required: true, trim: true },
        specialization: { type: String, default: "" },
        department: { type: String, required: true },
        qualification: { type: String, default: "" },
        experience: { type: Number, default: 1 },
        phone: { type: String, default: "" },
        email: { type: String, required: true, trim: true, lowercase: true },
        timing: { type: String, default: "09:30 AM – 04:30 PM" },
        fee: { type: Number, default: 500 },
        available: { type: Boolean, default: true }
    },
    { ...schemaOptions, collection: "doctors" }
);

const appointmentSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true },
        bookingId: { type: String, default: "" },
        patient: { type: String, required: true, trim: true },
        patientEmail: { type: String, default: "" },
        emailVerified: { type: Boolean, default: false },
        phone: { type: String, default: "" },
        department: { type: String, default: "General" },
        doctor: { type: String, required: true },
        doctorEmail: { type: String, default: "" },
        doctorNotified: { type: Boolean, default: false },
        date: { type: String, required: true },
        time: { type: String, default: "09:30 AM" },
        type: { type: String, default: "In-Person Consultation" },
        status: { type: String, default: "Pending Admin Approval" },
        amount: { type: Number, default: 0 },
        paymentStatus: { type: String, default: "Unpaid" },
        paymentId: { type: String, default: "" },
        orderId: { type: String, default: "" },
        source: { type: String, default: "website" }
    },
    { ...schemaOptions, collection: "appointments" }
);

const recordSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true },
        patientId: { type: String, required: true, trim: true },
        patient: { type: String, required: true, trim: true },
        hospitalName: { type: String, default: "MediCare Hospital & Research Center" },
        age: { type: Number, default: 30 },
        bloodGroup: { type: String, default: "O+" },
        department: { type: String, default: "General" },
        testName: { type: String, default: "" },
        healthProblem: { type: String, default: "" },
        diagnosis: { type: String, required: true },
        symptoms: { type: String, default: "" },
        medicine: { type: String, default: "" },
        doctor: { type: String, default: "" },
        date: { type: String, default: "" },
        amount: { type: Number, default: 0 },
        paymentStatus: { type: String, default: "" },
        status: { type: String, default: "Verified & Ready" },
        notes: { type: String, default: "" }
    },
    { ...schemaOptions, collection: "records" }
);

const scheduleSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true },
        doctor: { type: String, required: true, trim: true },
        department: { type: String, required: true },
        days: { type: [String], default: [] },
        startTime: { type: String, required: true },
        endTime: { type: String, required: true },
        status: { type: String, default: "Available" }
    },
    { ...schemaOptions, collection: "schedules" }
);

const billSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true },
        invoice: { type: String, required: true, unique: true },
        patient: { type: String, required: true, trim: true },
        date: { type: String, default: "" },
        consultation: { type: Number, default: 0 },
        treatment: { type: Number, default: 0 },
        medicine: { type: Number, default: 0 },
        total: { type: Number, default: 0 },
        paid: { type: Number, default: 0 },
        method: { type: String, default: "UPI" },
        status: { type: String, default: "Pending" },
        paymentId: { type: String, default: "" },
        source: { type: String, default: "admin" }
    },
    { ...schemaOptions, collection: "bills" }
);

const historySchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true },
        patient: { type: String, required: true, trim: true },
        doctor: { type: String, required: true },
        date: { type: String, required: true },
        time: { type: String, default: "" },
        type: { type: String, default: "Consultation" },
        status: { type: String, default: "Completed" },
        notes: { type: String, default: "" }
    },
    { ...schemaOptions, collection: "history" }
);

const adminSchema = new mongoose.Schema(
    {
        id: { type: String, required: true, unique: true },
        username: { type: String, required: true, unique: true, lowercase: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        name: { type: String, required: true },
        role: { type: String, default: "Hospital Admin" },
        passwordHash: { type: String, required: true }
    },
    { ...schemaOptions, collection: "admins" }
);

const activitySchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true },
        source: { type: String, enum: ["website", "admin"], default: "website" },
        actor: { type: String, default: "Visitor" },
        action: { type: String, required: true },
        resource: { type: String, required: true },
        itemId: { type: String, default: "" },
        summary: { type: String, required: true }
    },
    { ...schemaOptions, collection: "activities" }
);

const verificationSchema = new mongoose.Schema(
    {
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        code: { type: String, required: true },
        verified: { type: Boolean, default: false },
        expiresAt: { type: Date, required: true }
    },
    { ...schemaOptions, collection: "verifications" }
);

const mailSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true },
        to: { type: String, required: true },
        recipientRole: { type: String, default: "doctor" },
        doctor: { type: String, default: "" },
        patient: { type: String, default: "" },
        bookingId: { type: String, default: "" },
        subject: { type: String, required: true },
        body: { type: String, required: true },
        status: { type: String, default: "Delivered" },
        transportMode: { type: String, default: "test-mailer" },
        messageId: { type: String, default: "" }
    },
    { ...schemaOptions, collection: "mails" }
);

const paymentSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true },
        orderId: { type: String, required: true, unique: true },
        paymentId: { type: String, default: "" },
        signature: { type: String, default: "" },
        patient: { type: String, required: true },
        patientEmail: { type: String, default: "" },
        phone: { type: String, default: "" },
        doctor: { type: String, default: "" },
        department: { type: String, default: "" },
        bookingId: { type: String, default: "" },
        amount: { type: Number, required: true },
        currency: { type: String, default: "INR" },
        method: { type: String, default: "Razorpay Test" },
        status: { type: String, default: "Created" },
        mode: { type: String, default: "RAZORPAY_LIVE_CHECKOUT" },
        verified: { type: Boolean, default: false }
    },
    { ...schemaOptions, collection: "payments" }
);

const settingSchema = new mongoose.Schema(
    {
        key: { type: String, required: true, unique: true },
        smtpHost: { type: String, default: "smtp.gmail.com" },
        smtpPort: { type: Number, default: 465 },
        smtpUser: { type: String, default: "" },
        smtpPass: { type: String, default: "" },
        smtpFrom: { type: String, default: "" },
        razorpayKeyId: { type: String, default: "" },
        razorpayKeySecret: { type: String, default: "" }
    },
    { ...schemaOptions, collection: "settings" }
);

export const MODELS = {
    patients: mongoose.model("Patient", patientSchema),
    doctors: mongoose.model("Doctor", doctorSchema),
    appointments: mongoose.model("Appointment", appointmentSchema),
    records: mongoose.model("Record", recordSchema),
    schedules: mongoose.model("Schedule", scheduleSchema),
    bills: mongoose.model("Bill", billSchema),
    history: mongoose.model("History", historySchema),
    admins: mongoose.model("Admin", adminSchema),
    activities: mongoose.model("Activity", activitySchema),
    verifications: mongoose.model("Verification", verificationSchema),
    mails: mongoose.model("Mail", mailSchema),
    payments: mongoose.model("Payment", paymentSchema),
    settings: mongoose.model("Setting", settingSchema)
};
