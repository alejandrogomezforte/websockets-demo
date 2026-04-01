# Phase 10 — WebSocket Authentication

## Problem

Every connected client sees all emails and can mutate any email. There's no identity on the WebSocket connection or the REST endpoints. Adding multi-user features is impossible without authentication.

## Goal

Add token-based authentication to both the REST API and the WebSocket connection. Scope data to the authenticated user.

## Design

### Auth Strategy

For an MVP, use a simple token-based approach (no full OAuth/JWT infrastructure):

- A hardcoded set of users with pre-assigned tokens (no login flow — this is still a learning project)
- The token is sent in the `Authorization` header for REST and as a query param for WebSocket

```js
// back-end/auth.js
const USERS = {
  "token-alice": { id: "alice", email: "alice@example.com", name: "Alice" },
  "token-bob":   { id: "bob",   email: "bob@example.com",   name: "Bob" },
  "token-dave":  { id: "dave",  email: "dave@example.com",  name: "Dave" },
};
```

### REST Authentication

Add an Express middleware that extracts and validates the token:

```js
function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  const user = USERS[token];
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  req.user = user;
  next();
}
```

Apply to all `/api/emails` routes. The health endpoint stays public.

### WebSocket Authentication

The browser WebSocket API doesn't support custom headers. The standard approach is to pass the token as a query parameter:

```ts
// Front-end
const ws = new WebSocket(`ws://localhost:3000?token=token-bob`);
```

The server validates on upgrade:

```js
wss.on("connection", (ws, req) => {
  const url = new URL(req.url, "http://localhost");
  const token = url.searchParams.get("token");
  const user = USERS[token];
  if (!user) {
    ws.close(4001, "Unauthorized");
    return;
  }
  ws.user = user;
  handleConnection(ws);
});
```

### Data Scoping

Once authenticated, scope emails to the user:

- `GET /api/emails` returns emails where `to` matches the user's email (inbox) or `from` matches (sent)
- For this MVP, keep the shared inbox model but attach `req.user` info to new emails automatically
- Broadcasts can be scoped per user in a future phase (see Phase 11)

### Front-End Changes

- Store the token (hardcoded per-tab for the MVP, or a simple selector on the login screen)
- Pass `Authorization: Bearer <token>` header in all REST calls via `api.ts`
- Pass `?token=<token>` in the WebSocket URL in `use-websocket.ts`
- Show current user identity somewhere in the toolbar

## Implementation Steps

1. Create `back-end/auth.js` with user map and middleware
2. Apply auth middleware to email routes in `server.js`
3. Validate token on WebSocket connection in `server.js`
4. Update `api.ts` — add auth header to all requests
5. Update `use-websocket.ts` — add token to WS URL
6. Add a simple user selector or hardcoded token per tab for testing
7. Test: two tabs as different users, verify both connect and receive data

## Definition of Done

- [ ] REST endpoints require a valid token (401 without it)
- [ ] WebSocket connection requires a valid token (closes with 4001 without it)
- [ ] User identity is attached to the connection and available in handlers
- [ ] Front-end sends token with all REST and WS requests
- [ ] Two tabs can authenticate as different users
