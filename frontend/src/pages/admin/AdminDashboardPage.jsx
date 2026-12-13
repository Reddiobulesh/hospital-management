import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Activity,
    ArrowRight,
    CalendarCheck,
    Clock,
    CreditCard,
    FileText,
    Globe,
    History,
    IndianRupee,
    Mail,
    Receipt,
    ShieldCheck,
    Stethoscope,
    UserPlus,
    Users
} from "lucide-react";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from "recharts";
import { apiGet, subscribeHospitalEvents } from "../../api/client";

const quickModules = [
    {
        title: "Patient Registration",
        desc: "Add, edit, delete & export patients",
        path: "/admin/patients",
        icon: UserPlus,
        tone: "teal"
    },
    {
        title: "Doctor Management",
        desc: "Profiles, specialties & fees",
        path: "/admin/doctors",
        icon: Stethoscope,
        tone: "blue"
    },
    {
        title: "Appointment Booking",
        desc: "Approve, reschedule & website bookings",
        path: "/admin/appointments",
        icon: CalendarCheck,
        tone: "amber"
    },
    {
        title: "Patient Records & Reports",
        desc: "Generate real-time reports, diagnosis & amounts",
        path: "/admin/records",
        icon: FileText,
        tone: "rose"
    },
    {
        title: "Doctor Availability",
        desc: "OPD shift days & duty timings",
        path: "/admin/availability",
        icon: Clock,
        tone: "teal"
    },
    {
        title: "Billing & Invoices",
        desc: "Invoices, package requests & revenue",
        path: "/admin/billing",
        icon: Receipt,
        tone: "blue"
    },
    {
        title: "Razorpay Test Payments",
        desc: "Test orders, signatures & ₹0 demo logs",
        path: "/admin/payments",
        icon: CreditCard,
        tone: "teal"
    },
    {
        title: "Appointment History",
        desc: "Visit logs & completed consultations",
        path: "/admin/history",
        icon: History,
        tone: "amber"
    },
    {
        title: "Doctor Mail Logs",
        desc: "Doctor emails & OTP verification mails",
        path: "/admin/mails",
        icon: Mail,
        tone: "blue"
    },
    {
        title: "Website & Audit Feed",
        desc: "Track every user & admin database event",
        path: "/admin/activity",
        icon: Activity,
        tone: "rose"
    }
];

function AdminDashboardPage() {
    const navigate = useNavigate();
    const [stats, setStats] = useState({
        patientsCount: 0,
        activeAdmissions: 0,
        doctorsCount: 0,
        doctorsOnDuty: 0,
        appointmentsCount: 0,
        websiteBookings: 0,
        confirmedAppointments: 0,
        pendingAppointments: 0,
        recordsCount: 0,
        schedulesCount: 0,
        billsCount: 0,
        totalRevenue: 0,
        collectedRevenue: 0,
        historyCount: 0,
        activitiesCount: 0
    });
    const [activities, setActivities] = useState([]);

    const loadDashboard = useCallback(async () => {
        try {
            const [statsRes, actRes] = await Promise.all([
                apiGet("/stats"),
                apiGet("/admin/activities?limit=8")
            ]);
            if (statsRes?.data) setStats(statsRes.data);
            if (Array.isArray(actRes?.data)) setActivities(actRes.data);
        } catch {
            // Handled via auth token expiry or banner
        }
    }, []);

    useEffect(() => {
        let active = true;
        const initLoad = () => {
            Promise.all([apiGet("/stats"), apiGet("/admin/activities?limit=8")])
                .then(([statsRes, actRes]) => {
                    if (!active) return;
                    if (statsRes?.data) setStats(statsRes.data);
                    if (Array.isArray(actRes?.data)) setActivities(actRes.data);
                })
                .catch(() => {});
        };

        initLoad();
        const unsubscribe = subscribeHospitalEvents(() => {
            if (active) loadDashboard();
        });

        return () => {
            active = false;
            unsubscribe();
        };
    }, [loadDashboard]);

    const circleData = [
        { name: "Patients", value: Math.max(stats.patientsCount, 1), color: "#0d9488" },
        { name: "Doctors", value: Math.max(stats.doctorsCount, 1), color: "#0284c7" },
        { name: "Bookings", value: Math.max(stats.appointmentsCount, 1), color: "#f59e0b" },
        { name: "Invoices", value: Math.max(stats.billsCount, 1), color: "#8b5cf6" },
        { name: "Records", value: Math.max(stats.recordsCount, 1), color: "#e11d48" }
    ];

    const barData = [
        { module: "Patients", count: stats.patientsCount },
        { module: "Doctors", count: stats.doctorsCount },
        { module: "Bookings", count: stats.appointmentsCount },
        { module: "Schedules", count: stats.schedulesCount },
        { module: "Bills", count: stats.billsCount },
        { module: "History", count: stats.historyCount }
    ];

    return (
        <div className="admin-dashboard">
            <div className="module-hero-card" style={{ marginBottom: 22 }}>
                <div>
                    <span className="section-eyebrow">Admin Command Center</span>
                    <h1>Hospital Operations Dashboard</h1>
                    <p>
                        Live MongoDB analytics, full CRUD control for all hospital departments, and real-time feed of every customer action on the public website.
                    </p>
                </div>
                <div className="module-hero-icon">
                    <ShieldCheck size={28} />
                </div>
            </div>

            <div className="module-stats-row">
                <div className="module-stat-box">
                    <div className="impact-icon teal"><Users size={21} /></div>
                    <div>
                        <span>Registered Patients</span>
                        <strong>{stats.patientsCount}</strong>
                        <small style={{ color: "#64748b", fontSize: 11 }}>
                            {stats.activeAdmissions} active care
                        </small>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon blue"><Stethoscope size={21} /></div>
                    <div>
                        <span>Medical Specialists</span>
                        <strong>{stats.doctorsCount}</strong>
                        <small style={{ color: "#64748b", fontSize: 11 }}>
                            {stats.doctorsOnDuty} on duty today
                        </small>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon amber"><CalendarCheck size={21} /></div>
                    <div>
                        <span>Total Appointments</span>
                        <strong>{stats.appointmentsCount}</strong>
                        <small style={{ color: "#64748b", fontSize: 11 }}>
                            {stats.websiteBookings} from website
                        </small>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon rose"><IndianRupee size={21} /></div>
                    <div>
                        <span>Total Billed Revenue</span>
                        <strong>₹{Number(stats.totalRevenue || 0).toLocaleString("en-IN")}</strong>
                        <small style={{ color: "#0f766e", fontSize: 11 }}>
                            ₹{Number(stats.collectedRevenue || 0).toLocaleString("en-IN")} collected
                        </small>
                    </div>
                </div>
            </div>

            <div className="admin-charts-grid">
                <div className="surface-card">
                    <h3 style={{ marginBottom: 4 }}>MongoDB Records Circle Breakdown</h3>
                    <p style={{ fontSize: 13, color: "#64748b", marginBottom: 14 }}>
                        Live count distribution across hospital database collections.
                    </p>
                    <div style={{ width: "100%", height: 245 }}>
                        <ResponsiveContainer>
                            <PieChart>
                                <Pie
                                    data={circleData}
                                    dataKey="value"
                                    nameKey="name"
                                    innerRadius={56}
                                    outerRadius={92}
                                    paddingAngle={4}
                                >
                                    {circleData.map((entry) => (
                                        <Cell key={entry.name} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="admin-chart-legend">
                        {circleData.map((entry) => (
                            <span key={entry.name} className="admin-legend-item">
                                <i style={{ background: entry.color }} />
                                {entry.name} ({entry.value})
                            </span>
                        ))}
                    </div>
                </div>

                <div className="surface-card">
                    <h3 style={{ marginBottom: 4 }}>Department &amp; Module Volume</h3>
                    <p style={{ fontSize: 13, color: "#64748b", marginBottom: 14 }}>
                        Live MongoDB document totals updated automatically on every change.
                    </p>
                    <div style={{ width: "100%", height: 270 }}>
                        <ResponsiveContainer>
                            <BarChart data={barData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="module" tick={{ fontSize: 12, fill: "#475569" }} />
                                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#475569" }} />
                                <Tooltip />
                                <Bar dataKey="count" fill="#0d9488" radius={[8, 8, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            <div className="admin-bottom-grid">
                <div className="surface-card">
                    <div className="admin-panel-head">
                        <div>
                            <h3>Live Website &amp; Database Activity</h3>
                            <p style={{ fontSize: 13, color: "#64748b" }}>
                                Every booking, inquiry, lab lookup, and admin edit stored in MongoDB
                            </p>
                        </div>
                        <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => navigate("/admin/activity")}
                        >
                            View All <ArrowRight size={14} />
                        </button>
                    </div>

                    <div className="admin-activity-list">
                        {activities.map((item) => (
                            <div key={item.id} className="admin-activity-row">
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
                                <div className="admin-activity-copy">
                                    <strong>{item.summary}</strong>
                                    <span>
                                        By {item.actor} • {item.resource}
                                    </span>
                                </div>
                            </div>
                        ))}
                        {activities.length === 0 && (
                            <p style={{ color: "#64748b", fontSize: 13 }}>
                                No activity recorded yet.
                            </p>
                        )}
                    </div>
                </div>

                <div className="surface-card">
                    <h3 style={{ marginBottom: 4 }}>CRUD Management Modules</h3>
                    <p style={{ fontSize: 13, color: "#64748b", marginBottom: 14 }}>
                        Open any administrative module to create, edit, or delete live records.
                    </p>
                    <div className="admin-quick-grid">
                        {quickModules.map((mod) => {
                            const Icon = mod.icon;
                            return (
                                <button
                                    key={mod.path}
                                    type="button"
                                    className="admin-quick-card"
                                    onClick={() => navigate(mod.path)}
                                >
                                    <div className={`impact-icon ${mod.tone}`}>
                                        <Icon size={18} />
                                    </div>
                                    <div>
                                        <strong>{mod.title}</strong>
                                        <span>{mod.desc}</span>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default AdminDashboardPage;
