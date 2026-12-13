import { useNavigate } from "react-router-dom";
import { ArrowLeft, ExternalLink, LayoutDashboard, ShieldAlert } from "lucide-react";

function AdminNotFoundPage() {
    const navigate = useNavigate();

    return (
        <div className="admin-not-found-wrap">
            <div className="not-found-card surface-card">
                <div className="not-found-badge">
                    <ShieldAlert size={20} />
                    <span>404 — Admin Route Not Found</span>
                </div>
                <h1>Admin Page Not Found</h1>
                <p>
                    The requested admin section does not exist. Select a module from the sidebar or return to the Dashboard Overview.
                </p>
                <div className="not-found-actions">
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => navigate("/admin")}
                    >
                        <LayoutDashboard size={16} />
                        Admin Dashboard
                    </button>
                    <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => navigate(-1)}
                    >
                        <ArrowLeft size={16} />
                        Go Back
                    </button>
                    <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => navigate("/")}
                    >
                        <ExternalLink size={16} />
                        Public Website
                    </button>
                </div>
            </div>
        </div>
    );
}

export default AdminNotFoundPage;
