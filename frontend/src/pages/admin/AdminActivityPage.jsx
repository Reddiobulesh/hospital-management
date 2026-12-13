import { useState } from "react";
import { Activity, Globe, Search, ShieldCheck } from "lucide-react";
import ModuleShell from "../../components/ModuleShell";
import { useRealtimeResource } from "../../hooks/useRealtimeResource";

function AdminActivityPage() {
    const {
        items: activities,
        error,
        liveStatus
    } = useRealtimeResource("/admin/activities?limit=100", "activities", []);
    const [sourceFilter, setSourceFilter] = useState("all");
    const [search, setSearch] = useState("");

    const filtered = activities.filter((item) => {
        const matchesSource = sourceFilter === "all" || item.source === sourceFilter;
        const matchesQuery = `${item.actor} ${item.action} ${item.resource} ${item.summary}`
            .toLowerCase()
            .includes(search.toLowerCase());
        return matchesSource && matchesQuery;
    });

    return (
        <ModuleShell
            eyebrow="Audit & Website Events"
            title="Real-Time Website & Admin Activity Feed"
            subtitle="Every visitor appointment booking, estimate inquiry, lab lookup, CSV export, and admin CRUD change stored in MongoDB."
            icon={Activity}
            liveStatus={liveStatus}
            error={error}
        >
            <div className="surface-card">
                <div className="module-toolbar">
                    <div className="filter-pills">
                        <button
                            type="button"
                            className={sourceFilter === "all" ? "filter-pill active" : "filter-pill"}
                            onClick={() => setSourceFilter("all")}
                        >
                            All Events ({activities.length})
                        </button>
                        <button
                            type="button"
                            className={
                                sourceFilter === "website" ? "filter-pill active" : "filter-pill"
                            }
                            onClick={() => setSourceFilter("website")}
                        >
                            Customer Website (
                            {activities.filter((a) => a.source === "website").length})
                        </button>
                        <button
                            type="button"
                            className={
                                sourceFilter === "admin" ? "filter-pill active" : "filter-pill"
                            }
                            onClick={() => setSourceFilter("admin")}
                        >
                            Admin Portal ({activities.filter((a) => a.source === "admin").length})
                        </button>
                    </div>

                    <div className="module-search-box">
                        <Search size={16} />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search actor, module, or summary..."
                        />
                    </div>
                </div>

                <div className="module-table-wrap">
                    <table className="module-table">
                        <thead>
                            <tr>
                                <th>Origin</th>
                                <th>Actor</th>
                                <th>Module</th>
                                <th>Action Summary</th>
                                <th>Recorded Time</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((item) => (
                                <tr key={item.id}>
                                    <td>
                                        <span
                                            className={`status-pill ${
                                                item.source === "website" ? "blue" : "green"
                                            }`}
                                        >
                                            {item.source === "website" ? (
                                                <><Globe size={11} /> Website</>
                                            ) : (
                                                <><ShieldCheck size={11} /> Admin</>
                                            )}
                                        </span>
                                    </td>
                                    <td><strong>{item.actor}</strong></td>
                                    <td><span className="tag-badge">{item.resource}</span></td>
                                    <td>{item.summary}</td>
                                    <td style={{ fontSize: 12, color: "#64748b", whiteSpace: "nowrap" }}>
                                        {item.createdAt
                                            ? new Date(item.createdAt).toLocaleString("en-IN")
                                            : "Just now"}
                                    </td>
                                </tr>
                            ))}
                            {filtered.length === 0 && (
                                <tr>
                                    <td colSpan={5} style={{ textAlign: "center", padding: 24, color: "#64748b" }}>
                                        No matching activity logs found.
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

export default AdminActivityPage;
