# WebSocket MVP - Architecture & Stack

## Goal

Proof-of-concept monorepo demonstrating real-time communication best practices. Mutations (create, update, delete) go through a REST API, while all connected clients receive real-time updates via WebSocket broadcasts. The knowledge gained here will be applied to a Next.js application.

## Project Structure

```
websockets/
  back-end/
    server.js          # HTTP + WebSocket server
    routes/
      emails.js        # REST endpoints (POST, PUT, DELETE)
    ws/
      handler.js       # WebSocket connection & message handling
      broadcast.js     # Broadcast utility
    package.json
  front-end/           # Vite + React + shadcn/ui
    src/
      components/
        emails-table.tsx
        email-form.tsx
        connection-status.tsx
      hooks/
        use-websocket.ts
      lib/
        api.ts         # REST client (fetch wrapper)
      App.tsx
    package.json
  data/
    emails.json        # Seed data (loaded by back-end on startup)
  docs/
    startup.md         # This file
```

## Stack

### Back-End

- **Runtime:** Node.js
- **HTTP server:** Express — lightweight, handles REST routes and serves as the upgrade target for WebSocket connections
- **WebSocket library:** `ws` (v8+) — standard RFC 6455 implementation, no abstraction layers
- **Why this split:** REST for mutations gives us standard HTTP semantics (status codes, validation, idempotency). WebSocket for reads gives us instant push to all clients. This is the pattern most production apps use — including Next.js apps with real-time features.

### Front-End

- **Build tool:** Vite (latest)
- **Framework:** React (TypeScript template: `react-ts`)
- **UI library:** shadcn/ui — component primitives built on Radix UI + Tailwind CSS
- **WebSocket client:** Browser-native `WebSocket` API
- **HTTP client:** `fetch` (native) — for CRUD mutations

### shadcn/ui Setup (Vite)

```bash
# 1. Create project with Vite
npm create vite@latest front-end -- --template react-ts

# 2. Install Tailwind CSS
cd front-end
npm add tailwindcss @tailwindcss/vite

# 3. Replace src/index.css with:
#    @import "tailwindcss";

# 4. Install node types for path alias
npm add -D @types/node

# 5. Configure path alias in vite.config.ts and tsconfig files (@ -> ./src)

# 6. Initialize shadcn/ui
npx shadcn@latest init

# 7. Add components as needed
npx shadcn@latest add table button input dialog select badge textarea
```

## Data Model

A flat list of emails stored in memory (seeded from `data/emails.json`). Each email:

```json
{
  "id": 1,
  "from": "alice@example.com",
  "to": "bob@example.com",
  "subject": "Q1 Report",
  "body": "Please find the Q1 report attached.",
  "read": false,
  "archived": false,
  "timestamp": "2026-04-01T09:15:00Z"
}
```

Fields:
- `id` — unique identifier (auto-incremented)
- `from` — sender email address
- `to` — recipient email address
- `subject` — email subject line
- `body` — email body text
- `read` — whether the email has been read
- `archived` — whether the email has been archived (soft delete)
- `timestamp` — ISO 8601 datetime of when the email was sent

## Communication Architecture

### The Two Channels

```
┌─────────────┐         REST (HTTP)          ┌─────────────┐
│             │ ──── POST /api/emails ─────> │             │
│             │ ──── PUT /api/emails/:id ──> │             │
│   Client    │ ──── DELETE /api/emails/:id >│   Server    │
│  (Browser)  │                              │  (Node.js)  │
│             │ <──── WebSocket broadcast ── │             │
│             │   { type: "emails_updated",  │             │
│             │     emails: [...] }          │             │
└─────────────┘                              └─────────────┘
```

**Why this pattern?**
- **REST for writes:** Standard HTTP status codes for success/failure. Easy to validate, debug, and test. The client knows immediately if a mutation succeeded (200) or failed (400/500).
- **WebSocket for reads:** Every connected client gets the updated data instantly after any mutation. No polling. No stale caches. The server is the single source of truth.

### Detailed Flow

```
Client A (browser)              Server                    Client B (browser)
  |                               |                               |
  |--- ws://localhost:3000 ------>|<----- ws://localhost:3000 ----|
  |<-- { type: "connection_ack" } |  { type: "connection_ack" }-->|
  |<-- { type: "emails_list" }  --|-- { type: "emails_list" }  -->|
  |                               |                               |
  |  User A composes a new email: |                               |
  |--- POST /api/emails --------->|                               |
  |<-- 201 { id: 16, ... }       |                               |
  |                               |  Server broadcasts to ALL:    |
  |<-- { type: "emails_list" }  --|-- { type: "emails_list" }  -->|
  |                               |                               |
  |  User A marks email as read:  |                               |
  |--- PUT /api/emails/3 -------->|                               |
  |<-- 200 { id: 3, read: true } |                               |
  |                               |  Server broadcasts to ALL:    |
  |<-- { type: "emails_list" }  --|-- { type: "emails_list" }  -->|
  |                               |                               |
  |  User A deletes an email:     |                               |
  |--- DELETE /api/emails/3 ----->|                               |
  |<-- 204 No Content            |                               |
  |                               |  Server broadcasts to ALL:    |
  |<-- { type: "emails_list" }  --|-- { type: "emails_list" }  -->|
```

### REST API Endpoints

| Method | Endpoint | Body | Response | Description |
|---|---|---|---|---|
| POST | `/api/emails` | `{ from, to, subject, body }` | `201` + created email | Send a new email |
| PUT | `/api/emails/:id` | `{ from?, to?, subject?, body?, read? }` | `200` + updated email | Update an email (e.g., mark as read) |
| DELETE | `/api/emails/:id` | — | `204` | Delete an email |

After each successful mutation, the server broadcasts the full updated email list to **all** connected WebSocket clients.

### WebSocket Message Protocol

All messages are JSON-encoded strings with a mandatory `type` field.

**Server -> Client (broadcasts):**

| type | payload | description |
|---|---|---|
| `connection_ack` | `{ clientId: string }` | Sent on successful connection |
| `emails_list` | `{ emails: Email[] }` | Full email list — sent on connect and after every mutation |
| `error` | `{ message: string }` | Error description |

**Client -> Server:**

| type | payload | description |
|---|---|---|
| `get_emails` | `{ read?: boolean }` | Request current email list (e.g., after reconnect) |

Note: The client no longer needs to send messages for CRUD — those go through REST. The only client->server WebSocket message is `get_emails` for initial load or reconnection.

## Front-End Components

Built with **shadcn/ui** components:

| Component | shadcn/ui parts | Purpose |
|---|---|---|
| `EmailsTable` | `Table`, `Badge`, `Button` | Display emails in a table with read/unread badges, actions |
| `EmailForm` | `Dialog`, `Input`, `Textarea`, `Button` | Compose/edit email in a modal dialog |
| `ConnectionStatus` | `Badge` | Shows WebSocket connection state (connected/disconnected/reconnecting) |
| `ReadFilter` | `Select` | Filter table by read/unread status |

### UI Layout

```
┌─────────────────────────────────────────────────────────────────────┐
│  Inbox                                               [Connected]   │
├─────────────────────────────────────────────────────────────────────┤
│  Filter: [All ▾]                              [+ Compose Email]    │
├──────┬─────────────────┬──────────────┬────────────┬────┬──────────┤
│  ID  │  From           │ Subject      │ Timestamp  │Read│ Actions  │
├──────┼─────────────────┼──────────────┼────────────┼────┼──────────┤
│  1   │ alice@ex...     │ Q1 Report    │ 09:15 AM   │ No │ ✏️  🗑️   │
│  2   │ charlie@ex...   │ Lunch?       │ 09:30 AM   │Yes │ ✏️  🗑️   │
│  3   │ dave@ex...      │ Deploy v2.1  │ 10:00 AM   │ No │ ✏️  🗑️   │
└──────┴─────────────────┴──────────────┴────────────┴────┴──────────┘
```

## Best Practices Implemented

1. **Separation of concerns** — REST for mutations (request/response), WebSocket for real-time sync (push).
2. **Server as source of truth** — After every mutation, the server broadcasts the full list. Clients never maintain their own "optimistic" state.
3. **Structured message protocol** — Every WS message has a `type` field for routing.
4. **Connection acknowledgment** — Server confirms the connection and sends initial data.
5. **Error handling** — REST returns proper HTTP status codes. WS sends typed error messages.
6. **Graceful close** — Both sides handle the close handshake properly.
7. **Reconnection with backoff** — Frontend auto-reconnects with exponential backoff and re-fetches state.
8. **Connection state UI** — Users always know if they're connected or not.
9. **CORS configured** — Back-end allows front-end origin for both HTTP and WS.

## Setup Commands

### Back-End

```bash
cd back-end
npm init -y
npm install express ws cors
node server.js
# HTTP on http://localhost:3000
# WebSocket on ws://localhost:3000 (same port, upgrade)
```

### Front-End

```bash
npm create vite@latest front-end -- --template react-ts
cd front-end
npm install
npm add tailwindcss @tailwindcss/vite
npm add -D @types/node
npx shadcn@latest init
npx shadcn@latest add table button input dialog select badge textarea
npm run dev
# Serves on http://localhost:5173
```

## Implementation Phases

Each phase has a dedicated document in `docs/` with detailed implementation steps.

| Phase | Document | Focus | Depends on |
|---|---|---|---|
| 1 | [phase-1-project-setup.md](phase-1-project-setup.md) | Scaffold both projects with full stack | — |
| 2 | [phase-2-crud.md](phase-2-crud.md) | Email CRUD operations (REST only, no WebSocket) | Phase 1 |
| 3 | [phase-3-websockets.md](phase-3-websockets.md) | Real-time updates via WebSocket | Phase 2 |
| 4 | [phase-4-side-panel.md](phase-4-side-panel.md) | Collapsible side panel layout | Phase 3 |
| 5 | [phase-5-archive-filter.md](phase-5-archive-filter.md) | Archive view & inbox/archived toggle | Phase 4 |
| 6 | [phase-6-derive-detail-from-ws.md](phase-6-derive-detail-from-ws.md) | Derive email detail from WS state | Phase 5 |
| 7 | [phase-7-whitelist-mutable-fields.md](phase-7-whitelist-mutable-fields.md) | Whitelist mutable fields in store | Phase 5 |
| 8 | [phase-8-delta-broadcasts.md](phase-8-delta-broadcasts.md) | Delta broadcasts instead of full state | Phase 6 |
| 9 | [phase-9-sequence-numbers.md](phase-9-sequence-numbers.md) | Message sequence numbers & gap detection | Phase 8 |
| 10 | [phase-10-authentication.md](phase-10-authentication.md) | Token-based auth for REST & WS | Phase 7 |
| 11 | [phase-11-rooms.md](phase-11-rooms.md) | WebSocket rooms for scoped broadcasts | Phase 10 |

### Phase 1 — Project Setup
Scaffold the back-end (Express + ws + cors) and front-end (Vite + React-TS + shadcn/ui) projects. Verify both run and the front-end can call the back-end.

### Phase 2 — CRUD Operations (REST only)
Build a functional email app with no WebSocket yet:
- **Compose & send** an email (POST)
- **Browse** all emails in a shared inbox (GET)
- **Read** an email detail view and mark as read (PUT)
- **Archive** an email (PUT sets `archived: true` / soft delete)

### Phase 3 — WebSocket Real-Time Updates
Layer WebSocket on top of the working CRUD:
- **Unread count badge** in a top toolbar — updated in real-time via WebSocket
- **New email appears** in the inbox table when another user sends one
- **Archive notification** — if viewing an email that gets archived by another user, update the view live

### Phase 4 — Side Panel Layout
Replace page navigation with a collapsible side panel:
- **Compose & read** in a side panel while the inbox table stays visible
- **Real-time feedback** — see the table update as you send or archive from the panel
- **Responsive** — 50/50 split on desktop, stacked full-width on mobile

### Phase 5 — Archive View & Toggle
Make archived emails accessible again:
- **Inbox/Archived toggle** in the toolbar — two buttons showing counts
- **Unarchive** action to move emails back to inbox
- **Real-time** — both views update live via WebSocket

### Phase 6 — Derive Email Detail from WS State
Eliminate dual state sources:
- **Remove REST fetch** from email detail — derive data from WebSocket state
- **Simplify archive detection** — computed value instead of message subscription

### Phase 7 — Whitelist Mutable Fields
Security hardening:
- **Restrict `updateEmail`** to only modify allowed fields (read, archived, etc.)
- **Prevent corruption** — clients can't overwrite id or timestamp

### Phase 8 — Delta Broadcasts
Scalability improvement:
- **Send deltas** (`email_created`, `email_updated`, `email_deleted`) instead of full state
- **Full sync only on connection** — reduces bandwidth by orders of magnitude

### Phase 9 — Message Sequence Numbers
Reliability improvement:
- **Sequence counter** on every server message
- **Gap detection** on the client — triggers automatic re-sync when messages are missed

### Phase 10 — Authentication
Multi-user foundation:
- **Token-based auth** for REST (header) and WebSocket (query param)
- **User identity** attached to connections and requests

### Phase 11 — WebSocket Rooms
Scoped broadcasts:
- **Room system** — clients join rooms based on identity
- **Targeted broadcasts** — personal events only reach the relevant user
- **Shared inbox** events still reach everyone
