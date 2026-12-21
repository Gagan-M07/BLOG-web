# Wander World

An independent travel publication: readers browse destination guides, itineraries and stories; members write, save drafts, comment and keep private reading collections; editors moderate from an admin area.

This README is both the project manual and a study guide. Sections A to O explain what the system does, how it is built, how to run and deploy it, and how to talk about it in an interview.

| | |
|---|---|
| Frontend | React 19, Vite 7, React Router 7, CSS Modules (deployed to Vercel) |
| Backend | Node.js 22, Express 5, Mongoose 9 (deployed to Render) |
| Database | MongoDB Atlas |
| Media / email | Cloudinary (uploads), SMTP via Nodemailer (optional) |
| Tests | `node:test` + Supertest (API), Vitest + Testing Library (UI), Playwright + axe-core (browser checks, run manually) |

---

## Contents

- [A. What the product does](#a-what-the-product-does)
- [B. Architecture](#b-architecture)
- [C. Repository layout](#c-repository-layout)
- [D. Data model](#d-data-model)
- [E. Authentication and sessions](#e-authentication-and-sessions)
- [F. Security model](#f-security-model)
- [G. Request lifecycle](#g-request-lifecycle)
- [H. API reference (summary)](#h-api-reference-summary)
- [I. Frontend design system](#i-frontend-design-system)
- [J. Local setup (Windows PowerShell, macOS, Linux)](#j-local-setup)
- [K. Environment variables](#k-environment-variables)
- [L. Testing](#l-testing)
- [M. Deployment](#m-deployment)
- [N. Troubleshooting](#n-troubleshooting)
- [O. Known limitations and next steps](#o-known-limitations-and-next-steps)

Further reading in [`docs/`](docs): [Architecture](docs/ARCHITECTURE.md) · [API reference](docs/API_REFERENCE.md) · [Security](docs/SECURITY.md) · [Deployment](docs/DEPLOYMENT.md) · [Design system](docs/DESIGN_SYSTEM.md) · [Test report](docs/TEST_REPORT.md) · [Study guide](docs/STUDY_GUIDE.md) · [Interview preparation](docs/INTERVIEW_PREPARATION.md) · [Changelog](docs/CHANGELOG.md)

---

## A. What the product does

**Readers (no account)**
- Front page with a lead story, latest stories, destinations and topics.
- Article pages with table of contents, trip facts, itinerary, recommended places, gallery and an embedded map (Google Maps or OpenStreetMap only).
- Search with filters (type, category, country, tags, sort) kept in the URL so results are shareable.
- Destination index and author pages.
- Newsletter sign-up, contact form, privacy/terms/guidelines pages.

**Members**
- Write stories in Markdown with a formatting toolbar and live preview; upload cover, inline and gallery photos (resized in the browser, stored on Cloudinary).
- Save drafts (private) or publish (with a confirmation step); unsaved-change warnings on navigation and tab close.
- Appreciate (like), save (bookmark), add to private collections, comment.
- Profile: edit name, bio and photo; change password (signs out other devices); password reset by email.

**Admins**
- Live counts (stories, drafts, people, comments, subscribers, 30-day activity). No estimated or invented numbers.
- Manage stories (search, filter, edit, delete), people (revoke admin; grants require the server command, never change your own role), comments (remove) and newsletter subscribers.
- Admin rights are granted only from the server shell: `npm run make-admin -- someone@example.com`.
- Admins must turn on two-step sign-in (authenticator app + 8 recovery codes) before the admin area opens.

**Account safety**
- New members confirm their email before publishing, commenting or uploading (drafts work straight away).

## B. Architecture

```mermaid
flowchart LR
  Browser["Browser<br/>React SPA"] -->|HTTPS, same origin| Vercel["Vercel<br/>static files + rewrites"]
  Vercel -->|"/api/*, /sitemap.xml, /robots.txt"| Render["Render<br/>Express API"]
  Render --> Atlas[("MongoDB Atlas")]
  Render --> Cloudinary["Cloudinary<br/>image storage"]
  Render --> SMTP["SMTP provider<br/>email"]
  Browser -->|images| Cloudinary
```

Key decision: the browser only ever talks to the Vercel domain. Vercel forwards `/api/*` to Render. Because of that the session cookie is first-party (`SameSite=Lax`), which works in every browser including Safari, and CORS is not needed for normal use.

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## C. Repository layout

```
.
├── .github/workflows/ci.yml        CI: API tests on MongoDB, UI lint/test/build, npm audit
├── render.yaml                     Render blueprint for the API
├── docs/                           Detailed documentation
└── blog-platform/
    ├── backend/
    │   ├── app.js                  Express app factory (middleware order lives here)
    │   ├── server.js               Validates env, connects DB, starts server, graceful shutdown
    │   ├── scripts/                seedTravelData.js (dev only), makeAdmin.js
    │   ├── src/config/             env.js (validated config), db.js
    │   ├── src/controllers/        Route handlers
    │   ├── src/middleware/         auth, validation, rate limits, CSRF, errors
    │   ├── src/models/             User, Post, Comment, Collection, NewsletterSubscriber
    │   ├── src/routes/             One router per resource
    │   ├── src/services/           email, upload
    │   └── tests/                  node:test + Supertest suites
    └── frontend/
        ├── vercel.json             Rewrites, security headers, CSP
        ├── public/                 favicon, theme-init.js
        └── src/
            ├── api/client.js       Axios instance: cookies, CSRF header, cold-start retries
            ├── components/         Header, footer, cards, dialogs, form fields…
            ├── context/ hooks/     Auth and theme providers, useApi, useUnsavedChanges…
            ├── pages/              One file per route (lazy-loaded)
            ├── styles/             tokens.css, base.css, forms.css, prose.css
            └── test/               Vitest suites
```

## D. Data model

```mermaid
erDiagram
  USER ||--o{ POST : writes
  USER ||--o{ COMMENT : writes
  USER ||--o{ COLLECTION : owns
  POST ||--o{ COMMENT : has
  COLLECTION }o--o{ POST : contains
  USER }o--o{ POST : bookmarks
  USER }o--o{ POST : likes
  USER {
    string name
    string email "unique"
    string password "bcrypt hash, select:false"
    string role "user | admin"
    number tokenVersion "session revocation"
  }
  POST {
    string slug "unique"
    string title
    string content "Markdown"
    bool isDraft
    object destination "country, city, mapEmbedUrl"
    array itineraryDays
    array bestPlaces
  }
  COMMENT {
    ObjectId postId
    ObjectId userId
    string comment
  }
  COLLECTION {
    ObjectId user
    string name
    array posts
  }
  NEWSLETTERSUBSCRIBER {
    string email "unique"
    bool isSubscribed
    string unsubscribeToken
  }
```

Indexes: unique `slug` and `email`; a text index on title, content, tags, country and city; compound indexes for published posts by date, by author, by category and by destination; tags; comments by `(postId, createdAt)`.

## E. Authentication and sessions

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as API
  participant D as MongoDB
  B->>A: POST /api/auth/login {email, password} + X-Requested-With
  A->>D: find user (+password, +tokenVersion)
  A->>A: bcrypt.compare (dummy hash if user missing, same timing)
  A-->>B: Set-Cookie ww_session=JWT; HttpOnly; Secure; SameSite=Lax
  B->>A: GET /api/posts/user/my-posts (cookie sent automatically)
  A->>A: verify JWT (HS256, issuer, audience, expiry)
  A->>D: load user, compare tokenVersion, read current role
  A-->>B: 200 JSON
```

- The JWT lives only in an **HttpOnly cookie**: page scripts (and any injected script) cannot read it. Nothing is stored in `localStorage`.
- Every request re-reads the user, so a role change or a password change (which increments `tokenVersion`) takes effect immediately.
- `Authorization: Bearer <token>` is still accepted for API clients and tests.

## F. Security model

| Threat | Defence |
|---|---|
| Stolen session via XSS | HttpOnly cookie; Markdown rendered with raw HTML disabled; CSP with no inline scripts |
| CSRF | `SameSite=Lax` cookie + required `X-Requested-With` header + Origin allowlist on cookie-authenticated writes |
| NoSQL injection / prototype pollution | Body keys starting with `$`, containing `.`, or named `__proto__`/`constructor`/`prototype` are stripped; all inputs typed and validated (express-validator) |
| Mass assignment | Controllers copy an explicit allowlist of fields; author, role, views and likes are never taken from the body |
| Broken access control (IDOR) | Ownership checked server-side for posts, comments and collections; drafts visible only to author/admin; admin role read from DB |
| Brute force | Rate limits per IP and per account on login; limits on registration, reset, search, comments, uploads, contact |
| Malicious uploads | Data URI type allowlist + magic-byte check + 5 MB limit; stored on Cloudinary, never on the API server |
| Clickjacking, sniffing | `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, Helmet defaults |
| Secret leakage | Config validated at boot; production refuses weak `JWT_SECRET` or wildcard CORS; errors hide internals; logs redact sensitive keys |
| Open redirects | Post-login redirects accept only same-site paths |

Full write-up, including what is *not* covered: [docs/SECURITY.md](docs/SECURITY.md).

## G. Request lifecycle

`requestLogger (X-Request-Id)` → `helmet` → `Permissions-Policy` → `cors (allowlist)` → `HTTPS check (prod)` → `compression` → `cookieParser` → `JSON body limits` → `sanitizeBody` → health routes → `rate limiters` → `csrfProtection` → router → `validation` → controller → `errorMiddleware`.

## H. API reference (summary)

All routes are under `/api`. Responses are JSON `{ success, ... }`; validation errors return `400` with `errors: [{ field, message }]`.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/health`, `/ready` | – | Liveness, DB readiness |
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | – | Session |
| POST | `/auth/forgot-password`, `/auth/reset-password` | – | Password reset |
| GET/PUT | `/auth/profile` | user | Own profile (+ saved stories) |
| PUT | `/auth/password` | user | Change password |
| GET | `/users/:userId` | – | Public author profile |
| GET | `/posts`, `/posts/trending`, `/posts/:slug` | optional | List / read |
| GET | `/posts/user/my-posts` | user | Own stories incl. drafts |
| POST/PUT/DELETE | `/posts`, `/posts/:slug` | owner/admin | Write |
| POST | `/posts/:slug/like`, `/posts/:slug/bookmark` | user | Toggle |
| GET/POST/PUT/DELETE | `/comments/...` | mixed | Comments |
| GET/POST/DELETE | `/collections/...` | user | Private collections |
| GET | `/search`, `/search/filter`, `/search/categories`, `/search/tags`, `/search/destinations` | – | Discovery |
| POST | `/newsletter/subscribe`, `/newsletter/confirm`, `/newsletter/unsubscribe` | – | Newsletter |
| POST | `/contact` | – | Contact form |
| POST | `/uploads/image` | user | Image upload |
| GET | `/site/insights` | – | Live public counts |
| GET | `/seo/sitemap.xml`, `/seo/robots.txt` | – | Search engines |
| GET/PATCH | `/admin/stats`, `/admin/users`, `/admin/users/:id/role`, `/admin/posts`, `/admin/comments`, `/newsletter/subscribers` | admin | Admin |

Every endpoint with request and response examples: [docs/API_REFERENCE.md](docs/API_REFERENCE.md).

## I. Frontend design system

Editorial, calm and content-first: warm paper background, near-black text, one muted olive accent, serif headlines (Newsreader) and a sans-serif interface (Inter), both self-hosted. Square-ish corners (0 to 4 px), thin rules instead of boxes, no gradients, glows or glass effects. Tokens live in `src/styles/tokens.css`; light and dark themes share them. Details and research sources: [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md).

## J. Local setup

Prerequisites: Node.js 22 (see `.nvmrc`), npm 10, Git, and MongoDB (local install, Docker, or a free Atlas cluster **separate from production**).

### Windows (PowerShell)

```powershell
git clone https://github.com/Gagan-M07/BLOG-web.git
cd BLOG-web

# API
cd blog-platform\backend
npm ci
Copy-Item .env.example .env
# Edit .env: set MONGO_URI to a LOCAL/dev database and JWT_SECRET to a random string:
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
npm run dev            # http://localhost:5000/api/health

# In a second PowerShell window: the website
cd BLOG-web\blog-platform\frontend
npm ci
Copy-Item .env.example .env
npm run dev            # http://localhost:5173
```

Optional sample content for a **development** database only (the script refuses `NODE_ENV=production`):

```powershell
cd blog-platform\backend
npm run seed:travel
npm run make-admin -- you@example.com   # after registering that account in the UI
```

### macOS / Linux

```bash
git clone https://github.com/Gagan-M07/BLOG-web.git && cd BLOG-web
docker run -d --name mongo -p 27017:27017 mongo:7      # or use a local MongoDB
cd blog-platform/backend && npm ci && cp .env.example .env && npm run dev
# new terminal
cd blog-platform/frontend && npm ci && cp .env.example .env && npm run dev
```

The Vite dev server proxies `/api` to `http://localhost:5000`, so the browser sees one origin just like production.

## K. Environment variables

**API (`blog-platform/backend/.env`, or the Render dashboard)**

| Variable | Required | Notes |
|---|---|---|
| `NODE_ENV` | yes | `production` on Render |
| `MONGO_URI` | yes | Atlas connection string for a least-privilege user |
| `JWT_SECRET` | yes | 32+ random characters in production |
| `JWT_EXPIRE` | no | default `7d` |
| `CORS_ORIGIN` | prod | comma-separated site origins, never `*` |
| `FRONTEND_URL` | prod | public site URL for email links and sitemap |
| `TRUST_PROXY` | no | `1` (Render's own proxy). Do not raise it: visitor IPs come from the gateway secret instead |
| `GATEWAY_SECRET` | prod | 64 random hex characters; the same value goes into Vercel as `API_GATEWAY_SECRET` |
| `REQUIRE_EMAIL_VERIFICATION` | no | `true` (default). `false` is a development-only bypass and is refused in production |
| `REQUIRE_ADMIN_MFA` | no | `true` by default in production: admins must use an authenticator app |
| `MFA_ENCRYPTION_KEY` | prod | 64 hex characters; encrypts authenticator secrets. Keep it stable |
| `COOKIE_SAMESITE` | no | `lax` (recommended) or `none` for cross-site setups |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | for uploads | uploads return 503 without them |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_EMAIL`, `SMTP_PASSWORD`, `SMTP_FROM` | for email | reset/newsletter/contact return 503 without them |
| `CONTACT_RECEIVER_EMAIL` | for contact | inbox that receives contact messages |

**Website (`blog-platform/frontend/.env`, or Vercel project settings)**: `VITE_API_BASE_URL` (default `/api`) and `VITE_SITE_URL`. Server-side only (not `VITE_`): `API_GATEWAY_SECRET`, used by the `/api` route in `vercel.json`. Everything prefixed `VITE_` is public: never put secrets there.

## L. Testing

```bash
# API: needs MongoDB on 127.0.0.1:27017 (uses database wander_world_test, refuses anything else)
cd blog-platform/backend && npm test

# Website
cd blog-platform/frontend && npm run lint && npm test && npm run build
```

Latest results are in [docs/TEST_REPORT.md](docs/TEST_REPORT.md): 44/44 API tests, 21/21 UI tests, 15/15 browser flows, zero axe violations on 24 page states, no horizontal overflow from 320 to 1920 px.

## M. Deployment

Short version (full checklist in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)):

1. **Rotate credentials first.** Old database passwords and JWT secrets that were ever shared must be treated as exposed: create a new Atlas database user and a new `JWT_SECRET`.
2. **Render (API)**: root directory `blog-platform/backend`, build `npm ci --omit=dev`, start `npm start`, health check `/api/health`. Set the variables from section K. `render.yaml` describes the same settings.
3. **Vercel (website)**: import the repo, set **Root Directory** to `blog-platform/frontend`; framework Vite, output `dist`. `vercel.json` adds the `/api` rewrite, security headers and SPA fallback. If your Render URL differs from `https://blog-web-ud2n.onrender.com`, update the three rewrite destinations.
4. Set `CORS_ORIGIN` and `FRONTEND_URL` on Render to the Vercel URL, `TRUST_PROXY=1`, `GATEWAY_SECRET`, `MFA_ENCRYPTION_KEY`, redeploy (full checklist: docs/DEPLOYMENT.md).
5. Register and confirm your email on the live site, then in the Render shell run `npm run make-admin -- you@example.com`. Sign in again and set up two-step sign-in under Profile → Account.

## N. Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| "Our server is waking up" banner for up to a minute | Render free instances sleep after inactivity. The client retries automatically. Upgrade the plan for always-on. |
| API exits on start with a config error | A required variable is missing or weak (e.g. `JWT_SECRET` shorter than 32 characters). The message names it. |
| `403 Request origin not allowed` (or a CORS error) on sign-in | `CORS_ORIGIN` on Render does not include the exact site origin (scheme + host, no trailing slash). |
| Signed in but immediately signed out | Site and API on different origins without the Vercel rewrite; use the rewrite (recommended) or `COOKIE_SAMESITE=none`. |
| Uploads say "not configured" (503) | Cloudinary variables are not set on Render. |
| Password reset says unavailable | SMTP variables are not set. |
| `MongoServerSelectionError` | Atlas network access list does not include Render's outbound IPs, or the URI/password is wrong. |
| Tests refuse to run | `MONGO_URI_TEST` must name a database containing "test" or "ci" (protects real data). |
| Rate limited (429) during local testing | Wait for the window to pass; limits are disabled automatically under `NODE_ENV=test`. |

## O. Known limitations and next steps

- Render free tier cold starts (30 to 60 s after idle). Mitigated in the UI, not removed.
- Rate limits and short-lived caches are in memory: correct for one instance; use Redis if you scale out.
- No account self-deletion (handled via contact form). Email verification is enforced only while SMTP is configured.
- The sitemap is served by the API; very large archives (>45,000 stories) would need a sitemap index.
- Images from the seed data are hot-linked from Unsplash; replace with your own uploads before launch.
- Policy pages are plain-language drafts that describe the code; have them reviewed for your jurisdiction.
- Browser end-to-end tests were run with a local script (Playwright + axe-core) and are not yet part of CI.

---

Built as a learning project. See [docs/STUDY_GUIDE.md](docs/STUDY_GUIDE.md) for a guided walkthrough of the code and [docs/INTERVIEW_PREPARATION.md](docs/INTERVIEW_PREPARATION.md) for 45 practice questions with answers.
