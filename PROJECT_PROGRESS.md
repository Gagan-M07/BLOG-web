# Project progress

Branch: `production-hardening-redesign` (based on `main` @ 208cd21). Not pushed yet: pushing needs GitHub linked for the session.
Status: **PAUSED by DIVYA on 2026-12-17 06:45 UTC.**

## Current phase
Phase 3/4: design system written (tokens, base, prose, forms CSS); frontend `src/` was removed in the working tree and is being rebuilt. **The frontend does not build in this WIP commit.**

## Completed
- Phase 1 audit: GitHub repo == uploaded folder (only CRLF + missing dotfiles differ). Baseline: frontend build passed, lint failed (3 errors incl. `savedUser` ReferenceError in AuthContext), npm audit 17 backend / 25 frontend advisories.
- Phase 2 backend (commit 64ff339): cookie sessions (HttpOnly, SameSite=Lax) + Bearer, HS256-only JWT with iss/aud, tokenVersion revocation, role re-read from DB, CSRF header+origin check, body parsing before sanitization, typed validators, https-only URLs, map-embed allowlist, draft privacy, no author emails in public responses, bounded pagination, list projections, atomic likes/bookmarks, cascade delete, comment moderation, collection ownership, password change/reset, per-route rate limits, upload magic-byte checks (no SVG), admin API, public author API, escaped emails, JSON logging + request IDs, /api/health + /api/ready, graceful shutdown, env validation, safe seed script + `npm run make-admin`. Removed redis/hpp/morgan; upgraded cloudinary 2.x, nodemailer 10.x. `npm audit`: 0 findings.
- Backend tests: 42/42 PASS (`npm test`, needs MongoDB at mongodb://127.0.0.1:27017).
- Frontend deps: removed tailwind/date-fns; added self-hosted fonts (Newsreader + Inter), remark-gfm, vitest + Testing Library. `npm audit`: 0 findings.

## Decisions
- Auth: HttpOnly cookie, same-origin via Vercel rewrite `/api/* -> https://blog-web-ud2n.onrender.com/api/*` (cross-site cookies are unreliable in Safari). Frontend sends `X-Requested-With: XMLHttpRequest`, `withCredentials`.
- Fonts: Newsreader (serif, headings + article body), Inter (UI). Palette: ivory/ink/olive/sand/stone (see `frontend/src/styles/tokens.css`).
- Render health check stays `/api/health`; `/api/ready` for monitors.
- No production DB writes or deletes without DIVYA's explicit approval.

## Next steps (in order)
1. Rebuild frontend `src/`: main.jsx, App (lazy routes), api/client (cold-start retry + banner), AuthContext (cookie-based, no localStorage token), layout (header, footer, skip link, theme toggle), shared components, all pages (Home, Post, Explore/Search, Author, Create/Edit with editor + uploads, Profile tabs incl. saved + collections, Dashboard, Admin, Login/Register/Forgot/Reset, About, Contact, Unsubscribe, Privacy, Terms, 404).
2. Backend: add `/api/seo/sitemap.xml` + robots; vercel.json rewrites, CSP headers (hash for the inline theme script in index.html).
3. Frontend tests (vitest), lint clean, build; Playwright screenshots at 320–1920px using local Chrome.
4. render.yaml (`npm ci`, env list), vercel.json, GitHub Actions CI with Mongo service.
5. README + docs/ (ARCHITECTURE, API_REFERENCE, SECURITY, DEPLOYMENT, DESIGN_SYSTEM, TEST_REPORT, STUDY_GUIDE, INTERVIEW_PREPARATION, CHANGELOG); remove outdated root planning docs.
6. Push branch + open PR once GitHub is linked; final launch report.

## Known blockers
- GitHub push/PR: DIVYA must connect GitHub (https://claude.ai/connect-github).
- Render/Vercel/Atlas dashboards: no access; manual steps will be documented.
- Production backend was waking from cold start when checked (Render interstitial); health not yet confirmed.
