import { useState } from "react";
import { ChevronDown, ChevronUp, HeartHandshake, Star } from "lucide-react";

const testimonials = [
    {
        name: "Ananya Verma",
        role: "Cardiac Recovery Patient",
        quote:
            "From online booking to post-procedure care, the cardiologists and nursing team explained every step clearly and treated our family with warmth."
    },
    {
        name: "Rohan Deshmukh",
        role: "Orthopedic Rehabilitation",
        quote:
            "Zero waiting room delays, crystal-clear cost estimates, and seamless physiotherapy follow-ups got me walking comfortably within weeks."
    },
    {
        name: "Meenakshi Iyer",
        role: "Preventive Health Member",
        quote:
            "Having all lab reports online the same afternoon and friendly doctors across specialties makes MediCare our trusted family hospital."
    }
];

const faqs = [
    {
        question: "How quickly can I book a same-day doctor appointment?",
        answer:
            "You can book an instant OPD slot online in under 30 seconds using our Book Visit section above, or call our 24/7 helpline at +91 1800-425-9000."
    },
    {
        question: "Do you accept cashless health insurance?",
        answer:
            "Yes. MediCare partners with 40+ major health insurance providers for cashless admissions, planned surgeries, and preventive health checkups."
    },
    {
        question: "When are Emergency & Trauma services open?",
        answer:
            "Our Emergency, Trauma, Cardiac ICU, and Ambulance Dispatch desk operates 24 hours a day, 365 days a year, including holidays."
    },
    {
        question: "How do I access my diagnostic and blood test reports?",
        answer:
            "Enter your Patient ID in the Lab Reports section above or receive your verified digital PDF directly after clinical review."
    }
];

function FaqPage() {
    const [openFaq, setOpenFaq] = useState(0);

    return (
        <div className="container">
            <div className="section-header">
                <div className="anim-left">
                    <span className="section-eyebrow">
                        <HeartHandshake size={13} />
                        Patient Stories &amp; Help
                    </span>
                    <h2>
                        Trusted by{" "}
                        <span className="text-gradient">50,000+ Happy Families</span>
                    </h2>
                    <p>
                        Read real recovery experiences and find quick answers to{" "}
                        <span className="text-highlight">common patient questions</span>.
                    </p>
                </div>
            </div>

            <div className="cards-grid-3" style={{ marginBottom: 36 }}>
                {testimonials.map((item, idx) => (
                    <article
                        key={item.name}
                        className={`testimonial-card ${
                            idx === 0 ? "anim-left" : idx === 2 ? "anim-right" : "anim-up"
                        }`}
                    >
                        <div className="stars-row" aria-label="5 out of 5 stars">
                            <Star size={15} fill="#f59e0b" color="#f59e0b" />
                            <Star size={15} fill="#f59e0b" color="#f59e0b" />
                            <Star size={15} fill="#f59e0b" color="#f59e0b" />
                            <Star size={15} fill="#f59e0b" color="#f59e0b" />
                            <Star size={15} fill="#f59e0b" color="#f59e0b" />
                        </div>
                        <p>&ldquo;{item.quote}&rdquo;</p>
                        <div className="author-row">
                            <div className="author-avatar">{item.name.charAt(0)}</div>
                            <div>
                                <strong>{item.name}</strong>
                                <span>{item.role}</span>
                            </div>
                        </div>
                    </article>
                ))}
            </div>

            <div className="faq-list anim-up">
                {faqs.map((faq, idx) => {
                    const isOpen = openFaq === idx;
                    return (
                        <div key={faq.question} className="faq-item">
                            <button
                                type="button"
                                className="faq-trigger"
                                onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                            >
                                <span>{faq.question}</span>
                                {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                            </button>
                            {isOpen && <div className="faq-answer">{faq.answer}</div>}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default FaqPage;
