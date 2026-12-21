# Wander World

A full-stack travel-blog **portfolio project** by Gagan M. It demonstrates a React editorial interface backed by a real Node.js REST API and MongoDB database. This is a personal learning project, not a public travel publishing service or a major academic project.

**The running application and database are local-only.** Recruiters can review the code, screens, architecture and tests here, without creating an account or accessing a deployed backend. No live demo URL, shared credentials or production database are required.

## Screenshots

These are captures of the redesigned application populated with demonstration travel stories. The names and stories are sample content, not actual members or travel claims.

### Editorial homepage

![Wander World homepage](docs/screenshots/homepage.jpg)

### Explore, search and destination filters

![Wander World story directory](docs/screenshots/explore.jpg)

## What the project demonstrates

- Editorial, responsive React interface with accessible navigation, light/dark themes, featured stories, destinations, Markdown articles and an editor with live preview.
- REST API for posts (create, read, edit, delete), drafts, search, filters and pagination.
- Account registration/sign-in, profile editing, bookmarks, likes, comments and private collections.
- Role-based administration, user/content moderation and optional authenticator-app MFA.
- MongoDB persistence with Mongoose schemas, indexes and input validation.
- Cookie-based JWT sessions, bcrypt password hashing, CSRF protections, resource ownership, rate limiting and session revocation.
- Automated API and React component tests, lint, a compiled frontend build and GitHub Actions CI.

Email delivery and Cloudinary image uploads are optional integrations; they are **not required to run or demonstrate the core application**. Without credentials these operations report unavailable; sample article media are external image URLs. No hosted service is required and no credentials should be committed.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 19, React Router 7, Vite 7, CSS Modules |
| Backend | Node.js 22, Express 5, REST API |
| Database | Local MongoDB 7, Mongoose 9 |
| Authentication | JWT in HttpOnly cookies, bcrypt, TOTP MFA |
| Testing | Node test runner, Supertest, Vitest, Testing Library |
| Tooling | Git/GitHub, GitHub Actions, npm, optional Docker Compose |

## Architecture

```mermaid
flowchart LR
  Browser["Owner's browser<br/>React interface"] -->|"127.0.0.1:5173 /api"| Vite["Vite local proxy"]
  Vite -->|"127.0.0.1:5000"| Express["Express REST API"]
  Express --> Middleware["Auth, validation, rate limits"]
  Middleware --> Controller["Controllers"]
  Controller --> Model["Mongoose models"]
  Model --> DB[("MongoDB 127.0.0.1:27017<br/>wander_world_portfolio")]
```

All application services listen on loopback; no public ingress, port forwarding, tunnel, or cloud deployment is part of this workflow. Frontend and API use the same browser origin via Vite's proxy.

```text
blog-platform/
  frontend/    React pages, components, contexts, API client, CSS, tests
  backend/     Express app, controllers, routes, middleware, services,
               models, scripts, tests
docs/          Architecture, security, API, design, interview guide
compose.yaml   Optional local MongoDB
.github/       CI checks (not deployment)
```

## Data model

```mermaid
erDiagram
  USER ||--o{ POST : authors
  USER ||--o{ COMMENT : writes
  POST ||--o{ COMMENT : receives
  USER ||--o{ COLLECTION : owns
  COLLECTION }o--o{ POST : saves
```

Posts store content, a unique slug, publication status, author reference, tags, category and destination fields. Comments reference a post and user; collections contain saved post references. User records store password hashes, session versions and applicable MFA state. A separate newsletter subscriber model supports opt-in.

## Run locally (Windows / macOS / Linux)

Prerequisites: Node.js 22, npm, Git and MongoDB Community Server running locally. Alternatively, with Docker Desktop installed, run **docker compose up -d** from the repository root. Both options should bind MongoDB to loopback only.

**Terminal 1 — backend** (start from repository root):

```powershell
cd blog-platform/backend
npm ci
npm run setup:local
npm run seed:travel
npm run dev
```

The setup command creates an ignored `.env` with unique JWT and MFA keys. It never prints keys or overwrites an existing file. If you have a previous cloud-configured `.env`, move it out of the repo first and generate a new one. The app refuses cloud/production startup and database names other than `wander_world_portfolio`.

**Terminal 2 — frontend** (start from repository root):

```powershell
cd blog-platform/frontend
npm ci
npm run dev
```

Open **http://127.0.0.1:5173** on your own machine. Check the API at `http://127.0.0.1:5000/api/health`. The database must report connected. Keep both terminals open.

To demonstrate admin functionality, register a fresh account using a demo email and a unique password, then in a third terminal:

```powershell
cd blog-platform/backend
npm run make-admin -- your-demo-email@example.com
```

Replace the example with the exact email you registered. Sign in again and set up MFA under Profile → Account. Keep recovery codes private. The local configuration deliberately does not require email delivery for demo publishing; production security rules remain tested in the app factory.

To demonstrate the compiled frontend, leave the API running and run `npm run build` then `npm run preview` from frontend; use `http://127.0.0.1:4173`.

## Recruiter demo

1. Show the homepage and search/filter a destination.
2. Register/sign in with your own demo account, create a draft, then publish a test article.
3. Edit it, add a comment, like and bookmark it; refresh to demonstrate database persistence.
4. Open the browser Network tab and show API responses; show `/api/health`.
5. Demonstrate admin MFA and role-protected moderation (only your own local account).
6. Open the relevant controllers, Mongoose models and test files.

Use screen sharing or a recorded walkthrough instead of providing a public URL or owner credentials.

## API summary

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Process and DB status |
| GET | `/api/posts` | Browse published stories |
| GET | `/api/posts/:slug` | Read a story |
| POST | `/api/posts` | Create post or draft (authenticated) |
| PUT / DELETE | `/api/posts/:slug` | Edit / delete with ownership checks |
| POST | `/api/auth/register`, `/api/auth/login` | Account flows |
| GET | `/api/search` | Search and filter |
| Various | `/api/comments`, `/api/collections`, `/api/admin` | Interactions and protected admin actions |

The complete documented endpoints, schemas and parameters are in [API reference](docs/API_REFERENCE.md).

## Tests

From the backend: `npm test` (needs local MongoDB; separate `wander_world_test` database).
From the frontend: `npm run lint`, `npm test`, `npm run build`.

Tests refuse a remote or non-test MongoDB database. The CI workflow runs these checks with a temporary MongoDB service. See [test report](docs/TEST_REPORT.md) and the GitHub Actions results; do not interpret previous development checks as proof of cloud deployment.

## Further reading

- [Local setup and hosting shutdown checklist](docs/DEPLOYMENT.md)
- [System architecture](docs/ARCHITECTURE.md)
- [API reference](docs/API_REFERENCE.md)
- [Security](docs/SECURITY.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Study guide](docs/STUDY_GUIDE.md)
- [Interview preparation](docs/INTERVIEW_PREPARATION.md)
- [Project progress](PROJECT_PROGRESS.md)

No production launch is planned. The project is deliberately a supplementary portfolio showcase.
