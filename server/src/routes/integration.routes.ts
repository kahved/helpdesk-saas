import { createHash, timingSafeEqual } from "node:crypto";
import { json, Router, type RequestHandler } from "express";
import { postIntegrationTicket } from "../controllers/integration.controller.js";

const requireIntegrationKey: RequestHandler = (req, res, next) => {
    const expected = process.env.INTEGRATION_API_KEY;
    const supplied = req.get("X-API-Key");
    if (!expected?.trim() || !supplied || !timingSafeEqual(digest(expected), digest(supplied))) {
        res.status(401).json({ message: "Unauthorized" });
        return;
    }
    next();
};

function digest(key: string): Buffer {
    return createHash("sha256").update(key).digest();
}

export const integrationRouter = Router();
integrationRouter.post("/tickets", requireIntegrationKey, json(), postIntegrationTicket);
