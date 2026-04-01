# Phase 5 — Archive Filter & Soft Archive

## Goal

Archiving already works as a soft delete (sets `archived: true`), but archived emails are invisible — there's no way to see them again. This phase adds a toggle in the toolbar to switch between inbox and archived views.

## Current Behavior

- `PUT /api/emails/:id { archived: true }` marks the email as archived (already implemented)
- `GET /api/emails` returns only non-archived emails
- `GET /api/emails?archived=true` returns only archived emails (already implemented in back-end, unused by front-end)
- Archived emails disappear from the table with no way to recover them

## Changes

### Back-End

No changes needed. The back-end already supports the `?archived=true` query param on `GET /api/emails` and the WebSocket broadcast already sends non-archived emails. We need to extend the broadcast to include archived emails too so the archived view is also real-time.

#### Updated Broadcast — `ws/broadcast.js`

The `emails_updated` message will include both lists:

```json
{
  "type": "emails_updated",
  "emails": [...],         // non-archived
  "archivedEmails": [...], // archived
  "unreadCount": 5         // unread among non-archived only
}
```

This way the front-end can switch views without an extra REST call.

#### Updated WebSocket Handler — `ws/handler.js`

The `connection_ack` + initial data push also needs to include `archivedEmails`.

### Front-End

#### Updated `useWebSocket` Hook

Add `archivedEmails: Email[]` to the return type. Parse from the `emails_updated` message.

#### Updated `App.tsx` — Toolbar Filter

Replace the email count text with a toggle group:

```
┌──────────────────────────────────────────────────────┐
│  Inbox          [Inbox (7)] [Archived (3)]   [5] [●] │
│                  ^active     ^inactive               │
└──────────────────────────────────────────────────────┘
```

- Two buttons side by side (toggle group / radio style)
- Active button is visually distinct (filled/primary)
- Inactive button is secondary/outline
- Each shows the count in parentheses
- Clicking switches which list is passed to `EmailsTable`

#### Updated `EmailsTable`

- When viewing archived emails, the "Archive" action button changes to "Unarchive"
- Unarchive calls `PUT /api/emails/:id { archived: false }`

#### Updated `EmailDetail`

- When viewing an archived email, show an "Unarchive" button instead of "Archive"

### State Flow

```
App.tsx
  ├── filter state: "inbox" | "archived" (default: "inbox")
  ├── if "inbox"  → pass emails to EmailsTable
  └── if "archived" → pass archivedEmails to EmailsTable

EmailsTable
  ├── receives: emails[], isArchiveView: boolean
  ├── if isArchiveView → show "Unarchive" button
  └── if inbox view    → show "Archive" button (unchanged)
```

## Implementation Steps

1. Update `ws/broadcast.js` — include `archivedEmails` in broadcast
2. Update `ws/handler.js` — include `archivedEmails` in initial push
3. Update `useWebSocket` hook — expose `archivedEmails`
4. Update `App.tsx` — add filter toggle, pass correct list to table
5. Update `EmailsTable` — accept `isArchiveView` prop, toggle archive/unarchive action
6. Update `EmailDetail` — toggle archive/unarchive button based on email state

## Definition of Done

- [ ] Toolbar shows two toggle buttons: "Inbox (n)" and "Archived (n)"
- [ ] Clicking "Archived" shows only archived emails in the table
- [ ] Clicking "Inbox" shows only non-archived emails (default)
- [ ] Archived view has "Unarchive" button per row
- [ ] Unarchiving moves the email back to inbox in real-time
- [ ] Both views update in real-time via WebSocket
- [ ] Counts on the toggle buttons update in real-time
