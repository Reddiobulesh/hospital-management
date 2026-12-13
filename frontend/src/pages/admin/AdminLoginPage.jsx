import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, ShieldCheck, UserCheck } from "lucide-react";
import { adminLogin, getAdminToken } from "../../api/client";
import hospitalLogo from "../../assets/hospital-logo.jpg";

function AdminLoginPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const redirectTo = location.state?.from || "/admin";

    const [identifier, setIdentifier] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    if (getAdminToken()) {
        return <Navigate to={redirectTo} replace />;
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            await adminLogin(identifier, password);
            navigate(redirectTo, { replace: true });
        } catch (err) {
            setError(err.message || "Unable to sign in. Please verify credentials.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="admin-login-screen">
            <div className="admin-login-card">
                <div className="admin-login-brand">
                    <div className="brand-logo-frame">
                        <img
                            src={hospitalLogo}
                            alt="MediCare Hospital Logo"
                            className="brand-logo-img"
                        />
                    </div>
                    <div>
                        <span className="section-eyebrow" style={{ marginBottom: 4 }}>
                            <ShieldCheck size={13} />
                            Hospital Command Portal
                        </span>
                        <h1>MediCare Admin Login</h1>
                    </div>
                </div>

                <p className="admin-login-subtitle">
                    Sign in with your administrator credentials to manage patients, doctors, appointments, clinical records, billing, payments, and live website activity.
                </p>

                {error && (
                    <div className="admin-login-error" role="alert">
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="admin-login-form">
                    <div className="field-group">
                        <label htmlFor="admin-identifier">Username or Email</label>
                        <div className="input-with-icon">
                            <UserCheck size={16} />
                            <input
                                id="admin-identifier"
                                type="text"
                                autoComplete="username"
                                value={identifier}
                                onChange={(e) => setIdentifier(e.target.value)}
                                placeholder="Enter admin username or email"
                                required
                            />
                        </div>
                    </div>

                    <div className="field-group">
                        <label htmlFor="admin-password">Password</label>
                        <div className="input-with-icon">
                            <Lock size={16} />
                            <input
                                id="admin-password"
                                type={showPassword ? "text" : "password"}
                                autoComplete="current-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter admin password"
                                required
                            />
                            <button
                                type="button"
                                className="password-eye-btn"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label="Toggle password visibility"
                            >
                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary"
                        style={{ width: "100%", marginTop: 6 }}
                        disabled={loading}
                    >
                        <KeyRound size={16} />
                        {loading ? "Authenticating..." : "Sign In to Admin Dashboard"}
                    </button>
                </form>

                <div className="admin-login-footer">
                    <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => navigate("/")}
                    >
                        <ArrowLeft size={14} />
                        Back to Customer Website
                    </button>
                </div>
            </div>
        </div>
    );
}

export default AdminLoginPage;
