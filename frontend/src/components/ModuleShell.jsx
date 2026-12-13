import { ArrowLeft } from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";

const moduleTabs = [
    { label: "Patient Registration", path: "/admin/patients" },
    { label: "Doctor Management", path: "/admin/doctors" },
    { label: "Appointment Booking", path: "/admin/appointments" },
    { label: "Patient Records", path: "/admin/records" },
    { label: "Doctor Availability", path: "/admin/availability" },
    { label: "Billing Management", path: "/admin/billing" },
    { label: "Appointment History", path: "/admin/history" }
];

function ModuleShell({ eyebrow, title, subtitle, icon: Icon, liveStatus, error, children }) {
    const navigate = useNavigate();
    const location = useLocation();
    const insideAdmin = location.pathname.startsWith("/admin");

    return (
        <div className={insideAdmin ? "admin-module-wrap" : "module-page-wrap"}>
            <div className={insideAdmin ? "" : "container"}>
                {!insideAdmin && (
                    <div className="module-topbar">
                        <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => navigate("/")}
                        >
                            <ArrowLeft size={15} />
                            Back to Website
                        </button>

                        <div className="module-quick-tabs">
                            {moduleTabs.map((tab) => (
                                <NavLink
                                    key={tab.path}
                                    to={tab.path}
                                    className={({ isActive }) =>
                                        isActive ? "filter-pill active" : "filter-pill"
                                    }
                                >
                                    {tab.label}
                                </NavLink>
                            ))}
                        </div>
                    </div>
                )}

                <div className="module-hero-card">
                    <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                            <span className="section-eyebrow">{eyebrow}</span>
                            {liveStatus && (
                                <span
                                    className="hero-badge-pill"
                                    style={{ fontSize: 12, padding: "4px 10px" }}
                                >
                                    <span
                                        className="live-dot"
                                        style={{
                                            background:
                                                liveStatus === "live" ? "#16a34a" : "#d97706"
                                        }}
                                    />
                                    {liveStatus === "live"
                                        ? "Real-Time Sync Live"
                                        : "Connecting API..."}
                                </span>
                            )}
                        </div>
                        <h1>{title}</h1>
                        <p>{subtitle}</p>
                    </div>
                    {Icon && (
                        <div className="module-hero-icon">
                            <Icon size={28} />
                        </div>
                    )}
                </div>

                {error && (
                    <div
                        className="module-notice"
                        style={{ background: "#fef2f2", color: "#b91c1c", borderColor: "#fecaca" }}
                    >
                        <span>{error}</span>
                    </div>
                )}

                <div className="module-body">{children}</div>
            </div>
        </div>
    );
}

export default ModuleShell;
