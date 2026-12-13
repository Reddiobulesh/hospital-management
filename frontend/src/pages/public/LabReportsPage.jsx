import { useCallback, useEffect, useState } from "react";
import { Building2, Download, FileCheck2, IndianRupee, Printer, Search } from "lucide-react";
import { apiGet, subscribeHospitalEvents } from "../../api/client";
import { downloadFullHospitalReport, printFullHospitalReport } from "../../utils/reportDownload";

import diagnosticsLab from "../../assets/photos/diagnostics-lab.jpg";

const sampleReports = [
    {
        patientId: "PAT001",
        patient: "Rahul Sharma",
        hospitalName: "MediCare Hospital & Research Center",
        doctor: "Dr. Arjun Kumar",
        department: "Cardiology",
        testName: "2D Echo & Lipid Profile",
        healthProblem: "Cardiac Arrhythmia & Hypertension",
        diagnosis: "Mild Hypertension",
        medicine: "Amlodipine 5mg",
        amount: 2500,
        paidAmount: 2500,
        paymentStatus: "Paid",
        date: "2026-12-01",
        status: "Verified & Ready",
        notes: "Normal sinus rhythm. Recommended routine annual follow-up."
    },
    {
        patientId: "PAT002",
        patient: "Priya Reddy",
        hospitalName: "MediCare Hospital & Research Center",
        doctor: "Dr. Anjali Rao",
        department: "Neurology",
        testName: "MRI Brain Screening",
        healthProblem: "Chronic Migraine & Vertigo",
        diagnosis: "Migraine",
        medicine: "Sumatriptan PRN",
        amount: 2050,
        paidAmount: 1050,
        paymentStatus: "Partial",
        date: "2026-11-30",
        status: "Verified & Ready",
        notes: "Clear scan with no acute abnormalities. Continue hydration & rest."
    }
];

function LabReportsPage() {
    const [quickIds, setQuickIds] = useState(["PAT001", "PAT002"]);
    const [lookupId, setLookupId] = useState("PAT001");
    const [activePatientId, setActivePatientId] = useState("PAT001");
    const [activeReport, setActiveReport] = useState(sampleReports[0]);
    const [notFound, setNotFound] = useState(false);
    const [downloading, setDownloading] = useState(false);

    const findReport = useCallback(async (id) => {
        const cleanId = String(id || "").trim();
        if (!cleanId) return;
        setActivePatientId(cleanId);
        try {
            const res = await apiGet(`/records/patient/${encodeURIComponent(cleanId)}`);
            if (res?.data) {
                setActiveReport(res.data);
                setNotFound(false);
                return;
            }
        } catch {
            // Fall back to sample list if offline or missing
        }

        const localMatch = sampleReports.find(
            (r) => String(r.patientId).toLowerCase() === cleanId.toLowerCase()
        );
        if (localMatch) {
            setActiveReport(localMatch);
            setNotFound(false);
        } else {
            setActiveReport(null);
            setNotFound(true);
        }
    }, []);

    useEffect(() => {
        let active = true;
        const targetId = String(activePatientId || "").trim();
        if (!targetId) return () => { active = false; };

        const syncLive = () => {
            apiGet("/records/patient/" + encodeURIComponent(targetId))
                .then((res) => {
                    if (!active) return;
                    if (res?.data) {
                        setActiveReport(res.data);
                        setNotFound(false);
                    }
                })
                .catch(() => {});

            apiGet("/records/public-ids")
                .then((res) => {
                    if (active && Array.isArray(res?.data) && res.data.length > 0) {
                        setQuickIds(res.data.slice(0, 5));
                    }
                })
                .catch(() => {});
        };

        syncLive();
        const unsubscribe = subscribeHospitalEvents((event) => {
            if (
                !event?.resource ||
                event.resource === "records" ||
                event.resource === "bills" ||
                event.resource === "patients"
            ) {
                syncLive();
            }
        });
        return () => {
            active = false;
            unsubscribe();
        };
    }, [activePatientId]);

    const handleLookup = (e) => {
        e.preventDefault();
        findReport(lookupId);
    };

    const handleQuickPick = (id) => {
        setLookupId(id);
        findReport(id);
    };

    const handleDownloadReport = async () => {
        if (!activeReport?.patientId) return;
        setDownloading(true);
        try {
            await downloadFullHospitalReport(activeReport.patientId);
        } finally {
            setDownloading(false);
        }
    };

    const handlePrintReport = () => {
        if (!activeReport?.patientId) return;
        printFullHospitalReport(activeReport.patientId);
    };

    return (
        <div className="container">
            <div className="section-header">
                <div className="anim-left">
                    <span className="section-eyebrow">
                        <FileCheck2 size={13} />
                        Real-Time Digital Patient Portal
                    </span>
                    <h2>
                        Access Your <span className="text-gradient">Lab Reports Online</span>
                    </h2>
                    <p>
                        Enter your Patient ID to preview verified reports with hospital summary, problems, billing amount, and{" "}
                        <span className="text-highlight">instant download</span> anytime.
                    </p>
                </div>
            </div>

            <div className="split-panel">
                <div className="media-card anim-left">
                    <div className="media-card-image">
                        <img
                            src={diagnosticsLab}
                            alt="MediCare Digital Diagnostics & Lab Reports"
                        />
                        <span className="media-card-tag status-on">Real-Time Report Sync</span>
                    </div>

                    <div className="media-card-body">
                        <h3>Instant Digital Health Vault</h3>
                        <p className="media-card-subtitle">
                            Live MongoDB pathology, diagnosis &amp; billing reports
                        </p>
                        <p className="media-card-text">
                            Every report generated by the Hospital Admin appears immediately below with your Hospital Name, Health Problems, Prescribed Medicines, and Total Billing Amount ready for download.
                        </p>
                        <div className="filter-pills">
                            {(quickIds.length > 0 ? quickIds : ["PAT001", "PAT002"]).map((id) => (
                                <button
                                    key={id}
                                    type="button"
                                    className={
                                        lookupId.toUpperCase() === id.toUpperCase()
                                            ? "filter-pill active"
                                            : "filter-pill"
                                    }
                                    onClick={() => handleQuickPick(id)}
                                >
                                    ID: {id}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="surface-card anim-right">
                    <h3 style={{ fontSize: 20, marginBottom: 6 }}>
                        Live Hospital Report Status &amp; Download
                    </h3>
                    <p style={{ fontSize: 13, color: "#64748b", marginBottom: 16 }}>
                        Enter any Patient ID (e.g. <strong>PAT001</strong>, <strong>PAT002</strong>, or newly generated ID) to view and download the full report in real time.
                    </p>

                    <form className="lookup-bar" onSubmit={handleLookup}>
                        <input
                            type="text"
                            value={lookupId}
                            onChange={(e) => setLookupId(e.target.value)}
                            placeholder="Enter Patient ID (e.g. PAT001)"
                        />
                        <button type="submit" className="btn btn-primary btn-sm">
                            <Search size={15} />
                            Check Report
                        </button>
                    </form>

                    {notFound && (
                        <p style={{ color: "#b91c1c", fontSize: 13, marginTop: 10 }}>
                            No report found for that Patient ID yet. Ask Hospital Admin to generate the report or try PAT001 / PAT002.
                        </p>
                    )}

                    {activeReport && (
                        <div className="report-summary-card">
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
                                <div>
                                    <div style={{ fontSize: 12, fontWeight: 700, color: "#0f766e", display: "flex", alignItems: "center", gap: 5, marginBottom: 3 }}>
                                        <Building2 size={13} />
                                        {activeReport.hospitalName || "MediCare Hospital & Research Center"}
                                    </div>
                                    <strong style={{ fontSize: 16.5, color: "#0f2942" }}>
                                        {activeReport.testName || activeReport.diagnosis}
                                    </strong>
                                </div>
                                <span className="hero-badge-pill">
                                    <span className="live-dot" />
                                    {activeReport.status}
                                </span>
                            </div>

                            <div className="report-grid">
                                <div className="report-field">
                                    <span>Patient Name</span>
                                    <strong>{activeReport.patient || activeReport.patientName} ({activeReport.patientId})</strong>
                                </div>
                                <div className="report-field">
                                    <span>Health Problem / Diagnosis</span>
                                    <strong>{activeReport.healthProblem || activeReport.diagnosis}</strong>
                                </div>
                                <div className="report-field">
                                    <span>Consulting Doctor</span>
                                    <strong>{activeReport.doctor}</strong>
                                </div>
                                <div className="report-field">
                                    <span>Medicine Prescribed</span>
                                    <strong>{activeReport.medicine || "As prescribed"}</strong>
                                </div>
                                <div className="report-field">
                                    <span>Report Date</span>
                                    <strong>{activeReport.date}</strong>
                                </div>
                                <div className="report-field">
                                    <span>Total Billing Amount</span>
                                    <strong style={{ color: "#0f766e" }}>
                                        <IndianRupee size={13} style={{ verticalAlign: "middle" }} />
                                        {Number(activeReport.amount || 0).toLocaleString("en-IN")} ({activeReport.paymentStatus || "Verified"})
                                    </strong>
                                </div>
                            </div>

                            <p style={{ fontSize: 13, color: "#334155", marginTop: 14 }}>
                                <strong>Clinical Note:</strong> {activeReport.notes || activeReport.summary}
                            </p>

                            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 }}>
                                <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={handleDownloadReport}
                                    disabled={downloading}
                                >
                                    <Download size={15} />
                                    {downloading ? "Preparing Report..." : "Download Full Report"}
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    onClick={handlePrintReport}
                                >
                                    <Printer size={15} />
                                    Print / Save PDF
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default LabReportsPage;
