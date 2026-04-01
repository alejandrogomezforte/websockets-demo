# Phase 2 — CRUD Operations (REST Only)

## Goal

Build a functional email application using only REST API calls. No WebSocket in this phase. The front-end communicates with the back-end exclusively via HTTP. After this phase, users can compose, browse, read, and archive emails.

## Back-End: REST API Routes

Create `back-end/routes/emails.js` as an Express Router.

### Endpoints

| Method | Endpoint | Description | Request Body | Response |
|---|---|---|---|---|
| GET | `/api/emails` | List all non-archived emails | — | `200` + `Email[]` |
| GET | `/api/emails/:id` | Get a single email by ID | — | `200` + `Email` or `404` |
| POST | `/api/emails` | Send a new email | `{ from, to, subject, body }` | `201` + created `Email` |
| PUT | `/api/emails/:id` | Update an email | `{ read?, archived?, ... }` | `200` + updated `Email` or `404` |
| DELETE | `/api/emails/:id` | Hard delete (not used in UI, but available) | — | `204` or `404` |

### Behavior Notes

- `GET /api/emails` returns only emails where `archived === false`
- `GET /api/emails?archived=true` returns only archived emails (for future use)
- `POST /api/emails` auto-assigns `id`, `timestamp`, `read: false`, `archived: false`
- Archiving is a `PUT` with `{ archived: true }` — it's a soft delete
- Marking as read is a `PUT` with `{ read: true }`

### Validation

- `POST` requires `from`, `to`, `subject`, `body` — return `400` if missing
- `PUT`/`DELETE` return `404` if the email ID doesn't exist

## Front-End: Pages & Components

### Routing

Use React Router (`react-router-dom`) for client-side routing:

| Route | Page | Description |
|---|---|---|
| `/` | Inbox | Browse all non-archived emails |
| `/email/:id` | Email Detail | Read a single email |
| `/compose` | Compose | Write and send a new email |

### API Client — `src/lib/api.ts`

A thin `fetch` wrapper with the back-end base URL:

```ts
const API_BASE = "http://localhost:3000/api";

export async function getEmails(): Promise<Email[]> { ... }
export async function getEmail(id: number): Promise<Email> { ... }
export async function sendEmail(data: NewEmail): Promise<Email> { ... }
export async function updateEmail(id: number, data: Partial<Email>): Promise<Email> { ... }
export async function deleteEmail(id: number): Promise<void> { ... }
```

### Components

#### `App.tsx` — Layout Shell
- Top bar with "Inbox" title
- `<Outlet />` for routed content

#### `InboxPage.tsx` — Browse Emails (`/`)
- Calls `getEmails()` on mount
- Renders `EmailsTable` with the list
- "Compose" button links to `/compose`

#### `EmailsTable.tsx`
- shadcn `Table` displaying: From, Subject, Timestamp, Read status (Badge)
- Clicking a row navigates to `/email/:id`
- Archive button on each row — calls `updateEmail(id, { archived: true })`, then re-fetches list
- Unread rows have a visual distinction (bold text or dot indicator)

#### `EmailDetailPage.tsx` — Read Email (`/email/:id`)
- Calls `getEmail(id)` on mount
- If email is unread, immediately calls `updateEmail(id, { read: true })` to mark as read
- Displays full email: from, to, subject, body, timestamp
- "Archive" button — archives and navigates back to inbox
- "Back to Inbox" link

#### `ComposePage.tsx` — Compose Email (`/compose`)
- Form with fields: From, To, Subject, Body
- Uses shadcn `Input`, `Textarea`, `Button`
- On submit: calls `sendEmail(data)`, then navigates to `/` (inbox)

### Types — `src/types.ts`

```ts
export interface Email {
  id: number;
  from: string;
  to: string;
  subject: string;
  body: string;
  read: boolean;
  archived: boolean;
  timestamp: string;
}

export type NewEmail = Pick<Email, "from" | "to" | "subject" | "body">;
```

## Definition of Done

- [ ] **Browse**: Inbox page lists all non-archived emails from the API
- [ ] **Compose**: User can fill out a form and send a new email (appears in inbox after refresh)
- [ ] **Read**: Clicking an email navigates to detail view, marks it as read
- [ ] **Archive**: User can archive an email from inbox or detail view (disappears from inbox)
- [ ] All operations work via REST API — no WebSocket yet
- [ ] Error states handled (404 for missing email, loading states)
