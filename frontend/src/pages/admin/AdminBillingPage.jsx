import { useState } from "react";
import { CreditCard, Eye, IndianRupee, Pencil, Plus, Receipt, Search, Trash2, Wallet, X } from "lucide-react";
import ModuleShell from "../../components/ModuleShell";
import DetailModal from "../../components/DetailModal";
import { apiDelete, apiPost, apiPut } from "../../api/client";
import { useRealtimeResource } from "../../hooks/useRealtimeResource";

const initialBills = [
    {
        id: 1,
        invoice: "INV001",
        patient: "Rahul Sharma",
        date: "2026-12-01",
        consultation: 800,
        treatment: 1200,
        medicine: 500,
        total: 2500,
        paid: 2500,
        method: "UPI",
        status: "Paid"
    },
    {
        id: 2,
        invoice: "INV002",
        patient: "Priya Reddy",
        date: "2026-12-01",
        consultation: 650,
        treatment: 1000,
        medicine: 400,
        total: 2050,
        paid: 1050,
        method: "Cash",
        status: "Partial"
    },
    {
        id: 3,
        invoice: "INV003",
        patient: "Kiran Kumar",
        date: "2026-11-30",
        consultation: 850,
        treatment: 1500,
        medicine: 500,
        total: 2850,
        paid: 0,
        method: "Card",
        status: "Pending"
    }
];

const emptyForm = {
    patient: "",
    date: "2026-12-01",
    consultation: "",
    treatment: "",
    medicine: "",
    paid: "",
    method: "UPI"
};

function AdminBillingPage() {
    const {
        items: bills,
        setItems: setBills,
        error,
        setError,
        liveStatus
    } = useRealtimeResource("/billing", "bills", initialBills);
    const [form, setForm] = useState(emptyForm);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [search, setSearch] = useState("");
    const [viewBill, setViewBill] = useState(null);

    const totalAmount =
        Number(form.consultation || 0) +
        Number(form.treatment || 0) +
        Number(form.medicine || 0);
    const paidAmount = Number(form.paid || 0);
    const balanceAmount = Math.max(0, totalAmount - paidAmount);

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (paidAmount > totalAmount) {
            setError("Paid amount cannot exceed total bill.");
            return;
        }

        const status =
            totalAmount - paidAmount === 0
                ? "Paid"
                : paidAmount > 0
                ? "Partial"
                : "Pending";

        const payload = {
            ...form,
            consultation: Number(form.consultation),
            treatment: Number(form.treatment),
            medicine: Number(form.medicine),
            paid: paidAmount,
            total: totalAmount,
            status
        };

        try {
            setError("");
            if (editingId) {
                const res = await apiPut(`/billing/${editingId}`, payload);
                const updated = res?.data || { id: editingId, ...payload };
                setBills((prev) => prev.map((b) => (b.id === editingId ? updated : b)));
            } else {
                const res = await apiPost("/billing", payload);
                const invoice = `INV${String(bills.length + 1).padStart(3, "0")}`;
                const created = res?.data || { id: Date.now(), invoice, ...payload };
                setBills((prev) => [created, ...prev]);
            }
            setForm(emptyForm);
            setEditingId(null);
            setShowForm(false);
        } catch (err) {
            setError(err.message || "Failed to save invoice.");
        }
    };

    const handleEdit = (b) => {
        setForm({
            patient: b.patient,
            date: b.date,
            consultation: String(b.consultation),
            treatment: String(b.treatment),
            medicine: String(b.medicine),
            paid: String(b.paid),
            method: b.method
        });
        setEditingId(b.id);
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm("Delete this billing invoice?")) {
            try {
                await apiDelete(`/billing/${id}`);
                setBills((prev) => prev.filter((b) => b.id !== id));
            } catch (err) {
                setError(err.message || "Failed to delete invoice.");
            }
        }
    };

    const filtered = bills.filter((b) =>
        `${b.invoice} ${b.patient} ${b.status}`.toLowerCase().includes(search.toLowerCase())
    );

    const totalRevenue = bills.reduce((sum, b) => sum + b.total, 0);
    const totalCollected = bills.reduce((sum, b) => sum + b.paid, 0);
    const totalPending = totalRevenue - totalCollected;

    const statusTone = (status) => {
        if (status === "Paid") return "green";
        if (status === "Partial") return "amber";
        return "red";
    };

    return (
        <ModuleShell
            eyebrow="Module 06 • Billing Management"
            title="Billing & Invoice Management"
            subtitle="Create patient invoices with live fee calculation, track UPI/card/cash payments, and monitor balances."
            icon={Receipt}
            liveStatus={liveStatus}
            error={error}
        >
            <div className="module-stats-row">
                <div className="module-stat-box">
                    <div className="impact-icon teal"><IndianRupee size={21} /></div>
                    <div>
                        <span>Total Billed</span>
                        <strong>₹{totalRevenue.toLocaleString("en-IN")}</strong>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon blue"><Wallet size={21} /></div>
                    <div>
                        <span>Collected</span>
                        <strong>₹{totalCollected.toLocaleString("en-IN")}</strong>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon rose"><CreditCard size={21} /></div>
                    <div>
                        <span>Pending Balance</span>
                        <strong>₹{totalPending.toLocaleString("en-IN")}</strong>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon amber"><Plus size={21} /></div>
                    <div>
                        <span>New Invoice</span>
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
                            Create Bill
                        </button>
                    </div>
                </div>
            </div>

            {showForm && (
                <div className="surface-card">
                    <div className="module-table-header">
                        <h3>{editingId ? "Edit Invoice" : "Generate Patient Invoice"}</h3>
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
                                <label>Bill Date</label>
                                <input type="date" name="date" value={form.date} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Payment Method</label>
                                <select name="method" value={form.method} onChange={handleChange}>
                                    <option value="UPI">UPI</option>
                                    <option value="Card">Card</option>
                                    <option value="Cash">Cash</option>
                                </select>
                            </div>
                            <div className="field-group">
                                <label>Consultation Fee (₹)</label>
                                <input type="number" min="0" name="consultation" value={form.consultation} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Treatment / Lab Fee (₹)</label>
                                <input type="number" min="0" name="treatment" value={form.treatment} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Medicine Fee (₹)</label>
                                <input type="number" min="0" name="medicine" value={form.medicine} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Paid Amount (₹)</label>
                                <input type="number" min="0" name="paid" value={form.paid} onChange={handleChange} required />
                            </div>
                        </div>

                        <div className="bill-preview-bar">
                            <div>
                                <span>Total Bill</span>
                                <strong>₹{totalAmount.toLocaleString("en-IN")}</strong>
                            </div>
                            <div>
                                <span>Paid</span>
                                <strong>₹{paidAmount.toLocaleString("en-IN")}</strong>
                            </div>
                            <div>
                                <span>Remaining Balance</span>
                                <strong>₹{balanceAmount.toLocaleString("en-IN")}</strong>
                            </div>
                        </div>

                        <div className="module-form-actions">
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowForm(false)}>
                                Cancel
                            </button>
                            <button type="submit" className="btn btn-primary btn-sm">
                                {editingId ? "Update Invoice" : "Save Invoice"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="surface-card">
                <div className="module-table-header">
                    <h3>Invoices ({filtered.length})</h3>
                    <div className="module-search-input">
                        <Search size={15} />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search invoice, patient, status..."
                        />
                    </div>
                </div>

                <div className="module-table-wrap">
                    <table className="module-table">
                        <thead>
                            <tr>
                                <th>Invoice</th>
                                <th>Patient</th>
                                <th>Date</th>
                                <th>Total</th>
                                <th>Paid</th>
                                <th>Method</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((b) => (
                                <tr key={b.id}>
                                    <td><strong>{b.invoice}</strong></td>
                                    <td><strong>{b.patient}</strong></td>
                                    <td>{b.date}</td>
                                    <td><strong>₹{b.total.toLocaleString("en-IN")}</strong></td>
                                    <td>₹{b.paid.toLocaleString("en-IN")}</td>
                                    <td>{b.method}</td>
                                    <td><span className={`module-badge ${statusTone(b.status)}`}>{b.status}</span></td>
                                    <td>
                                        <div className="icon-btn-row">
                                            <button type="button" className="icon-action-btn" title="View Invoice Details" onClick={() => setViewBill(b)}>
                                                <Eye size={14} color="#0284c7" />
                                            </button>
                                            <button type="button" className="icon-action-btn" onClick={() => handleEdit(b)}>
                                                <Pencil size={14} />
                                            </button>
                                            <button type="button" className="icon-action-btn danger" onClick={() => handleDelete(b.id)}>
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
                open={Boolean(viewBill)}
                title={`${viewBill?.invoice || ""} — ${viewBill?.patient || ""}`}
                subtitle={`Issued Date: ${viewBill?.date || ""}`}
                badge={viewBill?.status}
                badgeTone={viewBill ? statusTone(viewBill.status) : "amber"}
                onClose={() => setViewBill(null)}
                items={
                    viewBill
                        ? [
                              { label: "Consultation Fee", value: `₹${Number(viewBill.consultation || 0).toLocaleString("en-IN")}` },
                              { label: "Treatment Charges", value: `₹${Number(viewBill.treatment || 0).toLocaleString("en-IN")}` },
                              { label: "Medicine Cost", value: `₹${Number(viewBill.medicine || 0).toLocaleString("en-IN")}` },
                              { label: "Total Bill", value: `₹${Number(viewBill.total || 0).toLocaleString("en-IN")}` },
                              { label: "Paid Amount", value: `₹${Number(viewBill.paid || 0).toLocaleString("en-IN")}` },
                              { label: "Balance Due", value: `₹${Math.max(0, Number(viewBill.total || 0) - Number(viewBill.paid || 0)).toLocaleString("en-IN")}` },
                              { label: "Payment Method", value: viewBill.method, full: true }
                          ]
                        : []
                }
            />
        </ModuleShell>
    );
}

export default AdminBillingPage;
