# MediCare Frontend (React + Vite)

Frontend client for **MediCare — Smart Hospital Management System**.  
See the main project documentation in [../README.md](../README.md) for full architecture, backend setup, environment variables, and API endpoints.

## Page Folder Layout

- `src/pages/public/` — Dedicated file per public website section (`HomePage.jsx`, `DepartmentsPage.jsx`, `DoctorsPage.jsx`, `BookAppointmentPage.jsx`, `DoctorSchedulesPage.jsx`, `HealthPackagesPage.jsx`, `LabReportsPage.jsx`, `FaqPage.jsx`, `NotFoundPage.jsx`)
- `src/pages/admin/` — Dedicated file per Admin Console page (`AdminLoginPage.jsx`, `AdminDashboardPage.jsx`, `AdminPatientsPage.jsx`, `AdminDoctorsPage.jsx`, `AdminAppointmentsPage.jsx`, `AdminRecordsPage.jsx`, `AdminAvailabilityPage.jsx`, `AdminBillingPage.jsx`, `AdminPaymentsPage.jsx`, `AdminHistoryPage.jsx`, `AdminMailsPage.jsx`, `AdminActivityPage.jsx`, `AdminNotFoundPage.jsx`)

## Commands

```bash
npm install
npm run dev      # Start Vite dev server at http://localhost:5173
npm run lint     # Run ESLint checks
npm run build    # Build production bundle into dist/
npm run preview  # Preview production build
```
