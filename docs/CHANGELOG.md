# Changelog

> Portfolio scope (21 December 2026): the earlier cloud-launch design and checks below are historical reference material. The current runtime is owner-only localhost; see [local setup](DEPLOYMENT.md) and [README](../README.md). No public deployment is intended or verified.

## 2.0.0 (unreleased, branch `production-hardening-redesign`)

### Security
- Session moved from `localStorage` to an HttpOnly cookie; CSRF header + Origin checks; `tokenVersion` revocation; role read from the database.
- Validation on every route, body sanitising, field allowlists, draft privacy, ownership checks, map-embed allowlist, upload content checks.
- Rate limits for login (per IP and per account), registration, reset, search, comments, contact, newsletter and uploads.
- Helmet with strict API CSP; website CSP without inline scripts; HSTS; Permissions-Policy.
- Seed script cannot run in production by accident and no longer creates a known admin; `make-admin` script added.
- Dependencies upgraded: 0 known vulnerabilities in both packages.

### Features
- Password reset by email; change password; profile photo upload; private collections; admin area with live counts and role management; sitemap and robots.txt.
- New editor with Markdown toolbar, preview, uploads with progress, itinerary, places and gallery, draft/publish confirmation and unsaved-change warnings.

### Design
- Complete redesign of every page around a new design system (Newsreader + Inter, warm neutral palette, light and dark themes), responsive from 320 px, WCAG 2.2 AA checks.

### Infrastructure
- Same-origin deployment through Vercel rewrites; `render.yaml`; GitHub Actions CI; graceful shutdown; health and readiness endpoints; structured logs.

### Removed
- Redis cache service, unused Bookmark model, Tailwind, date-fns, hpp, morgan, outdated planning documents.

## 1.0.0
- Original version from the `main` branch.
