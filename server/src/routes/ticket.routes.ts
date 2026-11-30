import { Router } from "express";
import { getTicket, getTickets } from "../controllers/ticket.controller.js";

export const ticketRouter = Router();

ticketRouter.get("/", getTickets);
ticketRouter.get("/:id", getTicket);
