import { useEffect, useState } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { ArrowUp } from "lucide-react";

import Header from "./components/Header";
import Footer from "./components/Footer";
import ProtectedAdminRoute from "./components/ProtectedAdminRoute";
import AdminLayout from "./components/AdminLayout";
import { scrollToSection, sectionIds } from "./utils/scroll";

// Public-facing website pages (one dedicated file per section/page)
import HomePage from "./pages/public/HomePage";
import DepartmentsPage from "./pages/public/DepartmentsPage";
import DoctorsPage from "./pages/public/DoctorsPage";
import BookAppointmentPage from "./pages/public/BookAppointmentPage";
import DoctorSchedulesPage from "./pages/public/DoctorSchedulesPage";
import HealthPackagesPage from "./pages/public/HealthPackagesPage";
import LabReportsPage from "./pages/public/LabReportsPage";
import FaqPage from "./pages/public/FaqPage";
import NotFoundPage from "./pages/public/NotFoundPage";

// Admin console pages (one dedicated file per admin page)
import AdminLoginPage from "./pages/admin/AdminLoginPage";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminPatientsPage from "./pages/admin/AdminPatientsPage";
import AdminDoctorsPage from "./pages/admin/AdminDoctorsPage";
import AdminAppointmentsPage from "./pages/admin/AdminAppointmentsPage";
import AdminRecordsPage from "./pages/admin/AdminRecordsPage";
import AdminAvailabilityPage from "./pages/admin/AdminAvailabilityPage";
import AdminBillingPage from "./pages/admin/AdminBillingPage";
import AdminPaymentsPage from "./pages/admin/AdminPaymentsPage";
import AdminHistoryPage from "./pages/admin/AdminHistoryPage";
import AdminMailsPage from "./pages/admin/AdminMailsPage";
import AdminActivityPage from "./pages/admin/AdminActivityPage";
import AdminNotFoundPage from "./pages/admin/AdminNotFoundPage";

import "./App.css";

const pathToSection = {
  "/": "overview",
  "/overview": "overview",
  "/patients": "patients",
  "/doctors": "doctors",
  "/appointments": "appointments",
  "/availability": "availability",
  "/billing": "billing",
  "/records": "records",
  "/history": "history"
};

function ScrollHomePage({ onSectionChange }) {
  const location = useLocation();
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("");

  useEffect(() => {
    const targetId = pathToSection[location.pathname];
    if (targetId && targetId !== "overview") {
      setTimeout(() => scrollToSection(targetId), 100);
    } else if (location.pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [location.pathname]);

  useEffect(() => {
    const sectionElements = sectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            onSectionChange(entry.target.id);
          }
        });
      },
      { rootMargin: "-25% 0px -60% 0px", threshold: 0.05 }
    );

    sectionElements.forEach((el) => spyObserver.observe(el));

    const revealElements = document.querySelectorAll(".scroll-section");
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
          } else {
            entry.target.classList.remove("in-view");
          }
        });
      },
      { threshold: 0.01, rootMargin: "40px 0px 40px 0px" }
    );

    revealElements.forEach((el) => revealObserver.observe(el));

    return () => {
      spyObserver.disconnect();
      revealObserver.disconnect();
    };
  }, [onSectionChange]);

  const handleSelectDoctor = (doctorName, deptName) => {
    setSelectedDoctor(doctorName);
    setSelectedDepartment(deptName);
  };

  const handleSelectDepartment = (deptName) => {
    setSelectedDepartment(deptName);
    setSelectedDoctor("");
  };

  return (
    <>
      <section id="overview" className="scroll-section in-view">
        <HomePage />
      </section>

      <section id="patients" className="scroll-section alt-bg">
        <DepartmentsPage onSelectDepartment={handleSelectDepartment} />
      </section>

      <section id="doctors" className="scroll-section">
        <DoctorsPage onSelectDoctor={handleSelectDoctor} />
      </section>

      <section id="appointments" className="scroll-section alt-bg">
        <BookAppointmentPage
          key={`${selectedDoctor}-${selectedDepartment}`}
          prefillDoctor={selectedDoctor}
          prefillDepartment={selectedDepartment}
        />
      </section>

      <section id="availability" className="scroll-section">
        <DoctorSchedulesPage onSelectDoctor={handleSelectDoctor} />
      </section>

      <section id="billing" className="scroll-section alt-bg">
        <HealthPackagesPage onSelectDepartment={handleSelectDepartment} />
      </section>

      <section id="records" className="scroll-section">
        <LabReportsPage />
      </section>

      <section id="history" className="scroll-section alt-bg">
        <FaqPage />
      </section>
    </>
  );
}

function HospitalWebsite() {
  const [activeSection, setActiveSection] = useState("overview");
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showBackTop, setShowBackTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress =
        docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
      setScrollProgress(progress);
      setShowBackTop(scrollTop > 420);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const selector =
      ".media-card, .impact-counter-card, .surface-card, .testimonial-card, .faq-item";

    const handlePointerMove = (e) => {
      const card = e.target.closest?.(selector);
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--cx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--cy", `${e.clientY - rect.top}px`);
    };

    document.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => document.removeEventListener("pointermove", handlePointerMove);
  }, []);

  return (
    <div className="site-shell">
      <Header activeSection={activeSection} scrollProgress={scrollProgress} />

      <main className="site-main">
        <ScrollHomePage onSectionChange={setActiveSection} />
      </main>

      <Footer />

      {showBackTop && (
        <button
          type="button"
          className="back-to-top"
          aria-label="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          <ArrowUp size={18} />
        </button>
      )}
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* All CRUD management operations live strictly behind Admin authentication */}
        <Route element={<ProtectedAdminRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="patients" element={<AdminPatientsPage />} />
            <Route path="doctors" element={<AdminDoctorsPage />} />
            <Route path="appointments" element={<AdminAppointmentsPage />} />
            <Route path="records" element={<AdminRecordsPage />} />
            <Route path="availability" element={<AdminAvailabilityPage />} />
            <Route path="billing" element={<AdminBillingPage />} />
            <Route path="payments" element={<AdminPaymentsPage />} />
            <Route path="history" element={<AdminHistoryPage />} />
            <Route path="mails" element={<AdminMailsPage />} />
            <Route path="activity" element={<AdminActivityPage />} />
            <Route path="*" element={<AdminNotFoundPage />} />
          </Route>
        </Route>

        {Object.keys(pathToSection).map((publicPath) => (
          <Route key={publicPath} path={publicPath} element={<HospitalWebsite />} />
        ))}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
