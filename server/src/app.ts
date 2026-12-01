import express from "express";
import { ticketRouter } from "./routes/ticket.routes.js";

import { integrationRouter } from "./routes/integration.routes.js";

const app = express();

app.use("/api/integrations", integrationRouter);
app.use(express.json());
app.use("/api/tickets", ticketRouter);

app.get("/", (_req, res) => {
    res.json({ message: "Helpdesk API is running" });
});

app.get("/api/health", (_req, res) => {
    res.status(200).json({
        status: "ok",
        service: "helpdesk-api",
    });
});


export default app