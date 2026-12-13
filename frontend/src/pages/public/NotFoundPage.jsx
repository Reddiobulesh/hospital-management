import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, CalendarCheck, Home, ShieldAlert } from "lucide-react";
import Header from "../../components/Header";
import Footer from "../../components/Footer";

function NotFoundPage() {
    const location = useLocation();

    return (
        <div className="site-shell">
            <Header activeSection="" scrollProgress={0} />

            <main className="site-main not-found-main">
                <div className="container">
                    <div className="not-found-card surface-card">
                        <div className="not-found-badge">
                            <ShieldAlert size={20} />
                            <span>HTTP 404</span>
                        </div>
                        <h1>Page Not Found</h1>
                        <p>
                            The page <code>{location.pathname}</code> does not exist or has been moved.
                            You can return to the MediCare home portal, book a visit, or sign in to the Admin Console.
                        </p>

                        <div className="not-found-actions">
                            <Link to="/" className="btn btn-primary">
                                <Home size={16} />
                                Back to Home
                            </Link>
                            <Link to="/appointments" className="btn btn-outline">
                                <CalendarCheck size={16} />
                                Book Appointment
                            </Link>
                            <Link to="/admin/login" className="btn btn-outline">
                                <ArrowLeft size={16} />
                                Admin Login
                            </Link>
                        </div>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}

export default NotFoundPage;
