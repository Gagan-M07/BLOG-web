# Architecture

## Overview

This personal portfolio runs only on the owner's computer. The browser talks to the local React UI; Vite proxies API requests to Express; Mongoose writes to a dedicated local database. Optional media/email integrations are not configured by default.

```mermaid
flowchart LR
  Browser["Local browser"] --> Vite["Vite 127.0.0.1:5173"]
  Vite -->|"/api"| API["Express 127.0.0.1:5000"]
  API --> DB[("Local MongoDB")]
```

Same-origin proxying avoids cross-site cookie problems. Local `TRUST_PROXY=0` means the API trusts no external forwarded IP. The cloud gateway implementation remains in the code and tests as a studied previous architecture, but there is no deployed gateway in this version.

## Backend layers

| Layer | Responsibility | Files |
|---|---|---|
| Config | Read and validate environment once; fail fast in production | `src/config/env.js`, `src/config/db.js` |
| App factory | Middleware order, body limits, health routes, routers | `app.js` |
| Middleware | Auth, validation, rate limits, CSRF, sanitising, errors, logging | `src/middleware/*` |
| Routes | URL to handler mapping with validators | `src/routes/*` |
| Controllers | Business rules: ownership, draft privacy, pagination | `src/controllers/*` |
| Models | Schemas, indexes, JSON shaping (`toJSON` hides internals) | `src/models/*` |
| Services | Side effects: Cloudinary uploads, email | `src/services/*` |

`createApp()` returns an app without listening, which lets tests mount it with Supertest. `server.js` validates config, connects to MongoDB, validates the local-only runtime, listens on `127.0.0.1:$PORT`, and closes connections cleanly on `SIGTERM`.

## Frontend structure

- `main.jsx` wires `ThemeProvider` → `AuthProvider` → `RouterProvider`.
- `router.jsx` lazy-loads every page (route-level code splitting); `RootLayout` adds the skip link, header, error boundary, `Suspense`, footer, scroll restoration and toasts.
- `api/client.js` is the only place that talks to the network: it sends cookies, adds the CSRF header, detects unexpected HTML responses, retries idempotent GETs with backoff and announces server status to `ServerStatusBanner`.
- `useApi` fetches with an `AbortController`, ignores stale responses and keeps previous data visible while a new page loads.
- Page metadata uses React 19's built-in hoisting of `<title>`/`<meta>`/`<link>` (`components/Seo.jsx`), including JSON-LD for articles.

## Data flow example: publishing a story

1. Editor validates locally (same rules as the API) and asks for confirmation.
2. `POST /api/posts` → `authMiddleware` (cookie) → `csrfProtection` → `validatePostCreate` → `createPost`.
3. Controller copies allowed fields, sets `author = req.userId`, generates a unique slug and excerpt, sets `publishedAt` when not a draft.
4. Response returns the post; the editor clears its "unsaved" state and navigates to `/post/:slug`.

## Caching

- `search/categories|tags|destinations` and `site/insights`: 60 s in-memory cache.
- Sitemap: 1 h in-memory cache plus `Cache-Control: public, max-age=3600`.
- Static assets: hashed filenames with `Cache-Control: immutable` (in a compiled frontend).

In-memory caches are per instance. That is sufficient for a single local process.
