import { useState } from "react";
import { Eye, IndianRupee, Pencil, Plus, Search, Stethoscope, Trash2, UserRound, X } from "lucide-react";
import ModuleShell from "../../components/ModuleShell";
import DetailModal from "../../components/DetailModal";
import { apiDelete, apiPost, apiPut } from "../../api/client";
import { useRealtimeResource } from "../../hooks/useRealtimeResource";

const initialDoctors = [
    {
        id: 1,
        name: "Dr. Arjun Kumar",
        specialization: "Interventional Cardiologist",
        department: "Cardiology",
        qualification: "MBBS, MD, DM",
        experience: 12,
        phone: "9876543210",
        email: "arjun@medicare.com",
        fee: 800,
        available: true
    },
    {
        id: 2,
        name: "Dr. Anjali Rao",
        specialization: "Consultant Neurologist",
        department: "Neurology",
        qualification: "MBBS, MD, DM",
        experience: 10,
        phone: "9876543211",
        email: "anjali@medicare.com",
        fee: 900,
        available: true
    },
    {
        id: 3,
        name: "Dr. Vikram Singh",
        specialization: "Joint & Spine Surgeon",
        department: "Orthopedics",
        qualification: "MBBS, MS (Ortho)",
        experience: 15,
        phone: "9876543212",
        email: "vikram@medicare.com",
        fee: 850,
        available: false
    },
    {
        id: 4,
        name: "Dr. Priya Sharma",
        specialization: "Senior Dermatologist",
        department: "Dermatology",
        qualification: "MBBS, DDVL",
        experience: 8,
        phone: "9876543213",
        email: "priya@medicare.com",
        fee: 650,
        available: true
    }
];

const emptyForm = {
    name: "",
    specialization: "",
    department: "",
    qualification: "",
    experience: "",
    phone: "",
    email: "",
    fee: "",
    available: "true"
};

function AdminDoctorsPage() {
    const {
        items: doctors,
        setItems: setDoctors,
        error,
        setError,
        liveStatus
    } = useRealtimeResource("/doctors", "doctors", initialDoctors);
    const [form, setForm] = useState(emptyForm);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [search, setSearch] = useState("");
    const [viewDoctor, setViewDoctor] = useState(null);

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!/^[0-9]{10}$/.test(form.phone)) {
            setError("Enter a valid 10-digit phone number.");
            return;
        }

        const payload = {
            ...form,
            experience: Number(form.experience),
            fee: Number(form.fee),
            available: form.available === "true"
        };

        try {
            setError("");
            if (editingId) {
                const res = await apiPut(`/doctors/${editingId}`, payload);
                const updated = res?.data || { id: editingId, ...payload };
                setDoctors((prev) => prev.map((d) => (d.id === editingId ? updated : d)));
            } else {
                const res = await apiPost("/doctors", payload);
                const created = res?.data || { id: Date.now(), ...payload };
                setDoctors((prev) => [created, ...prev]);
            }
            setForm(emptyForm);
            setEditingId(null);
            setShowForm(false);
        } catch (err) {
            setError(err.message || "Failed to save doctor profile.");
        }
    };

    const handleEdit = (doctor) => {
        setForm({
            name: doctor.name,
            specialization: doctor.specialization,
            department: doctor.department,
            qualification: doctor.qualification,
            experience: String(doctor.experience),
            phone: doctor.phone,
            email: doctor.email,
            fee: String(doctor.fee),
            available: String(doctor.available)
        });
        setEditingId(doctor.id);
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm("Remove this doctor from the directory?")) {
            try {
                await apiDelete(`/doctors/${id}`);
                setDoctors((prev) => prev.filter((d) => d.id !== id));
            } catch (err) {
                setError(err.message || "Failed to remove doctor.");
            }
        }
    };

    const filtered = doctors.filter((d) =>
        `${d.name} ${d.specialization} ${d.department}`.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <ModuleShell
            eyebrow="Module 02 • Doctor Management"
            title="Doctor Management & Profiles"
            subtitle="Add, edit, and manage specialist doctors, consultation fees, departments, and active availability."
            icon={Stethoscope}
            liveStatus={liveStatus}
            error={error}
        >
            <div className="module-stats-row cols-3">
                <div className="module-stat-box">
                    <div className="impact-icon blue"><UserRound size={21} /></div>
                    <div>
                        <span>Total Specialists</span>
                        <strong>{doctors.length}</strong>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon teal"><Stethoscope size={21} /></div>
                    <div>
                        <span>Available Today</span>
                        <strong>{doctors.filter((d) => d.available).length}</strong>
                    </div>
                </div>
                <div className="module-stat-box">
                    <div className="impact-icon amber"><Plus size={21} /></div>
                    <div>
                        <span>Manage Staff</span>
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
                            {showForm ? "Close Form" : "Add Doctor"}
                        </button>
                    </div>
                </div>
            </div>

            {showForm && (
                <div className="surface-card">
                    <div className="module-table-header">
                        <h3>{editingId ? "Edit Doctor Profile" : "Add New Doctor"}</h3>
                        <button type="button" className="icon-action-btn" onClick={() => setShowForm(false)}>
                            <X size={16} />
                        </button>
                    </div>
                    <form onSubmit={handleSubmit}>
                        <div className="module-form-grid-3">
                            <div className="field-group">
                                <label>Doctor Name</label>
                                <input name="name" value={form.name} onChange={handleChange} placeholder="Dr. Full Name" required />
                            </div>
                            <div className="field-group">
                                <label>Specialization</label>
                                <input name="specialization" value={form.specialization} onChange={handleChange} placeholder="e.g. Cardiologist" required />
                            </div>
                            <div className="field-group">
                                <label>Department</label>
                                <input name="department" value={form.department} onChange={handleChange} placeholder="e.g. Cardiology" required />
                            </div>
                            <div className="field-group">
                                <label>Qualification</label>
                                <input name="qualification" value={form.qualification} onChange={handleChange} placeholder="e.g. MBBS, MD" required />
                            </div>
                            <div className="field-group">
                                <label>Experience (Years)</label>
                                <input type="number" min="0" name="experience" value={form.experience} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Phone Number</label>
                                <input name="phone" maxLength={10} value={form.phone} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Email Address</label>
                                <input type="email" name="email" value={form.email} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Consultation Fee (₹)</label>
                                <input type="number" min="0" name="fee" value={form.fee} onChange={handleChange} required />
                            </div>
                            <div className="field-group">
                                <label>Status</label>
                                <select name="available" value={form.available} onChange={handleChange}>
                                    <option value="true">Available</option>
                                    <option value="false">Unavailable</option>
                                </select>
                            </div>
                        </div>
                        <div className="module-form-actions">
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowForm(false)}>
                                Cancel
                            </button>
                            <button type="submit" className="btn btn-primary btn-sm">
                                {editingId ? "Update Doctor" : "Save Doctor"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="surface-card">
                <div className="module-table-header">
                    <h3>Doctor Directory ({filtered.length})</h3>
                    <div className="module-search-input">
                        <Search size={15} />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search doctor or specialty..."
                        />
                    </div>
                </div>

                <div className="module-table-wrap">
                    <table className="module-table">
                        <thead>
                            <tr>
                                <th>Doctor</th>
                                <th>Department</th>
                                <th>Qualification</th>
                                <th>Experience</th>
                                <th>Fee</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((d) => (
                                <tr key={d.id}>
                                    <td>
                                        <strong>{d.name}</strong>
                                        <div style={{ fontSize: 12, color: "#64748b" }}>{d.specialization}</div>
                                    </td>
                                    <td>{d.department}</td>
                                    <td>{d.qualification}</td>
                                    <td>{d.experience} yrs</td>
                                    <td>
                                        <strong style={{ color: "#0f766e" }}>
                                            <IndianRupee size={13} style={{ verticalAlign: "middle" }} />
                                            {d.fee}
                                        </strong>
                                    </td>
                                    <td>
                                        <span className={`module-badge ${d.available ? "green" : "amber"}`}>
                                            {d.available ? "Available" : "Unavailable"}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="icon-btn-row">
                                            <button type="button" className="icon-action-btn" title="View Details" onClick={() => setViewDoctor(d)}>
                                                <Eye size={14} color="#0284c7" />
                                            </button>
                                            <button type="button" className="icon-action-btn" onClick={() => handleEdit(d)}>
                                                <Pencil size={14} />
                                            </button>
                                            <button type="button" className="icon-action-btn danger" onClick={() => handleDelete(d.id)}>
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
                open={Boolean(viewDoctor)}
                title={viewDoctor?.name}
                subtitle={viewDoctor?.specialization}
                badge={viewDoctor?.available ? "Available" : "Unavailable"}
                badgeTone={viewDoctor?.available ? "green" : "amber"}
                onClose={() => setViewDoctor(null)}
                items={
                    viewDoctor
                        ? [
                              { label: "Department", value: viewDoctor.department },
                              { label: "Qualification", value: viewDoctor.qualification },
                              { label: "Experience", value: `${viewDoctor.experience} Years` },
                              { label: "Consultation Fee", value: `₹${viewDoctor.fee}` },
                              { label: "Registered Email", value: viewDoctor.email },
                              { label: "Phone Number", value: viewDoctor.phone },
                              { label: "OPD Timing", value: viewDoctor.timing || "09:30 AM – 04:30 PM", full: true }
                          ]
                        : []
                }
            />
        </ModuleShell>
    );
}

export default AdminDoctorsPage;
