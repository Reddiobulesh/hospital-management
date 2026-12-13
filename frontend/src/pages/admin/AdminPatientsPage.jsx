import { useState } from "react";
import { Download, Eye, Pencil, RotateCcw, Save, Search, Trash2, UserPlus, Users } from "lucide-react";
import ModuleShell from "../../components/ModuleShell";
import DetailModal from "../../components/DetailModal";
import { downloadPatientListCsv, dummyPatients } from "../../utils/patientDownload";
import { apiDelete, apiPost, apiPut } from "../../api/client";
import { useRealtimeResource } from "../../hooks/useRealtimeResource";

const emptyForm = {
    name: "",
    dob: "",
    gender: "",
    bloodGroup: "",
    phone: "",
    address: "",
    healthProblem: "",
    dateOfJoining: "2026-12-01"
};

function calculateAge(dob) {
    if (!dob) return 30;
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return Math.max(0, age);
}

function AdminPatientsPage() {
    const {
        items: patients,
        setItems: setPatients,
        error,
        setError,
        liveStatus
    } = useRealtimeResource("/patients", "patients", dummyPatients);
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [search, setSearch] = useState("");
    const [notice, setNotice] = useState("");
    const [viewPatient, setViewPatient] = useState(null);

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!/^[0-9]{10}$/.test(form.phone)) {
            setError("Please enter a valid 10-digit phone number.");
            return;
        }

        const payload = {
            name: form.name,
            age: calculateAge(form.dob),
            gender: form.gender,
            bloodGroup: form.bloodGroup,
            phone: form.phone,
            address: form.address,
            healthProblem: form.healthProblem,
            doctor: "Dr. Arjun Kumar",
            dateOfJoining: form.dateOfJoining,
            status: "Active Treatment"
        };

        try {
            setError("");
            if (editingId) {
                const res = await apiPut(`/patients/${editingId}`, payload);
                const updated = res?.data || { id: editingId, ...payload };
                setPatients((prev) => prev.map((p) => (p.id === editingId ? updated : p)));
                setNotice(`Updated patient record for ${updated.name}.`);
            } else {
                const res = await apiPost("/patients", payload);
                const created = res?.data || {
                    id: `PAT${String(patients.length + 1).padStart(3, "0")}`,
                    ...payload
                };
                setPatients((prev) => [created, ...prev]);
                setNotice(`Registered new patient ${created.name} (${created.id}).`);
            }
            setForm(emptyForm);
            setEditingId(null);
        } catch (err) {
            setError(err.message || "Failed to save patient.");
        }
    };

    const handleEdit = (patient) => {
        setForm({
            name: patient.name,
            dob: "",
            gender: patient.gender,
            bloodGroup: patient.bloodGroup,
            phone: patient.phone,
            address: patient.address,
            healthProblem: patient.healthProblem,
            dateOfJoining: patient.dateOfJoining
        });
        setEditingId(patient.id);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleDelete = async (id) => {
        if (window.confirm("Remove this patient record?")) {
            try {
                await apiDelete(`/patients/${id}`);
                setPatients((prev) => prev.filter((p) => p.id !== id));
                setNotice(`Removed patient ${id}.`);
            } catch (err) {
                setError(err.message || "Failed to delete patient.");
            }
        }
    };

    const filtered = patients.filter((p) =>
        `${p.id} ${p.name} ${p.phone} ${p.healthProblem} ${p.address}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    return (
        <ModuleShell
            eyebrow="Module 01 • Patient Registration"
            title="Patient Registration & Directory"
            subtitle="Register new patients, auto-calculate age, track health concerns, and export the complete patient directory."
            icon={UserPlus}
            liveStatus={liveStatus}
            error={error}
        >
            <div className="module-stats-row cols-3">
                <div className="module-stat-box">
                    <div className="impact-icon teal"><Users size={21} /></div>
                    <div>
                        <span>Total Registered Patients</span>
                        <strong>{patients.length}</strong>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon blue"><UserPlus size={21} /></div>
                    <div>
                        <span>Active Admissions</span>
                        <strong>{patients.filter((p) => p.status !== "Recovered").length}</strong>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon amber"><Download size={21} /></div>
                    <div>
                        <span>Export Directory</span>
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ marginTop: 4 }}
                            onClick={downloadPatientListCsv}
                        >
                            Download CSV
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

            <div className="surface-card">
                <h3 style={{ marginBottom: 16 }}>
                    {editingId ? `Edit Patient (${editingId})` : "Register New Patient"}
                </h3>
                <form onSubmit={handleSubmit}>
                    <div className="module-form-grid-3">
                        <div className="field-group">
                            <label>Full Name</label>
                            <input
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                placeholder="e.g. Rahul Sharma"
                                required
                            />
                        </div>
                        <div className="field-group">
                            <label>Date of Birth</label>
                            <input
                                type="date"
                                name="dob"
                                value={form.dob}
                                onChange={handleChange}
                            />
                        </div>
                        <div className="field-group">
                            <label>Gender</label>
                            <select name="gender" value={form.gender} onChange={handleChange} required>
                                <option value="">Select Gender</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                        <div className="field-group">
                            <label>Blood Group</label>
                            <select name="bloodGroup" value={form.bloodGroup} onChange={handleChange} required>
                                <option value="">Select Blood Group</option>
                                {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((bg) => (
                                    <option key={bg} value={bg}>{bg}</option>
                                ))}
                            </select>
                        </div>
                        <div className="field-group">
                            <label>Phone Number</label>
                            <input
                                name="phone"
                                value={form.phone}
                                onChange={handleChange}
                                maxLength={10}
                                placeholder="10-digit mobile number"
                                required
                            />
                        </div>
                        <div className="field-group">
                            <label>Date of Joining</label>
                            <input
                                type="date"
                                name="dateOfJoining"
                                value={form.dateOfJoining}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div className="field-group">
                            <label>Health Problem</label>
                            <input
                                name="healthProblem"
                                value={form.healthProblem}
                                onChange={handleChange}
                                placeholder="e.g. Fever, Cardiac checkup"
                                required
                            />
                        </div>
                        <div className="field-group field-span-2">
                            <label>Address</label>
                            <input
                                name="address"
                                value={form.address}
                                onChange={handleChange}
                                placeholder="Street, City, State"
                                required
                            />
                        </div>
                    </div>

                    <div className="module-form-actions">
                        <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                                setForm(emptyForm);
                                setEditingId(null);
                            }}
                        >
                            <RotateCcw size={14} /> Reset
                        </button>
                        <button type="submit" className="btn btn-primary btn-sm">
                            <Save size={14} /> {editingId ? "Update Patient" : "Register Patient"}
                        </button>
                    </div>
                </form>
            </div>

            <div className="surface-card">
                <div className="module-table-header">
                    <div>
                        <h3>Registered Patients ({filtered.length})</h3>
                    </div>
                    <div className="module-search-input">
                        <Search size={15} />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search name, phone, problem..."
                        />
                    </div>
                </div>

                <div className="module-table-wrap">
                    <table className="module-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Patient Name</th>
                                <th>Age / Gender</th>
                                <th>Blood</th>
                                <th>Phone</th>
                                <th>Health Problem</th>
                                <th>Joined</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((p) => (
                                <tr key={p.id}>
                                    <td><strong>{p.id}</strong></td>
                                    <td>
                                        <strong>{p.name}</strong>
                                        <div style={{ fontSize: 12, color: "#64748b" }}>{p.address}</div>
                                    </td>
                                    <td>{p.age} yrs • {p.gender}</td>
                                    <td><span className="module-badge red">{p.bloodGroup}</span></td>
                                    <td>{p.phone}</td>
                                    <td>{p.healthProblem}</td>
                                    <td>{p.dateOfJoining}</td>
                                    <td>
                                        <div className="icon-btn-row">
                                            <button
                                                type="button"
                                                className="icon-action-btn"
                                                title="View Patient Details"
                                                onClick={() => setViewPatient(p)}
                                            >
                                                <Eye size={14} color="#0284c7" />
                                            </button>
                                            <button
                                                type="button"
                                                className="icon-action-btn"
                                                title="Edit"
                                                onClick={() => handleEdit(p)}
                                            >
                                                <Pencil size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                className="icon-action-btn danger"
                                                title="Delete"
                                                onClick={() => handleDelete(p.id)}
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {filtered.length === 0 && (
                                <tr>
                                    <td colSpan={8} style={{ textAlign: "center", padding: 24 }}>
                                        No matching patients found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <DetailModal
                open={Boolean(viewPatient)}
                title={`${viewPatient?.id || ""} — ${viewPatient?.name || ""}`}
                subtitle={`Registered Patient • Joined ${viewPatient?.dateOfJoining || ""}`}
                badge={viewPatient?.status || "Active Treatment"}
                badgeTone="green"
                onClose={() => setViewPatient(null)}
                items={
                    viewPatient
                        ? [
                              { label: "Age / Gender", value: `${viewPatient.age} yrs • ${viewPatient.gender}` },
                              { label: "Blood Group", value: viewPatient.bloodGroup },
                              { label: "Phone Number", value: viewPatient.phone },
                              { label: "Consulting Doctor", value: viewPatient.doctor },
                              { label: "Health Problem", value: viewPatient.healthProblem, full: true },
                              { label: "Address", value: viewPatient.address, full: true }
                          ]
                        : []
                }
            />
        </ModuleShell>
    );
}

export default AdminPatientsPage;
