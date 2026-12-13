import { API_BASE_URL } from "../api/client";

export async function downloadFullHospitalReport(patientId) {
    const cleanId = String(patientId || "").trim();
    if (!cleanId) return;

    const url = `${API_BASE_URL}/records/patient/${encodeURIComponent(cleanId)}/download`;
    const response = await fetch(url);
    if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || "Could not download hospital report.");
    }

    const html = await response.text();
    const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.setAttribute("download", `MediCare-Report-${cleanId.toUpperCase()}.html`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
}

export async function printFullHospitalReport(patientId) {
    const cleanId = String(patientId || "").trim();
    if (!cleanId) return;

    const url = `${API_BASE_URL}/records/patient/${encodeURIComponent(cleanId)}/download?format=json`;
    const response = await fetch(url);
    if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || "Could not load printable report.");
    }

    const payload = await response.json();
    const win = window.open("", "_blank", "width=900,height=720");
    if (!win) {
        await downloadFullHospitalReport(cleanId);
        return;
    }
    win.document.open();
    win.document.write(payload.html);
    win.document.close();
    win.focus();
    setTimeout(() => {
        win.print();
    }, 300);
}
