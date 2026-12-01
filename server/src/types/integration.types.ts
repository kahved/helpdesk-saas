import type { TicketPriority } from "./ticket.types.js";

export interface IntegrationTicketInput {
    externalId: string;
    customerEmail: string;
    subject: string;
    message: string;
    severity: TicketPriority;
}
