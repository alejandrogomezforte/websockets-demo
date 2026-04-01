# Phase 11 — WebSocket Rooms / Topics

## Problem

Every broadcast goes to every connected client. With authentication (Phase 10), the server knows who each client is, but still sends all data to everyone. User A doesn't need to know when User B marks their private email as read.

## Goal

Implement a room/topic system so the server can broadcast to specific groups of clients. Reduce unnecessary network traffic and lay the groundwork for per-user inboxes.

## Design

### Room Structure

```
rooms/
  inbox:all          → clients subscribed to the shared inbox
  inbox:alice        → clients subscribed to Alice's personal inbox
  inbox:bob          → clients subscribed to Bob's personal inbox
```

### Server-Side Room Manager — `ws/rooms.js`

```js
const rooms = new Map();  // Map<string, Set<WebSocket>>

function join(ws, room) {
  if (!rooms.has(room)) rooms.set(room, new Set());
  rooms.get(room).add(ws);
}

function leave(ws, room) {
  rooms.get(room)?.delete(ws);
  if (rooms.get(room)?.size === 0) rooms.delete(room);
}

function leaveAll(ws) {
  for (const [room, clients] of rooms) {
    clients.delete(ws);
    if (clients.size === 0) rooms.delete(room);
  }
}

function broadcastToRoom(room, payload) {
  const message = JSON.stringify(payload);
  rooms.get(room)?.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}
```

### Auto-Join on Connection

When a client connects (after auth in Phase 10), auto-subscribe to relevant rooms:

```js
function handleConnection(ws) {
  // Always join the shared inbox
  join(ws, "inbox:all");

  // Join personal inbox based on authenticated user
  if (ws.user) {
    join(ws, `inbox:${ws.user.id}`);
  }

  ws.on("close", () => leaveAll(ws));
}
```

### Scoped Broadcasts

Update broadcast calls in routes to target specific rooms:

```js
// New email sent — broadcast to shared inbox room
broadcastToRoom("inbox:all", { type: "email_created", email });

// Email marked as read — only broadcast to the recipient's room
broadcastToRoom(`inbox:${email.to}`, { type: "email_updated", email });

// Email archived — broadcast to shared inbox (everyone sees it disappear)
broadcastToRoom("inbox:all", { type: "email_updated", email });
```

### Client-Side Changes

#### Subscribe to Rooms

The client can send a message to subscribe to additional rooms:

```json
{ "type": "subscribe", "room": "inbox:alice" }
{ "type": "unsubscribe", "room": "inbox:alice" }
```

This is useful if the front-end adds views like "My Inbox" vs "Shared Inbox" and wants to control what updates it receives.

#### Minimal Change for MVP

For the MVP, auto-join on connection is sufficient. The client doesn't need to explicitly manage subscriptions — the server handles it based on the authenticated user.

### Fallback

If a broadcast needs to reach everyone (e.g., system notification), broadcast to `"inbox:all"` or iterate all clients directly.

## Implementation Steps

1. Create `ws/rooms.js` with join, leave, leaveAll, broadcastToRoom
2. Update `ws/handler.js` — auto-join rooms on connection, leaveAll on close
3. Update `routes/emails.js` — use `broadcastToRoom` instead of global broadcast
4. Decide scoping rules: which mutations broadcast to which rooms
5. Test: two users in different rooms, verify scoped delivery
6. Test: shared inbox events still reach all users

## Definition of Done

- [ ] Room manager tracks which clients are in which rooms
- [ ] Clients auto-join rooms on connection based on identity
- [ ] Broadcasts target specific rooms instead of all clients
- [ ] Shared inbox events reach all connected clients
- [ ] Personal events only reach the relevant user
- [ ] Client disconnect cleans up room memberships
