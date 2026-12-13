import { createCrudRouter } from "./createCrudRouter.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const doctorsRouter = createCrudRouter("doctors", {
    protectReads: false,
    protectCreate: true,
    protectUpdate: true,
    protectDelete: true,
    beforeCreate: (body) => {
        if (!body.name || !body.department || !body.email) {
            return { error: "Doctor name, department, and registered email are required." };
        }
        if (!EMAIL_RE.test(String(body.email).trim())) {
            return { error: "Please enter a valid doctor email address." };
        }
        if (body.phone && !/^[0-9]{10}$/.test(String(body.phone))) {
            return { error: "Phone number must be 10 digits." };
        }
        return {
            data: {
                ...body,
                email: String(body.email).trim().toLowerCase(),
                experience: Number(body.experience || 1),
                fee: Number(body.fee || 500),
                available: body.available === true || body.available === "true",
                timing: body.timing || "09:30 AM – 04:30 PM"
            }
        };
    },
    beforeUpdate: (body) => {
        if (body.email !== undefined && !EMAIL_RE.test(String(body.email).trim())) {
            return { error: "Please enter a valid doctor email address." };
        }
        return {
            data: {
                ...body,
                ...(body.email !== undefined ? { email: String(body.email).trim().toLowerCase() } : {}),
                ...(body.experience !== undefined ? { experience: Number(body.experience) } : {}),
                ...(body.fee !== undefined ? { fee: Number(body.fee) } : {}),
                ...(body.available !== undefined
                    ? { available: body.available === true || body.available === "true" }
                    : {})
            }
        };
    }
});

export default doctorsRouter;
