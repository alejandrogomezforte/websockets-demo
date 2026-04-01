# WebSocket Communication Architecture

## Connection Setup

1. **Front-end** (`use-websocket.ts`) opens a connection to `ws://localhost:3000` on mount
2. **Back-end** (`server.js`) runs Express and WebSocket on the same port — HTTP requests go through Express, WebSocket upgrades go through `ws`
3. On connection, the server (`ws/handler.js`) immediately sends two messages:
   - `connection_ack` with a `clientId`
   - `emails_updated` with the full email list, archived list, and unread count

## The Two Channels

```
Client → Server:  REST (HTTP) for all mutations
Server → Client:  WebSocket for all real-time updates
```

The client **never sends mutations over WebSocket**. It only uses the WS connection to *receive* data. This is the key architectural pattern.

## What Triggers a WebSocket Broadcast

Every broadcast happens in `back-end/routes/emails.js` — **after** a successful REST mutation:

| User Action | REST Call | Broadcast |
|---|---|---|
| Send a new email | `POST /api/emails` | `broadcastEmailsUpdated(wss)` |
| Mark as read | `PUT /api/emails/:id { read: true }` | `broadcastEmailsUpdated(wss)` |
| Archive an email | `PUT /api/emails/:id { archived: true }` | `broadcastEmailsUpdated(wss)` + `broadcastEmailArchived(wss, id)` |
| Unarchive an email | `PUT /api/emails/:id { archived: false }` | `broadcastEmailsUpdated(wss)` |
| Delete an email | `DELETE /api/emails/:id` | `broadcastEmailsUpdated(wss)` |

The flow for every mutation is:

```
Tab A                        Server                      Tab B
  |                            |                            |
  |-- POST /api/emails ------->|                            |
  |<-- 201 { new email }       |                            |
  |                            |-- WS: emails_updated ----->|
  |<-- WS: emails_updated -----|                            |
```

Both tabs get the broadcast, including the tab that made the request. The front-end doesn't do optimistic updates — it waits for the server to push the new state.

## What the Front-End Does with WS Messages

In `use-websocket.ts`:

- **`emails_updated`** — updates `emails`, `archivedEmails`, and `unreadCount` state. This is what drives the inbox table, archived view, and the unread badge in the toolbar.
- **`email_archived`** — forwarded to any registered message handlers (used by `EmailDetail` to show the "archived by another user" banner).
- **`connection_ack`** — logged, not used in UI.

## Reconnection

If the server goes down, `use-websocket.ts` retries with exponential backoff (1s, 2s, 4s, 8s... up to 30s). On reconnect, the server sends `emails_updated` immediately, so the client re-syncs automatically.

## The Only Client→Server WS Message

`get_emails` — sent after reconnection if needed. In practice the server already pushes the data on connect, so this is a safety net.
