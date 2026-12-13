import { createCrudRouter } from "./createCrudRouter.js";

const availabilityRouter = createCrudRouter("schedules", {
    protectReads: false,
    protectCreate: true,
    protectUpdate: true,
    protectDelete: true,
    beforeCreate: (body) => {
        if (!body.doctor || !body.department) {
            return { error: "Doctor and department are required." };
        }
        if (!Array.isArray(body.days) || body.days.length === 0) {
            return { error: "Select at least one working day." };
        }
        if (!body.startTime || !body.endTime || body.endTime <= body.startTime) {
            return { error: "End time must be later than start time." };
        }
        return {
            data: {
                ...body,
                status: body.status || "Available"
            }
        };
    },
    beforeUpdate: (body, existing) => {
        const start = body.startTime || existing.startTime;
        const end = body.endTime || existing.endTime;
        if (end <= start) {
            return { error: "End time must be later than start time." };
        }
        return { data: body };
    }
});

export default availabilityRouter;
