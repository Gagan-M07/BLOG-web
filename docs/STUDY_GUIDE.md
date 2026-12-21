# Study guide

A route through the code for someone who wants to understand (and explain) every part of this project. Budget about one evening per stage.

## Stage 1: Run it and trace one request

1. Follow the README local setup and open `http://localhost:5173`.
2. Open devtools → Network, sign in, and inspect `POST /api/auth/login`: note the `Set-Cookie` header (`HttpOnly`, `SameSite=Lax`) and the `X-Requested-With` request header.
3. Read `blog-platform/backend/app.js` top to bottom. Write down the middleware order and why each piece sits where it does (e.g. why `sanitizeBody` runs after JSON parsing, why health checks come before rate limiting).

**Check yourself:** why is the session cookie unreadable from the console? What happens to a `fetch('/api/posts', {method:'POST'})` without the custom header?

## Stage 2: Authentication

Read `src/lib/tokens.js`, `src/middleware/authMiddleware.js`, `src/controllers/authController.js`.

- How does `tokenVersion` revoke sessions without a token blacklist?
- Why does login compare against a dummy hash when the email does not exist?
- Why are passwords capped at 72 UTF-8 bytes?

Frontend side: `src/context/AuthProvider.jsx`, `src/components/RouteGuards.jsx`. Note that guards are UX only; the API enforces access.

## Stage 3: Data and queries

Read the models, then `postController.js`.

- `pickPostFields` is the mass-assignment defence: what would happen without it?
- `buildListFilter` turns query strings into a Mongo filter: how are tags, country and type handled, and why is every value forced to a string?
- Find each index in `models/Post.js` and match it to the query that needs it. Try `explain()` on one in `mongosh`.

## Stage 4: Validation and errors

`src/middleware/validationMiddleware.js` and `errorMiddleware.js`. Trace a bad request (title too short) from validator to JSON response to the editor's error summary.

## Stage 5: Security tests

Read `tests/security.test.js`. For each test, name the OWASP category it protects (A01 access control, A03 injection, A05 misconfiguration, A07 auth failures…). Then break something on purpose (e.g. remove the ownership check in `updatePost`) and watch which test fails.

## Stage 6: Frontend architecture

`main.jsx` → `router.jsx` → `layouts/RootLayout.jsx` → a page such as `pages/Search.jsx`.

- How does `Search` keep filters in the URL, and why is that better than component state?
- How does `useApi` avoid showing stale results when you type quickly?
- How does `api/client.js` cope with an unavailable local backend?

## Stage 7: Editor

`pages/Editor.jsx`, `utils/storyForm.js`, `components/ImageUpload.jsx`, `hooks/useUnsavedChanges.js`.

- How does the toolbar insert Markdown at the cursor?
- Why are images resized in the browser before upload?
- How does the page avoid warning about unsaved changes right after a successful save?

## Stage 8: Design system and accessibility

`styles/tokens.css`, `docs/DESIGN_SYSTEM.md`. Run Lighthouse or axe in the browser on three pages. Navigate the whole publish flow with the keyboard only.

## Stage 9: Private runtime

Read `src/config/localPortfolio.js`, `vite.config.js`, `.github/workflows/ci.yml` and `docs/DEPLOYMENT.md`. Explain loopback binding, the dedicated local database, the API proxy and why disabling deployments does not revoke existing URLs.

## Exercises

1. Add a "report comment" endpoint with a rate limit and a test.
2. Read `src/lib/totp.js` and its RFC test vectors in `tests/account-security.test.js`; explain why a used code is stored as `mfaLastStep`.
3. Move rate limiting to Redis and explain what changes when running two API instances.
4. Add Playwright to CI using the browser flows described in `TEST_REPORT.md`.
