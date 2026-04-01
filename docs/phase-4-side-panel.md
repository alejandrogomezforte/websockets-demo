# Phase 4 — Side Panel Layout

## Goal

Replace page navigation for compose and email detail with a side panel that opens alongside the inbox table. This keeps the real-time inbox always visible — users see the table update live while composing or reading an email.

## Layout Architecture

### Desktop (≥ 768px)

```
┌──────────────────────────────────────────────────────────────────┐
│  Inbox                              Unread: [3]  [Connected]    │
├────────────────────────────┬─────────────────────────────────────┤
│                            │                                     │
│   Inbox Table (50%)        │   Side Panel (50%)                  │
│                            │                                     │
│   From | Subject | Date    │   [Compose Form]                    │
│   ─────┼─────────┼─────   │        or                           │
│   ...  │  ...    │ ...     │   [Email Detail]                    │
│   ...  │  ...    │ ...     │                                     │
│                            │                         [X Close]   │
└────────────────────────────┴─────────────────────────────────────┘
```

- Table takes 50% width, side panel takes 50%
- When panel is closed, table takes 100%

### Mobile (< 768px)

```
┌──────────────────────────────┐
│  Inbox          [3] [●]     │
├──────────────────────────────┤
│                              │
│   Inbox Table (100%)         │
│                              │
├──────────────────────────────┤
│                              │
│   Side Panel (100%)          │
│   stacked below the table    │
│                              │
│                   [X Close]  │
└──────────────────────────────┘
```

- Table takes full width
- Panel renders below the table at full width

## Routing Changes

Remove dedicated routes for compose and email detail. Use query params or state instead:

| Before (Phase 2-3) | After (Phase 4) |
|---|---|
| `/compose` → full page | `/` with side panel open (compose mode) |
| `/email/:id` → full page | `/` with side panel open (detail mode) |

The inbox route `/` is the only route. Side panel state is driven by URL search params for shareability:

- `/` — inbox only, panel closed
- `/?compose` — inbox + compose panel
- `/?email=5` — inbox + email detail panel

## Components

### `SidePanel.tsx` — Container

- Wrapper component that handles the open/close state and responsive layout
- Props: `open: boolean`, `onClose: () => void`, `children: ReactNode`
- Desktop: renders as a side-by-side div with `w-1/2`
- Mobile: renders as a full-width div below the table
- Close button (X) in the top-right corner
- Smooth transition when opening/closing (optional, CSS transition on width)

### Updated `App.tsx` — Single Page Layout

- Single route `/` with the inbox always visible
- Reads URL search params to determine panel state
- Layout: flex row on desktop, flex column on mobile
  - Left/top: inbox table (shrinks to 50% when panel is open on desktop)
  - Right/bottom: side panel (compose or detail)
- "Compose" button sets `?compose` param
- Table row click sets `?email=:id` param
- Panel close clears search params

### Updated `EmailsTable.tsx`

- Row click calls a callback prop instead of `navigate()`
- Highlight the currently selected row when panel is showing that email

### Updated `ComposePage.tsx` → `ComposeForm.tsx`

- Rename to `ComposeForm` — it's no longer a page
- On successful send, close the panel (clear search params)
- Remove "Back to Inbox" link (the inbox is always visible)

### Updated `EmailDetailPage.tsx` → `EmailDetail.tsx`

- Rename to `EmailDetail` — it's no longer a page
- Remove "Back to Inbox" link
- Keep archive detection banner from Phase 3
- On archive, close the panel

## Implementation Steps

1. Create `SidePanel.tsx` component with responsive layout
2. Refactor `ComposePage` → `ComposeForm` (remove page wrapper, routing)
3. Refactor `EmailDetailPage` → `EmailDetail` (remove page wrapper, routing)
4. Update `EmailsTable` — row click calls `onSelectEmail(id)` prop, highlight selected row
5. Rewrite `App.tsx` — single route, search param state, flex layout with side panel
6. Remove `/compose` and `/email/:id` routes
7. Test responsive behavior (desktop 50/50, mobile stacked)
8. Test real-time: compose an email while watching the table update

## Definition of Done

- [ ] Composing an email opens side panel, inbox table remains visible
- [ ] Clicking an email opens detail in side panel, inbox table remains visible
- [ ] Sending an email from the panel → new row appears in table in real-time
- [ ] Archiving from the panel → row disappears from table in real-time
- [ ] Desktop: table 50% + panel 50% side by side
- [ ] Mobile: table 100% + panel 100% stacked vertically
- [ ] Panel has a close button that returns to inbox-only view
- [ ] Selected email row is visually highlighted in the table
- [ ] Archive detection banner still works in email detail panel
