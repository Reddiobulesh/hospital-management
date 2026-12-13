import { createCrudRouter } from "./createCrudRouter.js";

const historyRouter = createCrudRouter("history", {
    protectReads: true,
    protectCreate: true,
    protectUpdate: true,
    protectDelete: true,
    beforeCreate: (body) => {
        if (!body.patient || !body.doctor || !body.date) {
            return { error: "Patient, doctor, and date are required." };
        }
        return {
            data: {
                ...body,
                type: body.type || "Consultation",
                status: body.status || "Completed"
            }
        };
    }
});

export default historyRouter;
