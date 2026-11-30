import request from "supertest";
import { beforeEach, expect, test, vi } from "vitest";
import app from "../../app.js";

const { query } = vi.hoisted(() => ({
    query: vi.fn<(sql: string, params?: (string | number)[]) => Promise<{ rows: (typeof tickets[number] | typeof detail)[] }>>(),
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