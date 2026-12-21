# API reference

Base URL: `/api` (production: `https://<your-site>/api`, rewritten to Render).

## Conventions

- JSON bodies, `Content-Type: application/json`. Max body 200 kB (3 MB for `/auth/profile`, 8 MB for `/uploads`).
- Authentication: the `ww_session` HttpOnly cookie set by login/register. API clients may send `Authorization: Bearer <jwt>` instead.
- **Cookie-authenticated writes** (POST/PUT/PATCH/DELETE) must send `X-Requested-With: XMLHttpRequest` and come from an allowed `Origin`.
- Success: `{ "success": true, ... }`. Errors: `{ "success": false, "message": "..." }`; validation errors add `errors: [{ "field": "title", "message": "Title must be 5-200 characters" }]`.
- Pagination: `?page=1&limit=10` (limit ≤ 50, page ≤ 1000). Responses include `pagination: { page, limit, total, pages }`.
- Status codes: 400 validation, 401 not signed in (`code`: `AUTH_MISSING`, `AUTH_EXPIRED`, `AUTH_INVALID`), 403 forbidden, 404 not found, 409 conflict (duplicate email), 413 body too large, 429 rate limited, 503 optional service not configured.

## Health

| | |
|---|---|
| `GET /health` | `{ status: "ok", database: "connected" \| "disconnected", uptimeSeconds, timestamp }`. Never includes secrets. |
| `GET /ready` | 200 when MongoDB is connected, otherwise 503. |

## Auth

| Method & path | Body | Notes |
|---|---|---|
| `POST /auth/register` | `name` (2-50), `email`, `password`, `confirmPassword` | Password: at least 8 characters, max 72 UTF-8 bytes with lower, upper, digit, symbol. 409 if email exists. Sets cookie. Limit 10/h per IP. |
| `POST /auth/login` | `email`, `password` | Generic "Invalid email or password". Limits: 20/15 min per IP, 8/15 min per account. |
| `POST /auth/logout` | – | Clears cookie. |
| `GET /auth/profile` | – | `{ user: { id, name, email, role, bio, avatar, createdAt, bookmarks[] } }` |
| `PUT /auth/profile` | `name?`, `bio?` (≤500), `avatar?` (https URL or `""`), `avatarData?` (image data URI ≤2 MB) | Role and email cannot be changed here. |
| `PUT /auth/password` | `currentPassword`, `newPassword` | Increments `tokenVersion` (signs out other sessions) and issues a new cookie. |
| `POST /auth/forgot-password` | `email` | Always the same response. 503 if SMTP is not configured. Limit 5/h. |
| `POST /auth/reset-password` | `token`, `password`, `confirmPassword` | Token: 64 hex chars, valid 30 min, single use. Revokes all sessions; user must sign in again. |

### Two-step sign-in and email verification

| Method & path | Auth | Notes |
|---|---|---|
| `POST /auth/login` | – | If two-step sign-in is on, returns `{ mfaRequired: true }` and a 5-minute `ww_mfa` cookie instead of a session. |
| `POST /auth/mfa/verify` | `ww_mfa` cookie | `{ code }` (6 digits) or `{ recoveryCode }`. Issues the session. 401 `MFA_INVALID` / `MFA_EXPIRED`. |
| `POST /auth/mfa/setup` | user | `{ password }` → `{ secret, otpauthUrl }`. 503 if `MFA_ENCRYPTION_KEY` is missing. |
| `POST /auth/mfa/enable` | user | `{ code }` → `{ recoveryCodes[8], user }`; signs out other sessions. |
| `POST /auth/mfa/disable` | user | `{ password, code }`. Refused for admins while `REQUIRE_ADMIN_MFA` is on. |
| `POST /auth/verify-email` | – | `{ token }` from the emailed link (`/auth/verify-email#token=…`). |
| `POST /auth/verify-email/resend` | user | At most one every 2 minutes. |

Error codes added in the final hardening: `MFA_LOCKED` (429, too many wrong codes for the account; 15 minutes), `MFA_EXPIRED` (also after 5 wrong codes for one challenge or when the password step is repeated), `MFA_SETUP_EXPIRED` (setup older than 10 minutes, replaced, 5 wrong codes, or the session changed), `EMAIL_NOT_CONFIGURED` (503, verification required but SMTP missing), `EMAIL_DELIVERY_FAILED` (502 on resend). `POST /auth/register` returns `verificationEmail: "sent" | "failed" | "not_configured"`. `PUT /auth/profile` with `avatarData` needs a confirmed email. Editing a live story needs a confirmed email. Other people's drafts, stories and comments return 403 `MFA_SETUP_REQUIRED` to admins without two-step sign-in. `GET /api/health` includes `clientIpSource` (`gateway` or `direct`).

Profile responses include `emailVerified` and `mfaEnabled`. Admin endpoints return 403 `MFA_SETUP_REQUIRED` for admins without two-step sign-in (when required). Publishing, comments and uploads return 403 `EMAIL_UNVERIFIED` for unconfirmed new accounts (when SMTP is configured).

## Users

`GET /users/:userId` → `{ author: { id, name, bio, avatar, createdAt, postCount } }` (no email).

## Posts

| Method & path | Auth | Notes |
|---|---|---|
| `GET /posts` | – | Published only. Query: `page`, `limit`, `sort` (`newest`, `oldest`, `popular`, `title`), `category`, `tags` (comma list), `country`, `city`, `travelType`, `author` (id). |
| `GET /posts/trending` | – | Top 5 by views. |
| `GET /posts/user/my-posts` | user | Own posts including drafts. |
| `GET /posts/:slug` | optional | Drafts only for author/admin (404 otherwise). Increments views for published posts. Returns `post` (with `likesCount`, `commentCount`), `relatedPosts`, `viewer: { isLiked, isBookmarked, canEdit }`. |
| `POST /posts` | user | See fields below. `author` always = caller. |
| `PUT /posts/:slug` | author/admin | Partial update, same field rules. Slug is stable. |
| `DELETE /posts/:slug` | author/admin | Also deletes its comments and removes it from bookmarks and collections. |
| `POST /posts/:slug/like` | user | Toggle; returns `{ isLiked, likesCount }`. |
| `POST /posts/:slug/bookmark` | user | Toggle; returns `{ isBookmarked }`. |

Post fields: `title` (5-200), `content` (Markdown, 50-100,000), `excerpt?` (≤500), `category?`, `tags?` (≤10 × ≤30 chars), `travelType?` (`guide`, `itinerary`, `story`, `tips`, `review`), `isDraft?` (boolean), `coverImage?` (https), `coverImageAlt?` (≤200), `destination?: { country?, city?, mapEmbedUrl? }` (map: Google Maps embed or OpenStreetMap embed URL only), `gallery?` (≤12 https URLs), `bestPlaces?` (≤20 × `{ name, description?, mapLink? }`), `itineraryDays?` (≤30 × `{ title, description? }`).

Example:

```http
POST /api/posts
X-Requested-With: XMLHttpRequest
Content-Type: application/json

{ "title": "A slow morning in Lisbon", "content": "## Arrival\n\nThe tram climbed…", "travelType": "story",
  "destination": { "country": "Portugal", "city": "Lisbon" }, "isDraft": true }
```

## Comments

| Method & path | Auth | Notes |
|---|---|---|
| `GET /comments/:postId` | – | Paginated, newest first. |
| `POST /comments` | user | `{ postId, comment }` (1-1000 chars). Published posts only. Limit 20/10 min. |
| `PUT /comments/:commentId` | comment author | `{ comment }` |
| `DELETE /comments/:commentId` | comment author, story author or admin | |
| `POST /comments/:commentId/like` | user | Toggle. |

## Collections (private to the owner)

`GET /collections` · `POST /collections` `{ name (2-80), description?, color? (#hex) }` · `POST /collections/add-post` and `/remove-post` `{ collectionId, postId }` · `DELETE /collections/:collectionId`. Max 50 collections, 200 stories each.

## Search and discovery

| Path | Notes |
|---|---|
| `GET /search?q=` | Text search (1-120 chars) plus the same filters as `/posts`; `sort=relevance` available. 60/min. |
| `GET /search/filter` | Filters without text. |
| `GET /search/categories`, `/search/tags`, `/search/destinations` | Counts from published posts, cached 60 s. |

## Newsletter, contact, uploads, site, SEO

| Path | Notes |
|---|---|
| `POST /newsletter/subscribe` | `{ email, name? }`. Same response whether new or existing; confirmation link required (24h). 10/h IP, 3/h email. |
| `POST /newsletter/unsubscribe` | `{ token }` (48 hex); `POST /newsletter/confirm` accepts a 64-hex single-use token. |
| `POST /contact` | `{ name, email, subject (4-140), message (10-2000), website }` where `website` is a honeypot that must be empty. 5/h. |
| `POST /uploads/image` | user. `{ image: "data:image/jpeg;base64,...", purpose?: "cover" \| "gallery" \| "inline" }` → `{ url, width, height }`. JPEG/PNG/WebP/GIF, ≤5 MB, content checked by magic bytes. 40/h. |
| `GET /site/insights` | Live public counts. |
| `GET /seo/sitemap.xml`, `GET /seo/robots.txt` | Published stories only. |

## Admin (role read from the database on every request)

| Path | Notes |
|---|---|
| `GET /admin/stats` | Counts: users, admins, published, drafts, comments, subscribers, newUsers30d, newPosts30d. |
| `GET /admin/users?q=` | Search name/email. |
| `PATCH /admin/users/:userId/role` | `{ role: "user" }`. Cannot change your own role. Admin grants are CLI-only. |
| `GET /admin/posts?status=draft\|published&q=` | All posts. |
| `GET /admin/comments` | Recent comments with story title/slug. |
| `GET /newsletter/subscribers` | Subscriber list. |

Session-issuing route requests must include `X-Requested-With: XMLHttpRequest`. Authentication responses use Set-Cookie instead of exposing the JWT in JSON. Logout revokes all current sessions. Existing legacy reset/unsubscribe API paths remain supported.
