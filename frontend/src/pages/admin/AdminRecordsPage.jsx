import { useEffect, useState } from "react";
import {
    Activity,
    Building2,
    ClipboardList,
    Download,
    Eye,
    FilePlus2,
    FileText,
    IndianRupee,
    Pencil,
    Printer,
    Search,
    Trash2,
    X
} from "lucide-react";
import ModuleShell from "../../components/ModuleShell";
import DetailModal from "../../components/DetailModal";
import { apiDelete, apiGet, apiPost, apiPut } from "../../api/client";
import { useRealtimeResource } from "../../hooks/useRealtimeResource";
import { downloadFullHospitalReport, printFullHospitalReport } from "../../utils/reportDownload";

const initialRecords = [
    {
        id: 1,
        patientId: "PAT001",
        patient: "Rahul Sharma",
        hospitalName: "MediCare Hospital & Research Center",
        age: 34,
        bloodGroup: "B+",
        diagnosis: "Mild Hypertension",
        healthProblem: "Cardiac Arrhythmia & Hypertension",
        symptoms: "Elevated blood pressure, fatigue",
        medicine: "Amlodipine 5mg",
        doctor: "Dr. Arjun Kumar",
        date: "2026-12-01",
        amount: 2500,
        notes: "Monitor BP daily and reduce sodium intake."
    }
];

const emptyForm = {
    patientId: "",
    patient: "",
    hospitalName: "MediCare Hospital & Research Center",
    age: "",
    bloodGroup: "O+",
    department: "Cardiology",
    testName: "",
    healthProblem: "",
    diagnosis: "",
    symptoms: "",
    medicine: "",
    doctor: "Dr. Arjun Kumar",
    date: "2026-12-02",
    amount: "1500",
    paid: "1500",
    notes: ""
};

function AdminRecordsPage() {
    const {
        items: records,
        setItems: setRecords,
        error,
        setError,
        liveStatus,
        refresh
    } = useRealtimeResource("/records", "records", initialRecords);

    const [patientList, setPatientList] = useState([]);
    const [doctorList, setDoctorList] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [search, setSearch] = useState("");
    const [notice, setNotice] = useState("");
    const [viewRecord, setViewRecord] = useState(null);

    useEffect(() => {
        apiGet("/patients")
            .then((res) => {
                if (Array.isArray(res?.data)) setPatientList(res.data);
            })
            .catch(() => {});
        apiGet("/doctors")
            .then((res) => {
                if (Array.isArray(res?.data)) setDoctorList(res.data);
            })
            .catch(() => {});
    }, []);

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSelectPatient = (e) => {
        const chosenId = e.target.value;
        const p = patientList.find((item) => item.id === chosenId);
        if (!p) {
            setForm((prev) => ({ ...prev, patientId: chosenId }));
            return;
        }
        setForm((prev) => ({
            ...prev,
            patientId: p.id,
            patient: p.name,
            age: String(p.age || 30),
            bloodGroup: p.bloodGroup || "O+",
            healthProblem: p.healthProblem || "",
            symptoms: p.healthProblem || "",
            doctor: p.doctor || prev.doctor
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setError("");
            if (editingId) {
                const payload = {
                    ...form,
                    age: Number(form.age || 30),
                    amount: Number(form.amount || 0)
                };
                const res = await apiPut(`/records/${editingId}`, payload);
                const updated = res?.data || { id: editingId, ...payload };
                setRecords((prev) => prev.map((r) => (r.id === editingId ? updated : r)));
                setNotice(`Updated hospital report for ${updated.patientId}.`);
            } else {
                const res = await apiPost("/records/generate", {
                    ...form,
                    age: Number(form.age || 30),
                    amount: Number(form.amount || 0),
                    paid: Number(form.paid ?? form.amount ?? 0),
                    createBill: Number(form.amount || 0) > 0
                });
                if (res?.data) {
                    setNotice(
                        `Generated & published real-time report for ${res.data.patient} (${res.data.patientId}) — now live on Public Portal!`
                    );
                    await refresh();
                }
            }
            setForm(emptyForm);
            setEditingId(null);
            setShowForm(false);
        } catch (err) {
            setError(err.message || "Failed to generate medical report.");
        }
    };

    const handleEdit = (r) => {
        setForm({
            ...emptyForm,
            ...r,
            age: String(r.age || 30),
            amount: String(r.amount || 0),
            paid: String(r.amount || 0)
        });
        setEditingId(r.id);
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm("Delete this medical record?")) {
            try {
                await apiDelete(`/records/${id}`);
                setRecords((prev) => prev.filter((r) => r.id !== id));
            } catch (err) {
                setError(err.message || "Failed to delete medical record.");
            }
        }
    };

    const filtered = records.filter((r) =>
        `${r.patientId} ${r.patient} ${r.diagnosis} ${r.healthProblem || ""} ${r.doctor}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    return (
        <ModuleShell
            eyebrow="Module 04 • Real-Time Report Generator"
            title="Patient Clinical Records & Report Generator"
            subtitle="Generate verified hospital reports with Hospital Name, Patient Health Problems, Prescriptions & Billing Amounts—published in real time to the public portal."
            icon={FileText}
            liveStatus={liveStatus}
            error={error}
        >
            <div className="module-stats-row cols-3">
                <div className="module-stat-box">
                    <div className="impact-icon teal"><ClipboardList size={21} /></div>
                    <div>
                        <span>Published Reports</span>
                        <strong>{records.length}</strong>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon blue"><Activity size={21} /></div>
                    <div>
                        <span>Real-Time Portal Sync</span>
                        <strong>Live (SSE)</strong>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon amber"><FilePlus2 size={21} /></div>
                    <div>
                        <span>Report Studio</span>
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ marginTop: 4 }}
                            onClick={() => {
                                setForm(emptyForm);
                                setEditingId(null);
                                setShowForm(!showForm);
                            }}
                        >
                            Generate New Report
                        </button>
                    </div>
                </div>
            </div>

            {notice && (
                <div className="module-notice">
                    <span>{notice}</span>
                    <button type="button" onClick={() => setNotice("")}>×</button>
                </div>
            )}

            {showForm && (
                <div className="surface-card">
                    <div className="module-table-header">
                        <h3>{editingId ? "Edit Medical Report" : "Generate Real-Time Hospital Report"}</h3>
                        <button type="button" className="icon-action-btn" onClick={() => setShowForm(false)}>
                            <X size={16} />
                        </button>
                    </div>
                    <form onSubmit={handleSubmit}>
                        <div className="module-form-grid-3">
                            {!editingId && patientList.length > 0 && (
                                <div className="field-group full">
                                    <label>Quick-Fill from Registered Patients (MongoDB)</label>
                                    <select value={form.patientId} onChange={handleSelectPatient}>
                                        <option value="">-- Select Registered Patient to Auto-Fill --</option>
                                        {patientList.map((p) => (
                                            <option key={p.id} value={p.id}>
                                                {p.id} — {p.name} ({p.healthProblem})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}
                            <div className="field-group">
                                <label>Hospital Name</label>
                                <input
                                    name="hospitalName"
                                    value={form.hospitalName}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="field-group">
                                <label>Patient ID</label>
                                <input
                                    name="patientId"
                                    value={form.patientId}
                                    onChange={handleChange}
                                    placeholder="e.g. PAT003"
                                    required
                                />
                            </div>
                            <div className="field-group">
                                <label>Patient Name</label>
                                <input name="patient" value={form.patient} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Age</label>
                                <input type="number" min="0" name="age" value={form.age} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Blood Group</label>
                                <select name="bloodGroup" value={form.bloodGroup} onChange={handleChange}>
                                    {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((bg) => (
                                        <option key={bg} value={bg}>{bg}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="field-group">
                                <label>Consulting Doctor</label>
                                <input
                                    list="doctors-list-dl"
                                    name="doctor"
                                    value={form.doctor}
                                    onChange={handleChange}
                                    required
                                />
                                <datalist id="doctors-list-dl">
                                    {doctorList.map((d) => (
                                        <option key={d.id} value={d.name} />
                                    ))}
                                </datalist>
                            </div>
                            <div className="field-group">
                                <label>Test / Report Title</label>
                                <input
                                    name="testName"
                                    value={form.testName}
                                    onChange={handleChange}
                                    placeholder="e.g. Complete Blood Count & ECG"
                                />
                            </div>
                            <div className="field-group">
                                <label>Health Problem</label>
                                <input
                                    name="healthProblem"
                                    value={form.healthProblem}
                                    onChange={handleChange}
                                    placeholder="e.g. Hypertension & Chest Pain"
                                    required
                                />
                            </div>
                            <div className="field-group">
                                <label>Diagnosis</label>
                                <input name="diagnosis" value={form.diagnosis} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Observed Symptoms</label>
                                <input name="symptoms" value={form.symptoms} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Medicines Prescribed</label>
                                <input name="medicine" value={form.medicine} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Visit Date</label>
                                <input type="date" name="date" value={form.date} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Total Report / Bill Amount (₹)</label>
                                <input type="number" min="0" name="amount" value={form.amount} onChange={handleChange} required />
                            </div>
                            {!editingId && (
                                <div className="field-group">
                                    <label>Amount Paid (₹)</label>
                                    <input type="number" min="0" name="paid" value={form.paid} onChange={handleChange} />
                                </div>
                            )}
                            <div className="field-group full">
                                <label>Doctor Clinical Notes</label>
                                <textarea rows="2" name="notes" value={form.notes} onChange={handleChange} required />
                            </div>
                        </div>
                        <div className="module-form-actions">
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowForm(false)}>
                                Cancel
                            </button>
                            <button type="submit" className="btn btn-primary btn-sm">
                                {editingId ? "Update Report" : "Generate & Publish Report"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="surface-card">
                <div className="module-table-header">
                    <h3>Generated Hospital Reports ({filtered.length})</h3>
                    <div className="module-search-input">
                        <Search size={15} />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search ID, patient, problem, diagnosis..."
                        />
                    </div>
                </div>

                <div className="module-table-wrap">
                    <table className="module-table">
                        <thead>
                            <tr>
                                <th>Patient / Hospital</th>
                                <th>Problems &amp; Diagnosis</th>
                                <th>Medicine</th>
                                <th>Doctor &amp; Date</th>
                                <th>Amount</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((r) => (
                                <tr key={r.id}>
                                    <td>
                                        <strong>{r.patientId} • {r.patient}</strong>
                                        <div style={{ fontSize: 11.5, color: "#0f766e", display: "flex", alignItems: "center", gap: 4 }}>
                                            <Building2 size={11} />
                                            {r.hospitalName || "MediCare Hospital"}
                                        </div>
                                    </td>
                                    <td>
                                        <strong>{r.diagnosis}</strong>
                                        <div style={{ fontSize: 12, color: "#64748b" }}>
                                            {r.healthProblem || r.symptoms}
                                        </div>
                                    </td>
                                    <td>{r.medicine}</td>
                                    <td>
                                        {r.doctor}
                                        <div style={{ fontSize: 12, color: "#64748b" }}>{r.date}</div>
                                    </td>
                                    <td>
                                        <strong style={{ color: "#0f766e" }}>
                                            <IndianRupee size={12} style={{ verticalAlign: "middle" }} />
                                            {Number(r.amount || 0).toLocaleString("en-IN")}
                                        </strong>
                                    </td>
                                    <td>
                                        <div className="icon-btn-row">
                                            <button
                                                type="button"
                                                className="icon-action-btn"
                                                title="View Full Details"
                                                onClick={() => setViewRecord(r)}
                                            >
                                                <Eye size={14} color="#0284c7" />
                                            </button>
                                            <button
                                                type="button"
                                                className="icon-action-btn"
                                                title="Download Hospital Report"
                                                onClick={() => downloadFullHospitalReport(r.patientId)}
                                            >
                                                <Download size={14} color="#0d9488" />
                                            </button>
                                            <button
                                                type="button"
                                                className="icon-action-btn"
                                                title="Print / Save PDF"
                                                onClick={() => printFullHospitalReport(r.patientId)}
                                            >
                                                <Printer size={14} color="#0284c7" />
                                            </button>
                                            <button type="button" className="icon-action-btn" title="Edit" onClick={() => handleEdit(r)}>
                                                <Pencil size={14} />
                                            </button>
                                            <button type="button" className="icon-action-btn danger" title="Delete" onClick={() => handleDelete(r.id)}>
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <DetailModal
                open={Boolean(viewRecord)}
                title={`${viewRecord?.patientId || ""} — ${viewRecord?.patient || ""}`}
                subtitle={viewRecord?.hospitalName || "MediCare Hospital & Research Center"}
                badge={viewRecord?.status || "Verified & Ready"}
                badgeTone="green"
                onClose={() => setViewRecord(null)}
                footerAction={
                    viewRecord && (
                        <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => downloadFullHospitalReport(viewRecord.patientId)}
                        >
                            <Download size={14} /> Download Report
                        </button>
                    )
                }
                items={
                    viewRecord
                        ? [
                              { label: "Hospital Name", value: viewRecord.hospitalName || "MediCare Hospital & Research Center" },
                              { label: "Age / Blood Group", value: `${viewRecord.age} yrs • ${viewRecord.bloodGroup}` },
                              { label: "Test / Procedure", value: viewRecord.testName || viewRecord.diagnosis },
                              { label: "Consulting Doctor", value: viewRecord.doctor },
                              { label: "Health Problem", value: viewRecord.healthProblem || viewRecord.symptoms },
                              { label: "Diagnosis", value: viewRecord.diagnosis },
                              { label: "Medicines Prescribed", value: viewRecord.medicine },
                              { label: "Billing Amount", value: `₹${Number(viewRecord.amount || 0).toLocaleString("en-IN")} (${viewRecord.paymentStatus || "Verified"})` },
                              { label: "Clinical Notes", value: viewRecord.notes, full: true }
                          ]
                        : []
                }
            />
        </ModuleShell>
    );
}

export default AdminRecordsPage;
