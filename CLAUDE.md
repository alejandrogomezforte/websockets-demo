# CLAUDE.md

## Project Overview

This is a WebSocket proof-of-concept monorepo with a Node.js back-end and a React front-end. It demonstrates real-time communication patterns for an email app.

## Commands

- `npm run dev` — start both back-end and front-end (from root)
- `npm run dev:back` — start back-end only
- `npm run dev:front` — start front-end only
- `cd front-end && npx vite build` — build front-end for production

## Architecture

- **REST for mutations** (POST, PUT) — back-end/routes/emails.js
- **WebSocket for real-time reads** — back-end/ws/broadcast.js, handler.js, rooms.js
- **Delta broadcasts** with sequence numbers — not full-state replacement
- **Room system** — users only receive broadcasts relevant to them
- **Token-based auth** — hardcoded users in back-end/auth.js

## Key Files

- `back-end/server.js` — Express + WebSocket server on port 3000
- `back-end/store.js` — in-memory email store (no persistence, resets on restart)
- `back-end/ws/rooms.js` — room manager for scoped broadcasts
- `front-end/src/hooks/use-websocket.ts` — WS hook with delta handling and reconnection
- `front-end/src/auth-context.tsx` — user auth context with 3 demo users
- `data/emails.json` — seed data loaded on server start

## Conventions

- Back-end is plain Node.js (CommonJS, no TypeScript)
- Front-end is React + TypeScript with shadcn/ui components
- shadcn/ui uses base-ui tooltips — use `render` prop instead of `asChild` on TooltipTrigger to avoid nested button warnings
- All phase plans live in `docs/phase-*.md`
- No persistence — data is in-memory, resets on server restart
