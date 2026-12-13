import { apiPost } from "../api/client";

let razorpayLoadPromise = null;

export function loadRazorpaySdk() {
    if (typeof window !== "undefined" && window.Razorpay) {
        return Promise.resolve(true);
    }
    if (razorpayLoadPromise) {
        return razorpayLoadPromise;
    }

    razorpayLoadPromise = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        script.onload = () => resolve(true);
        script.onerror = () => {
            razorpayLoadPromise = null;
            reject(new Error("Could not load Razorpay Checkout SDK. Check your internet connection."));
        };
        document.body.appendChild(script);
    });

    return razorpayLoadPromise;
}

export async function openRazorpayCheckout({
    order,
    description = "MediCare Hospital Payment",
    prefill = {}
}) {
    await loadRazorpaySdk();

    return new Promise((resolve, reject) => {
        const options = {
            key: order.keyId,
            amount: order.amountPaise,
            currency: order.currency || "INR",
            name: "MediCare Hospital System",
            description,
            order_id: order.orderId,
            remember_customer: false,
            prefill: {
                name: prefill.name || "",
                email: prefill.email || ""
            },
            theme: {
                color: "#0d9488"
            },
            modal: {
                ondismiss: () => {
                    reject(new Error("Razorpay payment window closed before completion."));
                }
            },
            handler: async (response) => {
                try {
                    const verified = await apiPost("/payments/razorpay/verify", {
                        razorpay_order_id: response.razorpay_order_id,
                        razorpay_payment_id: response.razorpay_payment_id,
                        razorpay_signature: response.razorpay_signature
                    });
                    resolve(verified);
                } catch (err) {
                    reject(err);
                }
            }
        };

        const rzp = new window.Razorpay(options);
        rzp.on("payment.failed", (failure) => {
            reject(
                new Error(
                    failure?.error?.description || "Razorpay payment failed. Please retry."
                )
            );
        });
        rzp.open();
    });
}
