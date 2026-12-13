import { useEffect, useState } from "react";
import {
    CalendarCheck,
    CheckCircle2,
    CreditCard,
    ExternalLink,
    Mail,
    PhoneCall,
    ShieldCheck
} from "lucide-react";
import { apiGet, apiPost, subscribeHospitalEvents } from "../../api/client";
import RazorpayWindow from "../../components/RazorpayWindow";
import hospitalReception from "../../assets/photos/hospital-reception.jpg";

const timeSlots = ["09:30 AM", "11:00 AM", "02:30 PM", "05:00 PM"];
const fallbackDoctors = [
    { name: "Dr. Arjun Kumar", department: "Cardiology", email: "arjun@medicare.com", fee: 800 },
    { name: "Dr. Anjali Rao", department: "Neurology", email: "anjali@medicare.com", fee: 900 },
    { name: "Dr. Vikram Singh", department: "Orthopedics", email: "vikram@medicare.com", fee: 850 },
    { name: "Dr. Priya Sharma", department: "Dermatology", email: "priya@medicare.com", fee: 650 }
];

function BookAppointmentPage({ prefillDoctor = "", prefillDepartment = "" }) {
    const [doctorOptions, setDoctorOptions] = useState(fallbackDoctors);
    const [form, setForm] = useState({
        patientName: "",
        patientEmail: "",
        phone: "",
        department: prefillDepartment || "Cardiology",
        doctor: prefillDoctor || "Dr. Arjun Kumar",
        date: "2026-12-03",
        slot: "09:30 AM",
        visitType: "In-Person Consultation"
    });

    const [otpState, setOtpState] = useState({
        sent: false,
        verified: false,
        code: "",
        mode: "",
        previewUrl: "",
        sending: false,
        verifying: false
    });
    const [confirmedPass, setConfirmedPass] = useState(null);
    const [sandboxOrder, setSandboxOrder] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    useEffect(() => {
        let active = true;
        const loadDoctors = () => {
            apiGet("/doctors")
                .then((res) => {
                    if (active && Array.isArray(res?.data) && res.data.length > 0) {
                        setDoctorOptions(res.data);
                    }
                })
                .catch(() => {});
        };
        loadDoctors();
        const unsubscribe = subscribeHospitalEvents((event) => {
            if (!event?.resource || event.resource === "doctors") {
                loadDoctors();
            }
        });
        return () => {
            active = false;
            unsubscribe();
        };
    }, []);

    const selectedDoctorObj =
        doctorOptions.find((d) => d.name === form.doctor) || doctorOptions[0] || fallbackDoctors[0];
    const consultationFee = Number(selectedDoctorObj?.fee || 500);

    const handleChange = (e) => {
        setErrorMsg("");
        const { name, value } = e.target;
        if (name === "patientEmail") {
            setOtpState({
                sent: false,
                verified: false,
                code: "",
                mode: "",
                previewUrl: "",
                sending: false,
                verifying: false
            });
        }
        if (name === "doctor") {
            const doc = doctorOptions.find((d) => d.name === value);
            setForm((prev) => ({
                ...prev,
                doctor: value,
                department: doc?.department || prev.department
            }));
            return;
        }
        setForm({ ...form, [name]: value });
    };

    const handleSendOtp = async () => {
        setErrorMsg("");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.patientEmail.trim())) {
            setErrorMsg("Enter a valid email address before requesting verification.");
            return;
        }
        setOtpState((prev) => ({ ...prev, sending: true }));
        try {
            const res = await apiPost("/appointments/send-verification", {
                email: form.patientEmail.trim(),
                doctor: form.doctor,
                patientName: form.patientName
            });
            setOtpState({
                sent: true,
                verified: false,
                code: "",
                mode: res.mode || "smtp",
                previewUrl: res.previewUrl || "",
                sending: false,
                verifying: false
            });
        } catch (err) {
            setErrorMsg(err.message || "Could not send email verification code.");
            setOtpState((prev) => ({ ...prev, sending: false }));
        }
    };

    const handleVerifyOtp = async () => {
        setErrorMsg("");
        if (!otpState.code.trim()) {
            setErrorMsg("Enter the 6-digit OTP from your email inbox.");
            return;
        }
        setOtpState((prev) => ({ ...prev, verifying: true }));
        try {
            await apiPost("/appointments/verify-email", {
                email: form.patientEmail.trim(),
                code: otpState.code.trim()
            });
            setOtpState((prev) => ({ ...prev, verified: true, verifying: false }));
        } catch (err) {
            setErrorMsg(err.message || "Verification failed.");
            setOtpState((prev) => ({ ...prev, verifying: false }));
        }
    };

    const validateBeforeBooking = () => {
        if (!form.patientName.trim()) {
            setErrorMsg("Patient full name is required.");
            return false;
        }
        if (!/^[0-9]{10}$/.test(form.phone)) {
            setErrorMsg("Please enter a valid 10-digit mobile number.");
            return false;
        }
        if (!otpState.verified) {
            setErrorMsg("Please enter the email OTP and click Verify OTP before booking.");
            return false;
        }
        return true;
    };

    const submitBooking = async (paymentMeta = null) => {
        setSubmitting(true);
        setErrorMsg("");
        try {
            const response = await apiPost("/appointments", {
                ...form,
                patientEmail: form.patientEmail.trim(),
                amount: consultationFee,
                paymentId: paymentMeta?.payment?.paymentId || "",
                orderId: paymentMeta?.payment?.orderId || "",
                paymentStatus: paymentMeta?.payment ? "Paid (Razorpay Test)" : "Pay at Desk"
            });
            if (response?.data) {
                setConfirmedPass({
                    ...response.data,
                    doctorMailInfo: response.doctorMail,
                    invoiceNumber: paymentMeta?.bill?.invoice || ""
                });
            }
        } catch (err) {
            setErrorMsg(err.message || "Could not create appointment.");
        } finally {
            setSubmitting(false);
        }
    };

    const handlePayAndBook = async () => {
        if (!validateBeforeBooking()) return;
        setErrorMsg("");
        setSubmitting(true);
        try {
            const orderRes = await apiPost("/payments/razorpay/create-order", {
                patient: form.patientName.trim(),
                patientEmail: form.patientEmail.trim(),
                phone: form.phone,
                doctor: form.doctor,
                department: form.department,
                amount: consultationFee
            });
            if (!orderRes?.data) {
                throw new Error("Could not initialize Razorpay order.");
            }
            setSandboxOrder(orderRes.data);
            setSubmitting(false);
        } catch (err) {
            setErrorMsg(err.message || "Razorpay payment was cancelled or could not start.");
            setSubmitting(false);
        }
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        if (!validateBeforeBooking()) return;
        await submitBooking(null);
    };

    const handleResetBooking = () => {
        setConfirmedPass(null);
        setOtpState({
            sent: false,
            verified: false,
            code: "",
            mode: "",
            previewUrl: "",
            sending: false,
            verifying: false
        });
    };

    return (
        <div className="container">
            <div className="section-header">
                <div className="anim-left">
                    <span className="section-eyebrow">
                        <CalendarCheck size={13} />
                        Online Consultation &amp; Razorpay Checkout
                    </span>
                    <h2>
                        Book an <span className="text-gradient">Appointment Online</span>
                    </h2>
                    <p>
                        Verify your email with OTP, pay securely in{" "}
                        <span className="text-highlight">Razorpay Test Mode</span>, and send
                        requests directly to Backend Admin &amp; the Registered Doctor&apos;s inbox.
                    </p>
                </div>
            </div>

            <div className="split-panel">
                <div className="media-card anim-left">
                    <div className="media-card-image">
                        <img
                            src={hospitalReception}
                            alt="MediCare Reception & Patient Desk"
                        />
                        <span className="media-card-tag status-on">Email Verified + Doctor Notified</span>
                    </div>

                    <div className="media-card-body">
                        <h3>How Priority Booking Works</h3>
                        <p className="media-card-subtitle">
                            Direct sync with Registered Doctor &amp; Backend Admin
                        </p>

                        <div className="steps-list">
                            <div className="step-row">
                                <span className="step-num">1</span>
                                <div>
                                    <strong>Receive &amp; Enter Email OTP</strong>
                                    <span>Enter your email, click Send OTP, and type the 6-digit code received.</span>
                                </div>
                            </div>

                            <div className="step-row">
                                <span className="step-num">2</span>
                                <div>
                                    <strong>Open Live Razorpay Window</strong>
                                    <span>Pay consultation fee in Test Mode (₹0 deducted) or Pay at Desk.</span>
                                </div>
                            </div>

                            <div className="step-row">
                                <span className="step-num">3</span>
                                <div>
                                    <strong>Admin Queue &amp; Doctor Email Alert</strong>
                                    <span>Booking stores in MongoDB and emails the registered doctor directly.</span>
                                </div>
                            </div>
                        </div>

                        <div className="media-card-footer" style={{ marginTop: 18 }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#0f2942" }}>
                                <PhoneCall size={15} color="#0d9488" />
                                Assistance: +91 9392973263
                            </span>
                        </div>
                    </div>
                </div>

                <div className="surface-card anim-right">
                    {confirmedPass ? (
                        <div className="booking-confirm-box">
                            <h3>
                                <CheckCircle2
                                    size={22}
                                    style={{ verticalAlign: "middle", marginRight: 8 }}
                                />
                                Request Sent to Admin &amp; Doctor!
                            </h3>
                            <p style={{ fontSize: 14, color: "#334155" }}>
                                Saved in MongoDB, queued for Backend Admin, and notification mail dispatched directly to{" "}
                                <strong>{confirmedPass.doctorEmail || selectedDoctorObj?.email}</strong>.
                            </p>

                            {confirmedPass.doctorMailInfo?.previewUrl && (
                                <p style={{ fontSize: 13, marginTop: 8 }}>
                                    <a
                                        href={confirmedPass.doctorMailInfo.previewUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        style={{ color: "#0284c7", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5 }}
                                    >
                                        View Dispatched Doctor Mail Preview <ExternalLink size={13} />
                                    </a>
                                </p>
                            )}

                            <div className="booking-pass-grid">
                                <div className="booking-pass-item">
                                    <span>Booking Token</span>
                                    <strong>{confirmedPass.bookingId}</strong>
                                </div>
                                <div className="booking-pass-item">
                                    <span>Patient Name</span>
                                    <strong>{confirmedPass.patient}</strong>
                                </div>
                                <div className="booking-pass-item">
                                    <span>Registered Doctor</span>
                                    <strong>{confirmedPass.doctor}</strong>
                                </div>
                                <div className="booking-pass-item">
                                    <span>Doctor Email Mailed</span>
                                    <strong>{confirmedPass.doctorEmail}</strong>
                                </div>
                                <div className="booking-pass-item">
                                    <span>Date &amp; Slot</span>
                                    <strong>
                                        {confirmedPass.date} • {confirmedPass.time}
                                    </strong>
                                </div>
                                <div className="booking-pass-item">
                                    <span>Payment Status</span>
                                    <strong>
                                        {confirmedPass.paymentStatus}
                                        {confirmedPass.invoiceNumber ? ` (${confirmedPass.invoiceNumber})` : ""}
                                    </strong>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="btn btn-primary"
                                onClick={handleResetBooking}
                            >
                                Book Another Appointment
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={handleFormSubmit}>
                            <h3 style={{ fontSize: 20, marginBottom: 6 }}>
                                Verified Patient Booking Form
                            </h3>
                            <p style={{ fontSize: 13, color: "#64748b", marginBottom: 18 }}>
                                Verify your email OTP and book directly with our registered doctors.
                            </p>

                            <div className="form-grid-2">
                                <div className="field-group">
                                    <label htmlFor="patientName">Patient Full Name</label>
                                    <input
                                        id="patientName"
                                        name="patientName"
                                        value={form.patientName}
                                        onChange={handleChange}
                                        placeholder="e.g. Rahul Sharma"
                                        required
                                    />
                                </div>

                                <div className="field-group">
                                    <label htmlFor="phone">Mobile Number</label>
                                    <input
                                        id="phone"
                                        name="phone"
                                        value={form.phone}
                                        onChange={handleChange}
                                        maxLength={10}
                                        placeholder="10-digit mobile number"
                                        required
                                    />
                                </div>

                                <div className="field-group full">
                                    <label htmlFor="patientEmail">
                                        Patient Email Address{" "}
                                        {otpState.verified && (
                                            <span style={{ color: "#0f766e" }}>• Email Verified ✓</span>
                                        )}
                                    </label>
                                    <div className="lookup-bar" style={{ marginBottom: 0 }}>
                                        <input
                                            id="patientEmail"
                                            type="email"
                                            name="patientEmail"
                                            value={form.patientEmail}
                                            onChange={handleChange}
                                            placeholder="Enter real email to receive OTP"
                                            required
                                        />
                                        <button
                                            type="button"
                                            className="btn btn-outline btn-sm"
                                            onClick={handleSendOtp}
                                            disabled={otpState.sending || otpState.verified}
                                        >
                                            <Mail size={14} />
                                            {otpState.verified
                                                ? "Verified ✓"
                                                : otpState.sending
                                                ? "Sending..."
                                                : otpState.sent
                                                ? "Resend OTP"
                                                : "Send OTP"}
                                        </button>
                                    </div>

                                    {otpState.sent && !otpState.verified && (
                                        <div className="otp-verify-box">
                                            <small style={{ display: "block", color: "#0f2942" }}>
                                                {otpState.mode === "smtp"
                                                    ? `OTP email sent straight to ${form.patientEmail}. Check your inbox/spam and enter the 6-digit code below:`
                                                    : `OTP sent via test preview inbox. Open the preview link below to view your 6-digit code:`}
                                            </small>
                                            {otpState.previewUrl && (
                                                <div style={{ marginTop: 6 }}>
                                                    <a
                                                        href={otpState.previewUrl}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        style={{ color: "#0284c7", fontSize: 12.5, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}
                                                    >
                                                        Open OTP Email Inbox Preview <ExternalLink size={12} />
                                                    </a>
                                                </div>
                                            )}
                                            <div className="lookup-bar" style={{ marginTop: 8, marginBottom: 0 }}>
                                                <input
                                                    type="text"
                                                    inputMode="numeric"
                                                    maxLength={6}
                                                    value={otpState.code}
                                                    onChange={(e) =>
                                                        setOtpState((prev) => ({
                                                            ...prev,
                                                            code: e.target.value
                                                        }))
                                                    }
                                                    placeholder="Enter 6-digit OTP from email"
                                                />
                                                <button
                                                    type="button"
                                                    className="btn btn-primary btn-sm"
                                                    onClick={handleVerifyOtp}
                                                    disabled={otpState.verifying}
                                                >
                                                    <ShieldCheck size={14} />
                                                    {otpState.verifying ? "Checking..." : "Verify OTP"}
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="field-group">
                                    <label htmlFor="doctor">Registered Doctor</label>
                                    <select
                                        id="doctor"
                                        name="doctor"
                                        value={form.doctor}
                                        onChange={handleChange}
                                    >
                                        {doctorOptions.map((doc) => (
                                            <option key={doc.name} value={doc.name}>
                                                {doc.name} ({doc.department || doc.specialty})
                                            </option>
                                        ))}
                                    </select>
                                    <small style={{ color: "#0f766e", marginTop: 4, fontSize: 11.5 }}>
                                        Doctor Email: {selectedDoctorObj?.email || "registered"} • Fee: ₹{consultationFee}
                                    </small>
                                </div>

                                <div className="field-group">
                                    <label htmlFor="date">Preferred Date</label>
                                    <input
                                        id="date"
                                        type="date"
                                        name="date"
                                        value={form.date}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="field-group full">
                                    <label>Preferred Time Slot</label>
                                    <div className="slot-chips">
                                        {timeSlots.map((slot) => (
                                            <button
                                                key={slot}
                                                type="button"
                                                className={
                                                    form.slot === slot
                                                        ? "slot-chip active"
                                                        : "slot-chip"
                                                }
                                                onClick={() => setForm({ ...form, slot })}
                                            >
                                                {slot}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {errorMsg && (
                                <div className="admin-login-error" style={{ marginTop: 14, marginBottom: 0 }}>
                                    {errorMsg}
                                </div>
                            )}

                            <div className="booking-submit-stack">
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={handlePayAndBook}
                                    disabled={submitting}
                                >
                                    <CreditCard size={17} />
                                    {submitting
                                        ? "Opening Razorpay..."
                                        : `Pay ₹${consultationFee} via Razorpay & Confirm Booking`}
                                </button>

                                <button
                                    type="submit"
                                    className="btn btn-outline"
                                    disabled={submitting}
                                >
                                    <CalendarCheck size={16} />
                                    Book Without Online Payment (Pay at Desk)
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>

            {sandboxOrder && (
                <RazorpayWindow
                    order={sandboxOrder}
                    description={`Consultation with ${form.doctor} (${form.department})`}
                    onClose={() => setSandboxOrder(null)}
                    onSuccess={async (verifiedRes) => {
                        setSandboxOrder(null);
                        await submitBooking(verifiedRes);
                    }}
                />
            )}
        </div>
    );
}

export default BookAppointmentPage;
