import { pool } from "../config/db.js";
import type { TicketDetail, TicketListItem, TicketMessage, TicketPriority } from "../types/ticket.types.js";

type MessageRow = TicketMessage | { [Key in keyof TicketMessage]: null };

export async function findTicketMessages(id: number): Promise<TicketMessage[] | null> {
    const { rows } = await pool.query<MessageRow>(
        `
        SELECT messages.id, messages.message, sender.name AS sender_name,
               sender.role AS sender_role, messages.created_at
        FROM tickets
        LEFT JOIN ticket_messages AS messages ON messages.ticket_id = tickets.id
        LEFT JOIN users AS sender ON sender.id = messages.sender_id
        WHERE tickets.id = $1
        ORDER BY messages.created_at ASC, messages.id ASC
        `,
        [id],
    );

    // No rows means no ticket; the LEFT JOIN yields a null message for an empty history.
    return rows.length === 0 ? null : rows.filter((row): row is TicketMessage => row.id !== null);
}

export async function findTicketById(id: number): Promise<TicketDetail | null> {
    const { rows } = await pool.query<TicketDetail>(
        `
        SELECT
            tickets.id,
            tickets.title,
            tickets.description,
            customer.name AS customer_name,
            assignee.name AS assignee_name,
            tickets.status,
            tickets.priority,
            tickets.created_at
        FROM tickets
        JOIN users AS customer ON customer.id = tickets.customer_id
        LEFT JOIN users AS assignee ON assignee.id = tickets.assignee_id
        WHERE tickets.id = $1
        `,
        [id],
    );

    return rows[0] ?? null;
}

export async function getAllTickets(): Promise<TicketListItem[]> {
    const { rows } = await pool.query<TicketListItem>(`
        SELECT
            tickets.id,
            tickets.title,
            customer.name AS customer_name,
            assignee.name AS assignee_name,
            tickets.status,
            tickets.priority,
            tickets.created_at
        FROM tickets
        JOIN users AS customer ON customer.id = tickets.customer_id
        LEFT JOIN users AS assignee ON assignee.id = tickets.assignee_id
        ORDER BY tickets.id
    `);

    return rows;
}

export async function getTicketWithPriorityRepo(
    priority: TicketPriority,
): Promise<TicketListItem[]> {
    const { rows } = await pool.query<TicketListItem>(
        `
        SELECT
            tickets.id,
            tickets.title,
            customer.name AS customer_name,
            assignee.name AS assignee_name,
            tickets.status,
            tickets.priority,
            tickets.created_at
        FROM tickets
        JOIN users AS customer ON customer.id = tickets.customer_id
        LEFT JOIN users AS assignee ON assignee.id = tickets.assignee_id
        WHERE tickets.priority = $1
        ORDER BY tickets.id
    `,
        [priority],
    );

    return rows;
}
