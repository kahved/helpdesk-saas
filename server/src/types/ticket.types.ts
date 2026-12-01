export interface TicketListItem {
    id: number;
    title: string;
    customer_name: string;
    assignee_name: string | null;
    status: "open" | "in_progress" | "waiting_for_customer" | "resolved" | "closed";
    priority: "low" | "medium" | "high" | "urgent";
    created_at: Date;
}

export interface TicketDetail extends TicketListItem {
    description: string;
}

export type TicketPriority = TicketListItem['priority']

export interface TicketMessage {
    id: number;
    message: string;
    sender_name: string;
    sender_role: "customer" | "agent" | "admin";
    created_at: Date;
}