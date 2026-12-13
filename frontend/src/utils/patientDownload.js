import { getExportCsvUrl } from "../api/client";

export const dummyPatients = [
    {
        id: "PAT001",
        name: "Rahul Sharma",
        age: 34,
        gender: "Male",
        phone: "9876543210",
        bloodGroup: "B+",
        address: "12-4-88 Banjara Hills, Hyderabad, Telangana",
        healthProblem: "Cardiac Arrhythmia & Hypertension",
        doctor: "Dr. Arjun Kumar",
        dateOfJoining: "2026-11-12",
        status: "Under Observation"
    },
    {
        id: "PAT002",
        name: "Priya Reddy",
        age: 29,
        gender: "Female",
        phone: "9876501234",
        bloodGroup: "O+",
        address: "45 Jubilee Hills Road No. 10, Hyderabad, Telangana",
        healthProblem: "Chronic Migraine & Vertigo",
        doctor: "Dr. Anjali Rao",
        dateOfJoining: "2026-11-15",
        status: "Active Treatment"
    },
    {
        id: "PAT003",
        name: "Kiran Kumar",
        age: 47,
        gender: "Male",
        phone: "9849011223",
        bloodGroup: "A+",
        address: "8-2-214 Madhapur Main Road, Hyderabad, Telangana",
        healthProblem: "Knee Osteoarthritis & Joint Pain",
        doctor: "Dr. Vikram Singh",
        dateOfJoining: "2026-11-18",
        status: "Physiotherapy"
    },
    {
        id: "PAT004",
        name: "Sneha Patel",
        age: 26,
        gender: "Female",
        phone: "9912345678",
        bloodGroup: "AB+",
        address: "19-1-54 Kondapur Botanical Lane, Hyderabad, Telangana",
        healthProblem: "Allergic Dermatitis",
        doctor: "Dr. Priya Sharma",
        dateOfJoining: "2026-11-20",
        status: "Recovered"
    },
    {
        id: "PAT005",
        name: "Amit Verma",
        age: 52,
        gender: "Male",
        phone: "9701234567",
        bloodGroup: "O-",
        address: "77 Gachibowli Financial District, Hyderabad, Telangana",
        healthProblem: "Coronary Artery Evaluation",
        doctor: "Dr. Arjun Kumar",
        dateOfJoining: "2026-11-22",
        status: "Active Treatment"
    },
    {
        id: "PAT006",
        name: "Lakshmi Devi",
        age: 61,
        gender: "Female",
        phone: "9885566778",
        bloodGroup: "B-",
        address: "3-6-102 Himayatnagar Street 4, Hyderabad, Telangana",
        healthProblem: "Type 2 Diabetes & Neuropathy",
        doctor: "Dr. Anjali Rao",
        dateOfJoining: "2026-11-24",
        status: "Under Observation"
    },
    {
        id: "PAT007",
        name: "Suresh Nair",
        age: 39,
        gender: "Male",
        phone: "9666123450",
        bloodGroup: "A-",
        address: "21 Begumpet Greenlands Colony, Hyderabad, Telangana",
        healthProblem: "Lumbar Disc Herniation",
        doctor: "Dr. Vikram Singh",
        dateOfJoining: "2026-11-26",
        status: "Active Treatment"
    },
    {
        id: "PAT008",
        name: "Divya Menon",
        age: 31,
        gender: "Female",
        phone: "9550987654",
        bloodGroup: "O+",
        address: "104 Kukatpally Housing Board, Hyderabad, Telangana",
        healthProblem: "Seasonal Viral Fever & Sinusitis",
        doctor: "Dr. Priya Sharma",
        dateOfJoining: "2026-11-28",
        status: "Recovered"
    },
    {
        id: "PAT009",
        name: "Rohan Deshmukh",
        age: 44,
        gender: "Male",
        phone: "9440112299",
        bloodGroup: "B+",
        address: "55 Secunderabad Marredpally, Hyderabad, Telangana",
        healthProblem: "Post-Arthroscopy Shoulder Rehab",
        doctor: "Dr. Vikram Singh",
        dateOfJoining: "2026-11-29",
        status: "Physiotherapy"
    },
    {
        id: "PAT010",
        name: "Ananya Iyer",
        age: 36,
        gender: "Female",
        phone: "9391122334",
        bloodGroup: "A+",
        address: "14 Somajiguda Raj Bhavan Road, Hyderabad, Telangana",
        healthProblem: "Palpitations & Preventive Cardiac Care",
        doctor: "Dr. Arjun Kumar",
        dateOfJoining: "2026-12-01",
        status: "Active Treatment"
    }
];

function escapeCsv(value) {
    const str = String(value ?? "");
    if (/[",\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

export async function downloadPatientListCsv() {
    try {
        const response = await fetch(getExportCsvUrl());
        if (response.ok) {
            const csvText = await response.text();
            const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", "medicare-patient-list.csv");
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            return "backend";
        }
    } catch {
        // Fallback to local sample rows when backend is offline
    }

    const headers = [
        "Patient ID",
        "Patient Name",
        "Age",
        "Gender",
        "Phone Number",
        "Blood Group",
        "Address",
        "Health Problem",
        "Consulting Doctor",
        "Date of Joining",
        "Status"
    ];

    const rows = dummyPatients.map((p) =>
        [
            p.id,
            p.name,
            p.age,
            p.gender,
            p.phone,
            p.bloodGroup,
            p.address,
            p.healthProblem,
            p.doctor,
            p.dateOfJoining,
            p.status
        ]
            .map(escapeCsv)
            .join(",")
    );

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "medicare-patient-list.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}
