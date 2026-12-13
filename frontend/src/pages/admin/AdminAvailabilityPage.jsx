import { useState } from "react";
import { CalendarDays, Clock, Eye, Pencil, Plus, Search, Trash2, UserRound, X } from "lucide-react";
import ModuleShell from "../../components/ModuleShell";
import DetailModal from "../../components/DetailModal";
import { apiDelete, apiPost, apiPut } from "../../api/client";
import { useRealtimeResource } from "../../hooks/useRealtimeResource";

const initialSchedules = [
    {
        id: 1,
        doctor: "Dr. Arjun Kumar",
        department: "Cardiology",
        days: ["Monday", "Tuesday", "Wednesday", "Friday"],
        startTime: "09:30",
        endTime: "16:30",
        status: "Available"
    },
    {
        id: 2,
        doctor: "Dr. Anjali Rao",
        department: "Neurology",
        days: ["Monday", "Wednesday", "Thursday", "Saturday"],
        startTime: "10:00",
        endTime: "17:00",
        status: "Available"
    },
    {
        id: 3,
        doctor: "Dr. Vikram Singh",
        department: "Orthopedics",
        days: ["Tuesday", "Thursday", "Friday"],
        startTime: "11:00",
        endTime: "15:30",
        status: "Unavailable"
    }
];

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const emptyForm = {
    doctor: "",
    department: "",
    days: [],
    startTime: "",
    endTime: "",
    status: "Available"
};

function AdminAvailabilityPage() {
    const {
        items: schedules,
        setItems: setSchedules,
        error,
        setError,
        liveStatus
    } = useRealtimeResource("/availability", "schedules", initialSchedules);
    const [form, setForm] = useState(emptyForm);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [search, setSearch] = useState("");
    const [viewSchedule, setViewSchedule] = useState(null);

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const toggleDay = (day) => {
        setForm((prev) => ({
            ...prev,
            days: prev.days.includes(day)
                ? prev.days.filter((d) => d !== day)
                : [...prev.days, day]
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (form.days.length === 0) {
            setError("Select at least one working day.");
            return;
        }
        if (form.endTime <= form.startTime) {
            setError("End time must be later than start time.");
            return;
        }

        try {
            setError("");
            if (editingId) {
                const res = await apiPut(`/availability/${editingId}`, form);
                const updated = res?.data || { id: editingId, ...form };
                setSchedules((prev) => prev.map((s) => (s.id === editingId ? updated : s)));
            } else {
                const res = await apiPost("/availability", form);
                const created = res?.data || { id: Date.now(), ...form };
                setSchedules((prev) => [created, ...prev]);
            }
            setForm(emptyForm);
            setEditingId(null);
            setShowForm(false);
        } catch (err) {
            setError(err.message || "Failed to save schedule.");
        }
    };

    const handleEdit = (s) => {
        setForm({
            doctor: s.doctor,
            department: s.department,
            days: [...s.days],
            startTime: s.startTime,
            endTime: s.endTime,
            status: s.status
        });
        setEditingId(s.id);
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm("Remove this schedule?")) {
            try {
                await apiDelete(`/availability/${id}`);
                setSchedules((prev) => prev.filter((s) => s.id !== id));
            } catch (err) {
                setError(err.message || "Failed to delete schedule.");
            }
        }
    };

    const filtered = schedules.filter((s) =>
        `${s.doctor} ${s.department}`.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <ModuleShell
            eyebrow="Module 05 • Doctor Availability"
            title="Doctor Availability & Working Hours"
            subtitle="Configure weekly OPD shifts, start/end timings, and live availability status for each doctor."
            icon={Clock}
            liveStatus={liveStatus}
            error={error}
        >
            <div className="module-stats-row cols-3">
                <div className="module-stat-box">
                    <div className="impact-icon teal"><CalendarDays size={21} /></div>
                    <div>
                        <span>Total Schedules</span>
                        <strong>{schedules.length}</strong>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon blue"><UserRound size={21} /></div>
                    <div>
                        <span>Currently Available</span>
                        <strong>{schedules.filter((s) => s.status === "Available").length}</strong>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon amber"><Plus size={21} /></div>
                    <div>
                        <span>Shift Roster</span>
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
                            Add Schedule
                        </button>
                    </div>
                </div>
            </div>

            {showForm && (
                <div className="surface-card">
                    <div className="module-table-header">
                        <h3>{editingId ? "Edit Doctor Schedule" : "Add Doctor Schedule"}</h3>
                        <button type="button" className="icon-action-btn" onClick={() => setShowForm(false)}>
                            <X size={16} />
                        </button>
                    </div>
                    <form onSubmit={handleSubmit}>
                        <div className="module-form-grid-3">
                            <div className="field-group">
                                <label>Doctor Name</label>
                                <input name="doctor" value={form.doctor} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Department</label>
                                <input name="department" value={form.department} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Status</label>
                                <select name="status" value={form.status} onChange={handleChange}>
                                    <option value="Available">Available</option>
                                    <option value="Unavailable">Unavailable</option>
                                </select>
                            </div>
                            <div className="field-group">
                                <label>Start Time</label>
                                <input type="time" name="startTime" value={form.startTime} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>End Time</label>
                                <input type="time" name="endTime" value={form.endTime} onChange={handleChange} required />
                            </div>
                        </div>

                        <div style={{ marginTop: 18 }}>
                            <label style={{ fontSize: 13, fontWeight: 600, color: "#0f2942" }}>
                                Working Days
                            </label>
                            <div className="days-checkbox-grid">
                                {weekdays.map((day) => (
                                    <label key={day} className="day-check-pill">
                                        <input
                                            type="checkbox"
                                            checked={form.days.includes(day)}
                                            onChange={() => toggleDay(day)}
                                        />
                                        <span>{day}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="module-form-actions">
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowForm(false)}>
                                Cancel
                            </button>
                            <button type="submit" className="btn btn-primary btn-sm">
                                {editingId ? "Update Schedule" : "Save Schedule"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="surface-card">
                <div className="module-table-header">
                    <h3>Doctor Schedules ({filtered.length})</h3>
                    <div className="module-search-input">
                        <Search size={15} />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search doctor or department..."
                        />
                    </div>
                </div>

                <div className="cards-grid-3">
                    {filtered.map((s) => (
                        <article key={s.id} className="media-card" style={{ padding: 20 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 10 }}>
                                <div>
                                    <h3>{s.doctor}</h3>
                                    <p className="media-card-subtitle" style={{ marginBottom: 0 }}>{s.department}</p>
                                </div>
                                <span className={`module-badge ${s.status === "Available" ? "green" : "amber"}`}>
                                    {s.status}
                                </span>
                            </div>

                            <div className="media-card-meta" style={{ marginTop: 8 }}>
                                <span>
                                    <Clock size={13} color="#0d9488" /> {s.startTime} – {s.endTime}
                                </span>
                            </div>

                            <div className="day-chips">
                                {s.days.map((d) => (
                                    <span key={d} className="day-chip">{d.slice(0, 3)}</span>
                                ))}
                            </div>

                            <div className="media-card-footer">
                                <div className="icon-btn-row" style={{ width: "100%", justifyContent: "flex-end" }}>
                                    <button type="button" className="icon-action-btn" title="View Details" onClick={() => setViewSchedule(s)}>
                                        <Eye size={14} color="#0284c7" />
                                    </button>
                                    <button type="button" className="icon-action-btn" onClick={() => handleEdit(s)}>
                                        <Pencil size={14} />
                                    </button>
                                    <button type="button" className="icon-action-btn danger" onClick={() => handleDelete(s.id)}>
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            </div>

            <DetailModal
                open={Boolean(viewSchedule)}
                title={viewSchedule?.doctor}
                subtitle={viewSchedule?.department}
                badge={viewSchedule?.status}
                badgeTone={viewSchedule?.status === "Available" ? "green" : "amber"}
                onClose={() => setViewSchedule(null)}
                items={
                    viewSchedule
                        ? [
                              { label: "Start Time", value: viewSchedule.startTime },
                              { label: "End Time", value: viewSchedule.endTime },
                              { label: "Working Days", value: (viewSchedule.days || []).join(", "), full: true }
                          ]
                        : []
                }
            />
        </ModuleShell>
    );
}

export default AdminAvailabilityPage;
