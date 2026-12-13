import { useEffect, useState } from "react";
import { ArrowRight, Award, CalendarCheck, CheckCircle2, Clock, Download, FileCheck2, HeartPulse, PhoneCall, ShieldCheck, Star, Stethoscope, Users } from "lucide-react";
import { scrollToSection } from "../../utils/scroll";
import { downloadPatientListCsv } from "../../utils/patientDownload";
import { apiGet, subscribeHospitalEvents } from "../../api/client";

import homeHeroBg from "../../assets/photos/home-hero-bg.jpg";
import emergencyBay from "../../assets/photos/emergency-bay.jpg";
import diagnosticsLab from "../../assets/photos/diagnostics-lab.jpg";
import healthCheckup from "../../assets/photos/health-checkup.jpg";
import doctorArjun from "../../assets/photos/doctor-arjun.jpg";
import doctorAnjali from "../../assets/photos/doctor-anjali.jpg";
import doctorVikram from "../../assets/photos/doctor-vikram.jpg";
import doctorPriya from "../../assets/photos/doctor-priya.jpg";

function AnimatedCounter({ target, decimals = 0, formatNumber = false, prefix = "", suffix = "", duration = 1500 }) {
    const [value, setValue] = useState(0);

    useEffect(() => {
        let frameId;
        let startTime = null;

        const step = (timestamp) => {
            if (!startTime) startTime = timestamp;
            const elapsed = timestamp - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setValue(target * eased);

            if (progress < 1) {
                frameId = requestAnimationFrame(step);
            } else {
                setValue(target);
            }
        };

        frameId = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frameId);
    }, [target, duration]);

    const display =
        decimals > 0
            ? value.toFixed(decimals)
            : formatNumber
                ? Math.round(value).toLocaleString("en-US")
                : Math.round(value);

    return (
        <>
            {prefix}
            {display}
            {suffix}
        </>
    );
}

function HomePage() {
    const [spot, setSpot] = useState({ x: "65%", y: "40%" });
    const [downloadNotice, setDownloadNotice] = useState("");
    const [liveStats, setLiveStats] = useState({
        patientsDisplayTotal: 50010,
        doctorsCount: 48,
        doctorsOnDuty: 32,
        appointmentsCount: 3,
    });
    const [liveConnected, setLiveConnected] = useState(false);

    useEffect(() => {
        let active = true;
        apiGet("/stats")
            .then((res) => {
                if (active && res?.data) {
                    setLiveStats(res.data);
                }
            })
            .catch(() => {});

        const unsubscribe = subscribeHospitalEvents(
            (event) => {
                if (active && event?.stats) {
                    setLiveStats(event.stats);
                }
            },
            (status) => {
                if (active) setLiveConnected(status === "live");
            }
        );

        return () => {
            active = false;
            unsubscribe();
        };
    }, []);

    const handleDownloadPatients = async () => {
        const source = await downloadPatientListCsv();
        setDownloadNotice(
            source === "backend"
                ? "Live patient list downloaded from backend (medicare-patient-list.csv)!"
                : "Patient list (medicare-patient-list.csv) downloaded!"
        );
        setTimeout(() => setDownloadNotice(""), 3200);
    };

    const impactMetrics = [
        {
            label: "Patients Treated",
            subtext: "Live hospital database count",
            target: liveStats.patientsDisplayTotal || 50000,
            formatNumber: true,
            suffix: "+",
            icon: Users,
            tone: "teal",
            section: "patients"
        },
        {
            label: "Senior Doctors",
            subtext: "Board-certified specialists",
            target: Math.max(liveStats.doctorsCount || 4, 48),
            suffix: "+",
            icon: Stethoscope,
            tone: "blue",
            section: "doctors"
        },
        {
            label: "Emergency & ICU",
            subtext: "Round-the-clock care",
            target: 24,
            suffix: "/7",
            icon: HeartPulse,
            tone: "rose",
            section: "appointments"
        },
        {
            label: "Patient Rating",
            subtext: "Verified patient reviews",
            target: 4.9,
            decimals: 1,
            suffix: " / 5",
            icon: Star,
            tone: "amber",
            section: "history"
        }
    ];

    const pillars = [
        {
            title: "24/7 Emergency & Trauma",
            tag: "Rapid Dispatch",
            subtitle: "Under 3-Minute Ambulance Response",
            description:
                "Dedicated trauma bays, cardiac life-support ambulances, and on-site emergency physicians around the clock.",
            image: emergencyBay,
            actionLabel: "Book Urgent Care",
            target: "appointments"
        },
        {
            title: "Same-Day Digital Lab Reports",
            tag: "NABL Certified",
            subtitle: "Online Pathology & Imaging",
            description:
                "Automated blood panels, MRI, CT scans, and instant online access to your verified digital reports.",
            image: diagnosticsLab,
            actionLabel: "View Lab Portal",
            target: "records"
        },
        {
            title: "Preventive Health Packages",
            tag: "Cashless Ready",
            subtitle: "Transparent Family Wellness",
            description:
                "Comprehensive full-body and cardiac checkups with transparent upfront pricing and cashless insurance support.",
            image: healthCheckup,
            actionLabel: "Explore Packages",
            target: "billing"
        }
    ];

    const handleHeroMouseMove = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setSpot({
            x: `${((e.clientX - rect.left) / rect.width) * 100}%`,
            y: `${((e.clientY - rect.top) / rect.height) * 100}%`
        });
    };

    return (
        <div className="home-overview">
            <div
                className="hero-backdrop"
                onMouseMove={handleHeroMouseMove}
                style={{ "--mx": spot.x, "--my": spot.y }}
            >
                <video
                    className="hero-backdrop-video"
                    autoPlay
                    muted
                    loop
                    playsInline
                    poster={homeHeroBg}
                >
                    <source src="/videos/hospital-hero.mp4" type="video/mp4" />
                </video>
                <div className="hero-backdrop-overlay" />
                <div className="hero-backdrop-spotlight" />

                <div className="container hero-backdrop-content">
                    <div className="hero-grid">
                        <div className="hero-content-only anim-left">
                            <span className="hero-eyebrow-light">
                                <Award size={14} />
                                NABH Accredited Multi-Specialty Hospital
                            </span>

                            <h1>
                                Compassionate Care &amp;{" "}
                                <span className="hero-text-gradient">
                                    Trusted Specialists
                                </span>{" "}
                                for Your Family
                            </h1>

                            <p className="hero-lead-light">
                                Experience modern diagnostics, board-certified doctors, and{" "}
                                <span className="hero-highlight-pill">
                                    same-day online appointments
                                </span>{" "}
                                with transparent pricing and 24/7 emergency readiness.
                            </p>

                            <div className="hero-cta-row">
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={() => scrollToSection("appointments")}
                                >
                                    <CalendarCheck size={17} />
                                    Book an Appointment
                                </button>

                                <button
                                    type="button"
                                    className="btn btn-hero-glass"
                                    onClick={() => scrollToSection("doctors")}
                                >
                                    <Stethoscope size={17} />
                                    Find a Specialist
                                </button>

                                <button
                                    type="button"
                                    className="btn btn-outline"
                                    onClick={handleDownloadPatients}
                                >
                                    <Download size={16} />
                                    Patient List
                                </button>
                            </div>
                        </div>

                        <aside className="hero-right-panel anim-right">
                            <div className="hero-panel-top">
                                <span className="hero-panel-live">
                                    <span className="live-dot" />
                                    {liveConnected ? "Real-Time Backend Live" : "24/7 Live Care Desk"}
                                </span>
                                <span className="hero-panel-badge">OPD Open Today</span>
                            </div>

                            <div className="hero-doctor-strip">
                                <div className="hero-avatar-stack">
                                    <img src={doctorArjun} alt="Dr. Arjun Kumar" />
                                    <img src={doctorAnjali} alt="Dr. Anjali Rao" />
                                    <img src={doctorVikram} alt="Dr. Vikram Singh" />
                                    <img src={doctorPriya} alt="Dr. Priya Sharma" />
                                </div>
                                <div>
                                    <strong>{liveStats.doctorsOnDuty || 3} Specialists On Duty Now</strong>
                                    <span>{liveStats.appointmentsCount || 3} active OPD appointments queued</span>
                                </div>
                            </div>

                            <div className="hero-quick-list">
                                <button
                                    type="button"
                                    className="hero-quick-item"
                                    onClick={() => scrollToSection("appointments")}
                                >
                                    <div className="hero-quick-icon">
                                        <Clock size={16} />
                                    </div>
                                    <div className="hero-quick-text">
                                        <strong>Same-Day OPD Slots</strong>
                                        <span>Instant digital token in 30 sec</span>
                                    </div>
                                    <ArrowRight size={15} />
                                </button>

                                <button
                                    type="button"
                                    className="hero-quick-item"
                                    onClick={() => scrollToSection("records")}
                                >
                                    <div className="hero-quick-icon">
                                        <FileCheck2 size={16} />
                                    </div>
                                    <div className="hero-quick-text">
                                        <strong>Express Digital Lab Reports</strong>
                                        <span>Verified pathology &amp; scans online</span>
                                    </div>
                                    <ArrowRight size={15} />
                                </button>
                            </div>

                            <div className="hero-panel-footer">
                                <span className="hero-helpline">
                                    <PhoneCall size={14} />
                                    24/7 Emergency: <strong>108</strong>
                                </span>
                                <button
                                    type="button"
                                    className="hero-panel-link"
                                    onClick={() => scrollToSection("availability")}
                                >
                                    View Schedules <ArrowRight size={13} />
                                </button>
                            </div>
                        </aside>
                    </div>
                </div>
            </div>

            {/* DEDICATED ANIMATED IMPACT COUNTER BLOCK BELOW HOME HERO */}
            <div className="container impact-counters-wrap">
                <div className="impact-counters-grid">
                    {impactMetrics.map((metric, idx) => {
                        const Icon = metric.icon;
                        return (
                            <button
                                type="button"
                                key={metric.label}
                                className={`impact-counter-card ${idx % 2 === 0 ? "anim-left" : "anim-right"}`}
                                onClick={() => scrollToSection(metric.section)}
                            >
                                <div className={`impact-icon ${metric.tone}`}>
                                    <Icon size={22} />
                                </div>
                                <div className="impact-copy">
                                    <strong className="impact-number text-gradient">
                                        <AnimatedCounter
                                            target={metric.target}
                                            decimals={metric.decimals || 0}
                                            formatNumber={Boolean(metric.formatNumber)}
                                            suffix={metric.suffix}
                                        />
                                    </strong>
                                    <span className="impact-label">{metric.label}</span>
                                    <small className="impact-sub">{metric.subtext}</small>
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="container pillars-wrap">
                <div className="cards-grid-3">
                    {pillars.map((item, idx) => (
                        <article
                            key={item.title}
                            className={`media-card ${idx === 0 ? "anim-left" : idx === 2 ? "anim-right" : "anim-up"}`}
                        >
                            <div className="media-card-image">
                                <img src={item.image} alt={item.title} />
                                <span className="media-card-tag">{item.tag}</span>
                            </div>

                            <div className="media-card-body">
                                <h3>{item.title}</h3>
                                <p className="media-card-subtitle">{item.subtitle}</p>
                                <p className="media-card-text">{item.description}</p>

                                <div className="media-card-footer">
                                    <span className="text-highlight">
                                        <ShieldCheck size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />
                                        Verified Care
                                    </span>
                                    <button
                                        type="button"
                                        className="btn btn-outline btn-sm"
                                        onClick={() => scrollToSection(item.target)}
                                    >
                                        {item.actionLabel}
                                        <ArrowRight size={14} />
                                    </button>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            </div>

            {downloadNotice && (
                <div className="download-toast" role="status">
                    <CheckCircle2 size={17} />
                    <span>{downloadNotice}</span>
                </div>
            )}
        </div>
    );
}

export default HomePage;
