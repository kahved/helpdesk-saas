# Helpdesk SaaS

A full-stack helpdesk MVP for a local portfolio demo. **Not production-ready:**
ticket reads have no user authentication or authorization. Use only synthetic
data in a separate local database. Do not expose the API or Vite dev server to
the internet through a public listener, proxy, or tunnel. The CRM API key only
protects the integration endpoint; it does not protect ticket reads.

## Features

- Ticket list, priority filter, and ticket detail with customer and assignee.
- Read-only chronological message history with sender, role, timestamp, and
  separate loading, error, and empty states. Disabled by default and in production.
- CRM ticket intake that returns the same ticket ID when an external ID is reused.

## Tech stack

React, TypeScript, and Vite on the client; Node.js, Express, and PostgreSQL on
the server. SQL migrations use `node-pg-migrate`; API tests use Vitest and Supertest.

## Local setup

Prerequisites: Node.js 24 (see `.nvmrc`), npm, and a local PostgreSQL instance
with `psql` available. From the repository root, install the locked dependencies:

```powershell
npm --prefix server ci
npm --prefix client ci
```

Configure the following variables privately in the shell or in the server's local
configuration file (see `server/.env.example`). Never commit credentials.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Connection to the separate local demo database |
| `PORT` | API port; keep the default 3000 for the Vite proxy and HTTP examples |
| `ENABLE_DEMO_TICKET_MESSAGES` | Set to `true` to enable the local message history endpoint |
| `INTEGRATION_API_KEY` | Local secret for optional CRM intake requests |
| `NODE_ENV` | Do not use production mode for the local message demo |

### Migrations and seed

Create a fresh, empty local PostgreSQL database for this demo before running these
commands. Set `DATABASE_URL` in your PowerShell session as well so both migration
and `psql` target the same database. From the repository root:

```powershell
npm --prefix server run migrate -- up
psql "$env:DATABASE_URL" -v ON_ERROR_STOP=1 -f server/seeds/dev.sql
psql "$env:DATABASE_URL" -v ON_ERROR_STOP=1 -f server/seeds/dev-ticket-messages.sql
```

Run the baseline seed only once. If the baseline demo records already exist,
run only the messages seed: it adds two examples without deleting data or
duplicating those messages on a sequential rerun.

### Run and demonstrate

From the repository root, run one command in each of two local terminals:

```powershell
npm --prefix server run dev
npm --prefix client run dev -- --host 127.0.0.1
```

1. Open the local URL printed by Vite. Filter by **High**, then open **Unable to
   export reports** to see the customer and agent messages.
2. Return to the list, clear the filter, and open **Account settings not saving**
   to see the empty history.
3. Optionally send the CRM request in `server/api.http` twice with the same
   external ID: expect `201` on first creation and `200` with the same ID on replay.
   Provide the integration key privately to your HTTP client and refresh the list
   to see the imported ticket.

### API examples

```text
GET http://127.0.0.1:3000/api/health
GET http://127.0.0.1:3000/api/tickets?priority=high
GET http://127.0.0.1:3000/api/tickets/1
GET http://127.0.0.1:3000/api/tickets/1/messages
POST http://127.0.0.1:3000/api/integrations/tickets
```

Replace `1` with an ID from the ticket list. With history enabled, invalid IDs
return `400`, missing tickets return `404`, and existing tickets without messages
return `200` with `[]`. See `server/api.http` for the CRM request body and header.

## Checks

```powershell
npm --prefix server test
npm --prefix server run typecheck
npm --prefix client run lint
npm --prefix client run build
```