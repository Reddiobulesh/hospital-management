import { useState } from "react";
import { Mail, Search, Stethoscope, Trash2, UserCheck } from "lucide-react";
import ModuleShell from "../../components/ModuleShell";
import { apiDelete } from "../../api/client";
import { useRealtimeResource } from "../../hooks/useRealtimeResource";

function AdminMailsPage() {
    const {
        items: mails,
        setItems: setMails,
        error,
        setError,
        liveStatus
    } = useRealtimeResource("/admin/mails?limit=100", "mails", []);
    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState("all");

    const handleDelete = async (id) => {
        if (window.confirm("Delete this email dispatch log?")) {
            try {
                await apiDelete(`/admin/mails/${id}`);
                setMails((prev) => prev.filter((m) => m.id !== id));
            } catch (err) {
                setError(err.message || "Failed to delete mail log.");
            }
        }
    };

    const filtered = mails.filter((m) => {
        const matchesRole = roleFilter === "all" || m.recipientRole === roleFilter;
        const matchesQuery = `${m.to} ${m.doctor} ${m.patient} ${m.bookingId} ${m.subject}`
            .toLowerCase()
            .includes(search.toLowerCase());
        return matchesRole && matchesQuery;
    });

    return (
        <ModuleShell
            eyebrow="Doctor Mail & Email OTP Logs"
            title="Doctor Notifications & Verification Emails"
            subtitle="Inspect every appointment notification email dispatched to registered doctors and every OTP / test payment receipt persisted in MongoDB."
            icon={Mail}
            liveStatus={liveStatus}
            error={error}
        >
            <div className="surface-card">
                <div className="module-toolbar">
                    <div className="filter-pills">
                        <button
                            type="button"
                            className={roleFilter === "all" ? "filter-pill active" : "filter-pill"}
                            onClick={() => setRoleFilter("all")}
                        >
                            All Mails ({mails.length})
                        </button>
                        <button
                            type="button"
                            className={roleFilter === "doctor" ? "filter-pill active" : "filter-pill"}
                            onClick={() => setRoleFilter("doctor")}
                        >
                            To Doctors ({mails.filter((m) => m.recipientRole === "doctor").length})
                        </button>
                        <button
                            type="button"
                            className={roleFilter === "patient-otp" ? "filter-pill active" : "filter-pill"}
                            onClick={() => setRoleFilter("patient-otp")}
                        >
                            Email OTP ({mails.filter((m) => m.recipientRole === "patient-otp").length})
                        </button>
                    </div>

                    <div className="module-search-box">
                        <Search size={16} />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search doctor email, patient, booking ID..."
                        />
                    </div>
                </div>

                <div className="module-table-wrap">
                    <table className="module-table">
                        <thead>
                            <tr>
                                <th>Recipient</th>
                                <th>Role</th>
                                <th>Booking / Patient</th>
                                <th>Subject &amp; Message</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((m) => (
                                <tr key={m.id}>
                                    <td>
                                        <strong>{m.to}</strong>
                                        {m.doctor && <div style={{ fontSize: 12, color: "#0f766e" }}>{m.doctor}</div>}
                                    </td>
                                    <td>
                                        <span className={`module-badge ${m.recipientRole === "doctor" ? "green" : "blue"}`}>
                                            {m.recipientRole === "doctor" ? (
                                                <><Stethoscope size={11} /> Doctor</>
                                            ) : (
                                                <><UserCheck size={11} /> {m.recipientRole}</>
                                            )}
                                        </span>
                                    </td>
                                    <td>
                                        <strong>{m.bookingId || "—"}</strong>
                                        <div style={{ fontSize: 12, color: "#64748b" }}>{m.patient}</div>
                                    </td>
                                    <td style={{ maxWidth: 340 }}>
                                        <strong>{m.subject}</strong>
                                        <div style={{ fontSize: 12, color: "#475569", whiteSpace: "pre-line" }}>
                                            {m.body}
                                        </div>
                                    </td>
                                    <td><span className="module-badge green">{m.status}</span></td>
                                    <td>
                                        <button
                                            type="button"
                                            className="icon-action-btn danger"
                                            onClick={() => handleDelete(m.id)}
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {filtered.length === 0 && (
                                <tr>
                                    <td colSpan={6} style={{ textAlign: "center", padding: 24, color: "#64748b" }}>
                                        No dispatched emails found yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </ModuleShell>
    );
}

export default AdminMailsPage;
