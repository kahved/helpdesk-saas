import type { Request, Response } from "express";
import { getTicketDetail, listTickets } from "../services/ticket.service.js";
import type { TicketPriority } from "../types/ticket.types.js";

export async function getTicket(req: Request<{ id: string }>, res: Response): Promise<void> {
    const rawId = req.params.id;
    const id = Number(rawId);
    if (!/^\d+$/.test(rawId) || id < 1 || id > 2_147_483_647) {
        res.status(400).json({ message: "Invalid ticket ID. Expected a positive 32-bit integer." });
        return;
    }

    const ticket = await getTicketDetail(id);
    if (ticket === null) {
        res.status(404).json({ message: "Ticket not found." });
        return;
    }

    res.status(200).json(ticket);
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

