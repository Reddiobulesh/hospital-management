import { useState } from "react";
import { CheckCircle, CreditCard, Eye, IndianRupee, Pencil, Plus, Search, ShieldCheck, Trash2, X } from "lucide-react";
import ModuleShell from "../../components/ModuleShell";
import DetailModal from "../../components/DetailModal";
import { apiDelete, apiPost, apiPut } from "../../api/client";
import { useRealtimeResource } from "../../hooks/useRealtimeResource";

const emptyForm = {
    patient: "",
    patientEmail: "",
    phone: "",
    doctor: "Dr. Arjun Kumar",
    department: "Cardiology",
    amount: "800",
    method: "UPI (Test)",
    status: "Captured (₹0 Test)"
};

function AdminPaymentsPage() {
    const {
        items: payments,
        setItems: setPayments,
        error,
        setError,
        liveStatus
    } = useRealtimeResource("/payments", "payments", []);
    const [form, setForm] = useState(emptyForm);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [search, setSearch] = useState("");
    const [viewPayment, setViewPayment] = useState(null);

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setError("");
            const payload = { ...form, amount: Number(form.amount) };
            if (editingId) {
                const res = await apiPut(`/payments/${editingId}`, payload);
                const updated = res?.data || { id: editingId, ...payload };
                setPayments((prev) => prev.map((p) => (p.id === editingId ? updated : p)));
            } else {
                const res = await apiPost("/payments", payload);
                if (res?.data) setPayments((prev) => [res.data, ...prev]);
            }
            setForm(emptyForm);
            setEditingId(null);
            setShowForm(false);
        } catch (err) {
            setError(err.message || "Failed to save Razorpay test transaction.");
        }
    };

    const handleEdit = (item) => {
        setForm({
            patient: item.patient || "",
            patientEmail: item.patientEmail || "",
            phone: item.phone || "",
            doctor: item.doctor || "",
            department: item.department || "",
            amount: String(item.amount || 0),
            method: item.method || "UPI (Test)",
            status: item.status || "Captured (₹0 Test)"
        });
        setEditingId(item.id);
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm("Delete this Razorpay test payment record from MongoDB?")) {
            try {
                await apiDelete(`/payments/${id}`);
                setPayments((prev) => prev.filter((p) => p.id !== id));
            } catch (err) {
                setError(err.message || "Failed to delete payment record.");
            }
        }
    };

    const filtered = payments.filter((p) =>
        `${p.orderId} ${p.paymentId} ${p.patient} ${p.doctor} ${p.status}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const capturedTotal = payments
        .filter((p) => p.verified)
        .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    return (
        <ModuleShell
            eyebrow="Razorpay Sandbox Test Gateway"
            title="Razorpay Test Payments & Transactions"
            subtitle="Monitor real-time Razorpay Test checkout orders, test signature verifications (₹0 actual deduction), or manually create, edit, and delete payment logs."
            icon={CreditCard}
            liveStatus={liveStatus}
            error={error}
        >
            <div className="module-stats-row cols-3">
                <div className="module-stat-box">
                    <div className="impact-icon teal"><CreditCard size={21} /></div>
                    <div>
                        <span>Total Test Orders</span>
                        <strong>{payments.length}</strong>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon blue"><CheckCircle size={21} /></div>
                    <div>
                        <span>Verified Demo Value</span>
                        <strong>₹{capturedTotal.toLocaleString("en-IN")}</strong>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon amber"><ShieldCheck size={21} /></div>
                    <div>
                        <span>Manual Record</span>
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
                            <Plus size={14} /> Add Test Payment
                        </button>
                    </div>
                </div>
            </div>

            {showForm && (
                <div className="surface-card">
                    <div className="module-table-header">
                        <h3>{editingId ? "Edit Razorpay Test Record" : "Create Razorpay Test Payment"}</h3>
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
                                <label>Patient Email</label>
                                <input type="email" name="patientEmail" value={form.patientEmail} onChange={handleChange} />
                            </div>
                            <div className="field-group">
                                <label>Phone</label>
                                <input name="phone" value={form.phone} maxLength={10} onChange={handleChange} />
                            </div>
                            <div className="field-group">
                                <label>Doctor</label>
                                <input name="doctor" value={form.doctor} onChange={handleChange} />
                            </div>
                            <div className="field-group">
                                <label>Amount (₹ Test)</label>
                                <input type="number" min="1" name="amount" value={form.amount} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Method</label>
                                <select name="method" value={form.method} onChange={handleChange}>
                                    <option value="UPI (Test)">UPI (Test)</option>
                                    <option value="Card (Test)">Card (Test)</option>
                                    <option value="NetBanking (Test)">NetBanking (Test)</option>
                                </select>
                            </div>
                            <div className="field-group">
                                <label>Status</label>
                                <select name="status" value={form.status} onChange={handleChange}>
                                    <option value="Captured (₹0 Test)">Captured (₹0 Test)</option>
                                    <option value="Created">Created</option>
                                    <option value="Refunded (Test)">Refunded (Test)</option>
                                </select>
                            </div>
                        </div>
                        <div className="module-form-actions">
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowForm(false)}>
                                Cancel
                            </button>
                            <button type="submit" className="btn btn-primary btn-sm">
                                {editingId ? "Update Payment" : "Save Test Payment"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="surface-card">
                <div className="module-table-header">
                    <h3>Razorpay Test Orders &amp; Verified Payments ({filtered.length})</h3>
                    <div className="module-search-input">
                        <Search size={15} />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search order ID, patient, status..."
                        />
                    </div>
                </div>

                <div className="module-table-wrap">
                    <table className="module-table">
                        <thead>
                            <tr>
                                <th>Order / Payment ID</th>
                                <th>Patient</th>
                                <th>Doctor</th>
                                <th>Amount</th>
                                <th>Method</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((p) => (
                                <tr key={p.id}>
                                    <td>
                                        <strong>{p.orderId}</strong>
                                        <div style={{ fontSize: 12, color: "#0f766e" }}>
                                            {p.paymentId || "Awaiting Checkout"}
                                        </div>
                                    </td>
                                    <td>
                                        <strong>{p.patient}</strong>
                                        <div style={{ fontSize: 12, color: "#64748b" }}>{p.patientEmail || p.phone}</div>
                                    </td>
                                    <td>{p.doctor || p.department}</td>
                                    <td>
                                        <strong>
                                            <IndianRupee size={13} style={{ verticalAlign: "middle" }} />
                                            {p.amount}
                                        </strong>
                                    </td>
                                    <td>{p.method}</td>
                                    <td>
                                        <span className={`module-badge ${p.verified ? "green" : "amber"}`}>
                                            {p.status}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="icon-btn-row">
                                            <button type="button" className="icon-action-btn" title="View Payment Details" onClick={() => setViewPayment(p)}>
                                                <Eye size={14} color="#0284c7" />
                                            </button>
                                            <button type="button" className="icon-action-btn" onClick={() => handleEdit(p)}>
                                                <Pencil size={14} />
                                            </button>
                                            <button type="button" className="icon-action-btn danger" onClick={() => handleDelete(p.id)}>
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {filtered.length === 0 && (
                                <tr>
                                    <td colSpan={7} style={{ textAlign: "center", padding: 24, color: "#64748b" }}>
                                        No Razorpay test payments recorded yet. Complete a booking checkout on the public website or add a record above.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <DetailModal
                open={Boolean(viewPayment)}
                title={`${viewPayment?.orderId || ""} — ${viewPayment?.patient || ""}`}
                subtitle={`Gateway Mode: ${viewPayment?.mode || "RAZORPAY_TEST"}`}
                badge={viewPayment?.status}
                badgeTone={viewPayment?.verified ? "green" : "amber"}
                onClose={() => setViewPayment(null)}
                items={
                    viewPayment
                        ? [
                              { label: "Order ID", value: viewPayment.orderId },
                              { label: "Payment ID", value: viewPayment.paymentId || "Pending" },
                              { label: "Amount", value: `₹${Number(viewPayment.amount || 0).toLocaleString("en-IN")} (${viewPayment.currency || "INR"})` },
                              { label: "Method", value: viewPayment.method },
                              { label: "Patient Email", value: viewPayment.patientEmail || "N/A" },
                              { label: "Phone Number", value: viewPayment.phone || "N/A" },
                              { label: "Doctor / Department", value: viewPayment.doctor || viewPayment.department || "General" },
                              { label: "Linked Booking ID", value: viewPayment.bookingId || "None" }
                          ]
                        : []
                }
            />
        </ModuleShell>
    );
}

export default AdminPaymentsPage;
