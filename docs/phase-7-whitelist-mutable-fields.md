# Phase 7 — Whitelist Mutable Fields in Store

## Problem

`store.updateEmail()` uses `Object.assign(email, data)` which blindly merges whatever the client sends. A malicious or buggy client could send `{ id: 999, timestamp: "fake" }` in a PUT request and corrupt the data. Fields like `id` and `timestamp` should never be overwritten by the client.

## Goal

Restrict `updateEmail` to only modify explicitly allowed fields. Add basic validation to the POST endpoint as well.

## Changes

### Back-End Only (no front-end changes)

#### `store.js` — Whitelist in `updateEmail`

```js
const MUTABLE_FIELDS = ["from", "to", "subject", "body", "read", "archived"];

function updateEmail(id, data) {
  const email = emails.find((e) => e.id === id);
  if (!email) return null;
  for (const key of MUTABLE_FIELDS) {
    if (key in data) {
      email[key] = data[key];
    }
  }
  return email;
}
```

Fields that are **never** client-writable:
- `id` — assigned by the server on creation
- `timestamp` — assigned by the server on creation

#### `routes/emails.js` — Sanitize POST Input

The POST handler already destructures `{ from, to, subject, body }` from the request body, so extra fields are ignored. No change needed.

#### `routes/emails.js` — Sanitize PUT Input (optional)

Optionally strip unknown fields before passing to `updateEmail`:

```js
router.put("/:id", (req, res) => {
  const { from, to, subject, body, read, archived } = req.body;
  const data = Object.fromEntries(
    Object.entries({ from, to, subject, body, read, archived })
      .filter(([, v]) => v !== undefined)
  );
  const email = store.updateEmail(Number(req.params.id), data);
  // ...
});
```

This double-gates it: the route strips unknowns, and the store whitelists as a safety net.

## Implementation Steps

1. Add `MUTABLE_FIELDS` whitelist to `store.js`
2. Refactor `updateEmail` to iterate whitelist instead of `Object.assign`
3. Optionally sanitize in the PUT route handler
4. Test: send a PUT with `{ id: 999, read: true }` — verify `id` is not changed

## Definition of Done

- [ ] `updateEmail` only modifies whitelisted fields
- [ ] `id` and `timestamp` cannot be overwritten via PUT
- [ ] Existing functionality (mark as read, archive, unarchive) works unchanged
