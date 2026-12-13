import { useState } from "react";
import { CalendarDays, CheckCircle, Clock, Eye, History, Pencil, Plus, Search, Trash2, X, XCircle } from "lucide-react";
import ModuleShell from "../../components/ModuleShell";
import DetailModal from "../../components/DetailModal";
import { apiDelete, apiPost, apiPut } from "../../api/client";
import { useRealtimeResource } from "../../hooks/useRealtimeResource";

const initialHistory = [
    {
        id: 1,
        patient: "Rahul Sharma",
        doctor: "Dr. Arjun Kumar",
        date: "2026-11-28",
        time: "10:00",
        type: "Consultation",
        status: "Completed",
        notes: "Regular cardiac check-up completed."
    },
    {
        id: 2,
        patient: "Priya Reddy",
        doctor: "Dr. Anjali Rao",
        date: "2026-11-27",
        time: "11:30",
        type: "Follow-up",
        status: "Completed",
        notes: "Migraine symptoms significantly improved."
    },
    {
        id: 3,
        patient: "Kiran Kumar",
        doctor: "Dr. Vikram Singh",
        date: "2026-11-26",
        time: "12:00",
        type: "Check-up",
        status: "Cancelled",
        notes: "Rescheduled at patient's request."
    },
    {
        id: 4,
        patient: "Sneha Patel",
        doctor: "Dr. Priya Sharma",
        date: "2026-11-25",
        time: "14:00",
        type: "Consultation",
        status: "Pending",
        notes: "Follow-up skin test pending."
    }
];

const emptyForm = {
    patient: "",
    doctor: "",
    date: "",
    time: "",
    type: "Consultation",
    status: "Completed",
    notes: ""
};

function AdminHistoryPage() {
    const {
        items: history,
        setItems: setHistory,
        error,
        setError,
        liveStatus
    } = useRealtimeResource("/history", "history", initialHistory);
    const [form, setForm] = useState(emptyForm);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [viewHistory, setViewHistory] = useState(null);

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setError("");
            if (editingId) {
                const res = await apiPut(`/history/${editingId}`, form);
                const updated = res?.data || { id: editingId, ...form };
                setHistory((prev) => prev.map((h) => (h.id === editingId ? updated : h)));
            } else {
                const res = await apiPost("/history", form);
                const created = res?.data || { id: Date.now(), ...form };
                setHistory((prev) => [created, ...prev]);
            }
            setForm(emptyForm);
            setEditingId(null);
            setShowForm(false);
        } catch (err) {
            setError(err.message || "Failed to save history entry.");
        }
    };

    const handleEdit = (item) => {
        setForm({
            patient: item.patient,
            doctor: item.doctor,
            date: item.date,
            time: item.time,
            type: item.type,
            status: item.status,
            notes: item.notes
        });
        setEditingId(item.id);
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm("Delete this history log?")) {
            try {
                await apiDelete(`/history/${id}`);
                setHistory((prev) => prev.filter((h) => h.id !== id));
            } catch (err) {
                setError(err.message || "Failed to delete history log.");
            }
        }
    };

    const filtered = history.filter((item) => {
        const matchesSearch = `${item.patient} ${item.doctor} ${item.notes}`
            .toLowerCase()
            .includes(search.toLowerCase());
        const matchesStatus = statusFilter === "All" || item.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const tone = (status) => {
        if (status === "Completed") return "green";
        if (status === "Cancelled") return "red";
        return "amber";
    };

    return (
        <ModuleShell
            eyebrow="Module 07 • Appointment History"
            title="Appointment History & Visit Log"
            subtitle="Review past consultations, filter visits by completion status, and update clinical visit logs."
            icon={History}
            liveStatus={liveStatus}
            error={error}
        >
            <div className="module-stats-row">
                <div className="module-stat-box">
                    <div className="impact-icon teal"><CalendarDays size={21} /></div>
                    <div>
                        <span>Total Visits</span>
                        <strong>{history.length}</strong>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon blue"><CheckCircle size={21} /></div>
                    <div>
                        <span>Completed</span>
                        <strong>{history.filter((h) => h.status === "Completed").length}</strong>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon amber"><Clock size={21} /></div>
                    <div>
                        <span>Pending</span>
                        <strong>{history.filter((h) => h.status === "Pending").length}</strong>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon rose"><XCircle size={21} /></div>
                    <div>
                        <span>Cancelled</span>
                        <strong>{history.filter((h) => h.status === "Cancelled").length}</strong>
                    </div>
                </div>
            </div>

            {showForm && (
                <div className="surface-card">
                    <div className="module-table-header">
                        <h3>{editingId ? "Edit Visit Log" : "Add Visit History Entry"}</h3>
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
                                <label>Doctor</label>
                                <input name="doctor" value={form.doctor} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Date</label>
                                <input type="date" name="date" value={form.date} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Time</label>
                                <input type="time" name="time" value={form.time} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Visit Type</label>
                                <select name="type" value={form.type} onChange={handleChange}>
                                    <option value="Consultation">Consultation</option>
                                    <option value="Follow-up">Follow-up</option>
                                    <option value="Check-up">Check-up</option>
                                </select>
                            </div>
                            <div className="field-group">
                                <label>Status</label>
                                <select name="status" value={form.status} onChange={handleChange}>
                                    <option value="Completed">Completed</option>
                                    <option value="Pending">Pending</option>
                                    <option value="Cancelled">Cancelled</option>
                                </select>
                            </div>
                            <div className="field-group full">
                                <label>Notes</label>
                                <textarea rows="2" name="notes" value={form.notes} onChange={handleChange} required />
                            </div>
                        </div>
                        <div className="module-form-actions">
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowForm(false)}>
                                Cancel
                            </button>
                            <button type="submit" className="btn btn-primary btn-sm">
                                {editingId ? "Update Entry" : "Save Entry"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="surface-card">
                <div className="module-table-header">
                    <h3>Visit History ({filtered.length})</h3>
                    <div className="module-table-controls">
                        <div className="module-search-input">
                            <Search size={15} />
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search patient, doctor..."
                            />
                        </div>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            style={{ padding: "9px 12px", borderRadius: 10, border: "1px solid #cbd5e1", background: "#f8fafc", fontSize: 13 }}
                        >
                            <option value="All">All Statuses</option>
                            <option value="Completed">Completed</option>
                            <option value="Pending">Pending</option>
                            <option value="Cancelled">Cancelled</option>
                        </select>
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                                setForm(emptyForm);
                                setEditingId(null);
                                setShowForm(!showForm);
                            }}
                        >
                            <Plus size={14} /> Add Entry
                        </button>
                    </div>
                </div>

                <div className="module-table-wrap">
                    <table className="module-table">
                        <thead>
                            <tr>
                                <th>Patient</th>
                                <th>Doctor</th>
                                <th>Date &amp; Time</th>
                                <th>Type</th>
                                <th>Notes</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((item) => (
                                <tr key={item.id}>
                                    <td><strong>{item.patient}</strong></td>
                                    <td>{item.doctor}</td>
                                    <td>{item.date} • {item.time}</td>
                                    <td>{item.type}</td>
                                    <td>{item.notes}</td>
                                    <td><span className={`module-badge ${tone(item.status)}`}>{item.status}</span></td>
                                    <td>
                                        <div className="icon-btn-row">
                                            <button type="button" className="icon-action-btn" title="View Visit Details" onClick={() => setViewHistory(item)}>
                                                <Eye size={14} color="#0284c7" />
                                            </button>
                                            <button type="button" className="icon-action-btn" onClick={() => handleEdit(item)}>
                                                <Pencil size={14} />
                                            </button>
                                            <button type="button" className="icon-action-btn danger" onClick={() => handleDelete(item.id)}>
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
                open={Boolean(viewHistory)}
                title={viewHistory?.patient}
                subtitle={viewHistory?.doctor}
                badge={viewHistory?.status}
                badgeTone={viewHistory ? tone(viewHistory.status) : "amber"}
                onClose={() => setViewHistory(null)}
                items={
                    viewHistory
                        ? [
                              { label: "Visit Date", value: viewHistory.date },
                              { label: "Time", value: viewHistory.time },
                              { label: "Consultation Type", value: viewHistory.type },
                              { label: "Consulting Doctor", value: viewHistory.doctor },
                              { label: "Visit Notes", value: viewHistory.notes, full: true }
                          ]
                        : []
                }
            />
        </ModuleShell>
    );
}

export default AdminHistoryPage;
