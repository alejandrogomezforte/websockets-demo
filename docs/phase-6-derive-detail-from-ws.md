# Phase 6 — Derive Email Detail from WebSocket State

## Problem

`EmailDetail` fetches the email via REST (`getEmail(id)`) and stores it in local `useState`. Meanwhile, the WebSocket hook already has the full email list in memory. This creates two sources of truth — if another user modifies the email (e.g., marks it as read), the detail panel shows stale data until the user closes and reopens it.

## Goal

Remove the REST fetch from `EmailDetail` and derive the email data directly from the WebSocket state. The detail view becomes fully real-time with zero extra network calls.

## Changes

### Front-End Only (no back-end changes)

#### `EmailDetail` Component

**Before:**
```ts
const [email, setEmail] = useState<Email | null>(null);

useEffect(() => {
  getEmail(emailId)
    .then((data) => {
      setEmail(data);
      if (!data.read) updateEmail(data.id, { read: true });
    });
}, [emailId]);
```

**After:**
```ts
// Derive from WS state — no fetch needed
const allEmails = [...emails, ...archivedEmails];
const email = allEmails.find((e) => e.id === emailId) ?? null;

// Mark as read on open (still a REST call — it's a mutation)
useEffect(() => {
  if (email && !email.read) {
    updateEmail(email.id, { read: true });
  }
}, [emailId]);
```

#### Remove `getEmail` Usage

- `EmailDetail` no longer needs `getEmail` from `api.ts`
- Remove the local `email` and `error` state
- The `email` is now derived — if it doesn't exist in either list, show "Email not found"

#### Simplify Archive Detection

**Before:** Subscribe to `onMessage` and check if the email was archived.

**After:** Derive it from the lists:
```ts
const wasArchived = !emails.some(e => e.id === emailId) &&
                    archivedEmails.some(e => e.id === emailId);
```

No subscription, no effect, no cleanup. Just a computed value.

#### Props Change

`EmailDetail` currently receives:
```ts
emailId, emails, onMessage, onClose
```

After:
```ts
emailId, emails, archivedEmails, onClose
```

`onMessage` is no longer needed. Update `App.tsx` accordingly.

#### Clean Up `onMessage` from `useWebSocket`

If `EmailDetail` was the only consumer of `onMessage`, consider removing it entirely from the hook to reduce complexity. If kept for future use, leave it but it won't be wired to any component.

### API Client

`getEmail()` in `api.ts` can be kept for future use (e.g., deep-linking to an email by ID when WS hasn't connected yet) but is no longer called in the normal flow.

## Implementation Steps

1. Update `EmailDetail` — derive email from props, remove REST fetch, remove `onMessage` subscription
2. Replace archive detection with derived check
3. Update `App.tsx` — pass `archivedEmails` instead of `onMessage` to `EmailDetail`
4. Verify: open email in tab A, mark as read from tab B, confirm detail updates in real-time

## Definition of Done

- [ ] `EmailDetail` does not call `getEmail()` — data comes from WS state
- [ ] Opening an email still triggers `updateEmail(id, { read: true })` (mutation via REST)
- [ ] Email detail updates in real-time when another client modifies the same email
- [ ] Archive detection works without `onMessage` subscription
- [ ] No regressions in existing functionality
