import request from "supertest";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import app from "../../app.js";

const { query } = vi.hoisted(() => ({
    query: vi.fn<(sql: string, params: unknown[]) => Promise<{ rows: { id: number }[] }>>(),
}));
vi.mock("../../config/db.js", () => ({ pool: { query } }));

const key = "test-only-integration-key";
const path = "/api/integrations/tickets";
const payload = {
    externalId: "crm-123",
    customerEmail: "emma@example.com",
    subject: "Login issue",
    message: "Cannot sign in",
    severity: "high",
};

beforeEach(() => {
    query.mockReset();
    vi.stubEnv("INTEGRATION_API_KEY", key);
});
afterEach(() => vi.unstubAllEnvs());

const post = () => request(app).post(path).set("X-API-Key", key);

test("rejects missing and wrong keys before reaching the database", async () => {
    await request(app).post(path).send(payload).expect(401);
    await request(app).post(path).set("X-API-Key", "wrong").send(payload).expect(401);
    expect(query).not.toHaveBeenCalled();
});

test("fails closed without a configured key", async () => {
    vi.stubEnv("INTEGRATION_API_KEY", undefined);
    await post().send(payload).expect(401);
    expect(query).not.toHaveBeenCalled();
});

test.each([
    { externalId: " " }, { customerEmail: "not-an-email" }, { subject: 42 },
    { message: "" }, { severity: "invalid" },
])("rejects invalid input: %j", async (override) => {
    await post().send({ ...payload, ...override }).expect(400);
    expect(query).not.toHaveBeenCalled();
});

test("rejects malformed JSON", async () => {
    await post().type("json").send('{"severity":').expect(400);
    expect(query).not.toHaveBeenCalled();
});

test("returns 404 when no customer matches", async () => {
    query.mockResolvedValue({ rows: [] });
    await post().send(payload).expect(404);
    expect(query).toHaveBeenCalledTimes(2);
    expect(query).toHaveBeenNthCalledWith(2, expect.stringContaining("role = 'customer'"), [payload.customerEmail]);
});

test("creates a ticket and returns the same ID on replay", async () => {
    query.mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ id: 7 }] })
        .mockResolvedValueOnce({ rows: [{ id: 42 }] })
        .mockResolvedValueOnce({ rows: [{ id: 42 }] });

    await post().send({ ...payload, external_source: "untrusted" }).expect(201, { id: 42 });
    await post().send(payload).expect(200, { id: 42 });

    expect(query).toHaveBeenCalledTimes(4);
    expect(query).toHaveBeenNthCalledWith(3,
        expect.stringContaining("ON CONFLICT (external_source, external_id) DO NOTHING"),
        ["demo-crm", payload.externalId, 7, payload.subject, payload.message, payload.severity]);
    expect(query).toHaveBeenNthCalledWith(4, expect.stringContaining("external_source = $1"), ["demo-crm", payload.externalId]);
});

test("reads the winning ticket after an insert conflict", async () => {
    query.mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ id: 7 }] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ id: 42 }] });

    await post().send(payload).expect(200, { id: 42 });
    expect(query).toHaveBeenCalledTimes(4);
    expect(query).toHaveBeenNthCalledWith(4, expect.stringContaining("external_source = $1"), ["demo-crm", payload.externalId]);
});
