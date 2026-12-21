# Test report

> Portfolio scope (21 December 2026): the earlier cloud-launch design and checks below are historical reference material. The current runtime is owner-only localhost; see [local setup](DEPLOYMENT.md) and [README](../README.md). No public deployment is intended or verified.

Run date: 18 December 2026, on branch `production-hardening-redesign`, Node 22, MongoDB 7 (Docker), Chrome via Playwright 1.63.

| Check | Command | Result |
|---|---|---|
| API tests | `cd blog-platform/backend && npm test` | **PASS** 44/44 |
| API dependency audit | `npm audit` | **PASS** 0 vulnerabilities |
| UI lint | `cd blog-platform/frontend && npm run lint` | **PASS** 0 problems |
| UI unit tests | `npm test` | **PASS** 21/21 |
| UI production build | `npm run build` | **PASS** (largest chunk 279 kB, 93 kB gzip; no size warning) |
| UI dependency audit | `npm audit` | **PASS** 0 vulnerabilities |
| Browser flows (local API + MongoDB + built site) | Playwright script | **PASS** 15/15 |
| Accessibility (axe-core, WCAG 2.0/2.1/2.2 A and AA rules) | Playwright + axe | **PASS** 0 violations on 24 page states, light and dark |
| Responsive layout | 320, 375, 390, 768, 1024, 1280, 1440, 1920 px × 7 pages | **PASS** no horizontal overflow |
| Production CSP | built site served with the `vercel.json` policy | **PASS** no violations; theme applied before paint |
| GitHub Actions CI | `.github/workflows/ci.yml` | **NOT TESTED** (runs once the branch is pushed) |
| Production health (`/api/health` on Render) | | **BLOCKED** host not reachable from the build environment; Render showed its "waking" page in a browser |
| Vercel deployment | | **NOT TESTED** (not yet deployed) |
| Manual screen-reader pass (NVDA/VoiceOver) | | **NOT TESTED** |
| Real uploads and email | | **NOT TESTED** (needs Cloudinary and SMTP credentials; 503 paths are tested) |

## API test cases

- register sets an HttpOnly SameSite session cookie and never returns the password
- register ignores a role supplied by the client (mass assignment)
- register rejects weak passwords and duplicate emails
- login returns the same error for unknown email and wrong password
- login works with the session cookie and profile is reachable
- NoSQL operator injection in login body is rejected
- protected route without a token returns 401
- tampered, wrong-algorithm and expired tokens are rejected
- changing the password revokes previously issued tokens
- demoting an admin takes effect immediately (role is not trusted from the JWT)
- profile update cannot change role or email
- profile avatar must be https and avatar uploads reject non-images
- logout clears the cookie
- forgot-password is unavailable without SMTP and does not leak account existence
- creating a post requires authentication
- author is always the authenticated user, never the request body
- public post responses never contain author email addresses
- another user cannot edit or delete the post (BOLA)
- admin can edit any post
- unsafe URLs and non-allowlisted map embeds are rejected
- drafts are hidden from everyone except the author and admins
- pagination is bounded
- query parameter injection is treated as plain text
- like and bookmark toggle atomically and report viewer state
- search finds published posts and validates the query
- comments: owner can delete, stranger cannot, post author can moderate
- collections are private to their owner (IDOR)
- deleting a post removes its comments and bookmarks
- repeated failed logins for one account are throttled
- health endpoint reports liveness without secrets
- security headers are present
- CORS allows the configured origin only
- cookie-authenticated writes require the CSRF header and an allowed origin
- non-admins cannot reach admin endpoints
- users cannot promote themselves; admins cannot change their own role
- invalid ObjectIds return 400, not 500
- malformed and oversized JSON are rejected cleanly
- prototype pollution keys are stripped from bodies
- contact form validates input and honeypot, and fails safely without SMTP
- newsletter responses do not reveal whether an email is already subscribed
- upload endpoint requires auth and rejects disguised files
- unknown routes return JSON 404
- sitemap lists published stories only, as escaped XML
- robots.txt points to the sitemap and keeps private areas out

## UI unit tests

- Markdown: raw HTML and event handlers are not rendered; `javascript:` links neutralised; external links get `noopener noreferrer`; non-https images dropped; `#` headings become `h2` with ids.
- Password policy, map embed allowlist (including look-alike hosts), https detection.
- Story form: required fields, alt text required when publishing with a cover, map allowlist, tag normalisation, empty rows dropped, round-trip from stored post.
- Route guards: signed-out redirect, non-admin redirect, admin access, signed-in redirect away from sign-in.

## Browser flows

Home loads · register (HttpOnly cookie set, no token in localStorage) · editor blocks invalid story · write with itinerary and preview, then publish with confirmation · stored `<script>` and `javascript:` link inert on the article · comment · save and see it in Saved · My stories lists it and Edit loads it · search finds it · non-admin redirected from /admin · sign-out then protected route redirects to sign in · wrong password error · sign in returns to the original page · 404 page.

## Defects found and fixed during testing

1. After registering, a guard redirected to `/profile` instead of `/write` (race between page and guard).
2. The publish dialog opened before validation errors were shown.
3. Header overflowed at 320 to 375 px; admin and profile tables could widen the page through visually hidden labels; search heading overflowed at 320 px.
4. Editor toolbar buttons' accessible names did not include their visible text (axe `label-content-name-mismatch`).
5. Breadcrumb read "Storys"; summaries included Markdown heading text.

Screenshots from the run are kept with the project files (`work/screenshots/`). Images from the seed data appear as placeholders there because the test environment could not reach the image host.

## Local-only portfolio update — 21 December 2026

| Check | Result |
|---|---|
| Frontend ESLint | Pass |
| Frontend Vitest | 22/22 passed |
| Compiled frontend | Pass |
| New local runtime boundary unit tests | 3/3 passed |
| Setup generator | Creates private random config; repeated invocation does not overwrite |
| Backend production startup | Refused (exit 1), before database connection |
| Full MongoDB API suite | Pending new CI; MongoDB executable unavailable in the local review environment |
| Cloud deployment / actual external email / image upload | Not performed; not part of the portfolio objective |
| Old hosting URL shutdown | Owner dashboard action, not verified |

The screenshots predate this local-only configuration change and show the same redesigned UI, not a newly deployed instance.
