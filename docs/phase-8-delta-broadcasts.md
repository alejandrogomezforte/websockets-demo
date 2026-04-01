# Phase 8 — Delta Broadcasts

## Problem

Every mutation broadcasts the **full email list + full archived list** to **every connected client**. With 10 emails this is fine, but it doesn't scale. With thousands of emails and hundreds of clients, every "mark as read" pushes megabytes of redundant data.

## Goal

Switch from full-state broadcasts to delta messages. The server tells clients *what changed*, not *the entire world*.

## New Message Protocol

### Server → Client Messages

**Replace `emails_updated` with granular event types:**

| type | payload | when |
|---|---|---|
| `email_created` | `{ email: Email }` | After POST |
| `email_updated` | `{ email: Email }` | After PUT (full updated email) |
| `email_deleted` | `{ emailId: number }` | After DELETE |

**Keep for initial sync and reconnection:**

| type | payload | when |
|---|---|---|
| `emails_sync` | `{ emails: Email[], archivedEmails: Email[], unreadCount: number }` | On connection only |

The `email_archived` message is no longer needed — it's covered by `email_updated` (the client can check `email.archived`).

### Broadcast Changes

#### `ws/broadcast.js`

Replace `broadcastEmailsUpdated` and `broadcastEmailArchived` with:

```js
function broadcastEmailCreated(wss, email) {
  broadcast(wss, { type: "email_created", email });
}

function broadcastEmailUpdated(wss, email) {
  broadcast(wss, { type: "email_updated", email });
}

function broadcastEmailDeleted(wss, emailId) {
  broadcast(wss, { type: "email_deleted", emailId });
}

function broadcast(wss, payload) {
  const message = JSON.stringify(payload);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}
```

#### `ws/handler.js`

On connection, send `emails_sync` (full state, one time only):

```js
ws.send(JSON.stringify({
  type: "emails_sync",
  emails: store.getEmails(),
  archivedEmails: store.getEmails({ archived: true }),
  unreadCount: store.getEmails().filter(e => !e.read).length,
}));
```

#### `routes/emails.js`

Update each route to broadcast the specific delta:

```js
// POST
const email = store.addEmail({ from, to, subject, body });
res.status(201).json(email);
broadcastEmailCreated(req.app.get("wss"), email);

// PUT
const email = store.updateEmail(id, data);
res.json(email);
broadcastEmailUpdated(req.app.get("wss"), email);

// DELETE
store.deleteEmail(id);
res.status(204).end();
broadcastEmailDeleted(req.app.get("wss"), id);
```

### Front-End Changes

#### `use-websocket.ts`

The hook needs to apply deltas to its local state instead of replacing it wholesale:

```ts
if (msg.type === "emails_sync") {
  setEmails(msg.emails);
  setArchivedEmails(msg.archivedEmails);
  setUnreadCount(msg.unreadCount);
}

if (msg.type === "email_created") {
  setEmails(prev => [...prev, msg.email]);
  recalcUnread();
}

if (msg.type === "email_updated") {
  const updated = msg.email;
  // Move between lists based on archived status
  if (updated.archived) {
    setEmails(prev => prev.filter(e => e.id !== updated.id));
    setArchivedEmails(prev => {
      const exists = prev.some(e => e.id === updated.id);
      return exists
        ? prev.map(e => e.id === updated.id ? updated : e)
        : [...prev, updated];
    });
  } else {
    setArchivedEmails(prev => prev.filter(e => e.id !== updated.id));
    setEmails(prev => {
      const exists = prev.some(e => e.id === updated.id);
      return exists
        ? prev.map(e => e.id === updated.id ? updated : e)
        : [...prev, updated];
    });
  }
  recalcUnread();
}

if (msg.type === "email_deleted") {
  setEmails(prev => prev.filter(e => e.id !== msg.emailId));
  setArchivedEmails(prev => prev.filter(e => e.id !== msg.emailId));
  recalcUnread();
}
```

A helper `recalcUnread` recomputes the count from the current emails state:
```ts
function recalcUnread() {
  setEmails(prev => {
    setUnreadCount(prev.filter(e => !e.read).length);
    return prev;
  });
}
```

#### Archive Detection in `EmailDetail`

If Phase 6 is done first, archive detection is already derived from the email lists — no changes needed. The `email_updated` delta will move the email from `emails` to `archivedEmails`, and the derived check picks it up.

## Implementation Steps

1. Update `ws/broadcast.js` — replace full-state broadcasts with delta functions
2. Update `ws/handler.js` — send `emails_sync` on connection
3. Update `routes/emails.js` — call the appropriate delta broadcast per route
4. Update `use-websocket.ts` — apply deltas to local state
5. Remove `email_archived` message type (covered by `email_updated`)
6. Test: open two tabs, perform all CRUD operations, verify both stay in sync
7. Test: disconnect and reconnect — verify full sync restores state

## Definition of Done

- [ ] Server sends `email_created`, `email_updated`, `email_deleted` after mutations
- [ ] Server sends `emails_sync` only on initial connection
- [ ] Front-end applies deltas to local state correctly
- [ ] Emails move between inbox and archived lists on archive/unarchive
- [ ] Unread count updates correctly on all operations
- [ ] Two tabs stay in sync through all CRUD operations
- [ ] Reconnection restores full state via `emails_sync`
