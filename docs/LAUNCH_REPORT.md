# Launch report

> Portfolio scope (21 December 2026): the earlier cloud-launch design and checks below are historical reference material. The current runtime is owner-only localhost; see [local setup](DEPLOYMENT.md) and [README](../README.md). No public deployment is intended or verified.

Date: 18 December 2026 · Branch: `production-hardening-redesign` (9 commits on top of `main` @ 208cd21)

## 1. Executive summary

The travel blog has been audited, hardened, redesigned and documented. All automated checks that could run in the build environment pass: 44/44 API tests, 21/21 UI tests, 15/15 browser flows, zero accessibility violations across 24 page states, zero dependency vulnerabilities, and a clean production build.

**Recommendation: GO for launch once the manual actions in section 7 are done** (most importantly: rotate credentials, install GitHub access so the branch can be pushed and reviewed, and deploy the website to Vercel). It is **NO-GO today** only because those owner actions are outstanding; no known code defect blocks launch.

## 2. Issues found (audit)

| Priority | Count | Examples |
|---|---|---|
| P0 | 4 | Seed script with fixed admin password able to target production; JWT in `localStorage`; 3 critical dependency advisories; drafts readable by anyone |
| P1 | 9 | Mass assignment on posts/profile; role trusted from token; no session revocation; unrestricted iframe URL; no login/reset rate limits; NoSQL operator injection; frontend `ReferenceError` in auth context; wildcard CORS possible; verbose errors |
| P2 | 10+ | User enumeration; unbounded pagination; missing indexes; no health readiness; lint failures; 547 kB bundle; outdated/duplicated docs; Tailwind and Redis installed but unused |
| P3 | many | Visual inconsistency, generic styling, accessibility gaps (labels, focus, headings), no SEO metadata, no sitemap |

## 3. Design research (sources)

National Geographic Travel, The Common Wanderer, Anywhere We Roam (navigation and content patterns); Terminal Design and Luxury Daily on Condé Nast Traveller's lettering; Chrome Developers typography guidance; Practical Typography and Pimp my Type on line length. Patterns were adapted; no layouts, logos, copy or assets were copied. Details: [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

## 4. What changed

- **Backend:** cookie sessions, CSRF protection, validation on every route, ownership checks, rate limits, upload checks, admin API, password reset, sitemap/robots, health/readiness, structured logs, graceful shutdown, safe seed + `make-admin`. See [SECURITY.md](SECURITY.md).
- **Frontend:** rebuilt from scratch on a new design system; every page redesigned (home, article, search, destinations, author, editor, profile, my stories, admin, sign in/up, password reset, about, contact, unsubscribe, privacy, terms, guidelines, 404); responsive 320 to 1920 px; light and dark themes; route-level code splitting.
- **Delivery:** `render.yaml`, `blog-platform/frontend/vercel.json` (same-origin API, CSP), GitHub Actions CI.
- **Docs:** README study guide and nine documents in `docs/`.
- **Dependencies:** added cookie-parser, validator, supertest (dev), self-hosted fonts, remark-gfm, Vitest + Testing Library (dev). Removed redis, hpp, morgan, tailwindcss, date-fns. Upgraded cloudinary 2.x, nodemailer 10.x.

## 5. Test results

| Check | Result |
|---|---|
| API tests | PASS 44/44 |
| UI lint / tests / build | PASS / PASS 21/21 / PASS |
| `npm audit` backend / frontend | PASS 0 / 0 |
| Browser flows | PASS 15/15 |
| Accessibility (axe, WCAG 2.2 AA rules) | PASS 0 violations |
| Responsive overflow 320 to 1920 px | PASS |
| Production CSP | PASS |
| GitHub Actions | NOT TESTED (branch not pushed) |
| Live Render health | BLOCKED (not reachable from build environment; showed Render's waking page in a browser) |
| Vercel deploy | NOT TESTED (not deployed) |
| Real Cloudinary upload / SMTP email | NOT TESTED (no credentials; 503 fallbacks tested) |
| Manual screen-reader pass | NOT TESTED |

Full report: [TEST_REPORT.md](TEST_REPORT.md).

## 6. Deployment status

- API on Render: existing service; needs the new code and environment variables (section 7).
- Website on Vercel: not yet deployed; configuration ready.
- Database: no production data was read, written or deleted during this work. All testing used local throwaway databases.

## 7. Manual actions for the owner (in order)

1. **GitHub access**: install the Claude GitHub App on `Gagan-M07/BLOG-web` (https://github.com/apps/claude/installations/select_target; the repository owner may need to do this) or reconnect GitHub in claude.ai settings. Then the branch can be pushed and a pull request opened for review. A copy of the branch is saved as a git bundle with the project files.
2. **Rotate credentials**: new Atlas database user/password and a new `JWT_SECRET`. Delete the old Atlas user.
3. **Atlas**: least-privilege user, review network access, enable backups.
4. **Check the old seeded admin** `aisha.rahman@wanderworld.dev` in Atlas; if present, revoke admin (`npm run make-admin -- aisha.rahman@wanderworld.dev --revoke`) after confirming it isn't used.
5. **Render**: set variables per [DEPLOYMENT.md](DEPLOYMENT.md) (remove `PORT` and `REDIS_URL`; add `CORS_ORIGIN`, `FRONTEND_URL`, `TRUST_PROXY=1`, `GATEWAY_SECRET`, `COOKIE_SAMESITE=lax`, `REQUIRE_ADMIN_MFA=true`, `MFA_ENCRYPTION_KEY`; Cloudinary and SMTP if wanted). Deploy after merging.
6. **Vercel**: import repo with root `blog-platform/frontend`; set `VITE_SITE_URL`.
7. Register, then `npm run make-admin -- <your email>` in the Render shell.
8. Run the smoke test in DEPLOYMENT.md.

## 8. Remaining limitations

Render free-tier cold starts; in-memory rate limits and caches (single instance); seed images hot-linked from Unsplash; policy pages need review for your jurisdiction; browser tests not yet in CI.
