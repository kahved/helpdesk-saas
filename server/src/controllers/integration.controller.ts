import type { Request, Response } from "express";
import { createIntegrationTicket } from "../services/integration.service.js";
import type { IntegrationTicketInput } from "../types/integration.types.js";

function isNonBlankText(value: unknown): value is string {
    return typeof value === "string" && value.trim().length > 0 && !value.includes("\u0000");
}

function parseInput(body: unknown): IntegrationTicketInput | undefined {
    if (typeof body !== "object" || body === null || Array.isArray(body)) return;

    const { externalId, customerEmail, subject, message, severity } = body as Record<string, unknown>;
    if (!isNonBlankText(externalId) || !isNonBlankText(customerEmail)
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())
        || !isNonBlankText(subject) || !isNonBlankText(message)
        || (severity !== "low" && severity !== "medium" && severity !== "high" && severity !== "urgent")) {
        return;
    }
    return { externalId, customerEmail: customerEmail.trim(), subject, message, severity };
}

export async function postIntegrationTicket(req: Request, res: Response): Promise<void> {
    const input = parseInput(req.body);
    if (!input) {
        res.status(400).json({ message: "Invalid integration ticket data" });
        return;
    }

    const result = await createIntegrationTicket(input);
    if (!result) {
        res.status(404).json({ message: "Customer not found" });
        return;
    }
    res.status(result.created ? 201 : 200).json({ id: result.id });
}
