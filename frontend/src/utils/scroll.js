export const sectionIds = [
    "overview",
    "patients",
    "doctors",
    "appointments",
    "availability",
    "billing",
    "records",
    "history"
];

export function scrollToSection(sectionId) {
    const el = document.getElementById(sectionId);
    if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
}
