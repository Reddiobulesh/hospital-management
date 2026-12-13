import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarCheck, Lock, Menu, PhoneCall, X } from "lucide-react";
import { scrollToSection } from "../utils/scroll";
import { getAdminToken } from "../api/client";
import hospitalLogo from "../assets/hospital-logo.jpg";

const navLinks = [
    { id: "overview", label: "Home" },
    { id: "patients", label: "Departments" },
    { id: "doctors", label: "Doctors" },
    { id: "appointments", label: "Book Visit" },
    { id: "availability", label: "Schedules" },
    { id: "billing", label: "Packages" },
    { id: "records", label: "Reports" },
    { id: "history", label: "FAQ" }
];

function Header({ activeSection = "overview", scrollProgress = 0 }) {
    const [menuOpen, setMenuOpen] = useState(false);
    const navigate = useNavigate();
    const isAdminLoggedIn = Boolean(getAdminToken());

    const handleNav = (id) => {
        setMenuOpen(false);
        if (document.getElementById(id)) {
            scrollToSection(id);
        } else {
            navigate(id === "overview" ? "/" : `/${id}`);
        }
    };

    return (
        <header className="site-header">
            <div
                className="scroll-progress-line"
                style={{ width: `${scrollProgress}%` }}
            />

            <div className="header-inner">
                <button
                    type="button"
                    className="brand-btn"
                    onClick={() => handleNav("overview")}
                >
                    <div className="brand-logo-frame">
                        <img
                            src={hospitalLogo}
                            alt="Hospital Management System Logo"
                            className="brand-logo-img"
                        />
                    </div>
                    <div className="brand-copy">
                        <strong>MediCare</strong>
                        <span>Hospital System</span>
                    </div>
                </button>

                <nav className={`header-nav ${menuOpen ? "open" : ""}`}>
                    {navLinks.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => handleNav(item.id)}
                            className={activeSection === item.id ? "nav-item active" : "nav-item"}
                        >
                            {item.label}
                        </button>
                    ))}
                </nav>

                <div className="header-actions">
                    <div className="emergency-pill" title="24/7 Emergency Helpline">
                        <PhoneCall size={14} />
                        <span>108</span>
                    </div>

                    <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleNav("appointments")}
                    >
                        <CalendarCheck size={15} />
                        <span>Book Visit</span>
                    </button>

                    <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => navigate(isAdminLoggedIn ? "/admin" : "/admin/login")}
                    >
                        <Lock size={14} />
                        <span>{isAdminLoggedIn ? "Admin Panel" : "Admin Login"}</span>
                    </button>

                    <button
                        type="button"
                        className="mobile-menu-btn"
                        aria-label="Toggle Menu"
                        onClick={() => setMenuOpen(!menuOpen)}
                    >
                        {menuOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>
            </div>
        </header>
    );
}

export default Header;
