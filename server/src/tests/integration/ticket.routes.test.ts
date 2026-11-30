import request from "supertest";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../app.js";

const { query } = vi.hoisted(() => ({
    query: vi.fn<(sql: string, params?: (string | number)[]) => Promise<{ rows: object[] }>>(),
}));

vi.mock("../../config/db.js", () => ({ pool: { query } }));

const tickets = [
    { id: 1, title: "Login problem", priority: "urgent" },
    { id: 2, title: "Payment problem", priority: "medium" },
];

const detail = {
    ...tickets[0]!,
    description: "Customer cannot sign in.",
    customer_name: "Emma",
    assignee_name: null,
    status: "open",
    created_at: new Date("2026-01-01T10:00:00.000Z"),
};

beforeEach(() => query.mockReset());

describe("GET /api/tickets/:id/messages", () => {
    beforeEach(() => {
        vi.stubEnv("NODE_ENV", "test");
        vi.stubEnv("ENABLE_DEMO_TICKET_MESSAGES", "true");
    });
    afterEach(() => vi.unstubAllEnvs());

    test("returns message metadata in repository order with a parameterized chronological query", async () => {
        const rows = [
            { id: 3, message: "Export failed.", sender_name: "Emma", sender_role: "customer", created_at: new Date("2026-01-01T10:00:00Z") },
            { id: 2, message: "Checking the export.", sender_name: "Alex", sender_role: "agent", created_at: new Date("2026-01-01T10:01:00Z") },
        ];
        query.mockResolvedValueOnce({ rows });

        const response = await request(app).get("/api/tickets/1/messages").expect(200).expect("Cache-Control", "no-store");

        expect(response.body).toEqual(rows.map((row) => ({ ...row, created_at: row.created_at.toISOString() })));
        expect(query).toHaveBeenCalledExactlyOnceWith(
            expect.stringMatching(/sender\.name AS sender_name,\s+sender\.role AS sender_role[\s\S]+WHERE tickets\.id = \$1\s+ORDER BY messages\.created_at ASC, messages\.id ASC/),
            [1],
        );
    });

    test("returns an empty array for an existing ticket without messages", async () => {
        query.mockResolvedValueOnce({ rows: [{ id: null, message: null, sender_name: null, sender_role: null, created_at: null }] });
        await request(app).get("/api/tickets/2/messages").expect(200, []);
    });

    test("returns 404 for a missing ticket", async () => {
        query.mockResolvedValueOnce({ rows: [] });
        await request(app).get("/api/tickets/42/messages").expect(404, { message: "Ticket not found." });
    });

    test.each(["invalid", "0", "-1", "1.5", "1e2", "2147483648"])("rejects invalid ID %s without querying", async (id) => {
        const response = await request(app).get(`/api/tickets/${id}/messages`).expect(400);
        expect(response.body.message).toMatch(/invalid ticket ID/i);
        expect(query).not.toHaveBeenCalled();
    });

    test("is disabled without explicit opt-in", async () => {
        vi.stubEnv("ENABLE_DEMO_TICKET_MESSAGES", undefined);
        await request(app).get("/api/tickets/1/messages").expect(404);
        expect(query).not.toHaveBeenCalled();
    });

    test("is disabled in production even with opt-in", async () => {
        vi.stubEnv("NODE_ENV", "production");
        await request(app).get("/api/tickets/1/messages").expect(404);
        expect(query).not.toHaveBeenCalled();
    });
});

test("returns ticket detail using a parameterized ID lookup", async () => {
    query.mockResolvedValueOnce({ rows: [detail] });

    const response = await request(app).get("/api/tickets/1").expect(200);

    expect(response.body).toEqual({ ...detail, created_at: detail.created_at.toISOString() });
    expect(query).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("WHERE tickets.id = $1"), [1]);
});

test.each(["invalid", "0", "-1", "1.5", "1e2", "2147483648"])("rejects invalid ticket ID: %s", async (id) => {
    const response = await request(app).get(`/api/tickets/${id}`).expect(400);

    expect(response.body.message).toMatch(/invalid ticket ID/i);
    expect(query).not.toHaveBeenCalled();
});

test("returns 404 when the ticket does not exist", async () => {
    query.mockResolvedValueOnce({ rows: [] });

    const response = await request(app).get("/api/tickets/42").expect(404);

    expect(response.body).toEqual({ message: "Ticket not found." });
    expect(query).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("WHERE tickets.id = $1"), [42]);
});

test("returns all tickets without a priority filter", async () => {
    query.mockResolvedValueOnce({ rows: tickets });

    const response = await request(app).get("/api/tickets").expect(200);

    expect(response.body).toEqual(tickets);
    expect(query.mock.calls).toEqual([[expect.not.stringContaining("WHERE tickets.priority")]]);
});

test("returns urgent tickets using a parameterized priority filter", async () => {
    const urgent = tickets.filter((ticket) => ticket.priority === "urgent");
    query.mockResolvedValueOnce({ rows: urgent });

    const response = await request(app).get("/api/tickets?priority=urgent").expect(200);

    expect(response.body).toEqual(urgent);
    expect(query).toHaveBeenCalledWith(expect.stringContaining("WHERE tickets.priority = $1"), ["urgent"]);
});

test.each(["invalid", "", "urgent&priority=low"])("rejects invalid priority: %s", async (priority) => {
    const response = await request(app).get(`/api/tickets?priority=${priority}`).expect(400);

    expect(response.body.message).toMatch(/invalid priority/i);
    expect(query).not.toHaveBeenCalled();
});