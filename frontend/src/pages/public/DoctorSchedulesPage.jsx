import { useEffect, useState } from "react";
import { CalendarCheck, Clock } from "lucide-react";
import { scrollToSection } from "../../utils/scroll";
import { apiGet, subscribeHospitalEvents } from "../../api/client";
import { resolveDoctorPhoto } from "../../utils/doctorPhotos";

const fallbackSchedules = [
    {
        id: 1,
        doctor: "Dr. Arjun Kumar",
        department: "Cardiology",
        days: ["Mon", "Tue", "Wed", "Fri", "Sat"],
        timing: "09:30 AM – 04:30 PM",
        availableToday: true,
    },
    {
        id: 2,
        doctor: "Dr. Anjali Rao",
        department: "Neurology",
        days: ["Mon", "Wed", "Thu", "Sat"],
        timing: "10:00 AM – 05:00 PM",
        availableToday: true,
    },
    {
        id: 3,
        doctor: "Dr. Vikram Singh",
        department: "Orthopedics",
        days: ["Tue", "Thu", "Fri"],
        timing: "11:00 AM – 03:30 PM",
        availableToday: false,
    },
    {
        id: 4,
        doctor: "Dr. Priya Sharma",
        department: "Dermatology",
        days: ["Mon", "Tue", "Thu", "Fri", "Sat"],
        timing: "10:30 AM – 06:00 PM",
        availableToday: true,
    }
];

function DoctorSchedulesPage({ onSelectDoctor }) {
    const [schedules, setSchedules] = useState(fallbackSchedules);
    const [onlyAvailable, setOnlyAvailable] = useState(false);

    useEffect(() => {
        let active = true;
        const loadSchedules = () => {
            apiGet("/availability")
                .then((res) => {
                    if (active && Array.isArray(res?.data) && res.data.length > 0) {
                        setSchedules(res.data);
                    }
                })
                .catch(() => {});
        };

        loadSchedules();
        const unsubscribe = subscribeHospitalEvents((event) => {
            if (!event?.resource || event.resource === "schedules") {
                loadSchedules();
            }
        });

        return () => {
            active = false;
            unsubscribe();
        };
    }, []);

    const normalizedSchedules = schedules.map((item) => ({
        ...item,
        availableToday: item.availableToday ?? item.status === "Available",
        timing: item.timing || (item.startTime && item.endTime ? `${item.startTime} – ${item.endTime}` : "09:30 AM – 04:30 PM"),
        days: Array.isArray(item.days) ? item.days.map((d) => String(d).slice(0, 3)) : []
    }));

    const visibleSchedules = onlyAvailable
        ? normalizedSchedules.filter((s) => s.availableToday)
        : normalizedSchedules;

    const handleReserve = (item) => {
        if (onSelectDoctor) {
            onSelectDoctor(item.doctor, item.department);
        }
        scrollToSection("appointments");
    };

    return (
        <div className="container">
            <div className="section-header">
                <div className="anim-left">
                    <span className="section-eyebrow">
                        <Clock size={13} />
                        OPD Consultation Timings
                    </span>
                    <h2>
                        Live Doctor <span className="text-gradient">Schedules &amp; Hours</span>
                    </h2>
                    <p>
                        Check weekly OPD visiting hours and{" "}
                        <span className="text-highlight">reserve your preferred slot</span>{" "}
                        before arriving at the hospital.
                    </p>
                </div>

                <div className="section-actions-group anim-right">
                    <div className="filter-pills">
                        <button
                            type="button"
                            className={!onlyAvailable ? "filter-pill active" : "filter-pill"}
                            onClick={() => setOnlyAvailable(false)}
                        >
                            All Schedules
                        </button>
                        <button
                            type="button"
                            className={onlyAvailable ? "filter-pill active" : "filter-pill"}
                            onClick={() => setOnlyAvailable(true)}
                        >
                            Available Today
                        </button>
                    </div>
                </div>
            </div>

            <div className="cards-grid-4">
                {visibleSchedules.map((item, idx) => (
                    <article
                        key={item.id}
                        className={`media-card ${idx % 2 === 0 ? "anim-left" : "anim-right"}`}
                    >
                        <div className="media-card-image tall">
                            <img
                                src={item.avatar || resolveDoctorPhoto(item.doctor, item.department, idx)}
                                alt={item.doctor}
                            />
                            <span
                                className={`media-card-tag ${
                                    item.availableToday ? "status-on" : "status-off"
                                }`}
                            >
                                {item.availableToday ? "Available Today" : "Next Slot Tomorrow"}
                            </span>
                        </div>

                        <div className="media-card-body">
                            <h3>{item.doctor}</h3>
                            <p className="media-card-subtitle">{item.department}</p>

                            <div className="media-card-meta">
                                <span>
                                    <Clock size={13} color="#0d9488" />
                                    {item.timing}
                                </span>
                            </div>

                            <div className="day-chips">
                                {item.days.map((day) => (
                                    <span key={day} className="day-chip">
                                        {day}
                                    </span>
                                ))}
                            </div>

                            <div className="media-card-footer">
                                <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    style={{ width: "100%" }}
                                    onClick={() => handleReserve(item)}
                                >
                                    <CalendarCheck size={14} />
                                    Reserve Slot
                                </button>
                            </div>
                        </div>
                    </article>
                ))}
            </div>
        </div>
    );
}

export default DoctorSchedulesPage;
