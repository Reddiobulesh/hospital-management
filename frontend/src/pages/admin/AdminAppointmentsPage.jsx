import { useState } from "react";
import { CalendarDays, CheckCircle, Clock, Eye, Pencil, Plus, Search, Trash2, Users, X } from "lucide-react";
import ModuleShell from "../../components/ModuleShell";
import DetailModal from "../../components/DetailModal";
import { apiDelete, apiPost, apiPut } from "../../api/client";
import { useRealtimeResource } from "../../hooks/useRealtimeResource";

const initialAppointments = [
    { id: 1, patient: "Rahul Sharma", doctor: "Dr. Arjun Kumar", date: "2026-12-02", time: "10:00", type: "Consultation", status: "Confirmed" },
    { id: 2, patient: "Priya Reddy", doctor: "Dr. Anjali Rao", date: "2026-12-02", time: "11:30", type: "Follow-up", status: "Pending" },
    { id: 3, patient: "Kiran Kumar", doctor: "Dr. Vikram Singh", date: "2026-12-03", time: "12:00", type: "Check-up", status: "Completed" }
];

const emptyForm = {
    patient: "",
    doctor: "",
    date: "",
    time: "",
    type: "Consultation",
    status: "Pending"
};

function AdminAppointmentsPage() {
    const {
        items: appointments,
        setItems: setAppointments,
        error,
        setError,
        liveStatus
    } = useRealtimeResource("/appointments", "appointments", initialAppointments);
    const [form, setForm] = useState(emptyForm);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [search, setSearch] = useState("");
    const [viewAppt, setViewAppt] = useState(null);

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setError("");
            if (editingId) {
                const res = await apiPut(`/appointments/${editingId}`, form);
                const updated = res?.data || { id: editingId, ...form };
                setAppointments((prev) => prev.map((a) => (a.id === editingId ? updated : a)));
            } else {
                const res = await apiPost("/appointments", form);
                const created = res?.data || { id: Date.now(), ...form };
                setAppointments((prev) => [created, ...prev]);
            }
            setForm(emptyForm);
            setEditingId(null);
            setShowForm(false);
        } catch (err) {
            setError(err.message || "Failed to save appointment.");
        }
    };

    const handleEdit = (item) => {
        setForm({
            patient: item.patient,
            doctor: item.doctor,
            date: item.date,
            time: item.time,
            type: item.type,
            status: item.status
        });
        setEditingId(item.id);
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm("Delete this appointment?")) {
            try {
                await apiDelete(`/appointments/${id}`);
                setAppointments((prev) => prev.filter((a) => a.id !== id));
            } catch (err) {
                setError(err.message || "Failed to delete appointment.");
            }
        }
    };

    const filtered = appointments.filter((a) =>
        `${a.patient} ${a.doctor} ${a.status}`.toLowerCase().includes(search.toLowerCase())
    );

    const badgeTone = (status) => {
        if (status === "Confirmed") return "green";
        if (status === "Completed") return "blue";
        if (status === "Cancelled") return "red";
        return "amber";
    };

    const handleApprove = async (item) => {
        try {
            const res = await apiPut(`/appointments/${item.id}`, { status: "Confirmed" });
            const updated = res?.data || { ...item, status: "Confirmed" };
            setAppointments((prev) => prev.map((a) => (a.id === item.id ? updated : a)));
        } catch (err) {
            setError(err.message || "Could not approve appointment.");
        }
    };

    return (
        <ModuleShell
            eyebrow="Module 03 • Appointment Booking"
            title="Appointment Booking & Queue Manager"
            subtitle="Book, reschedule, update status, and manage patient appointments across all specialists."
            icon={CalendarDays}
            liveStatus={liveStatus}
            error={error}
        >
            <div className="module-stats-row">
                <div className="module-stat-box">
                    <div className="impact-icon teal"><CalendarDays size={21} /></div>
                    <div>
                        <span>Total Appointments</span>
                        <strong>{appointments.length}</strong>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon blue"><CheckCircle size={21} /></div>
                    <div>
                        <span>Confirmed</span>
                        <strong>{appointments.filter((a) => a.status === "Confirmed").length}</strong>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon amber"><Clock size={21} /></div>
                    <div>
                        <span>Pending</span>
                        <strong>{appointments.filter((a) => a.status === "Pending").length}</strong>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon rose"><Users size={21} /></div>
                    <div>
                        <span>New Slot</span>
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ marginTop: 4 }}
                            onClick={() => {
                                setForm(emptyForm);
                                setEditingId(null);
                                setShowForm(!showForm);
                            }}
                        >
                            <Plus size={14} /> Book Slot
                        </button>
                    </div>
                </div>
            </div>

            {showForm && (
                <div className="surface-card">
                    <div className="module-table-header">
                        <h3>{editingId ? "Edit Appointment" : "Book New Appointment"}</h3>
                        <button type="button" className="icon-action-btn" onClick={() => setShowForm(false)}>
                            <X size={16} />
                        </button>
                    </div>
                    <form onSubmit={handleSubmit}>
                        <div className="module-form-grid-3">
                            <div className="field-group">
                                <label>Patient Name</label>
                                <input name="patient" value={form.patient} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Doctor Name</label>
                                <input name="doctor" value={form.doctor} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Date</label>
                                <input type="date" name="date" value={form.date} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Time Slot</label>
                                <input name="time" value={form.time} onChange={handleChange} placeholder="e.g. 09:30 AM" required />
                            </div>
                            <div className="field-group">
                                <label>Visit Type</label>
                                <select name="type" value={form.type} onChange={handleChange}>
                                    <option value="In-Person Consultation">In-Person Consultation</option>
                                    <option value="Consultation">Consultation</option>
                                    <option value="Follow-up">Follow-up</option>
                                    <option value="Check-up">Check-up</option>
                                </select>
                            </div>
                            <div className="field-group">
                                <label>Status</label>
                                <select name="status" value={form.status} onChange={handleChange}>
                                    <option value="Pending Admin Approval">Pending Admin Approval</option>
                                    <option value="Confirmed">Confirmed</option>
                                    <option value="Pending">Pending</option>
                                    <option value="Completed">Completed</option>
                                    <option value="Cancelled">Cancelled</option>
                                </select>
                            </div>
                        </div>
                        <div className="module-form-actions">
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowForm(false)}>
                                Cancel
                            </button>
                            <button type="submit" className="btn btn-primary btn-sm">
                                {editingId ? "Update Appointment" : "Save Appointment"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="surface-card">
                <div className="module-table-header">
                    <h3>Scheduled Appointments ({filtered.length})</h3>
                    <div className="module-search-input">
                        <Search size={15} />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search patient, doctor, status..."
                        />
                    </div>
                </div>

                <div className="module-table-wrap">
                    <table className="module-table">
                        <thead>
                            <tr>
                                <th>Token / Patient</th>
                                <th>Doctor (Mail)</th>
                                <th>Date &amp; Slot</th>
                                <th>Payment</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((a) => (
                                <tr key={a.id}>
                                    <td>
                                        <strong>{a.bookingId ? `${a.bookingId} • ` : ""}{a.patient}</strong>
                                        <div style={{ fontSize: 12, color: "#64748b" }}>
                                            {a.patientEmail ? `${a.patientEmail}${a.emailVerified ? " ✓" : ""}` : a.type}
                                        </div>
                                    </td>
                                    <td>
                                        <strong>{a.doctor}</strong>
                                        {a.doctorEmail && (
                                            <div style={{ fontSize: 11.5, color: "#0f766e" }}>
                                                Mailed: {a.doctorEmail}
                                            </div>
                                        )}
                                    </td>
                                    <td>
                                        {a.date}
                                        <div style={{ fontSize: 12, color: "#64748b" }}>{a.time}</div>
                                    </td>
                                    <td>
                                        <span className={`module-badge ${String(a.paymentStatus || "").includes("Paid") ? "green" : "amber"}`}>
                                            {a.paymentStatus || "Pay at Desk"}
                                        </span>
                                    </td>
                                    <td><span className={`module-badge ${badgeTone(a.status)}`}>{a.status}</span></td>
                                    <td>
                                        <div className="icon-btn-row">
                                            <button
                                                type="button"
                                                className="icon-action-btn"
                                                title="View Details"
                                                onClick={() => setViewAppt(a)}
                                            >
                                                <Eye size={14} color="#0284c7" />
                                            </button>
                                            {a.status !== "Confirmed" && (
                                                <button
                                                    type="button"
                                                    className="icon-action-btn"
                                                    title="Approve Appointment"
                                                    onClick={() => handleApprove(a)}
                                                >
                                                    <CheckCircle size={14} color="#16a34a" />
                                                </button>
                                            )}
                                            <button type="button" className="icon-action-btn" onClick={() => handleEdit(a)}>
                                                <Pencil size={14} />
                                            </button>
                                            <button type="button" className="icon-action-btn danger" onClick={() => handleDelete(a.id)}>
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <DetailModal
                open={Boolean(viewAppt)}
                title={`${viewAppt?.bookingId ? `${viewAppt.bookingId} — ` : ""}${viewAppt?.patient || ""}`}
                subtitle={`${viewAppt?.doctor || ""} • ${viewAppt?.department || "OPD Consultation"}`}
                badge={viewAppt?.status}
                badgeTone={viewAppt ? badgeTone(viewAppt.status) : "amber"}
                onClose={() => setViewAppt(null)}
                items={
                    viewAppt
                        ? [
                              { label: "Booking Token", value: viewAppt.bookingId || `#${viewAppt.id}` },
                              { label: "Patient Email", value: `${viewAppt.patientEmail || "N/A"}${viewAppt.emailVerified ? " (Verified)" : ""}` },
                              { label: "Phone Number", value: viewAppt.phone },
                              { label: "Doctor Email Notified", value: viewAppt.doctorEmail || "N/A" },
                              { label: "Date & Slot", value: `${viewAppt.date} • ${viewAppt.time}` },
                              { label: "Visit Type", value: viewAppt.type },
                              { label: "Consultation Amount", value: viewAppt.amount ? `₹${viewAppt.amount}` : "Standard" },
                              { label: "Payment Status", value: `${viewAppt.paymentStatus || "Pay at Desk"}${viewAppt.paymentId ? ` (${viewAppt.paymentId})` : ""}` }
                          ]
                        : []
                }
            />
        </ModuleShell>
    );
}

export default AdminAppointmentsPage;
