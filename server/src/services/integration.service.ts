import { findCustomerId, findExternalTicketId, insertExternalTicket } from "../repositories/integration.repository.js";
import type { IntegrationTicketInput } from "../types/integration.types.js";

const externalSource = "demo-crm";

export async function createIntegrationTicket(input: IntegrationTicketInput) {
    const existingId = await findExternalTicketId(externalSource, input.externalId);
    if (existingId !== undefined) return { id: existingId, created: false };

    const customerId = await findCustomerId(input.customerEmail);
    if (customerId === undefined) return undefined;

    const insertedId = await insertExternalTicket(externalSource, customerId, input);
    if (insertedId !== undefined) return { id: insertedId, created: true };

    // A concurrent insert won the unique constraint; read it in a new statement.
    const concurrentId = await findExternalTicketId(externalSource, input.externalId);
    if (concurrentId === undefined) throw new Error("Conflicting integration ticket is no longer available");
    return { id: concurrentId, created: false };
}
