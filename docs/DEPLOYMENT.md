# Run privately — no cloud deployment

The owner chose a local-only portfolio showcase. **Do not deploy this repository to Render, Vercel, GitHub Pages or another public host.** Source and screenshots may be shared with recruiters; runtime and user data stay on the owner's computer.

## First: retire previous hosting

Changing code does not revoke an already deployed URL. These one-time account actions are separate from GitHub:

- Render: select the existing Wander World web service, turn off auto-deploy, and suspend the service. Verify its old health URL no longer returns the API. Do not delete databases.
- Vercel: disconnect the project's Git repository to stop new deployments. Apply all-deployment protection if available, or remove the existing public deployments (including preview URLs) after saving any evidence needed. Disabling Git deployment alone does not remove previously deployed URLs.
- Atlas: rotate the previously shared database password and revoke the old app user's access if it is no longer needed. Remove unused network entries (especially broad allowlists). Review admin accounts and preserve any data that belongs to the owner. Do not reseed or run test commands against Atlas.
- GitHub: the repository may stay public for recruiters; never include real `.env` files, secrets, user data or login credentials. Rotate already exposed secrets even if a later commit removed them.

Verify old host URLs from a signed-out browser. If any deployment is still reachable, its owner must disable it in the hosting dashboard. The source code cannot guarantee removal of old remote deployments.

## Local setup

1. Install Node.js 22 and MongoDB Community Server (bound to loopback), or Docker Desktop.
2. With Docker, run `docker compose up -d` from the repository root. Compose binds the database to **127.0.0.1:27017**, not to your network.
3. From `blog-platform/backend`, run `npm ci`, `npm run setup:local`, `npm run seed:travel` and `npm run dev`.
4. From `blog-platform/frontend` in another terminal, run `npm ci` and `npm run dev`.
5. Open `http://127.0.0.1:5173`. API: `http://127.0.0.1:5000/api/health`.
6. Stop both processes with Ctrl+C. If using Docker, `docker compose stop` stops MongoDB while preserving its local data.

No real SMTP or Cloudinary credentials are needed for the showcase. See README for the admin demo. If a previously created `.env` contains cloud values, move it out of the repo before generating the new local file. Do not share it.

## Technical guardrails

- Backend runtime: only binds 127.0.0.1 and rejects non-local database URIs, other DB names, production/cloud flags, trusted reverse proxies, gateway secrets and remote frontend origins. A Host check blocks unexpected DNS names.
- Frontend: development and preview listen on 127.0.0.1 with a fixed local API proxy. Hosted Vercel/Render builds are refused. Git deploys are explicitly disabled in both root and frontend Vercel configs. The active Render blueprint was removed.
- Seed/enrichment/admin commands: reject remote and non-portfolio DBs, with no production override. Seed data are synthetic demonstration content.
- Local-only email verification setting: off so the owner can show CRUD without an SMTP provider. Optional email and cloud upload integrations retain their clear unavailable responses when unconfigured. No fake delivery or externally shared demo login.
- Never run Vite with `--host 0.0.0.0`, open ports in your router, or create public tunnels.

The prior cloud security implementation is retained for learning and policy tests, not as an invitation to enable public hosting.
