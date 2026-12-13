import { Router } from "express";
import {
    createItem,
    deleteItem,
    getCollection,
    getItemById,
    updateItem
} from "../db/store.js";
import { extractAdmin, requireAdmin } from "../utils/auth.js";

const passThrough = (_req, _res, next) => next();

export function createCrudRouter(resourceName, options = {}) {
    const router = Router();
    const {
        beforeCreate,
        beforeUpdate,
        protectReads = true,
        protectCreate = true,
        protectUpdate = true,
        protectDelete = true
    } = options;

    const readGuard = protectReads ? requireAdmin : passThrough;
    const createGuard = protectCreate ? requireAdmin : passThrough;
    const updateGuard = protectUpdate ? requireAdmin : passThrough;
    const deleteGuard = protectDelete ? requireAdmin : passThrough;

    router.get("/", readGuard, async (req, res, next) => {
        try {
            let items = await getCollection(resourceName);
            const { search = "", status = "", department = "" } = req.query;

            if (search.trim()) {
                const q = search.trim().toLowerCase();
                items = items.filter((item) =>
                    JSON.stringify(item).toLowerCase().includes(q)
                );
            }

            if (status && status !== "All") {
                items = items.filter(
                    (item) => String(item.status || "").toLowerCase() === status.toLowerCase()
                );
            }

            if (department && department !== "All") {
                items = items.filter(
                    (item) =>
                        String(item.department || item.specialty || "").toLowerCase() ===
                        department.toLowerCase()
                );
            }

            res.json({ data: items, count: items.length });
        } catch (err) {
            next(err);
        }
    });

    router.get("/:id", readGuard, async (req, res, next) => {
        try {
            const found = await getItemById(resourceName, req.params.id);
            if (!found) {
                return res.status(404).json({ error: `${resourceName} item not found.` });
            }
            res.json({ data: found });
        } catch (err) {
            next(err);
        }
    });

    router.post("/", createGuard, async (req, res, next) => {
        try {
            const items = await getCollection(resourceName);
            let payload = { ...req.body };

            if (beforeCreate) {
                const result = beforeCreate(payload, items);
                if (result?.error) {
                    return res.status(400).json({ error: result.error });
                }
                payload = result?.data || payload;
            }

            const admin = req.admin || extractAdmin(req);
            const actorMeta = admin
                ? { source: "admin", actor: admin.name }
                : {
                      source: "website",
                      actor: payload.patient || payload.name || "Website Visitor"
                  };

            const newItem = await createItem(resourceName, payload, actorMeta);
            res.status(201).json({ data: newItem });
        } catch (err) {
            next(err);
        }
    });

    router.put("/:id", updateGuard, async (req, res, next) => {
        try {
            const existing = await getItemById(resourceName, req.params.id);
            if (!existing) {
                return res.status(404).json({ error: `${resourceName} item not found.` });
            }

            const items = await getCollection(resourceName);
            let payload = { ...req.body };

            if (beforeUpdate) {
                const result = beforeUpdate(payload, existing, items);
                if (result?.error) {
                    return res.status(400).json({ error: result.error });
                }
                payload = result?.data || payload;
            }

            const admin = req.admin || extractAdmin(req);
            const updatedItem = await updateItem(resourceName, req.params.id, payload, {
                source: admin ? "admin" : "website",
                actor: admin?.name || "System"
            });
            res.json({ data: updatedItem });
        } catch (err) {
            next(err);
        }
    });

    router.delete("/:id", deleteGuard, async (req, res, next) => {
        try {
            const admin = req.admin || extractAdmin(req);
            const deleted = await deleteItem(resourceName, req.params.id, {
                source: admin ? "admin" : "website",
                actor: admin?.name || "System"
            });
            if (!deleted) {
                return res.status(404).json({ error: `${resourceName} item not found.` });
            }
            res.json({ deleted: true, id: deleted.id });
        } catch (err) {
            next(err);
        }
    });

    return router;
}
