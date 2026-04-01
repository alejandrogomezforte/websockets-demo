# Phase 3 — WebSocket Real-Time Updates

## Goal

Layer WebSocket communication on top of the working CRUD app from Phase 2. After this phase, multiple browser tabs (or users) see changes in real-time without refreshing.

## Back-End: WebSocket Server

### Setup — Upgrade Express to support WS

Modify `back-end/server.js`:
- Create the HTTP server explicitly: `const server = http.createServer(app)`
- Attach `ws` to the same server: `const wss = new WebSocketServer({ server })`
- Listen on `server` instead of `app`

### WebSocket Handler — `back-end/ws/handler.js`

On new connection:
1. Assign a `clientId` (UUID or counter)
2. Send `connection_ack` message with `clientId`
3. Send current `emails_list` immediately (so the client has fresh data)
4. Handle incoming messages (only `get_emails` for re-fetch)
5. Handle close/error cleanup

### Broadcast Utility — `back-end/ws/broadcast.js`

```js
function broadcastEmailsList(wss, store) {
  const emails = store.getEmails();
  const message = JSON.stringify({
    type: "emails_updated",
    emails,
    unreadCount: emails.filter(e => !e.read).length
  });
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}
```

### Hook into REST Routes

After each successful mutation in `routes/emails.js`, call `broadcastEmailsList(wss, store)`:
- After `POST /api/emails` (new email sent)
- After `PUT /api/emails/:id` (email read, archived, etc.)
- After `DELETE /api/emails/:id` (email deleted)

The `wss` instance needs to be accessible from the routes — pass it via `app.set('wss', wss)` or middleware.

### WebSocket Message Protocol

**Server -> Client:**

| type | payload | when |
|---|---|---|
| `connection_ack` | `{ clientId }` | On connection |
| `emails_updated` | `{ emails: Email[], unreadCount: number }` | On connection + after every mutation |
| `email_archived` | `{ emailId: number }` | When a specific email is archived (targeted notification) |
| `error` | `{ message }` | On malformed client messages |

**Client -> Server:**

| type | payload | when |
|---|---|---|
| `get_emails` | `{}` | After reconnection to re-sync state |

## Front-End: WebSocket Integration

### Custom Hook — `src/hooks/use-websocket.ts`

```ts
interface UseWebSocketReturn {
  emails: Email[];
  unreadCount: number;
  connectionStatus: "connected" | "disconnected" | "reconnecting";
}
```

Behavior:
- Connect to `ws://localhost:3000` on mount
- Parse incoming messages by `type`
- On `emails_updated`: update `emails` and `unreadCount` state
- On `email_archived`: could trigger a specific UI reaction (toast, redirect)
- On close: attempt reconnection with exponential backoff (1s, 2s, 4s, 8s, max 30s)
- On reconnect: state resets automatically because server sends `emails_updated` on connection
- Cleanup on unmount

### Feature 1: Unread Count Badge in Toolbar

**Component:** Update `App.tsx` layout

- Add a top toolbar/nav bar across all pages
- Display a `Badge` with the `unreadCount` from the WebSocket hook
- Badge shows the number of unread, non-archived emails
- Updates instantly when any client sends or reads an email

```
┌──────────────────────────────────────────────┐
│  Inbox                    Unread: [3]  [●]   │
│                                    ^    ^     │
│                          WS count  | status   │
└──────────────────────────────────────────────┘
```

### Feature 2: Live Inbox Table Updates

**Component:** Update `InboxPage.tsx`

- Instead of fetching emails with `getEmails()` on mount, use the `emails` array from `useWebSocket`
- The table is always in sync — no manual refresh needed
- When another tab sends an email, the new row appears instantly
- When another tab archives an email, the row disappears instantly

**Transition from Phase 2:**
- Phase 2: `useEffect(() => { getEmails().then(setEmails) }, [])` — fetch once on mount
- Phase 3: `const { emails } = useWebSocket()` — always live

### Feature 3: Connection Status Indicator

**Component:** `src/components/connection-status.tsx`

- Small badge in the top toolbar
- Green dot + "Connected" when WS is open
- Red dot + "Disconnected" when WS is closed
- Yellow dot + "Reconnecting..." during backoff

### Feature 4: Live Archive Detection in Email Detail

**Component:** Update `EmailDetailPage.tsx`

- Subscribe to the WebSocket `emails_updated` messages
- If the currently viewed email disappears from the list (archived by another user), show a notification:
  - Display a banner: "This email has been archived"
  - Optionally auto-redirect to inbox after a few seconds
- This demonstrates a key real-time pattern: reacting to external state changes while viewing a resource

### Implementation Order

1. **Back-end WS setup** — `server.js` upgrade, `handler.js`, `broadcast.js`
2. **Hook broadcasts into routes** — modify `routes/emails.js` to call broadcast after mutations
3. **Front-end `useWebSocket` hook** — connection, reconnection, message parsing
4. **Connection status component** — add to toolbar
5. **Unread badge** — wire `unreadCount` to toolbar
6. **Live inbox** — replace REST fetch with WS state in `InboxPage`
7. **Archive detection** — add live check in `EmailDetailPage`
8. **End-to-end test** — open two tabs, perform mutations, verify real-time sync

## Definition of Done

- [ ] WebSocket server runs on the same port as Express (upgrade)
- [ ] Server broadcasts `emails_updated` after every REST mutation
- [ ] Front-end connects to WS and receives live email list
- [ ] Unread count badge updates in real-time across tabs
- [ ] New emails appear in inbox table without refresh
- [ ] Archived emails disappear from inbox table without refresh
- [ ] Viewing an archived email shows a notification/banner
- [ ] Connection status indicator shows connected/disconnected/reconnecting
- [ ] Reconnection works with exponential backoff
- [ ] Two browser tabs stay in sync through all CRUD operations
