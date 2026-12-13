import { Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { scrollToSection } from "../utils/scroll";
import hospitalLogo from "../assets/hospital-logo.jpg";

function Footer() {
    const navigate = useNavigate();

    const handleJump = (id) => {
        if (document.getElementById(id)) {
            scrollToSection(id);
        } else {
            navigate(id === "overview" ? "/" : `/${id}`);
        }
    };

    return (
        <footer className="site-footer">
            <div className="container">
                <div className="footer-grid">
                    <div>
                        <div className="footer-brand">
                            <div className="brand-logo-frame footer-logo-frame">
                                <img
                                    src={hospitalLogo}
                                    alt="Hospital Management System Logo"
                                    className="brand-logo-img"
                                />
                            </div>
                            <span>MediCare Hospital Management System</span>
                        </div>
                        <p className="footer-desc">
                            NABH-accredited multi-specialty hospital delivering compassionate medical care, 24/7 emergency response, and transparent digital patient services.
                        </p>
                        <span className="hero-badge-pill">
                            <span className="live-dot" />
                            24/7 Emergency &amp; OPD Active
                        </span>
                    </div>

                    <div>
                        <h4>Patient Navigation</h4>
                        <div className="footer-links">
                            <button type="button" onClick={() => handleJump("overview")}>Home</button>
                            <button type="button" onClick={() => handleJump("patients")}>Departments</button>
                            <button type="button" onClick={() => handleJump("doctors")}>Our Doctors</button>
                            <button type="button" onClick={() => handleJump("appointments")}>Book Visit</button>
                            <button type="button" onClick={() => handleJump("availability")}>OPD Timings</button>
                            <button type="button" onClick={() => handleJump("billing")}>Health Packages</button>
                            <button type="button" onClick={() => handleJump("records")}>Lab Reports</button>
                            <button type="button" onClick={() => handleJump("history")}>Stories &amp; FAQ</button>
                        </div>
                    </div>

                    <div>
                        <h4>Contact &amp; Helpline</h4>
                        <div className="footer-contact-items">
                            <span>
                                <Phone size={15} color="#0d9488" />
                                Emergency: <strong>108 / +91 1800-425-9000</strong>
                            </span>
                            <span>
                                <Mail size={15} color="#0d9488" />
                                care@medicarehospital.com
                            </span>
                            <span>
                                <MapPin size={15} color="#0d9488" />
                                Jubilee Health District, Hyderabad
                            </span>
                            <span>
                                <ShieldCheck size={15} color="#0d9488" />
                                ISO-27001 &amp; Cashless Insurance Desk
                            </span>
                        </div>
                    </div>
                </div>

                <div className="footer-bottom">
                    <span>© {new Date().getFullYear()} MediCare Hospital &amp; Research Center. All rights reserved.</span>
                    <span>Trusted Care Since 2012</span>
                </div>
            </div>
        </footer>
    );
}

export default Footer;
