import { useState } from "react";
import { ArrowRight, CheckCircle2, Download, Sparkles } from "lucide-react";
import { scrollToSection } from "../../utils/scroll";
import { downloadPatientListCsv } from "../../utils/patientDownload";

import cardiologyCare from "../../assets/photos/cardiology-care.jpg";
import neurologyMri from "../../assets/photos/neurology-mri.jpg";
import orthopedicsRehab from "../../assets/photos/orthopedics-rehab.jpg";
import diagnosticsLab from "../../assets/photos/diagnostics-lab.jpg";

const departments = [
    {
        id: "cardiology",
        name: "Cardiology & Heart Center",
        category: "Cardiac & Neuro",
        tag: "24/7 Cardiac ICU",
        subtitle: "Interventional & Preventive Heart Care",
        description:
            "Advanced angioplasty, 2D Echo, ECG telemetry, and preventive heart failure clinics led by senior cardiologists.",
        highlight: "18 Cardiac Specialists",
        image: cardiologyCare
    },
    {
        id: "neurology",
        name: "Neurology & Brain Science",
        category: "Cardiac & Neuro",
        tag: "Stroke Ready Unit",
        subtitle: "Brain, Spine & Nerve Care",
        description:
            "Rapid stroke response, migraine clinic, epilepsy monitoring, and minimally invasive neuro-rehabilitation.",
        highlight: "24/7 Stroke Team",
        image: neurologyMri
    },
    {
        id: "orthopedics",
        name: "Orthopedics & Joint Rehab",
        category: "Surgical",
        tag: "Robotic Joint Care",
        subtitle: "Bone, Spine & Sports Medicine",
        description:
            "Precision knee and hip replacement, sports injury arthroscopy, and guided physiotherapy recovery programs.",
        highlight: "98% Mobility Recovery",
        image: orthopedicsRehab
    },
    {
        id: "diagnostics",
        name: "Precision Diagnostics & Lab",
        category: "Diagnostics",
        tag: "12-Min Express Lab",
        subtitle: "3T MRI, CT & Digital Pathology",
        description:
            "High-resolution imaging, automated blood chemistry, and same-day verified digital lab reports online.",
        highlight: "NABL Accredited Lab",
        image: diagnosticsLab
    }
];

function DepartmentsPage({ onSelectDepartment }) {
    const [activeCategory, setActiveCategory] = useState("All");
    const [downloaded, setDownloaded] = useState(false);
    const categories = ["All", "Cardiac & Neuro", "Surgical", "Diagnostics"];

    const handleDownloadList = async () => {
        await downloadPatientListCsv();
        setDownloaded(true);
        setTimeout(() => setDownloaded(false), 3000);
    };

    const visibleDepartments =
        activeCategory === "All"
            ? departments
            : departments.filter((d) => d.category === activeCategory);

    const handleBookDepartment = (deptName) => {
        if (onSelectDepartment) {
            onSelectDepartment(deptName);
        }
        scrollToSection("appointments");
    };

    return (
        <div className="container">
            <div className="section-header">
                <div className="anim-left">
                    <span className="section-eyebrow">
                        <Sparkles size={13} />
                        Centers of Excellence
                    </span>
                    <h2>
                        Specialized Medical{" "}
                        <span className="text-gradient">Departments &amp; Care</span>
                    </h2>
                    <p>
                        Explore our clinical departments equipped with modern diagnostics and{" "}
                        <span className="text-highlight">dedicated specialist teams</span>.
                    </p>
                </div>

                <div className="section-actions-group anim-right">
                    <div className="filter-pills">
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                className={
                                    activeCategory === cat
                                        ? "filter-pill active"
                                        : "filter-pill"
                                }
                                onClick={() => setActiveCategory(cat)}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>

                    <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={handleDownloadList}
                    >
                        <Download size={15} />
                        {downloaded ? "Downloaded CSV!" : "Patient List"}
                    </button>
                </div>
            </div>

            <div className="cards-grid-4">
                {visibleDepartments.map((dept, index) => (
                    <article
                        key={dept.id}
                        className={`media-card ${index % 2 === 0 ? "anim-left" : "anim-right"}`}
                    >
                        <div className="media-card-image">
                            <img src={dept.image} alt={dept.name} />
                            <span className="media-card-tag">{dept.tag}</span>
                        </div>

                        <div className="media-card-body">
                            <h3>{dept.name}</h3>
                            <p className="media-card-subtitle">{dept.subtitle}</p>
                            <p className="media-card-text">{dept.description}</p>

                            <div className="media-card-meta">
                                <span>
                                    <CheckCircle2 size={13} color="#0d9488" />
                                    {dept.highlight}
                                </span>
                            </div>

                            <div className="media-card-footer">
                                <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    style={{ width: "100%" }}
                                    onClick={() => handleBookDepartment(dept.name)}
                                >
                                    Book Consultation
                                    <ArrowRight size={14} />
                                </button>
                            </div>
                        </div>
                    </article>
                ))}
            </div>
        </div>
    );
}

export default DepartmentsPage;
