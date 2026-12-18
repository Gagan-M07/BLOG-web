# Project progress

Branch: `production-hardening-redesign` (based on `main` @ 208cd21). **All phases complete in code.** Not pushed: Claude has no write access to Gagan-M07/BLOG-web yet.

## Status (2026-12-18)
- Phases 1 to 10 done. See `docs/LAUNCH_REPORT.md` for results and owner actions, `docs/TEST_REPORT.md` for checks.
- API tests 44/44, UI tests 21/21, browser flows 15/15, axe 0 violations, npm audit 0/0, build PASS.

## Decisions
- Auth: HttpOnly cookie, same-origin via Vercel rewrite `/api/*` -> Render. `TRUST_PROXY=2`, `COOKIE_SAMESITE=lax`.
- Vercel config lives in `blog-platform/frontend/vercel.json` (Vercel Root Directory = blog-platform/frontend). Root vercel.json removed.
- Theme init script is `public/theme-init.js` so CSP can forbid inline scripts.
- Admins are granted only via `npm run make-admin`.
- No production DB writes or deletes without DIVYA's explicit approval. Tests refuse non-test databases.

## Remaining (owner)
1. Grant GitHub write access (Claude GitHub App), then push branch and open PR.
2. Rotate Atlas credentials and JWT secret; Atlas hardening; check old seeded admin.
3. Configure Render env, deploy; deploy Vercel; make-admin; smoke test.
