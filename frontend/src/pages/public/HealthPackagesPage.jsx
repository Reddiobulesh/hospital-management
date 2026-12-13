import { useState } from "react";
import { ArrowRight, Check, CheckCircle2, CreditCard, IndianRupee, ShieldCheck } from "lucide-react";
import { scrollToSection } from "../../utils/scroll";
import { apiPost } from "../../api/client";
import RazorpayWindow from "../../components/RazorpayWindow";

import healthCheckup from "../../assets/photos/health-checkup.jpg";
import cardiologyCare from "../../assets/photos/cardiology-care.jpg";
import diagnosticsLab from "../../assets/photos/diagnostics-lab.jpg";

const packages = [
    {
        id: "heart",
        title: "Executive Cardiac Checkup",
        tag: "Most Popular",
        subtitle: "28 Heart & Metabolic Tests",
        description:
            "Includes ECG, 2D Echo, Lipid Profile, Fasting Sugar, and Senior Cardiologist consultation.",
        price: 2499,
        image: cardiologyCare
    },
    {
        id: "wellness",
        title: "Comprehensive Full Body Care",
        tag: "Best Value",
        subtitle: "65+ Complete Health Markers",
        description:
            "Complete Blood Count, Liver, Kidney, Thyroid, Vitamin D/B12, Chest X-Ray & Physician review.",
        price: 3999,
        image: healthCheckup
    },
    {
        id: "senior",
        title: "Senior Citizen Wellness Plan",
        tag: "Priority Care",
        subtitle: "42 Preventive Screenings",
        description:
            "Tailored bone density, cardiac screening, diabetes monitoring, and home sample collection.",
        price: 2999,
        image: diagnosticsLab
    }
];

const estimatorServices = [
    { id: "opd", label: "Specialist OPD Consultation", cost: 800 },
    { id: "blood", label: "Complete Blood Panel", cost: 950 },
    { id: "ecg", label: "ECG & 2D Echo Screening", cost: 1600 },
    { id: "xray", label: "Digital X-Ray / Ultrasound", cost: 1200 },
    { id: "follow", label: "Nutrition & Follow-Up Plan", cost: 500 },

];

function HealthPackagesPage({ onSelectDepartment }) {
    const [selectedIds, setSelectedIds] = useState(["opd", "blood"]);
    const [guestName, setGuestName] = useState("");
    const [guestEmail, setGuestEmail] = useState("");
    const [guestPhone, setGuestPhone] = useState("");
    const [selectedPackageLabel, setSelectedPackageLabel] = useState("");
    const [customPackagePrice, setCustomPackagePrice] = useState(0);
    const [sandboxOrder, setSandboxOrder] = useState(null);
    const [requestState, setRequestState] = useState({ loading: false, saved: "", error: "" });

    const toggleService = (id) => {
        setSelectedPackageLabel("");
        setCustomPackagePrice(0);
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const estimatedTotal =
        customPackagePrice > 0
            ? customPackagePrice
            : estimatorServices
                .filter((s) => selectedIds.includes(s.id))
                .reduce((sum, s) => sum + s.cost, 0);

    const handleBookPackage = (pkg) => {
        setSelectedPackageLabel(pkg.title);
        setCustomPackagePrice(pkg.price);
        setRequestState({
            loading: false,
            saved: `Selected "${pkg.title}" (₹${pkg.price.toLocaleString("en-IN")}). Enter your details below to pay via Razorpay or schedule.`,
            error: ""
        });
        if (onSelectDepartment) {
            onSelectDepartment("Precision Diagnostics & Lab");
        }
        const el = document.getElementById("billing-estimator-card");
        if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
            scrollToSection("appointments");
        }
    };

    const handlePayEstimateRazorpay = async () => {
        setRequestState({ loading: true, saved: "", error: "" });
        if (!guestName.trim() || !/^[0-9]{10}$/.test(guestPhone.trim())) {
            setRequestState({
                loading: false,
                saved: "",
                error: "Please enter your Full Name and 10-digit Mobile Number first."
            });
            return;
        }
        try {
            const labels =
                selectedPackageLabel ||
                estimatorServices
                    .filter((s) => selectedIds.includes(s.id))
                    .map((s) => s.label)
                    .join(", ");

            const orderRes = await apiPost("/payments/razorpay/create-order", {
                patient: guestName.trim(),
                patientEmail: guestEmail.trim(),
                phone: guestPhone.trim(),
                department: labels || "Health Checkup",
                amount: estimatedTotal
            });

            if (!orderRes?.data) {
                throw new Error("Could not create Razorpay order.");
            }

            setRequestState({ loading: false, saved: "", error: "" });
            setSandboxOrder(orderRes.data);
        } catch (err) {
            setRequestState({
                loading: false,
                saved: "",
                error: err.message || "Could not launch Razorpay Checkout."
            });
        }
    };

    const handleRequestEstimate = async (e) => {
        e.preventDefault();
        setRequestState({ loading: true, saved: "", error: "" });
        if (!guestName.trim() || !/^[0-9]{10}$/.test(guestPhone.trim())) {
            setRequestState({
                loading: false,
                saved: "",
                error: "Please enter your Full Name and 10-digit Mobile Number first."
            });
            return;
        }
        try {
            const labels =
                selectedPackageLabel ||
                estimatorServices
                    .filter((s) => selectedIds.includes(s.id))
                    .map((s) => s.label)
                    .join(", ");
            const res = await apiPost("/billing/estimate", {
                patient: guestName.trim(),
                phone: guestPhone.trim(),
                packageTitle: labels || "Custom Estimate",
                total: estimatedTotal
            });
            setRequestState({
                loading: false,
                saved: `Saved Pending Request (${res?.data?.invoice || "Pending"}) to MongoDB & Admin Billing!`,
                error: ""
            });
            setGuestName("");
            setGuestEmail("");
            setGuestPhone("");
        } catch (err) {
            setRequestState({
                loading: false,
                saved: "",
                error: err.message || "Could not submit estimate request."
            });
        }
    };

    return (
        <div className="container">
            <div className="section-header">
                <div className="anim-left">
                    <span className="section-eyebrow">
                        <ShieldCheck size={13} />
                        Transparent Care Pricing
                    </span>
                    <h2>
                        Health Checkup{" "}
                        <span className="text-gradient">Packages &amp; Estimator</span>
                    </h2>
                    <p>
                        Upfront pricing with zero hidden fees and{" "}
                        <span className="text-highlight">cashless insurance support</span>{" "}
                        across 40+ partners.
                    </p>
                </div>
            </div>

            <div className="cards-grid-3">
                {packages.map((pkg, idx) => (
                    <article
                        key={pkg.id}
                        className={`media-card ${idx === 0 ? "anim-left" : idx === 2 ? "anim-right" : "anim-up"}`}
                    >
                        <div className="media-card-image">
                            <img src={pkg.image} alt={pkg.title} />
                            <span className="media-card-tag">{pkg.tag}</span>
                        </div>

                        <div className="media-card-body">
                            <h3>{pkg.title}</h3>
                            <p className="media-card-subtitle">{pkg.subtitle}</p>
                            <p className="media-card-text">{pkg.description}</p>

                            <div className="media-card-footer">
                                <div className="price-tag">
                                    <IndianRupee size={15} style={{ verticalAlign: "middle" }} />
                                    {pkg.price.toLocaleString("en-IN")}
                                </div>

                                <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() => handleBookPackage(pkg)}
                                >
                                    Book Package
                                    <ArrowRight size={14} />
                                </button>
                            </div>
                        </div>
                    </article>
                ))}
            </div>

            <div className="estimator-box anim-up" id="billing-estimator-card">
                <div>
                    <h3>{selectedPackageLabel ? `Selected: ${selectedPackageLabel}` : "Instant Visit Cost Estimator"}</h3>
                    <p>
                        Select the consultations or tests you need, or choose a package above, and pay directly via Razorpay Test Checkout.
                    </p>
                    <div className="estimator-checks">
                        {estimatorServices.map((service) => {
                            const active = customPackagePrice === 0 && selectedIds.includes(service.id);
                            return (
                                <button
                                    key={service.id}
                                    type="button"
                                    className={
                                        active
                                            ? "estimator-toggle selected"
                                            : "estimator-toggle"
                                    }
                                    onClick={() => toggleService(service.id)}
                                >
                                    {active && <Check size={14} />}
                                    <span>
                                        {service.label} (₹{service.cost})
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                <form className="estimator-total-card" onSubmit={handleRequestEstimate}>
                    <span>{selectedPackageLabel ? `${selectedPackageLabel} Price` : "Estimated Transparent Total"}</span>
                    <strong>₹{estimatedTotal.toLocaleString("en-IN")}</strong>
                    <input
                        type="text"
                        placeholder="Your Full Name *"
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        style={{ marginBottom: 8 }}
                    />
                    <input
                        type="email"
                        placeholder="Email (for receipt)"
                        value={guestEmail}
                        onChange={(e) => setGuestEmail(e.target.value)}
                        style={{ marginBottom: 8 }}
                    />
                    <input
                        type="tel"
                        placeholder="10-digit Mobile Number *"
                        maxLength={10}
                        value={guestPhone}
                        onChange={(e) => setGuestPhone(e.target.value)}
                        style={{ marginBottom: 10 }}
                    />
                    {requestState.error && (
                        <div className="estimator-alert err">
                            {requestState.error}
                        </div>
                    )}
                    {requestState.saved && (
                        <div className="estimator-alert ok">
                            <CheckCircle2 size={14} style={{ flexShrink: 0 }} />
                            <span>{requestState.saved}</span>
                        </div>
                    )}
                    <div style={{ display: "grid", gap: 8 }}>
                        <button
                            type="button"
                            className="btn btn-primary"
                            style={{ width: "100%" }}
                            onClick={handlePayEstimateRazorpay}
                            disabled={requestState.loading || estimatedTotal <= 0}
                        >
                            <CreditCard size={15} />
                            {requestState.loading ? "Opening Razorpay..." : "Pay Now with Razorpay"}
                        </button>
                        <button
                            type="submit"
                            className="btn btn-outline"
                            style={{ width: "100%" }}
                            disabled={requestState.loading || estimatedTotal <= 0}
                        >
                            Save Pending Estimate Request
                        </button>
                    </div>
                </form>
            </div>

            {sandboxOrder && (
                <RazorpayWindow
                    order={sandboxOrder}
                    description={selectedPackageLabel || "MediCare Health Checkup Estimate"}
                    onClose={() => setSandboxOrder(null)}
                    onSuccess={(verifiedRes) => {
                        setSandboxOrder(null);
                        setGuestName("");
                        setGuestEmail("");
                        setGuestPhone("");
                        setSelectedPackageLabel("");
                        setCustomPackagePrice(0);
                        setRequestState({
                            loading: false,
                            saved: `Razorpay Payment Verified (${verifiedRes?.payment?.paymentId}) • Invoice ${verifiedRes?.bill?.invoice} stored in MongoDB!`,
                            error: ""
                        });
                    }}
                />
            )}
        </div>
    );
}

export default HealthPackagesPage;
