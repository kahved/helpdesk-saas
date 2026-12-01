import type { Request, Response } from "express";
import { getTicketDetail, listTicketMessages, listTickets } from "../services/ticket.service.js";
import type { TicketPriority } from "../types/ticket.types.js";

function parseTicketId(rawId: string, res: Response): number | null {
    const id = Number(rawId);
    if (!/^\d+$/.test(rawId) || id < 1 || id > 2_147_483_647) {
        res.status(400).json({ message: "Invalid ticket ID. Expected a positive 32-bit integer." });
        return null;
    }
    return id;
}

export async function getTicket(req: Request<{ id: string }>, res: Response): Promise<void> {
    const id = parseTicketId(req.params.id, res);
    if (id === null) return;

    const ticket = await getTicketDetail(id);
    if (ticket === null) {
        res.status(404).json({ message: "Ticket not found." });
        return;
    }

    res.status(200).json(ticket);
}

export async function getTicketMessages(req: Request<{ id: string }>, res: Response): Promise<void> {
    res.set("Cache-Control", "no-store");
    const id = parseTicketId(req.params.id, res);
    if (id === null) return;

    const messages = await listTicketMessages(id);
    if (messages === null) {
        res.status(404).json({ message: "Ticket not found." });
        return;
    }

    res.status(200).json(messages);
}

function isTicketPriority(value: unknown): value is TicketPriority {
    return value === "low" || value === "medium" || value === "high" || value === "urgent";
}

export async function getTickets(req: Request, res: Response): Promise<void> {
    const { priority } = req.query;
    if (priority !== undefined && !isTicketPriority(priority)) {
        res.status(400).json({ message: "Invalid priority. Expected low, medium, high, or urgent." });
        return;
    }

    const tickets = await listTickets(priority);
    res.status(200).json(tickets);
}

