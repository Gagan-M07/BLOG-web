# Security

> Portfolio scope (21 December 2026): the earlier cloud-launch design and checks below are historical reference material. The current runtime is owner-only localhost; see [local setup](DEPLOYMENT.md) and [README](../README.md). No public deployment is intended or verified.

This document lists what the application defends against, how, and what remains the operator's responsibility. Report vulnerabilities privately through the contact form rather than a public issue.

## Actions required before public launch

1. **Rotate exposed credentials.** Any MongoDB password or JWT secret that was ever pasted into chat, email, a screenshot or a commit must be considered compromised. In Atlas create a new database user with a new password, update `MONGO_URI` on Render, then delete the old user. Generate a new `JWT_SECRET` (this signs everyone out, which is intended).
2. **Atlas hardening.** Use a dedicated user with `readWrite` on the application database only (not `atlasAdmin`). Replace any `0.0.0.0/0` network access entry with Render's outbound IP ranges if your plan allows it; otherwise keep the strong password and monitor access. Turn on backups (or schedule `mongodump`) before launch.
3. **Check for an old seeded admin.** Earlier versions of the seed script created `aisha.rahman@wanderworld.dev` as an admin with a known password. If that account exists in production, remove its admin role (`npm run make-admin -- aisha.rahman@wanderworld.dev --revoke`) or delete the account, after confirming it is not in use.
4. Grant your own admin role with `npm run make-admin -- you@example.com` from the Render shell.

## Audit findings and fixes (summary)

| Severity | Finding (before) | Fix |
|---|---|---|
| Critical | Seed data contained a fixed admin password and could run against production | Seed refuses `NODE_ENV=production` unless `ALLOW_PRODUCTION_SEED=true`; random never-printed passwords; seeded users are not admins |
| Critical | 17 vulnerable backend packages (3 critical), 25 frontend | Upgraded without `--force`; removed unused packages; `npm audit` 0 / 0 |
| High | JWT stored in `localStorage` (readable by any injected script) | HttpOnly cookie; legacy keys deleted on load |
| High | Role trusted from token; no revocation | Role and `tokenVersion` read from DB on every request |
| High | Mass assignment on posts and profile | Field allowlists; `author` from session |
| High | Drafts readable by anyone with the slug | Draft visibility limited to author/admin |
| High | Unrestricted map iframe URL (stored XSS / phishing vector) | Allowlist (Google Maps embed, OpenStreetMap embed) in API and UI; iframe sandboxed |
| Medium | No rate limits on login/reset/comment/upload | Per-route limits, per-account login limit |
| Medium | NoSQL operator injection via body keys | `sanitizeBody` + typed validation |
| Medium | Verbose errors and stack traces | Central error handler hides 5xx details |
| Medium | Wildcard CORS possible | Production refuses `*`; explicit allowlist |
| Low | User enumeration on register/login/reset | Generic messages, dummy bcrypt comparison, identical reset responses |

## Controls in detail

**Sessions.** HS256 JWT with issuer and audience, 7-day expiry, in cookie `ww_session` (`HttpOnly`, `Secure` in production, `SameSite=Lax`, `Path=/`). Logout, password change and reset increment `tokenVersion`, invalidating older tokens.

**Passwords.** bcrypt cost 12. Policy At least 8 characters with mixed classes and at most 72 UTF-8 bytes (bcrypt input limit). Reset tokens are 32 random bytes, stored only as SHA-256 hashes, valid 30 minutes, single use.

**CSRF.** Cookie-authenticated state-changing requests and session-issuing routes (even before a cookie exists) require `X-Requested-With: XMLHttpRequest` (a custom header that cross-site forms cannot set) and an `Origin` in the allowlist. `SameSite=Lax` blocks cross-site cookies on POST as a further layer.

**Input.** Every route has express-validator rules with explicit types and lengths. URLs must be `https:`. Slugs and ids are pattern-checked. Body size limits per route.

**Output.** Markdown is rendered by react-markdown with `skipHtml`, so raw HTML (including `<script>` and event handlers) is never rendered; `javascript:` links are neutralised; images must be https. JSON-LD is serialised with `<` escaped. Email templates escape user content.

**Headers.** API: Helmet with `default-src 'none'` CSP, `frame-ancestors 'none'`, HSTS in production, `Referrer-Policy: no-referrer`, restrictive Permissions-Policy. Website (Vercel): CSP `script-src 'self'` (no inline scripts), `connect-src 'self'`, `frame-src` limited to the two map providers, `object-src 'none'`, HSTS, `nosniff`, COOP.

**Uploads.** Data URI with declared type in an allowlist, decoded bytes checked against magic numbers, 5 MB cap, unique Cloudinary public ids, nothing written to the API's disk.

**Logging.** JSON logs with request ids; keys such as `password`, `token`, `authorization`, `cookie`, `secret` are redacted.

**Tests.** `tests/security.test.js` covers operator injection, mass assignment, draft privacy, IDOR on collections and comments, admin role checks, CSRF header/origin enforcement, upload type checks, error leakage; `tests/ratelimit.test.js` covers login throttling. The test helper accepts only single-host loopback MongoDB URLs with test/ci database names and no options.

## Known gaps (accepted for now)

- No CAPTCHA (rate limits and a honeypot instead). Two-step sign-in is optional for regular members (required for admins).
- Email verification is enforced only while SMTP is configured.
- Rate limits are per instance and in memory.
- Trust one nearest proxy by default. Verify Render/Vercel forwarding and that spoofed forwarding headers cannot change the limiter key; proxied requests may share an IP and require a gateway/shared limiter.
- Images in old seed content are hot-linked from a third-party host.


## Follow-up security review

- JWTs are no longer returned in the JSON body, even for API clients. Use the HttpOnly cookie; scripts can explicitly extract a session token from their own Set-Cookie response for existing Bearer integrations. A logout revokes all sessions at the current token version. Password resets consume the token atomically, revoke existing sessions and require a fresh login.
- New reset and newsletter links carry the token in a URL fragment; the API receives it in a POST body. Older links remain supported and sensitive legacy URL paths are redacted in application logs. Review platform-level access logs for old links separately.
- Newsletter uses explicit email confirmation; existing active subscribers are retained. Pending tokens expire after 24 hours and are hashed; invalid/used links cannot activate subscriptions. SMTP must be configured.
- API defaults to no-store (SEO public documents override it). Rate limits and CSRF run before parsing; image endpoints authenticate before accepting larger JSON. Admin grants require the trusted server command; admin UI supports revocation only; the CLI revokes existing sessions when changing roles.
- Production validates HTTPS frontend origins and JWT expiry. Vercel builds reject absolute API URLs. SMTP requires encrypted transport.
- Still required: verify host security and secret rotation, admin MFA/account email verification, durable mail queue, shared limiter if multiple instances, privacy and content moderation. No audit guarantees immunity from attacks.

## Account security additions (branch `account-security`)

- **Admin two-step sign-in (TOTP).** Required for the admin area when `REQUIRE_ADMIN_MFA=true` (default in production); admins get `MFA_SETUP_REQUIRED` until they set it up. Setup re-checks the password; enabling or disabling signs out other sessions; codes are single-use (atomic `mfaLastStep`); 10 attempts per 15 minutes per IP; secrets AES-256-GCM encrypted with `MFA_ENCRYPTION_KEY` (the API refuses to start in production without it); 8 hashed one-time recovery codes; `npm run make-admin -- <email> --reset-mfa` for lost devices. The password-step token has its own audience and cookie path, so it can't be used as a session.
- **Email verification.** New accounts receive a 24-hour, single-use link (stored as a SHA-256 hash, consumed atomically). Until confirmed: drafts allowed; publishing, comments and uploads return `EMAIL_UNVERIFIED`. Resend is throttled (2 minutes, plus the reset limiter). Older accounts are treated as verified.
- **Rate-limit identity.** Replaced by the gateway design below (`TRUST_PROXY=1` + `GATEWAY_SECRET`).

## Final hardening (branch `final-security-hardening`)

Confirmed problems and fixes. Each fix has an integration test in `backend/tests/final-hardening.test.js` or `client-ip.test.js`.

| # | Problem (confirmed in code) | Fix |
|---|---|---|
| 1 | Only `adminOnly` checked admin MFA. `postController.canManage` and `commentController.deleteComment` used `role === 'admin'`, so an admin without two-step sign-in could read others' drafts, edit, publish or delete others' stories and delete others' comments. | One helper, `src/lib/access.js` (`hasAdminPrivileges`, `canManageResource`), used by `adminOnly`, posts and comments. Refusals carry `MFA_SETUP_REQUIRED`. Owners and story authors keep their rights. |
| 2 | Per-IP limits trusted a hop count. `TRUST_PROXY=2` let anyone calling Render directly pick their own IP (rotate `X-Forwarded-For`); `1` put every Vercel visitor in Vercel's bucket. | `TRUST_PROXY=1` (Render's own proxy only). The Vercel route adds `x-ww-gateway: $API_GATEWAY_SECRET`; only requests with the matching `GATEWAY_SECRET` may name the visitor IP (`x-vercel-forwarded-for`, which Vercel overwrites). Everything else is limited by the real peer address. The header is removed before logging. `/api/health` shows `clientIpSource` (never the IP). |
| 3 | The MFA challenge was a stateless JWT: attempts were limited per IP only, a new password step gave a fresh challenge, and a challenge could be used many times until it expired. | Challenge has a random `jti`; only its hash is stored on the user with an expiry. Each attempt is reserved atomically before checking the code: 5 per challenge, 10 per account across challenges (then a 15-minute lock). A new password step replaces the challenge but keeps the account counter. Recovery codes count against the same limits. Logs hold user id and method only, never codes. |
| 4 | Concurrency/revocation: the session was issued by an update that did not re-check the challenge or MFA state; setup secrets never expired. | Success is one `findOneAndUpdate` matching user id, `tokenVersion`, `mfaEnabled`, challenge hash and unused code; it deletes the challenge, so parallel requests get one session. Password change/reset, sign-out everywhere, role change (now also via the admin API) and MFA reset all bump `tokenVersion`, which voids pending challenges and setups. Setup is a 10-minute transaction bound to the session version, 5 guesses, latest setup wins. Disable re-checks secret, version and code reuse. |
| 5 | Verification was skipped whenever SMTP was missing, even in production. | `REQUIRE_EMAIL_VERIFICATION` (always on in production; `false` only allowed outside production). Missing SMTP now fails closed with 503 `EMAIL_NOT_CONFIGURED` for unconfirmed accounts and a startup error log. |
| 6 | `PUT /auth/profile` with `avatarData` uploaded to Cloudinary without a confirmed email. | Avatar uploads need a confirmed email; name/bio edits do not. |
| 7 | Editing an already-published story without sending `isDraft` skipped the gate. | The controller gates any change that leaves the story live. Unpublishing and draft edits stay allowed. |
| 8 | Resend cooldown was check-then-write; `sendEmail` failures (`{success:false}`) were reported as sent. | Cooldown is one atomic update (one link wins). Delivery result is checked: 502 `EMAIL_DELIVERY_FAILED` and the cooldown is released. Registration returns `verificationEmail: sent / failed / not_configured`. |

**Migration for existing accounts.** No data change is needed. Accounts without an `emailVerified` field (all accounts created before this work) are treated as confirmed. New MFA fields are optional and created on first use. Nothing is deleted.

**OWASP-style review (this pass).** Access control: fixed #1; admin routes all behind `authMiddleware + adminOnly`; collections and comments owner-checked. Authentication/sessions: fixed #3, #4; cookies HttpOnly/Secure/SameSite; JWT pinned to HS256 with issuer/audience. Injection: Express "simple" query parser, `sanitizeBody`, validators, no `$where` or user-built regex. XSS/CSRF: CSP without inline script, Markdown rendered without raw HTML, CSRF header + Origin check on writes. Password recovery: hashed single-use tokens, atomic consumption. Uploads: magic-byte checks, size caps, auth + confirmed email. Abuse/DoS: fixed #2; body limits before parsing. Headers: helmet + Vercel headers. Dependencies: `npm audit` 0 in both apps (this does not prove the app is secure). Secrets: none in the repo; all via env. Logging: no tokens, codes, secrets or gateway header.

**Known limits.** Rate limits are in memory (one Render instance; a restart clears them, the per-account MFA counter is in MongoDB and survives). The gateway design depends on Vercel route transforms and `x-vercel-forwarded-for` reaching Render, which must be checked on a preview. Email sending happens inside the request (no queue). No security review makes an app attack-proof.
