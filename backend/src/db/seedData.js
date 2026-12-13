export const initialSeedData = {
    patients: [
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
    ],
    doctors: [
        {
            id: 1,
            name: "Dr. Arjun Kumar",
            specialization: "Senior Interventional Cardiologist",
            department: "Cardiology",
            qualification: "MBBS, MD, DM (Cardiology)",
            experience: 12,
            phone: "9876543210",
            email: "arjun@medicare.com",
            timing: "09:30 AM – 04:30 PM",
            fee: 800,
            available: true
        },
        {
            id: 2,
            name: "Dr. Anjali Rao",
            specialization: "Consultant Neurologist",
            department: "Neurology",
            qualification: "MBBS, MD, DM (Neurology)",
            experience: 10,
            phone: "9876543211",
            email: "anjali@medicare.com",
            timing: "10:00 AM – 05:00 PM",
            fee: 900,
            available: true
        },
        {
            id: 3,
            name: "Dr. Vikram Singh",
            specialization: "Chief Joint & Spine Surgeon",
            department: "Orthopedics",
            qualification: "MBBS, MS (Ortho)",
            experience: 15,
            phone: "9876543212",
            email: "vikram@medicare.com",
            timing: "11:00 AM – 03:30 PM",
            fee: 850,
            available: false
        },
        {
            id: 4,
            name: "Dr. Priya Sharma",
            specialization: "Senior Dermatologist",
            department: "Dermatology",
            qualification: "MBBS, MD, DDVL",
            experience: 8,
            phone: "9876543213",
            email: "priya@medicare.com",
            timing: "10:30 AM – 06:00 PM",
            fee: 650,
            available: true
        }
    ],
    appointments: [
        {
            id: 1,
            bookingId: "MC-4812",
            patient: "Rahul Sharma",
            phone: "9876543210",
            department: "Cardiology",
            doctor: "Dr. Arjun Kumar",
            date: "2026-12-02",
            time: "09:30 AM",
            type: "In-Person Consultation",
            status: "Confirmed"
        },
        {
            id: 2,
            bookingId: "MC-5190",
            patient: "Priya Reddy",
            phone: "9876501234",
            department: "Neurology",
            doctor: "Dr. Anjali Rao",
            date: "2026-12-02",
            time: "11:00 AM",
            type: "Follow-up",
            status: "Pending"
        },
        {
            id: 3,
            bookingId: "MC-3744",
            patient: "Kiran Kumar",
            phone: "9849011223",
            department: "Orthopedics",
            doctor: "Dr. Vikram Singh",
            date: "2026-12-03",
            time: "02:30 PM",
            type: "Check-up",
            status: "Completed"
        }
    ],
    records: [
        {
            id: 1,
            patientId: "PAT001",
            patient: "Rahul Sharma",
            age: 34,
            bloodGroup: "B+",
            department: "Cardiology",
            testName: "2D Echo & Lipid Profile",
            diagnosis: "Mild Hypertension",
            symptoms: "Elevated blood pressure, fatigue",
            medicine: "Amlodipine 5mg",
            doctor: "Dr. Arjun Kumar",
            date: "2026-12-01",
            status: "Verified & Ready",
            notes: "Normal sinus rhythm. Monitor BP daily and follow up in 30 days."
        },
        {
            id: 2,
            patientId: "PAT002",
            patient: "Priya Reddy",
            age: 29,
            bloodGroup: "O+",
            department: "Neurology",
            testName: "MRI Brain Screening",
            diagnosis: "Migraine",
            symptoms: "Headache, light sensitivity",
            medicine: "Sumatriptan PRN",
            doctor: "Dr. Anjali Rao",
            date: "2026-11-30",
            status: "Verified & Ready",
            notes: "Clear scan with no acute abnormalities. Continue hydration & rest."
        }
    ],
    schedules: [
        {
            id: 1,
            doctor: "Dr. Arjun Kumar",
            department: "Cardiology",
            days: ["Monday", "Tuesday", "Wednesday", "Friday", "Saturday"],
            startTime: "09:30",
            endTime: "16:30",
            status: "Available"
        },
        {
            id: 2,
            doctor: "Dr. Anjali Rao",
            department: "Neurology",
            days: ["Monday", "Wednesday", "Thursday", "Saturday"],
            startTime: "10:00",
            endTime: "17:00",
            status: "Available"
        },
        {
            id: 3,
            doctor: "Dr. Vikram Singh",
            department: "Orthopedics",
            days: ["Tuesday", "Thursday", "Friday"],
            startTime: "11:00",
            endTime: "15:30",
            status: "Unavailable"
        },
        {
            id: 4,
            doctor: "Dr. Priya Sharma",
            department: "Dermatology",
            days: ["Monday", "Tuesday", "Thursday", "Friday", "Saturday"],
            startTime: "10:30",
            endTime: "18:00",
            status: "Available"
        }
    ],
    bills: [
        {
            id: 1,
            invoice: "INV001",
            patient: "Rahul Sharma",
            date: "2026-12-01",
            consultation: 800,
            treatment: 1200,
            medicine: 500,
            total: 2500,
            paid: 2500,
            method: "UPI",
            status: "Paid"
        },
        {
            id: 2,
            invoice: "INV002",
            patient: "Priya Reddy",
            date: "2026-12-01",
            consultation: 650,
            treatment: 1000,
            medicine: 400,
            total: 2050,
            paid: 1050,
            method: "Cash",
            status: "Partial"
        },
        {
            id: 3,
            invoice: "INV003",
            patient: "Kiran Kumar",
            date: "2026-11-30",
            consultation: 850,
            treatment: 1500,
            medicine: 500,
            total: 2850,
            paid: 0,
            method: "Card",
            status: "Pending"
        }
    ],
    history: [
        {
            id: 1,
            patient: "Rahul Sharma",
            doctor: "Dr. Arjun Kumar",
            date: "2026-11-28",
            time: "10:00",
            type: "Consultation",
            status: "Completed",
            notes: "Regular cardiac check-up completed."
        },
        {
            id: 2,
            patient: "Priya Reddy",
            doctor: "Dr. Anjali Rao",
            date: "2026-11-27",
            time: "11:30",
            type: "Follow-up",
            status: "Completed",
            notes: "Migraine symptoms significantly improved."
        },
        {
            id: 3,
            patient: "Kiran Kumar",
            doctor: "Dr. Vikram Singh",
            date: "2026-11-26",
            time: "12:00",
            type: "Check-up",
            status: "Cancelled",
            notes: "Rescheduled at patient's request."
        },
        {
            id: 4,
            patient: "Sneha Patel",
            doctor: "Dr. Priya Sharma",
            date: "2026-11-25",
            time: "14:00",
            type: "Consultation",
            status: "Pending",
            notes: "Follow-up skin test pending."
        }
    ]
};
