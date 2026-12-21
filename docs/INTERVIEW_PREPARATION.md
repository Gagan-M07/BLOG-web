# Interview preparation

> Portfolio scope (21 December 2026): the earlier cloud-launch design and checks below are historical reference material. The current runtime is owner-only localhost; see [local setup](DEPLOYMENT.md) and [README](../README.md). No public deployment is intended or verified.

Forty-five questions an interviewer could ask about this project, with answers grounded in the code. Practise saying them aloud in under a minute each.

## Project and architecture

1. **Describe the project in 30 seconds.** A travel publishing platform: React SPA on Vercel, Express API on Render, MongoDB Atlas. Readers browse and search; members write Markdown stories with drafts, uploads, comments and collections; admins moderate. I focused on security hardening, an accessible editorial design and tests.
2. **Why a SPA plus API rather than server rendering?** Clear separation, free hosting on both sides, and the API is reusable. Trade-off: SEO relies on client rendering plus a sitemap and per-page metadata; for heavier SEO needs I would move to SSR.
3. **Why does the site proxy `/api` through Vercel?** To keep the session cookie first-party. Cross-site cookies are blocked by Safari and increasingly by others; same-origin avoids that and removes CORS preflights.
4. **How is the backend organised?** Config, app factory, middleware, routes, controllers, models, services. `createApp()` doesn't listen, so tests can mount it with Supertest.
5. **What happens on a Render cold start?** Render returns an HTML "waking" page. The client detects HTML instead of JSON, retries GETs with backoff, and shows a banner until the API answers.
6. **How would you scale it?** Several API instances behind Render's load balancer; move rate limits and caches to Redis; images already on a CDN; add read replicas or Atlas tier upgrade; paginate everything (already bounded).
7. **Why MongoDB?** Stories are document-shaped (itinerary days, places, gallery inside a post). Relations are few and simple. Text search and compound indexes cover the queries.

## Authentication and security

8. **Where is the JWT stored and why?** In an HttpOnly, Secure, SameSite=Lax cookie. JavaScript can't read it, so an XSS bug can't exfiltrate it.
9. **If the token is in a cookie, how do you stop CSRF?** SameSite=Lax blocks cross-site POSTs carrying the cookie, the API requires a custom `X-Requested-With` header that forms can't set, and checks `Origin` against an allowlist.
10. **How do you revoke a JWT?** Each user has `tokenVersion`; it's embedded in the token and compared on every request. Changing or resetting the password increments it.
11. **Why read the role from the database every request?** So demoting an admin is immediate and a forged or old token can't carry elevated privileges.
12. **How do you prevent user enumeration?** Same message for unknown email and wrong password, a dummy bcrypt comparison for timing, identical forgot-password and newsletter responses, 409 only on registration (unavoidable, rate-limited).
13. **Explain the password reset design.** 32 random bytes, emailed as hex; only the SHA-256 hash is stored; 30-minute expiry; single use; success increments `tokenVersion` and signs the user in.
14. **What is mass assignment and how is it prevented?** Copying request bodies straight into models lets attackers set `role`, `author`, `views`. Controllers copy an explicit allowlist; author comes from the session.
15. **What is IDOR/BOLA and where did you test it?** Accessing another user's object by id. Collections, comments and posts check ownership; tests try cross-user edits and expect 403/404.
16. **How do you stop NoSQL injection?** Strip `$`-prefixed and dotted keys from bodies, force query values to strings, validate types. A test sends `{"email":{"$ne":null}}` to login.
17. **How is user Markdown rendered safely?** react-markdown with raw HTML disabled, `javascript:` URLs neutralised, https-only images, external links with `noopener noreferrer`. Plus a CSP with no inline scripts as a second layer.
18. **Why allowlist map embeds?** An arbitrary iframe URL is a phishing/clickjacking vector inside a trusted page. Only Google Maps and OpenStreetMap embed URLs are accepted, validated on both sides, and the iframe is sandboxed.
19. **How are uploads secured?** Type allowlist, magic-byte check of decoded data, size cap, unique ids, stored on Cloudinary rather than the server disk, auth plus rate limit.
20. **What rate limits exist and why per-account on login?** Per-IP limits stop floods; the per-account limit stops distributed guessing against one victim.
21. **What does `TRUST_PROXY` do?** Tells Express how many proxies to trust in `X-Forwarded-For` so `req.ip` is the real client. Wrong values either break rate limiting or let clients spoof IPs.
22. **What did the dependency audit find and how did you fix it?** 17 backend (3 critical) and 25 frontend advisories. I upgraded deliberately, removed unused packages, avoided `npm audit fix --force`, and confirmed 0 remaining.
23. **What secrets handling rules did you follow?** Nothing secret in the repo or in `VITE_` variables; production refuses weak `JWT_SECRET` and wildcard CORS; logs redact sensitive keys; previously shared credentials must be rotated before launch.
24. **What's still a risk?** In-memory rate limits, direct access to the Render URL bypassing the proxy, hot-linked seed images.

## Database and performance

25. **Which indexes did you add and why?** `(isDraft, createdAt)` for the published feed, `(author, createdAt)` for author pages, `(isDraft, category, createdAt)`, destination and tags for filters, text index for search, `(postId, createdAt)` for comments.
26. **How do likes avoid race conditions?** Atomic `$addToSet`/`$pull` updates instead of read-modify-write.
27. **How do you keep list responses small?** A projection (`LIST_FIELDS`) without content; `likesCount` instead of the likes array; bounded pagination.
28. **What happens when a post is deleted?** Its comments are deleted and it's pulled from bookmarks and collections in parallel.
29. **How do you avoid N+1 queries?** Lists use one query with `populate` limited to the author's name and avatar; the article page runs its few independent lookups (comment count, related posts) once each. List cards don't show comment counts, so no per-card queries are needed.
30. **What caching exists?** Short in-memory caches for categories, tags, destinations, insights and the sitemap; immutable caching for hashed frontend assets.

## Frontend

31. **How is routing organised?** React Router data router; every page lazy-loaded; a root layout with error boundary and Suspense; guards for auth/admin.
32. **How does `useApi` handle race conditions?** Requests are keyed by path and params; an AbortController cancels the previous one; only the response matching the current key is stored.
33. **How do you protect unsaved work?** `useBlocker` for in-app navigation and `beforeunload` for tab close, enabled only while the form differs from the last saved snapshot.
34. **How do you handle SEO in a SPA?** React 19 metadata hoisting for title, description, canonical and Open Graph; JSON-LD for articles and breadcrumbs; a server-generated sitemap and robots.txt.
35. **How did you approach the visual design?** Researched editorial travel sites for patterns, then built tokens: two typefaces, a warm neutral palette with one olive accent, thin rules, small radii, no gradients or glass effects.
36. **What accessibility work did you do?** Semantic landmarks, skip link, labelled fields with announced errors, keyboard tabs and dialogs, visible focus, contrast checked; axe-core reports zero violations on 24 page states.
37. **How is the theme applied without a flash?** A tiny external script in `<head>` reads the saved theme before React loads; it's a file so the CSP can forbid inline scripts.
38. **Why CSS Modules instead of Tailwind?** Scoped class names with plain CSS and design tokens kept the markup readable and the bundle small; it also removed an unused dependency.

## Testing and delivery

39. **How are API tests isolated?** Each file connects to a dedicated test database and drops it; the helper refuses any database whose name doesn't contain "test" or "ci", which protects real data.
40. **What do frontend tests cover?** Markdown sanitisation, validation rules, embed allowlist, and route guards with a mocked auth context.
41. **What did browser testing catch?** A redirect race after registration, the publish dialog opening before validation, small-screen overflow and an accessible-name mismatch.
42. **What does CI run?** API tests against a MongoDB service container, frontend lint/test/build, and `npm audit --omit=dev`, with a read-only token.
43. **How would you roll back a bad deploy?** Render and Vercel both keep previous deploys; promote the last good one. This release only adds optional fields and indexes, so no data rollback is needed.
44. **How do you make someone an admin, and why not an endpoint?** `npm run make-admin -- email` from the server shell. An HTTP route that grants admin is a high-value target; shell access already implies trust.
45. **What would you do next?** Email verification, Redis-backed limits, Playwright in CI, image optimisation pipeline for seed content, and SSR or pre-rendering for article pages.

## Added after the follow-up review

46. **How does admin two-step sign-in work?** After the password, the API sets a 5-minute `ww_mfa` cookie (different JWT audience, path `/api/auth/mfa`, so it can never act as a session). `POST /auth/mfa/verify` checks a TOTP code (RFC 6238, ±30 s), stores the used time step atomically so a code can't be replayed, then issues the real session. Secrets are AES-256-GCM encrypted with `MFA_ENCRYPTION_KEY`; eight one-time recovery codes are stored as hashes.
47. **Why implement TOTP instead of using a library?** It is ~40 lines on `node:crypto`, avoids a dependency, and is verified against the RFC 6238 test vectors in the test suite.
48. **How does email verification avoid breaking existing users?** Only new accounts get `emailVerified: false`; a missing field counts as verified. Unverified users can still sign in, read and save drafts, but cannot publish, comment or upload. In production it is always on; if SMTP is missing, unconfirmed accounts are refused with a clear 503 (fail closed) rather than let through.

## Added in the final hardening

49. **Why is checking the role in `adminOnly` not enough?** Other controllers also give admins power (editing any story, deleting comments). If each checks `role === 'admin'` on its own, a new rule like "admins need MFA" is easy to miss. One helper (`hasAdminPrivileges`) means one place to change and one thing to test.
50. **How do you stop MFA brute force when the attacker already has the password?** Store a hash of the challenge id on the user, reserve every attempt with one atomic `$inc` before checking the code (5 per challenge), count failures per account across challenges (10, then a 15-minute lock), and make the success update delete the challenge so it works once.
51. **How can a rate limiter know the real visitor IP behind Vercel and Render?** Trust only the hop you control (`TRUST_PROXY=1`, Render's proxy) and accept a forwarded visitor IP only from requests that carry a shared secret added by the Vercel route. Hop counting alone either trusts fake headers or lumps everyone together.
52. **What does "fail closed" mean for email verification?** If verification is required but email cannot be sent, unconfirmed accounts are refused (503 with a clear message) instead of being let through silently.
