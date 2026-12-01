import { pool } from "../config/db.js";
import type { IntegrationTicketInput } from "../types/integration.types.js";

export async function findCustomerId(email: string): Promise<number | undefined> {
    const { rows } = await pool.query<{ id: number }>(
        "SELECT id FROM users WHERE email = $1 AND role = 'customer'",
        [email],
    );
    return rows[0]?.id;
}

export async function findExternalTicketId(source: string, externalId: string): Promise<number | undefined> {
    const { rows } = await pool.query<{ id: number }>(
        "SELECT id FROM tickets WHERE external_source = $1 AND external_id = $2",
        [source, externalId],
    );
    return rows[0]?.id;
}

export async function insertExternalTicket(source: string, customerId: number, input: IntegrationTicketInput): Promise<number | undefined> {
    const { rows } = await pool.query<{ id: number }>(`
        INSERT INTO tickets (external_source, external_id, customer_id, title, description, priority)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (external_source, external_id) DO NOTHING
        RETURNING id
    `, [source, input.externalId, customerId, input.subject, input.message, input.severity]);
    return rows[0]?.id;
}
