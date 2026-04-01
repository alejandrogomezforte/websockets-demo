# WebSocket Communication Architecture

## Core Pattern: REST for Writes, WebSocket for Reads

```
Client → Server:  REST (HTTP) for all mutations (POST, PUT)
Server → Client:  WebSocket for all real-time updates
```

The client **never sends mutations over WebSocket**. It only uses the WS connection to *receive* data. Mutations go through REST so the client gets standard HTTP status codes for success/failure.

## Connection Setup

1. **Front-end** (`use-websocket.ts`) opens a connection to `ws://localhost:3000?token=<token>`
2. **Back-end** (`server.js`) validates the token, attaches user identity to the socket
3. **Room auto-join** (`ws/handler.js` + `ws/rooms.js`): the client is added to `inbox:all` and `inbox:{userId}`
4. Server sends two messages:
   - `connection_ack` with a `clientId`
   - `emails_sync` with the full email list, archived list, unread count, and current `seq` number

## Authentication

- **REST:** `Authorization: Bearer <token>` header on every request. Middleware validates and attaches `req.user`.
- **WebSocket:** Token passed as `?token=<token>` query param on connection. Server validates on upgrade and closes with `4001` if invalid.
- **Users:** Hardcoded in `back-end/auth.js` (Alice, Bob, Dave) for the MVP.

## Rooms (Scoped Broadcasts)

Not every client needs every message. The room system (`ws/rooms.js`) routes broadcasts to relevant clients only:

```
inbox:all     → all connected clients (used for shared events)
inbox:alice   → only Alice's connections
inbox:bob     → only Bob's connections
```

**Auto-join on connection:** When a client connects, it's automatically added to `inbox:all` and `inbox:{userId}`. No client-side subscription management needed.

**Broadcast routing:** When an email is created or updated, the server broadcasts to:
- `inbox:all` (shared inbox visibility)
- `inbox:{recipientId}` (the email's `to` address)
- `inbox:{senderId}` (the email's `from` address)

**Cleanup:** When a client disconnects, `leaveAll(ws)` removes it from all rooms.

## Delta Broadcasts (Not Full State)

The server sends **what changed**, not the entire email list. This scales with thousands of emails and hundreds of clients.

### Message Types

**Server → Client (deltas, sent after mutations):**

| type | payload | when |
|---|---|---|
| `email_created` | `{ email, seq }` | After POST (new email) |
| `email_updated` | `{ email, seq }` | After PUT (mark read, archive, unarchive) |

**Server → Client (full sync, sent on connection/reconnection):**

| type | payload | when |
|---|---|---|
| `emails_sync` | `{ emails, archivedEmails, unreadCount, seq }` | On connection + on `get_emails` request |
| `connection_ack` | `{ clientId }` | On connection |

**Client → Server:**

| type | when |
|---|---|
| `get_emails` | After gap detection to request a full re-sync |

### How the Front-End Applies Deltas

In `use-websocket.ts`:

- **`emails_sync`** — replaces full state (on connection or re-sync)
- **`email_created`** — appends the new email to the inbox list
- **`email_updated`** — moves the email between inbox/archived lists based on the `archived` flag, or updates it in place
- Helper functions `upsert(list, email)` and `remove(list, id)` handle list manipulation

## Sequence Numbers (Gap Detection)

Every broadcast includes a monotonically increasing `seq` number. The client tracks the last received `seq`.

**Normal flow:**
```
Server sends: seq=1, seq=2, seq=3
Client tracks: lastSeq=1, lastSeq=2, lastSeq=3 ✓
```

**Gap detected:**
```
Server sends: seq=1, seq=2, [dropped], seq=4
Client expects seq=3, gets seq=4 → gap detected
Client sends: { type: "get_emails" }
Server responds: emails_sync with current seq → client resets
```

**Server restart:** Seq resets to 0. All clients reconnect and get a fresh `emails_sync`, resetting their tracker. No false gap detection.

## What Triggers a Broadcast

Every broadcast originates from `back-end/routes/emails.js` — **after** a successful REST mutation:

| User Action | REST Call | Broadcast |
|---|---|---|
| Send a new email | `POST /api/emails` | `broadcastEmailCreated(email)` → rooms: all + recipient + sender |
| Mark as read | `PUT /api/emails/:id { read: true }` | `broadcastEmailUpdated(email)` → rooms: all + recipient + sender |
| Archive | `PUT /api/emails/:id { archived: true }` | `broadcastEmailUpdated(email)` → rooms: all + recipient + sender |
| Unarchive | `PUT /api/emails/:id { archived: false }` | `broadcastEmailUpdated(email)` → rooms: all + recipient + sender |

The flow:

```
Tab A (Alice)                Server                    Tab B (Bob)
  |                            |                            |
  |-- POST /api/emails ------->|                            |
  |<-- 201 { new email }       |                            |
  |                            |-- email_created (seq=5) -->|  (Bob is recipient)
  |<-- email_created (seq=5) --|                            |  (Alice is sender)
```

Both tabs get the delta, including the tab that made the request. The front-end doesn't do optimistic updates — it waits for the server to push the new state.

## Reconnection

If the server goes down, `use-websocket.ts` retries with exponential backoff:

```
1s → 2s → 4s → 8s → 16s → 30s (max)
```

On reconnect:
1. Token is re-sent via query param
2. Server re-validates, re-joins rooms
3. Server sends `emails_sync` with current `seq`
4. Client resets its sequence tracker and replaces full state

## Per-User Data Scoping

- **REST:** `GET /api/emails` filters by `req.user.email` — only returns emails where `to` matches the authenticated user
- **WebSocket sync:** `buildSyncPayload(userEmail)` applies the same filter for the initial `emails_sync`
- **WebSocket deltas:** Room system ensures only relevant users receive each broadcast

## Summary of Patterns

1. **REST for writes, WebSocket for reads** — clean separation of concerns
2. **Delta broadcasts** — send what changed, not the world
3. **Sequence numbers** — detect gaps, auto re-sync
4. **Rooms** — scoped delivery, not global broadcast
5. **Token auth on both channels** — REST via header, WS via query param
6. **Server as source of truth** — no optimistic updates on the client
7. **Exponential backoff reconnection** — resilient to server restarts
8. **Derived state** — email detail view reads from WS state, no extra REST fetch
