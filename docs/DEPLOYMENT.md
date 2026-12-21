# Deployment

Target: website on **Vercel**, API on **Render** (`https://blog-web-ud2n.onrender.com`), database on **MongoDB Atlas**. All three have free tiers; nothing in this guide requires a paid plan.

## 0. Before anything

- [ ] New Atlas database user and password (old ones are treated as exposed). Least privilege: `readWrite` on the app database.
- [ ] Atlas network access reviewed; backups enabled or a manual `mongodump` taken.
- [ ] New `JWT_SECRET`: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- [ ] CI is green on the pull request.

## 1. API on Render

Dashboard → the existing web service (or **New → Blueprint** using `render.yaml`):

| Setting | Value |
|---|---|
| Root directory | `blog-platform/backend` |
| Build command | `npm ci --omit=dev` |
| Start command | `npm start` |
| Health check path | `/api/health` |
| Node version | 22 (`NODE_VERSION=22`) |

Environment: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRE=7d`, `CORS_ORIGIN=https://<your-site>`, `FRONTEND_URL=https://<your-site>`, `TRUST_PROXY=2`, `COOKIE_SAMESITE=lax`, `REQUIRE_ADMIN_MFA=true`, `MFA_ENCRYPTION_KEY` (64 hex characters, generate once and keep), plus Cloudinary and SMTP variables if you want uploads and email. Remove any old `PORT` override (Render provides it) and any `REDIS_URL` (no longer used).

Verify: `https://blog-web-ud2n.onrender.com/api/health` returns `"status":"ok","database":"connected"`.

## 2. Website on Vercel

**Add New → Project → import the repository.**

| Setting | Value |
|---|---|
| Root directory | `blog-platform/frontend` |
| Framework preset | Vite |
| Install / build / output | `npm ci` / `npm run build` / `dist` (also set in `vercel.json`) |
| Environment | `VITE_API_BASE_URL=/api`, `VITE_SITE_URL=https://<your-site>` |

`vercel.json` rewrites `/api/*`, `/sitemap.xml` and `/robots.txt` to Render. If your Render URL is different, edit the three `destination` values.

## 3. Connect them

1. Copy the Vercel production URL (or your custom domain).
2. On Render set `CORS_ORIGIN` and `FRONTEND_URL` to it (no trailing slash) and redeploy.
3. Open the site, register, confirm your email, then in **Render → Shell**: `npm run make-admin -- you@example.com`. Sign in again and set up two-step sign-in under Profile → Account (required before the admin area opens). Store the recovery codes offline. Lost your phone and codes? `npm run make-admin -- you@example.com --reset-mfa`.

## 4. Smoke test (5 minutes)

- [ ] Front page loads; the "waking up" banner disappears once the API responds.
- [ ] Register, sign out, sign in (also in Safari or an iPhone).
- [ ] Write a draft, publish it, open it, comment, save it.
- [ ] Upload a cover photo (needs Cloudinary).
- [ ] Forgot password email arrives (needs SMTP).
- [ ] `/admin` loads for your account and shows real counts.
- [ ] `https://<your-site>/sitemap.xml` lists your story.
- [ ] Browser devtools console: no CSP errors.

## 5. Monitoring and rollback

- Render: enable deploy notifications; watch the Logs tab (JSON lines with `requestId`). Health check failures stop a bad deploy from going live.
- Uptime: a free external monitor hitting `/api/health` every 5 to 10 minutes also reduces cold starts.
- Rollback: Render → Deploys → *Rollback* to the previous deploy; Vercel → Deployments → *Promote* the previous one. Database changes in this release are additive (new optional fields and indexes), so rolling back code does not require a data migration.

## 6. Custom domain (optional)

Add the domain in Vercel, update DNS as instructed, then update `CORS_ORIGIN`, `FRONTEND_URL` and `VITE_SITE_URL`.
