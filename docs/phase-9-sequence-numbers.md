# Phase 9 — Message Sequence Numbers

## Problem

With delta broadcasts (Phase 8), the client applies incremental updates to local state. If the network drops a message or the client misses one during a brief disconnect, the local state diverges from the server silently. There's no way to detect the gap.

## Goal

Add a sequence number to every server→client message. The client tracks the last received sequence and detects gaps. On gap detection, it requests a full re-sync.

## Protocol Changes

### Server Side

#### Sequence Counter

The server maintains a monotonically increasing counter. Every outgoing message includes a `seq` field:

```js
let seq = 0;

function broadcast(wss, payload) {
  const message = JSON.stringify({ ...payload, seq: ++seq });
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}
```

The `emails_sync` message on connection also includes the current `seq` so the client knows where it's starting:

```js
ws.send(JSON.stringify({
  type: "emails_sync",
  seq: seq,
  emails: store.getEmails(),
  archivedEmails: store.getEmails({ archived: true }),
  unreadCount: ...,
}));
```

### Client Side

#### Tracking in `use-websocket.ts`

```ts
const lastSeqRef = useRef<number | null>(null);

// On emails_sync (initial or re-sync):
lastSeqRef.current = msg.seq;

// On delta messages:
if (lastSeqRef.current !== null && msg.seq !== lastSeqRef.current + 1) {
  // Gap detected — request full re-sync
  ws.send(JSON.stringify({ type: "get_emails" }));
  return; // Don't apply the delta, wait for sync
}
lastSeqRef.current = msg.seq;
// Apply delta normally...
```

### Client → Server

The `get_emails` message (already implemented) serves as the re-sync request. The server responds with `emails_sync` which resets the client's sequence tracking.

### Handler Update

In `ws/handler.js`, when handling `get_emails`, respond with the current `seq`:

```js
if (msg.type === "get_emails") {
  ws.send(JSON.stringify({
    type: "emails_sync",
    seq: getCurrentSeq(),
    emails: store.getEmails(),
    archivedEmails: store.getEmails({ archived: true }),
    unreadCount: ...,
  }));
}
```

## Edge Cases

- **Multiple tabs:** Each tab tracks its own sequence independently. A gap in one tab triggers a re-sync for that tab only.
- **Server restart:** Sequence resets to 0. Clients reconnect and get a fresh `emails_sync` with the new starting seq, so no issue.
- **Rapid mutations:** Multiple deltas in quick succession are fine — each has a unique incrementing seq.

## Implementation Steps

1. Add `seq` counter to `ws/broadcast.js`
2. Include `seq` in all broadcast messages and `emails_sync`
3. Export `getCurrentSeq()` for use in handler
4. Update `use-websocket.ts` — track `lastSeqRef`, detect gaps, request re-sync
5. Update `ws/handler.js` — include `seq` in `get_emails` response
6. Test: simulate a gap by dropping a message (e.g., temporarily skip a broadcast) and verify re-sync

## Definition of Done

- [ ] Every server→client message includes a `seq` field
- [ ] Client tracks last received sequence number
- [ ] Gap detection triggers automatic re-sync via `get_emails`
- [ ] Normal operation (no gaps) works without any re-syncs
- [ ] Server restart + client reconnect works correctly
