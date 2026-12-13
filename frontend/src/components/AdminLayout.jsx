import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
    Activity,
    CalendarCheck,
    Clock,
    CreditCard,
    ExternalLink,
    FileText,
    History,
    LayoutDashboard,
    LogOut,
    Mail,
    Menu,
    Receipt,
    Stethoscope,
    UserPlus,
    X
} from "lucide-react";
import { adminLogout, getStoredAdmin, subscribeHospitalEvents } from "../api/client";
import hospitalLogo from "../assets/hospital-logo.jpg";

const adminNavItems = [
    { label: "Dashboard Overview", path: "/admin", end: true, icon: LayoutDashboard },
    { label: "Patient Registration", path: "/admin/patients", icon: UserPlus },
    { label: "Doctor Management", path: "/admin/doctors", icon: Stethoscope },
    { label: "Appointment Booking", path: "/admin/appointments", icon: CalendarCheck },
    { label: "Patient Records", path: "/admin/records", icon: FileText },
    { label: "Doctor Availability", path: "/admin/availability", icon: Clock },
    { label: "Billing & Invoices", path: "/admin/billing", icon: Receipt },
    { label: "Razorpay Test Payments", path: "/admin/payments", icon: CreditCard },
    { label: "Appointment History", path: "/admin/history", icon: History },
    { label: "Doctor Mail Logs", path: "/admin/mails", icon: Mail },
    { label: "Website & Audit Feed", path: "/admin/activity", icon: Activity }
];

function AdminLayout() {
    const navigate = useNavigate();
    const admin = getStoredAdmin() || { name: "Hospital Admin", role: "Administrator" };
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [liveStatus, setLiveStatus] = useState("connecting");

    useEffect(() => {
        const unsubscribe = subscribeHospitalEvents(undefined, (status) => {
            setLiveStatus(status);
        });
        return unsubscribe;
    }, []);

    const handleLogout = async () => {
        await adminLogout();
        navigate("/admin/login", { replace: true });
    };

    return (
        <div className="admin-shell">
            <aside className={`admin-sidebar ${sidebarOpen ? "open" : ""}`}>
                <div className="admin-sidebar-head">
                    <div className="admin-brand-row">
                        <div className="brand-logo-frame">
                            <img
                                src={hospitalLogo}
                                alt="MediCare Admin Logo"
                                className="brand-logo-img"
                            />
                        </div>
                        <div>
                            <strong>MediCare</strong>
                            <span>Admin Console</span>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="admin-close-sidebar"
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Close sidebar"
                    >
                        <X size={18} />
                    </button>
                </div>

                <nav className="admin-sidebar-nav">
                    {adminNavItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                end={item.end}
                                onClick={() => setSidebarOpen(false)}
                                className={({ isActive }) =>
                                    isActive ? "admin-nav-link active" : "admin-nav-link"
                                }
                            >
                                <Icon size={17} />
                                <span>{item.label}</span>
                            </NavLink>
                        );
                    })}
                </nav>

                <div className="admin-sidebar-foot">
                    <button
                        type="button"
                        className="admin-nav-link"
                        onClick={() => navigate("/")}
                    >
                        <ExternalLink size={17} />
                        <span>View Public Website</span>
                    </button>
                    <button
                        type="button"
                        className="admin-nav-link danger"
                        onClick={handleLogout}
                    >
                        <LogOut size={17} />
                        <span>Sign Out</span>
                    </button>
                </div>
            </aside>

            {sidebarOpen && (
                <div
                    className="admin-backdrop"
                    onClick={() => setSidebarOpen(false)}
                    aria-hidden="true"
                />
            )}

            <div className="admin-main">
                <header className="admin-topbar">
                    <div className="admin-topbar-left">
                        <button
                            type="button"
                            className="admin-mobile-toggle"
                            onClick={() => setSidebarOpen(true)}
                            aria-label="Open menu"
                        >
                            <Menu size={20} />
                        </button>
                        <span className="hero-badge-pill">
                            <span
                                className="live-dot"
                                style={{
                                    background: liveStatus === "live" ? "#16a34a" : "#d97706"
                                }}
                            />
                            {liveStatus === "live"
                                ? "MongoDB Live Sync Active"
                                : "Connecting Live Feed..."}
                        </span>
                    </div>

                    <div className="admin-topbar-right">
                        <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => navigate("/")}
                        >
                            <ExternalLink size={14} />
                            Public Site
                        </button>
                        <div className="admin-user-chip">
                            <div className="author-avatar">{(admin.name || "A").charAt(0)}</div>
                            <div>
                                <strong>{admin.name}</strong>
                                <span>{admin.role}</span>
                            </div>
                        </div>
                    </div>
                </header>

                <main className="admin-content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

export default AdminLayout;
