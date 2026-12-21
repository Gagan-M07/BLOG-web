# Architecture

## Overview

Wander World is a single-page React application served by Vercel and a stateless Express API served by Render, backed by MongoDB Atlas. Cloudinary stores uploaded images and an SMTP provider sends transactional email.

```mermaid
flowchart TB
  subgraph Vercel
    SPA["dist/ (index.html, hashed assets)"]
    RW["Rewrites: /api/*, /sitemap.xml, /robots.txt"]
  end
  subgraph Render
    API["Express 5 app<br/>(app.js)"]
  end
  User((Reader)) --> SPA
  User --> RW --> API
  API --> DB[("MongoDB Atlas")]
  API --> CL["Cloudinary"]
  API --> MAIL["SMTP"]
```

## Why same-origin through a rewrite

Browsers increasingly block third-party cookies (Safari already does). If the site at `*.vercel.app` called `*.onrender.com` directly, the session cookie would be third-party and sign-in would silently fail for some visitors. Rewriting `/api/*` on Vercel makes the API look like part of the site, so the cookie is first-party and `SameSite=Lax` is enough. A side benefit: no CORS preflight requests in normal use.

Cost: one extra network hop (Vercel edge to Render). `TRUST_PROXY=2` (Render proxy + Vercel rewrite). With `1`, every visitor arrives with Vercel's IP and shares one rate-limit bucket, so ~20 sign-ins in 15 minutes would lock everyone out. Trade-off: a caller who hits the Render URL directly can fake the IP used by per-IP limits; per-account limits still apply. Confirm on the Vercel preview that `req.ip` shows real visitor IPs.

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

`createApp()` returns an app without listening, which lets tests mount it with Supertest. `server.js` validates config, connects to MongoDB, listens on `0.0.0.0:$PORT`, and closes connections cleanly on `SIGTERM` (Render sends it on deploy).

## Frontend structure

- `main.jsx` wires `ThemeProvider` → `AuthProvider` → `RouterProvider`.
- `router.jsx` lazy-loads every page (route-level code splitting); `RootLayout` adds the skip link, header, error boundary, `Suspense`, footer, scroll restoration and toasts.
- `api/client.js` is the only place that talks to the network: it sends cookies, adds the CSRF header, detects Render's HTML "waking" page, retries idempotent GETs with backoff and announces server status to `ServerStatusBanner`.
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
- Static assets: hashed filenames with `Cache-Control: immutable` (Vercel).

In-memory caches are per instance. That is fine for one Render instance; move them to Redis before running several.
