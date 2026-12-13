# MediCare — Smart Hospital Management System

A full-stack, real-time **Hospital Management System** built with **React 19 + Vite 8**, **Node.js + Express**, **MongoDB Atlas (Mongoose)**, **Server-Sent Events (SSE)**, **Gmail SMTP OTP Verification**, and **Razorpay Test Checkout**.

The project cleanly separates a **Public Patient Portal** (`frontend/src/pages/public/`) from a **JWT-Protected Admin Command Console** (`frontend/src/pages/admin/`), synchronized live over SSE (`/api/events`) whenever records change in MongoDB.

---

## Key Features

### Public Patient Portal (`/`)
- **Home & Live KPI Hero (`HomePage.jsx`)**: Looping hospital video backdrop, cursor-tracking spotlight effect, animated live counters synced from MongoDB (`/api/stats`), and quick Patient CSV export.
- **Departments & Specialists (`DepartmentsPage.jsx`, `DoctorsPage.jsx`)**: Interactive department & doctor directory with specialty filtering and one-click consultation pre-fill.
- **OTP-Verified Appointment Booking (`BookAppointmentPage.jsx`)**:
  1. Validates patient email & sends a **6-digit verification OTP** over Gmail SMTP (`nodemailer`).
  2. Verifies OTP (stored in MongoDB with a 10-minute expiry).
  3. Supports online **Razorpay Test Checkout** (`rzp_test_*`, zero real deduction) or **Pay at Desk**, issues an `MC-XXXX` booking pass, and dispatches an automatic confirmation email to the assigned doctor.
- **Weekly OPD Schedules (`DoctorSchedulesPage.jsx`)**: Live doctor timings synced over SSE with "Available Today" and department filters.
- **Health Checkup Packages & Cost Estimator (`HealthPackagesPage.jsx`)**: Preventive care packages, custom test estimator, and Razorpay Test payment or pending estimate capture.
- **Real-Time Lab Reports & Downloads (`LabReportsPage.jsx`)**: Patient ID lookup (`PAT001`, `PAT002`, etc.) merging hospital header details, clinical problems, diagnosis, medicines, and billing totals—with 1-click **HTML Download** and **Print / Save as PDF**.
- **Testimonials, FAQ & 404 Guard (`FaqPage.jsx`, `NotFoundPage.jsx`)**: Interactive FAQ accordion and clean HTTP 404 fallback page.

### Admin Command Console (`/admin`)
All management routes are strictly protected behind backend HMAC-SHA256 JWT authentication (`ProtectedAdminRoute.jsx` + `requireAdmin` middleware):
- **Admin Login (`AdminLoginPage.jsx`)**: Credentials are managed strictly inside `backend/.env` (never exposed in the frontend UI), salted & hashed with Node `crypto.scryptSync`, verified with `crypto.timingSafeEqual`, and automatically synced to MongoDB (`ADM001`).
- **Live Analytics Dashboard (`AdminDashboardPage.jsx`)**: Real-time KPI cards (Registered Patients, Specialists, Appointments, Billed/Collected Revenue), Recharts **Donut/Pie** & **Bar** charts, and live activity feed.
- **8 Full CRUD Modules + Detail Popups (`DetailModal.jsx`)**:
  - `AdminPatientsPage.jsx` — Patient registration, auto-age calculation, CSV export
  - `AdminDoctorsPage.jsx` — Doctor directory, fees, timings, registered emails
  - `AdminAppointmentsPage.jsx` — Incoming bookings queue, 1-click **Approve**, OTP & payment badges
  - `AdminRecordsPage.jsx` — **Real-Time Report Generator** (creates clinical record + billing invoice together + download/print)
  - `AdminAvailabilityPage.jsx` — Weekly OPD schedule manager with day checkboxes
  - `AdminBillingPage.jsx` — Invoice manager with automatic total/balance/status math
  - `AdminPaymentsPage.jsx` — Razorpay Test orders & verified transaction ledger
  - `AdminHistoryPage.jsx` — Completed/cancelled consultation archive
- **Observability & Audit Logs**:
  - `AdminMailsPage.jsx` — SMTP patient OTP & doctor notification email logs
  - `AdminActivityPage.jsx` — Real-time website & admin audit trail
  - `AdminNotFoundPage.jsx` — Protected 404 view inside the sticky `AdminLayout`

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React `^19.3.1`, Vite `^8.4.0`, React Router `^7.9.6`, Recharts `^3.2.1`, Lucide React `^0.468.0`, Custom Responsive CSS |
| **Backend** | Node.js (ES Modules), Express `^4.21.2`, CORS `^2.8.5`, dotenv `^18.0.10` |
| **Database** | MongoDB Atlas + Mongoose `^9.13.1` (13 collections) |
| **Auth & Security** | Custom HMAC-SHA256 JWT + `crypto.scryptSync` + `timingSafeEqual`, `no-store` / ETag disabled API headers |
| **Email & Payments** | Nodemailer `^10.6.2` (Gmail SMTP Port 465 SSL with IPv4 DNS resolution), Razorpay Orders API (`https://api.razorpay.com/v1/orders`) + Built-In Test Checkout |
| **Real-Time Sync** | Native Server-Sent Events (`EventSource` on `/api/events` backed by Node `EventEmitter`) |

---

## Project Structure

```text
hospital-management/
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example              # Environment template (copy to backend/.env)
│   ├── .gitignore
│   ├── package.json
│   └── src/
│       ├── server.js             # Express app, anti-304 headers, SSE /api/events, API & SPA routing
│       ├── db/
│       │   ├── models.js         # 13 Mongoose schemas (Patient, Doctor, Appointment, Record, Bill, Payment, ...)
│       │   ├── seedData.js       # Initial seeded hospital records, doctors, schedules & invoices
│       │   └── store.js          # DB connection, CRUD helpers, monotonic IDs, activity logger & SSE emitter
│       ├── routes/
│       │   ├── createCrudRouter.js # Reusable DRY CRUD router factory with role guards
│       │   ├── admin.js          # /api/admin login, logout, /me, mails & activities
│       │   ├── appointments.js   # Gmail OTP verification + booking + doctor alerts
│       │   ├── availability.js   # Doctor OPD schedule CRUD
│       │   ├── billing.js        # Invoices + public cost estimate requests
│       │   ├── doctors.js        # Doctor directory CRUD
│       │   ├── history.js        # Consultation history CRUD
│       │   ├── patients.js       # Patient registration CRUD + CSV export
│       │   ├── payments.js       # Razorpay test order creation, HMAC verification & CRUD
│       │   └── records.js        # Enriched patient report lookup, HTML download & report generator
│       └── utils/
│           ├── auth.js           # scrypt hashing & HMAC-SHA256 JWT helpers
│           └── mailer.js         # IPv4-resolved Gmail SMTP transporter & Razorpay config loader
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js            # Dev proxy (/api -> 127.0.0.1:5000), direct /api/events SSE & /favicon.ico handlers
    ├── public/
    │   ├── hospital-logo.jpg
    │   └── videos/hospital-hero.mp4
    └── src/
        ├── App.jsx               # Public section routes, protected /admin routes & 404 fallbacks
        ├── App.css               # Responsive design system (desktop, tablet & mobile breakpoints)
        ├── index.css             # CSS reset, typography & theme variables
        ├── main.jsx
        ├── api/client.js         # Fetch wrapper (no-store, retries) & shared multiplexed EventSource
        ├── hooks/useRealtimeResource.js # Live auto-refreshing data hook via SSE
        ├── components/           # Header, Footer, AdminLayout, ModuleShell, DetailModal, ProtectedAdminRoute, RazorpayWindow
        ├── utils/                # doctorPhotos, patientDownload, razorpay, reportDownload, scroll
        └── pages/
            ├── public/           # 1 dedicated file per public page (HomePage, DepartmentsPage, DoctorsPage, BookAppointmentPage, DoctorSchedulesPage, HealthPackagesPage, LabReportsPage, FaqPage, NotFoundPage)
            └── admin/            # 1 dedicated file per admin page (AdminLoginPage, AdminDashboardPage, AdminPatientsPage, AdminDoctorsPage, AdminAppointmentsPage, AdminRecordsPage, AdminAvailabilityPage, AdminBillingPage, AdminPaymentsPage, AdminHistoryPage, AdminMailsPage, AdminActivityPage, AdminNotFoundPage)
```

---

## How It Works (Architecture Flow)

1. **Frontend → Vite Proxy → Express API**:
   - In development (`http://localhost:5173`), Vite forwards `/api/*` REST requests to `http://127.0.0.1:5000` and streams `/api/events` directly so tab refreshes/closes do not produce `ECONNRESET` proxy logs.
   - Express disables weak ETags and sets `Cache-Control: no-store` on API responses so browsers never return stale `304` cached data.
2. **Database & Real-Time Live Sync**:
   - Every create/update/delete operation in `store.js` persists to MongoDB Atlas, writes an audit entry to `activities`, and emits a `hospital-update` event on `hospitalEvents`.
   - Frontend components subscribe via one shared `EventSource` (`subscribeHospitalEvents` / `useRealtimeResource`) and refresh automatically across all open tabs.
3. **Booking, OTP & Razorpay Flow**:
   - `POST /api/appointments/send-verification` generates a 6-digit OTP, saves its 10-minute expiry in MongoDB `verifications`, and sends the email via Gmail SMTP.
   - `POST /api/payments/razorpay/create-order` creates a real Razorpay Test Order via `api.razorpay.com/v1/orders` (or built-in sandbox if keys are omitted). `POST /api/payments/razorpay/verify` verifies the HMAC-SHA256 signature, captures the payment, generates a `Paid` invoice, and notifies the doctor/patient.

---

## Getting Started (Local Setup)

### Prerequisites
- **Node.js** v18+ (tested with Node 20+ / v24)
- **MongoDB Atlas** cluster URI (or local MongoDB instance)
- *(Optional)* **Gmail App Password** (16-character App Password with 2FA enabled) for live SMTP OTP delivery
- *(Optional)* **Razorpay Test Keys** (`rzp_test_...`) from Razorpay Dashboard

### 1. Configure Backend Environment Variables
Copy `backend/.env.example` to `backend/.env` and fill in your credentials:

```bash
cd hospital-management/backend
cp .env.example .env
```

Edit `backend/.env`:
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/medicare_hospital?retryWrites=true&w=majority&compressors=zlib
ADMIN_SECRET=change_this_to_a_strong_secret

# Real Gmail SMTP (for live OTP & Doctor email delivery)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=yourhospital@gmail.com
SMTP_PASS=your_16_char_gmail_app_password

# Razorpay Test Keys (leave blank to use built-in Razorpay Test Sandbox)
RAZORPAY_KEY_ID=rzp_test_your_key_id
RAZORPAY_KEY_SECRET=your_razorpay_test_secret

# Admin Credentials (loaded strictly on backend, never exposed in frontend)
ADMIN_USERNAME=admin1
ADMIN_EMAIL=admin@medicare.com
ADMIN_NAME=Dr. Admin Superintendent
ADMIN_PASSWORD=choose_a_strong_password
```

> **Note:** Never commit `.env` to GitHub. It is already ignored by `.gitignore`.

### 2. Install Dependencies

Open two terminals (or install one after another):

```bash
# Install backend dependencies
cd hospital-management/backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 3. Commands to Run

Start the **Backend API** first (Terminal 1):
```bash
cd hospital-management/backend
npm run dev       # Development with auto-restart (node --watch src/server.js)
# OR: npm start   # Standard Node server (node src/server.js)
```
Backend runs at `http://localhost:5000` (health check: `GET http://localhost:5000/api/health`).

Start the **Frontend Vite Server** second (Terminal 2):
```bash
cd hospital-management/frontend
npm run dev
```
Open **`http://localhost:5173`** for the Public Portal and **`http://localhost:5173/admin/login`** for the Admin Console.

### Other Useful Commands

```bash
# Lint frontend code (ESLint)
cd hospital-management/frontend
npm run lint

# Build frontend for production (outputs to frontend/dist/)
npm run build

# Preview built production bundle
npm run preview
```

*(When `frontend/dist` is built via `npm run build`, running `npm start` inside `backend/` also serves the production frontend directly on `http://localhost:5000`.)*

---

## Key REST API Endpoints

- **Health & Realtime**: `GET /api/health`, `GET /api/stats`, `GET /api/events` (SSE)
- **Admin & Auth**: `POST /api/admin/login`, `GET /api/admin/me`, `POST /api/admin/logout`, `GET /api/admin/activities`, `GET /api/admin/mails`
- **Public & Admin CRUD**:
  - `GET /api/doctors` (public) | `POST/PUT/DELETE /api/doctors/:id` (admin)
  - `GET /api/availability` (public) | `POST/PUT/DELETE /api/availability/:id` (admin)
  - `GET/POST/PUT/DELETE /api/patients` (admin) + `GET /api/patients/export/csv`
  - `POST /api/appointments/send-verification`, `POST /api/appointments/verify-email`, `POST /api/appointments` (public) | `GET/PUT/DELETE /api/appointments` (admin)
  - `GET /api/records/public-ids`, `GET /api/records/patient/:patientId`, `GET /api/records/patient/:patientId/download` (public) | `POST /api/records/generate`, `GET/PUT/DELETE /api/records` (admin)
  - `POST /api/billing/estimate` (public) | `GET/POST/PUT/DELETE /api/billing` (admin)
  - `POST /api/payments/razorpay/create-order`, `POST /api/payments/razorpay/verify` (public) | `GET/POST/PUT/DELETE /api/payments` (admin)
  - `GET/POST/PUT/DELETE /api/history` (admin)

---

## Pushing to GitHub

Run these commands inside `hospital-management/`:

```bash
cd hospital-management
git init
git add .
git status          # Confirm backend/.env and node_modules/ are NOT listed
git commit -m "Initial commit: MediCare Hospital Management System"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```
