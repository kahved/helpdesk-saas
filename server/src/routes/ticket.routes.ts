import { Router } from "express";
import { getTicket, getTicketMessages, getTickets } from "../controllers/ticket.controller.js";

export const ticketRouter = Router();

ticketRouter.get("/", getTickets);
ticketRouter.get("/:id", getTicket);
ticketRouter.get("/:id/messages", (_req, res, next) => {
    if (process.env.NODE_ENV === "production" || process.env.ENABLE_DEMO_TICKET_MESSAGES !== "true") {
        res.status(404).json({ message: "Ticket message history is not enabled." });
        return;
    }
    next();
}, getTicketMessages);
