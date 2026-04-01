# Phase 1 — Project Setup

## Goal

Scaffold both projects, install all dependencies, and verify the front-end can communicate with the back-end over HTTP.

## Back-End Setup

### Steps

1. **Initialize the project**
   ```bash
   mkdir back-end && cd back-end
   npm init -y
   npm install express ws cors
   ```

2. **Create the entry point** — `back-end/server.js`
   - Create an Express app
   - Add CORS middleware (allow `http://localhost:5173`)
   - Add JSON body parser (`express.json()`)
   - Add a health-check route: `GET /api/health` -> `{ status: "ok" }`
   - Listen on port `3000`
   - Do NOT set up WebSocket yet — that's Phase 3

3. **Create the in-memory data store** — `back-end/store.js`
   - On startup, read `../data/emails.json` and load into an array
   - Export functions: `getEmails()`, `getEmailById(id)`, `addEmail(data)`, `updateEmail(id, data)`, `getNextId()`
   - `addEmail` should auto-set `id`, `read: false`, `archived: false`, `timestamp: new Date().toISOString()`

4. **Verify**
   ```bash
   node server.js
   # curl http://localhost:3000/api/health -> { "status": "ok" }
   ```

### File Structure After Phase 1

```
back-end/
  server.js
  store.js
  package.json
```

## Front-End Setup

### Steps

1. **Scaffold with Vite**
   ```bash
   npm create vite@latest front-end -- --template react-ts
   cd front-end
   npm install
   ```

2. **Install Tailwind CSS**
   ```bash
   npm add tailwindcss @tailwindcss/vite
   ```
   Replace `src/index.css` contents with:
   ```css
   @import "tailwindcss";
   ```

3. **Configure path aliases**

   `tsconfig.json` — add to `compilerOptions`:
   ```json
   {
     "baseUrl": ".",
     "paths": { "@/*": ["./src/*"] }
   }
   ```

   `tsconfig.app.json` — add the same `baseUrl` and `paths` to `compilerOptions`.

   Install node types and update Vite config:
   ```bash
   npm add -D @types/node
   ```

   `vite.config.ts`:
   ```ts
   import path from "path"
   import tailwindcss from "@tailwindcss/vite"
   import react from "@vitejs/plugin-react"
   import { defineConfig } from "vite"

   export default defineConfig({
     plugins: [react(), tailwindcss()],
     resolve: {
       alias: {
         "@": path.resolve(__dirname, "./src"),
       },
     },
   })
   ```

4. **Initialize shadcn/ui**
   ```bash
   npx shadcn@latest init
   ```

5. **Add shadcn/ui components** needed for Phase 2:
   ```bash
   npx shadcn@latest add table button input dialog select badge textarea
   ```

6. **Clean up boilerplate**
   - Remove default Vite/React content from `App.tsx`
   - Replace with a simple "Inbox" heading that fetches `GET /api/health` from the back-end
   - This verifies CORS and connectivity

7. **Verify**
   ```bash
   npm run dev
   # Open http://localhost:5173 — should show "Inbox" and confirm back-end connectivity
   ```

### File Structure After Phase 1

```
front-end/
  src/
    components/       # empty, ready for Phase 2
    hooks/            # empty, ready for Phase 2
    lib/
      api.ts          # fetch wrapper with base URL http://localhost:3000
    App.tsx           # minimal layout with health check
    index.css         # @import "tailwindcss"
    main.tsx
  vite.config.ts
  tsconfig.json
  tsconfig.app.json
  package.json
  components.json     # shadcn/ui config
```

## Definition of Done

- [ ] `back-end`: `node server.js` starts on port 3000, `/api/health` returns 200
- [ ] `back-end`: `store.js` loads seed data from `data/emails.json`
- [ ] `front-end`: `npm run dev` starts on port 5173
- [ ] `front-end`: shadcn/ui initialized, components installed
- [ ] `front-end`: App fetches `/api/health` successfully (CORS works)
- [ ] Both apps run simultaneously without port conflicts
