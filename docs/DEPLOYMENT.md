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

Environment: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRE=7d`, `CORS_ORIGIN=https://<your-site>`, `FRONTEND_URL=https://<your-site>`, `TRUST_PROXY=1`, `GATEWAY_SECRET`, `REQUIRE_EMAIL_VERIFICATION=true`, `COOKIE_SAMESITE=lax`, `REQUIRE_ADMIN_MFA=true`, `MFA_ENCRYPTION_KEY` (64 hex characters, generate once and keep), plus Cloudinary and SMTP variables if you want uploads and email. Remove any old `PORT` override (Render provides it) and any `REDIS_URL` (no longer used).

Verify: `https://blog-web-ud2n.onrender.com/api/health` returns `"status":"ok","database":"connected"`.

## 2. Website on Vercel

**Add New → Project → import the repository.**

| Setting | Value |
|---|---|
| Root directory | `blog-platform/frontend` |
| Framework preset | Vite |
| Install / build / output | `npm ci` / `npm run build` / `dist` (also set in `vercel.json`) |
| Environment | `VITE_API_BASE_URL=/api`, `VITE_SITE_URL=https://<your-site>` |

`vercel.json` sends `/api/*` to Render through a route that adds the `x-ww-gateway` header from the Vercel environment variable `API_GATEWAY_SECRET` (set it for Production and Preview, not prefixed `VITE_`). `/sitemap.xml` and `/robots.txt` are plain rewrites. If your Render URL is different, edit the `dest` and the two `destination` values.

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

## Launch checklist (step by step)

Do these in order. Nothing here costs money. Never paste secrets into chat, commits or issues.

**1. MongoDB Atlas**
- [ ] Database Access → edit the app user → *Edit Password* → autogenerate a new one (the old one may have been exposed). Role: *readWrite* on the blog database only, not *atlasAdmin*.
- [ ] Network Access: Render's free plan has no fixed IP, so `0.0.0.0/0` is usually needed; keep the strong password and least-privilege user. Remove any other old entries you do not use.
- [ ] Turn on the free *Cloud Backup* snapshot if your tier offers it, or export a copy with `mongodump` before launch.
- [ ] In *Browse Collections → users*, filter `{ role: "admin" }`. Keep only people you know. Demote others with `npm run make-admin -- <email> --revoke` (run locally with the production `MONGO_URI` in your own terminal). The old seeded account `aisha.rahman@wanderworld.dev` should not stay an admin.

**2. Generate secrets (on your computer)**
- [ ] `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` → `JWT_SECRET` (new, never the old one).
- [ ] `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` → `MFA_ENCRYPTION_KEY`. Store it in a password manager: losing it means every admin must reset two-step sign-in.
- [ ] Same command again → `GATEWAY_SECRET` (Render) = `API_GATEWAY_SECRET` (Vercel). Same value in both places.

**3. Email (free)**: pick one SMTP provider with a free tier, for example Brevo (about 300 emails/day) or Resend (about 100/day); check their current limits. Verify your sender address or domain there, then set `SMTP_HOST`, `SMTP_PORT=465` (or 587), `SMTP_EMAIL`, `SMTP_PASSWORD` (the provider's SMTP key), `SMTP_FROM`. Without email, new accounts cannot publish (by design).

**4. Cloudinary (free)**: Dashboard → API keys → set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. Rotate the API secret if it was ever shared.

**5. Render**: set every variable from section 1 (including `TRUST_PROXY=1`, `GATEWAY_SECRET`, `REQUIRE_ADMIN_MFA=true`, `REQUIRE_EMAIL_VERIFICATION=true`, `MFA_ENCRYPTION_KEY`). Deploy. Logs must not show "Invalid environment configuration". A warning about `GATEWAY_SECRET` or SMTP means a variable is missing.

**6. Vercel preview first**
- [ ] Project → Settings → Environment Variables: `VITE_API_BASE_URL=/api`, `VITE_SITE_URL`, `API_GATEWAY_SECRET` (Preview and Production).
- [ ] Open the preview URL + `/api/health`: expect `"clientIpSource":"gateway"`. Open `https://blog-web-ud2n.onrender.com/api/health`: expect `"direct"`. If the preview shows `direct`, the header is not arriving: stop and report it (the site still works, but all Vercel visitors share rate limits).
- [ ] Add the preview origin to `CORS_ORIGIN` only if you test sign-in on it, and remove it afterwards.

**7. First admin**: register on the site, confirm the email, run `npm run make-admin -- <your email>` locally against production, sign in, set up two-step sign-in, save the recovery codes offline.

**8. Smoke test (production)**: register a test account → confirmation email arrives → publish a short story → comment → upload an image → sign out everywhere → password reset email → admin area with two-step sign-in. Then delete the test story yourself from the UI.

**9. GitHub**: Settings → Branches → protect `main`: require a pull request and the CI checks (backend, frontend); no force-push.

**10. Monitoring, backups, rollback**
- Free uptime monitor (for example UptimeRobot) on `/api/ready`.
- Render → Logs for errors; Atlas → Alerts for connection spikes.
- Rollback: Render → Deploys → pick the previous deploy → *Rollback*; Vercel → Deployments → previous → *Promote to Production*. Database changes in this release are additive only, so rolling back code is safe.
