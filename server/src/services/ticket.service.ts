import { findTicketById, findTicketMessages, getAllTickets, getTicketWithPriorityRepo } from "../repositories/ticket.repository.js";
import type { TicketPriority } from "../types/ticket.types.js";

export function getTicketDetail(id: number) {
    return findTicketById(id);
}

export function listTicketMessages(id: number) {
    return findTicketMessages(id);
}

export function listTickets(priority?: TicketPriority) {
    if (priority === undefined) {
        return getAllTickets();
    }

    return getTicketWithPriorityRepo(priority);
}