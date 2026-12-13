import doctorArjun from "../assets/photos/doctor-arjun.jpg";
import doctorAnjali from "../assets/photos/doctor-anjali.jpg";
import doctorVikram from "../assets/photos/doctor-vikram.jpg";
import doctorPriya from "../assets/photos/doctor-priya.jpg";

const PHOTO_POOL = [doctorArjun, doctorAnjali, doctorVikram, doctorPriya];

export function resolveDoctorPhoto(name = "", specialty = "", index = 0) {
  const lowerName = String(name).toLowerCase();
  const lowerSpec = String(specialty).toLowerCase();

  if (lowerName.includes("arjun") || lowerSpec.includes("cardio")) return doctorArjun;
  if (lowerName.includes("anjali") || lowerSpec.includes("neuro")) return doctorAnjali;
  if (lowerName.includes("vikram") || lowerSpec.includes("ortho")) return doctorVikram;
  if (lowerName.includes("priya") || lowerSpec.includes("derma")) return doctorPriya;

  return PHOTO_POOL[Math.abs(Number(index) || 0) % PHOTO_POOL.length];
}
