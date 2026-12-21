# Security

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
- **Rate-limit identity.** `TRUST_PROXY=2` on Render so per-IP limits see real visitors behind the Vercel rewrite (see ARCHITECTURE.md for the trade-off).
