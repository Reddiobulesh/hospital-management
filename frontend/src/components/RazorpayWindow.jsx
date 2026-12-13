import { useState } from "react";
import { Building2, CheckCircle2, CreditCard, ExternalLink, Lock, ShieldCheck, Smartphone, X } from "lucide-react";
import { apiPost } from "../api/client";
import { openRazorpayCheckout } from "../utils/razorpay";

const paymentMethods = [
    { id: "UPI (success@razorpay)", label: "UPI / QR (Test ID: success@razorpay)", icon: Smartphone },
    { id: "Card (Visa Test 4111)", label: "Card (Visa Test •••• 1111)", icon: CreditCard },
    { id: "NetBanking (Test SBI)", label: "NetBanking (SBI / HDFC Test)", icon: Building2 }
];

function RazorpayWindow({
    order,
    description = "MediCare Hospital Checkout",
    onSuccess,
    onClose
}) {
    const [method, setMethod] = useState(paymentMethods[0].id);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState("");

    if (!order) return null;

    const handlePayNow = async () => {
        setError("");
        setProcessing(true);
        try {
            const verifiedRes = await apiPost("/payments/razorpay/verify", {
                orderId: order.orderId,
                method,
                sandboxTestConfirm: true
            });
            onSuccess?.(verifiedRes);
        } catch (err) {
            setError(err.message || "Payment verification failed.");
        } finally {
            setProcessing(false);
        }
    };

    const handleOfficialHostedPopup = async () => {
        setError("");
        setProcessing(true);
        try {
            const verifiedRes = await openRazorpayCheckout({
                order,
                description,
                prefill: {
                    name: order.paymentRecord?.patient || "",
                    email: order.paymentRecord?.patientEmail || ""
                }
            });
            onSuccess?.(verifiedRes);
        } catch (err) {
            setError(err.message || "Razorpay hosted popup could not complete.");
        } finally {
            setProcessing(false);
        }
    };

    return (
        <div className="rzp-overlay" role="dialog" aria-modal="true" aria-label="Razorpay Test Checkout">
            <div className="rzp-modal">
                <div className="rzp-header">
                    <div>
                        <span className="rzp-test-badge">RAZORPAY TEST MODE • ₹0 DEDUCTED</span>
                        <h3>MediCare Hospital Payment</h3>
                        <p>{description}</p>
                    </div>
                    <button
                        type="button"
                        className="rzp-close-btn"
                        onClick={onClose}
                        aria-label="Close payment window"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="rzp-amount-bar">
                    <div>
                        <span>Amount Payable (Test Mode)</span>
                        <strong>₹{Number(order.amount || 0).toLocaleString("en-IN")}</strong>
                    </div>
                    <span className="rzp-order-id">{order.orderId}</span>
                </div>

                <div className="rzp-body">
                    <div className="rzp-meta-box">
                        <span><strong>Gateway Key:</strong> {order.keyId}</span>
                        <span><strong>Environment:</strong> Test Sandbox (Zero Real Money Cut)</span>
                    </div>

                    <label className="rzp-label">Choose Payment Method</label>
                    <div className="rzp-methods">
                        {paymentMethods.map((item) => {
                            const Icon = item.icon;
                            const active = method === item.id;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    className={active ? "rzp-method-btn active" : "rzp-method-btn"}
                                    onClick={() => setMethod(item.id)}
                                >
                                    <Icon size={17} />
                                    <span>{item.label}</span>
                                    {active && <CheckCircle2 size={16} color="#0d9488" />}
                                </button>
                            );
                        })}
                    </div>

                    {error && (
                        <div className="admin-login-error" style={{ marginTop: 12, marginBottom: 0 }}>
                            {error}
                        </div>
                    )}

                    <button
                        type="button"
                        className="btn btn-primary"
                        style={{ width: "100%", marginTop: 18 }}
                        onClick={handlePayNow}
                        disabled={processing}
                    >
                        <Lock size={15} />
                        {processing
                            ? "Verifying Razorpay Payment..."
                            : `Pay ₹${order.amount} Now (Test Mode)`}
                    </button>

                    {order.checkoutMode === "official-sdk" && (
                        <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ width: "100%", marginTop: 8 }}
                            onClick={handleOfficialHostedPopup}
                            disabled={processing}
                        >
                            <ExternalLink size={14} />
                            Open External Razorpay Hosted Popup ({order.keyId})
                        </button>
                    )}

                    <div className="rzp-secure-foot">
                        <ShieldCheck size={14} color="#0d9488" />
                        <span>Secured by Razorpay Test API • Stored in MongoDB &amp; Admin Portal</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default RazorpayWindow;
