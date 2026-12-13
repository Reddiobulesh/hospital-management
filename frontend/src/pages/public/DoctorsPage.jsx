import { useEffect, useMemo, useState } from "react";
import { Award, CalendarCheck, Clock, IndianRupee, Stethoscope } from "lucide-react";
import { scrollToSection } from "../../utils/scroll";
import { apiGet, subscribeHospitalEvents } from "../../api/client";
import { resolveDoctorPhoto } from "../../utils/doctorPhotos";

const defaultDoctors = [
    {
        id: 1,
        name: "Dr. Arjun Kumar",
        specialty: "Cardiology",
        role: "Senior Interventional Cardiologist",
        qualification: "MBBS, MD, DM (Cardiology)",
        experience: "12 Years Experience",
        timing: "09:30 AM – 04:30 PM",
        fee: 800,
        available: true,
    },
    {
        id: 2,
        name: "Dr. Anjali Rao",
        specialty: "Neurology",
        role: "Consultant Neurologist",
        qualification: "MBBS, MD, DM (Neurology)",
        experience: "10 Years Experience",
        timing: "10:00 AM – 05:00 PM",
        fee: 900,
        available: true,
    },
    {
        id: 3,
        name: "Dr. Vikram Singh",
        specialty: "Orthopedics",
        role: "Chief Joint & Spine Surgeon",
        qualification: "MBBS, MS (Ortho)",
        experience: "15 Years Experience",
        timing: "11:00 AM – 03:30 PM",
        fee: 850,
        available: false,
    },
    {
        id: 4,
        name: "Dr. Priya Sharma",
        specialty: "Dermatology",
        role: "Senior Dermatologist",
        qualification: "MBBS, MD, DDVL",
        experience: "8 Years Experience",
        timing: "10:30 AM – 06:00 PM",
        fee: 650,
        available: true,
    }
];

function DoctorsPage({ onSelectDoctor }) {
    const [doctors, setDoctors] = useState(defaultDoctors);
    const [selectedSpecialty, setSelectedSpecialty] = useState("All");

    useEffect(() => {
        let active = true;
        const loadDoctors = () => {
            apiGet("/doctors")
                .then((res) => {
                    if (active && Array.isArray(res?.data) && res.data.length > 0) {
                        setDoctors(res.data);
                    }
                })
                .catch(() => {});
        };

        loadDoctors();
        const unsubscribe = subscribeHospitalEvents((event) => {
            if (!event?.resource || event.resource === "doctors") {
                loadDoctors();
            }
        });

        return () => {
            active = false;
            unsubscribe();
        };
    }, []);

    const specialties = useMemo(
        () => ["All", ...new Set(doctors.map((doc) => doc.department || doc.specialty).filter(Boolean))],
        [doctors]
    );

    const filteredDoctors =
        selectedSpecialty === "All"
            ? doctors
            : doctors.filter((doc) => (doc.department || doc.specialty) === selectedSpecialty);

    const handleBookDoctor = (doc) => {
        if (onSelectDoctor) {
            onSelectDoctor(doc.name, doc.department || doc.specialty);
        }
        scrollToSection("appointments");
    };

    return (
        <div className="container">
            <div className="section-header">
                <div className="anim-left">
                    <span className="section-eyebrow">
                        <Stethoscope size={13} />
                        Medical Specialists
                    </span>
                    <h2>
                        Meet Our <span className="text-gradient">Senior Doctors</span>
                    </h2>
                    <p>
                        Board-certified specialists dedicated to accurate diagnosis and{" "}
                        <span className="text-highlight">personalized patient care</span>.
                    </p>
                </div>

                <div className="section-actions-group anim-right">
                    <div className="filter-pills">
                        {specialties.map((spec) => (
                            <button
                                key={spec}
                                type="button"
                                className={
                                    selectedSpecialty === spec
                                        ? "filter-pill active"
                                        : "filter-pill"
                                }
                                onClick={() => setSelectedSpecialty(spec)}
                            >
                                {spec}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className="cards-grid-4">
                {filteredDoctors.map((doctor, index) => (
                    <article
                        key={doctor.id}
                        className={`media-card ${index % 2 === 0 ? "anim-left" : "anim-right"}`}
                    >
                        <div className="media-card-image tall">
                            <img
                                src={doctor.avatar || resolveDoctorPhoto(doctor.name, doctor.department || doctor.specialty, index)}
                                alt={doctor.name}
                            />
                            <span
                                className={`media-card-tag ${doctor.available ? "status-on" : "status-off"
                                    }`}
                            >
                                {doctor.available ? "Available Today" : "By Appointment"}
                            </span>
                        </div>

                        <div className="media-card-body">
                            <h3>{doctor.name}</h3>
                            <p className="media-card-subtitle">{doctor.specialization || doctor.role}</p>
                            <p className="media-card-text">{doctor.qualification}</p>

                            <div className="media-card-meta">
                                <span>
                                    <Award size={13} color="#0d9488" />
                                    {typeof doctor.experience === "number"
                                        ? `${doctor.experience} Years Experience`
                                        : doctor.experience}
                                </span>
                                <span>
                                    <Clock size={13} color="#0284c7" />
                                    {doctor.timing}
                                </span>
                            </div>

                            <div className="media-card-footer">
                                <div className="price-tag">
                                    <IndianRupee size={15} style={{ verticalAlign: "middle" }} />
                                    {doctor.fee}
                                    <small> / visit</small>
                                </div>

                                <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() => handleBookDoctor(doctor)}
                                >
                                    <CalendarCheck size={11} />
                                    Book Visit
                                </button>
                            </div>
                        </div>
                    </article>
                ))}
            </div>
        </div>
    );
}

export default DoctorsPage;
