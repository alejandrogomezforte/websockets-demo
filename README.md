# WebSocket Demo - Real-Time Email App

A proof-of-concept monorepo demonstrating WebSocket best practices for real-time communication between a Node.js back-end and a React front-end.

## Stack

- **Back-End:** Node.js + Express + `ws` (RFC 6455 WebSocket)
- **Front-End:** Vite + React + TypeScript + shadcn/ui + Tailwind CSS
- **Architecture:** REST for mutations, WebSocket for real-time sync

## Quick Start

```bash
npm install
cd back-end && npm install
cd ../front-end && npm install
cd ..
npm run dev
```

Both apps start simultaneously:
- Front-end: http://localhost:5173
- Back-end: http://localhost:3000

## Features

- **Compose & send** emails via REST API
- **Browse** inbox with sortable columns (from, date, status)
- **Read** emails in a side panel (auto-marks as read)
- **Archive / Unarchive** with inbox/archived toggle view
- **Real-time sync** across multiple tabs via WebSocket
- **Delta broadcasts** (email_created, email_updated) instead of full-state
- **Sequence numbers** for gap detection and automatic re-sync
- **Token-based auth** for REST and WebSocket connections
- **Room system** for scoped broadcasts per user
- **Reconnection** with exponential backoff
- **Connection status** indicator (connected/disconnected/reconnecting)
- **Responsive** layout: 50/50 split on desktop, stacked on mobile

## Demo Users

The app ships with 3 hardcoded users for testing. Switch between them using the toolbar buttons:

| User | Email | Token |
|---|---|---|
| Alice | alice@example.com | `token-alice` |
| Bob | bob@example.com | `token-bob` |
| Dave | dave@example.com | `token-dave` |

Each user sees only emails addressed to them. Open two tabs as different users to see real-time updates scoped per user.

## Architecture

```
Client -> REST (POST/PUT) -> Server -> WebSocket broadcast -> All relevant clients
```

- **REST for writes:** Standard HTTP status codes, easy to debug
- **WebSocket for reads:** Instant push, no polling, server is the single source of truth
- **Rooms:** Broadcasts target specific user rooms instead of all clients
- **Deltas:** Only the changed email is sent, not the entire list
- **Sequence numbers:** Client detects missed messages and requests a full re-sync

See [docs/web-sockets-architecture.md](docs/web-sockets-architecture.md) for the full communication design.

## Project Structure

```
websockets/
  back-end/
    server.js           # Express + WebSocket server
    auth.js             # User tokens and auth middleware
    store.js            # In-memory email store
    routes/emails.js    # REST endpoints
    ws/
      handler.js        # WebSocket connection handler
      broadcast.js      # Delta broadcast with seq numbers
      rooms.js          # Room manager for scoped delivery
  front-end/
    src/
      App.tsx           # Main layout with side panel
      auth-context.tsx  # User auth context
      hooks/use-websocket.ts  # WS hook with delta handling
      components/       # shadcn/ui based components
      lib/api.ts        # REST client with auth headers
  data/emails.json      # Seed data (12 emails across 3 users)
  docs/                 # Phase plans and architecture docs
```

## Docs

Implementation was done in 11 phases, each documented in `docs/`:

| Phase | Focus |
|---|---|
| 1 | Project setup (Express, Vite, shadcn/ui) |
| 2 | CRUD operations (REST only) |
| 3 | WebSocket real-time updates |
| 4 | Side panel layout |
| 5 | Archive view with toggle |
| 6 | Derive detail from WS state |
| 7 | Whitelist mutable fields |
| 8 | Delta broadcasts |
| 9 | Sequence numbers |
| 10 | Token-based authentication |
| 11 | WebSocket rooms |

## Notes

- **No persistence:** Data is in-memory only. Restarting the server reloads seed data from `data/emails.json`.
- **No real auth:** Tokens are hardcoded for learning purposes. No login flow.
- **MVP scope:** Built to learn WebSocket patterns for a future Next.js app.
