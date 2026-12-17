# Implementation Plan: clipNG Frontend

This plan builds the web client for the clipNG backend (`../clipNG-BD/backend`, FastAPI). It covers:

1. What the backend gives us and what the UI must do with it.
2. The design system: colours, type, shapes and motion.
3. The homepage.
4. The app architecture: data, auth, money, uploads.
5. Every screen, grouped by role.
6. A staged build with exit criteria for each stage.

**Current state:** a fresh `create-next-app` on **Next.js 16.5.3**, React 19.3, Tailwind 4.3, with `cacheComponents` and `partialPrefetching` already on. Nothing app-specific exists yet.

> **This is not the Next.js in most training data.** Read the matching page in `node_modules/next/dist/docs/` before writing each kind of code. The ones that matter most here:
> - `app/getting-started/caching.md` and `app/api-reference/directives/use-cache.md`: with Cache Components, uncached or runtime reads (`cookies()`, `fetch` without `"use cache"`) must sit inside `<Suspense>`, or the route is flagged as blocking.
> - `app/api-reference/file-conventions/proxy.md`: `middleware.ts` is deprecated and is now **`proxy.ts`**, exporting `proxy()`.
> - `app/getting-started/route-handlers.md` and `app/api-reference/file-conventions/route.md`: for the session handlers in §4.3.

---

## 1. What the backend is

A content-rewards marketplace. **Advertisers** fund campaigns. **Creators** post about them on TikTok, Instagram, YouTube, Facebook or X, submit the post link, and are paid per 1,000 verified views. **Admins** moderate everything and run payouts.

### 1.1 Contract facts the UI must respect

| Fact | Consequence for the frontend |
|---|---|
| Base path `/api/v1`; OpenAPI at `/openapi.json` (dev only) | Generate types from it (§4.2). |
| Success envelope `{success, message, data, meta}` | One `unwrap()` in the API client; components never see the envelope. |
| Error envelope `{success:false, message, errors:[{field, message}], request_id}` | Map `errors[].field` onto form fields; show `message` in a toast; show `request_id` in "report a problem". |
| Lists return `{items, pagination:{page, limit, total, total_pages, next_cursor}}`; `limit` ≤ 100; `page*limit` ≤ 10,000 unless `cursor` is used | Use cursor paging for long feeds (transactions, notifications, admin tables); offset paging for short tables. |
| **All money is integer kobo** (1 NGN = 100 kobo); floats are rejected | Convert only at the edges: `formatNaira(kobo)` for display, `toKobo(nairaInput)` on submit with string maths, never `parseFloat * 100`. |
| Access token: EdDSA JWT, 15 min, sent as `Authorization: Bearer` | Keep it **in memory only**. |
| Refresh token: opaque, 7 days. Returned in the login/refresh **body** *and* set as an HttpOnly cookie `refresh_token` (`SameSite=Strict`, `Path=/api/v1/auth`). `/auth/refresh` and `/auth/logout` accept it in the body or the cookie. | The frontend and API are on **separate domains**, so the backend's `SameSite=Strict` cookie is never sent from the frontend. We use the body form, through a small auth layer on the frontend server (§4.3). |
| Login, register, refresh and password endpoints are rate-limited **per client IP**. The IP comes from `X-Forwarded-For` only when the direct caller is in `TRUSTED_PROXY_IPS`. | Any call that the Next server makes on a visitor's behalf must forward the visitor's real IP, or every user shares one rate-limit bucket (§4.3, backend change B1). |
| Reusing an old refresh token revokes the whole family | Refresh must be **single-flight**: one in-flight refresh shared by all callers. |
| Ownership failures return `404`, not `403` | Show "not found", not "forbidden". |
| Money-moving POSTs take `Idempotency-Key` (campaign funding, wallet adjustments) | Generate one UUID per user intent, reuse it on retry. |
| High-risk admin actions need `X-Confirm-Password` (withdrawal review, wallet adjustments, platform settings) | A password-confirm modal wraps those actions. |
| Uploads go **directly** browser → Cloudinary with a signed payload, then `POST /uploads/confirm` | A shared `useUpload(purpose)` hook (§4.6). |
| Paystack deposit: `POST /payments/initialize` → redirect to `authorization_url` → back to `PAYSTACK_CALLBACK_URL` → `GET /payments/verify/{reference}` | A `/wallet/verify` page (§5.3). |
| Public campaign endpoints are cached server-side and need no auth | Render them in Server Components with `"use cache"`. |
| Rate limits on auth, bank and upload endpoints (`429`) | Disable the button and show a cooldown; never auto-retry a 429. |

### 1.2 Endpoint map → screens

| Area | Endpoints | Screens |
|---|---|---|
| Auth | `POST /auth/register, /login, /refresh, /logout, /logout-all, /change-password, /forgot-password, /reset-password, /verify-email, /resend-verification`; `GET /auth/sessions` | Sign up (role picker), log in, forgot / reset password, verify email, security settings (sessions, log out everywhere) |
| Me | `GET/PATCH /users/me`, `POST /users/me/avatar` | Profile settings |
| Uploads | `POST /uploads/sign, /uploads/confirm`, `DELETE /uploads/{id}` | Used by avatar, logo, campaign cover/assets, verification documents, submission evidence |
| Public campaigns | `GET /campaigns` (sort `newest\|payout\|budget\|ending_soon\|trending`; filters `category, platform, min/max_payout, min/max_budget`), `/featured`, `/trending`, `/categories`, `/search?q=`, `/{id}`; `POST/DELETE /campaigns/{id}/apply` | Homepage rails, Explore, campaign detail |
| Creator | `/creators/dashboard, /profile, /social-accounts[/{platform}[/connect, /callback]], /campaigns?status=, /earnings, /analytics?preset=24h\|7d\|30d\|90d\|custom, /transactions` | Creator home, my campaigns, social accounts, earnings, analytics |
| Submissions | `POST /submissions`, `GET /submissions/my-submissions, /{id}`, `PATCH /submissions/{id}` | Submit post, submissions list, submission detail (snapshots, review history) |
| Advertiser | `/advertisers/dashboard, /profile[/logo, /verification-documents], /campaigns[...], /campaigns/{id}/[submit-for-review, pause, resume, fund, applications, applications/{aid}/{approve\|reject}, submissions], /analytics, /transactions, /billing` | Advertiser home, campaign builder, campaign manager, applications, submissions review, analytics, billing |
| Money | `GET /wallets/me[/transactions]`, `POST /payments/initialize`, `GET /payments/verify/{ref}, /payments/banks`, `POST /payments/resolve-account`, `GET/POST /withdrawals/recipient`, `POST /withdrawals/request`, `GET /withdrawals[/{id}]`, `POST /withdrawals/{id}/cancel` | Wallet, top-up, payment verify, bank account, withdraw, withdrawal history |
| Notifications | `GET /notifications`, `PATCH /notifications/{id}/read`, `POST /notifications/read-all` | Bell + sheet, notifications page |
| Analytics | `GET /analytics/campaigns/{id}` | Campaign analytics tab |
| Admin | `/admin/dashboard, /analytics, /audit-logs, /users/…, /campaigns/…, /submissions/…[/metrics], /withdrawals/…[/review], /transactions, /financial-reports, /revenue, /wallet-adjustments, /platform-settings, /ledger/health, /webhooks` | Admin console (§5.5) |

### 1.3 Status enums the UI must render

Each gets one badge style in a single `statusMeta` map, so wording and colours never drift.

- **Campaign:** `draft, pending_review, active, paused, completed, cancelled, rejected`
- **Application:** `pending, approved, rejected, withdrawn`
- **Submission:** `pending_review, under_verification, approved, rejected, flagged, paid`
- **Withdrawal:** `pending, processing, successful, failed, cancelled` (+ `requires_review` flag)
- **Transaction:** `pending, successful, failed, reversed`; types `deposit, campaign_funding, campaign_reservation, creator_earning, withdrawal, refund, adjustment, platform_fee`
- **User:** `pending_verification, active, suspended, deactivated`
- **Advertiser verification / KYC / social account:** `pending, verified, rejected`
- **Platforms:** `tiktok, instagram, youtube, facebook, x`
- **Categories (14):** Technology, Fashion, Beauty, Food, Finance, Entertainment, Music, Gaming, Sports, Education, Health, Travel, Lifestyle, Other

---

## 2. Design system

### 2.1 What we take from the reference image

The reference is a set of mobile-first learning-app screens. We keep its **language**, not its content:

| In the image | In clipNG |
|---|---|
| Big, very rounded cards (≈28–32 px radius) in soft solid fills, stacked on a coloured backdrop | `Card` with `rounded-[28px]`, solid fills from the tint scale (§2.2), no borders, no drop shadows (one soft shadow only on floating elements) |
| One huge numeral per card ("78%", "48 lessons") with a small label | `StatCard`: 48–64 px display number + 12 px label; used for balance, views, earnings, CPM |
| Pill tabs ("Weekly / Monthly"), pill chips, pill buttons | `Tabs`, `Chip`, `Button` are all fully rounded |
| Leaderboard: rank pills (#1, #2, #3) with avatar bubbles | "Top creators" on campaign detail and advertiser analytics; "Top content" on creator analytics |
| Rounded vertical pill bars ("Progress") | Views-per-day and earnings-per-day bar charts |
| Smooth curve with one highlighted dot and a floating value tag ("Learning plan") | Views-over-time line chart with a scrubbable highlight |
| Circular dark icon buttons (play, arrows) | `IconButton` round, Navy fill, Cream icon |
| Organic blob / wave shapes behind content | SVG blobs in the hero and empty states, tinted Coral/Cream |
| Floating dark pill bottom bar with icons | Mobile `Dock` nav (bottom), becomes a left rail ≥ `lg` |
| Greeting header "Hello, Jacob" with avatar | Dashboard header: "Hello, {first name}" + avatar + notification bell |

### 2.2 Colour: 60 / 30 / 10

| Role | Share | Colour | Used for |
|---|---|---|---|
| **Navy** | 60 % | `#14213d` | App and page background, the dock, dark cards, primary text on light surfaces |
| **Cream** | 30 % | `#F4EDED` | Card surfaces, text on Navy, input fields |
| **Coral** | 10 % | `#FF6B5B` | Primary CTA, active tab, chart highlight dot, unread badge, focus ring. Never a large area. |

**Decision (confirmed):** Navy is the page background everywhere (homepage, app and admin), with Cream cards on top, like the image's cards sitting on a coloured backdrop. There is no light theme.

The image uses several pastel card colours. To get that variety **without new hues**, derive tints from the three brand colours only, as Tailwind 4 theme tokens in `app/globals.css`:

```css
@theme {
  --color-navy-950: #0c1528;  --color-navy-900: #14213d;  /* brand */
  --color-navy-800: #1d2d52;  --color-navy-700: #2a3d68;  --color-navy-300: #8e9ab5;
  --color-cream-50:  #fbf8f8; --color-cream-100: #f4eded; /* brand */
  --color-cream-200: #e9dede; --color-cream-300: #d9caca;
  --color-coral-100: #ffe4e0; --color-coral-300: #ffa89e;
  --color-coral-500: #ff6b5b; /* brand */ --color-coral-700: #d94a3b;
  --radius-card: 28px; --radius-pill: 999px;
}
```

Card fills rotate through `cream-100`, `coral-100`, `navy-800` (with Cream text) and `cream-200`, which gives the image's patchwork feel in brand colours.

**Contrast rules** (check each with a contrast tool when building the tokens):

- Cream on Navy ≈ 13:1. Body text anywhere.
- Navy on Coral ≈ 5.8:1. **Primary buttons are Coral with Navy text**, not white.
- Coral on Navy ≈ 5.8:1. Fine for accents and large numbers.
- **Coral on Cream ≈ 2.4:1. Never use for text**; only for dots, bars and icons ≥ 24 px next to a text label.
- Status badges need a text label as well as colour; never colour alone.

### 2.3 Type

- **Display and UI:** Plus Jakarta Sans (via `next/font/google`), weights 500/700/800. It is a rounded geometric sans close to the image.
- **Numbers:** the same face with `font-variant-numeric: tabular-nums`, so counters don't jitter.
- Replace the Geist fonts in `app/layout.tsx`, and remove the default light/dark `:root` block in `globals.css`.

### 2.4 Shape, spacing and layout

- Radii: cards 28 px, inner tiles 20 px, inputs and buttons fully pill.
- 4 px spacing grid; card padding 20 px mobile / 24 px desktop.
- **Mobile first**, exactly like the image: a single column of cards ≤ `md`; a 2–3 column bento grid ≥ `lg`, with a left rail instead of the bottom dock.

### 2.5 Motion

**Library:** `motion` (`motion/react`) for component and layout animation. Use CSS transitions for simple hovers. Everything respects `prefers-reduced-motion`: a `useReducedMotion()` gate turns movement into opacity fades, and counters jump straight to the final value.

**Where the references fit:**

- **collectui.com is an inspiration gallery** (a daily curated feed of interface shots), not an animation library. Use it during design to collect reference shots of dashboards, wallets and leaderboards into a moodboard. Nothing is copied from it.
- **bencho.dev is a library of copy-paste React micro-interactions.** Some blocks are marked "Free under MIT" with full source; others may be paid.
- **reactbits.dev is the fallback** (220+ components). Its licence is MIT + Commons Clause: we may use the components inside clipNG, including commercially, but may not resell or redistribute the components themselves. Install with `npx shadcn@latest add @react-bits/<Name>-TS-TW` (TypeScript + Tailwind variant).

**Sourcing rule, applied to every motion piece:**

1. Use the **Bencho block if its page says "Free" / MIT with full source**.
2. Otherwise use the **React Bits** component in the table below.
3. If neither has one, build it in-house with `motion` (the "in-house" entries are small: a drag track, a press timer).
4. Never use a paid block.
5. Record the source, URL and licence of every pasted file in `components/motion/LICENSES.md`, and keep the original licence header in the file.
6. Before adopting any component, read its source and note what it imports. Prefer components built on `motion` or plain CSS. Accept `gsap` only if no motion-based option exists. Load WebGL ones (`ogl`, `three`) only through `next/dynamic` on the homepage, never inside the app.
7. Restyle everything with our tokens (§2.2); no stock colours or glows.

**Motion pieces mapped to clipNG moments:**

| Moment in clipNG | Bencho (if free) | React Bits fallback | Else |
|---|---|---|---|
| Every `StatCard` number (balance, views, earnings) animates on first view and on refresh | Rolling counter | Counter / Count Up | — |
| Loading labels | Shimmer text | Shiny Text | — |
| Homepage headline reveal | Text rise | Split Text / Blur Text | — |
| Rotating hero word ("TikTok / Reels / Shorts") | — | Rotating Text | — |
| Campaign cards on Explore and homepage | Tilt card (MIT, confirmed free) | Tilted Card | — |
| Mobile "Discover" stack of featured campaigns | Card stack / Swipe deck | Stack / Card Swap | — |
| **Request withdrawal**, **fund campaign**: a deliberate gesture for moving money | Slide to confirm | — | In-house: `motion` drag track |
| Delete draft campaign, cancel withdrawal, remove social account | Hold to delete | — | In-house: press-and-hold ring |
| Wallet top-up (processing → redirect state) | Pay button | — | In-house button states |
| First approved submission, first successful withdrawal, campaign goes active | Confetti | — | `canvas-confetti` (ISC) |
| Settings toggles (e.g. "applications require approval") | Liquid toggle | — | In-house `motion` switch |
| Budget and payout-per-1,000 inputs in the campaign builder (paired with a text field) | Elastic slider | Elastic Slider | — |
| Campaign builder steps | — | Stepper | — |
| Analytics date-range preset on mobile (24h / 7d / 30d / 90d) | Option wheel / Picker wheel | Option Wheel | — |
| Tabs with sliding active pill | — | Pill Nav | `motion` `layoutId` |
| Notifications and activity lists | — | Animated List | — |
| Advertiser spend vs views; creator posting heat map; verification check history on submission detail | Stacked bars / Heat map / Uptime bars | — | The chart library (§2.6) |
| Mobile bottom navigation | Dock | Dock | — |
| `⌘K` search across campaigns (and users in admin) | Command bar | — | `cmdk` (MIT) |
| Mobile lists: dashboard, submissions, notifications | Pull to refresh | — | In-house |
| Homepage: creators across Nigeria | Dot globe | — | `cobe` (MIT) |
| Homepage bento grid | — | Magic Bento | — |
| Homepage platform logos strip | — | Logo Loop | — |
| Scroll-in for sections | — | Scroll Reveal / Fade Content | — |
| Button and inline loaders | Dot loader / Wave loader | — | In-house CSS |

**House rules** (so the motion feels like one product):

- Durations 150 ms (hover), 250 ms (enter), 400 ms (large layout). Easing `cubic-bezier(0.22, 1, 0.36, 1)` everywhere; springs only on drag and gesture blocks.
- Page enter: cards fade up 8 px with a 40 ms stagger.
- Tab switch: shared `layoutId` pill slides under the active tab (as in the image's "Weekly / Monthly").
- Charts draw in once on mount, never on re-render.
- No motion on money values while a request is pending; show a loader instead.

### 2.6 Component inventory (`components/ui/`)

`Button`, `IconButton`, `Card`, `StatCard`, `Tabs`, `Chip`, `Badge` (status), `Avatar`, `AvatarStack`, `Input`, `MoneyInput` (naira text ↔ kobo), `Select`, `DateRange`, `Textarea`, `Modal`, `Sheet` (mobile bottom sheet), `Toast`, `Skeleton`, `EmptyState` (with blob art), `Table` (becomes card list on mobile), `Pagination` / `InfiniteList`, `ProgressRing` (budget spent), `LineChart`, `BarChart`, `Leaderboard`, `Dock`, `Rail`, `PlatformIcon`, `ConfirmPasswordModal`, `UploadDropzone`.

Charts: **Recharts** restyled to the tokens (pill bars with `radius`, single coral highlight), or **visx** if Recharts can't reach the image's look. Pick one in Stage 1 and don't mix.

---

## 3. Homepage

### 3.1 Approach (decided)

motionsites.ai is a paid prompt and template marketplace, so **we don't use it**. We build the homepage in the same animated, award-style landing-page genre from **free components only**: React Bits backgrounds, text and components, plus the free Bencho blocks, under the sourcing rule in §2.5.

The homepage must **match the app UI**: the Navy background, Cream cards, Coral accents, 28 px cards, pill buttons and the same type. A visitor should feel the app is the homepage continued.

**Hero background:** try these React Bits backgrounds, tinted to Navy with Coral and Cream highlights, and pick one in Stage 3:

- **Grainient:** flowing grainy gradients; closest to the soft feel of the reference image. First choice.
- **Soft Aurora** or **Aurora:** a calm drift across the top of the page.
- **Dot Grid:** springy dots; a lighter, more "product" look.

Rules for the background:

- Load it with `next/dynamic` after the headline has painted.
- Pause it when off-screen or when the tab is hidden.
- With `prefers-reduced-motion`, or on low-power devices, show a static CSS gradient of the same colours instead.
- Check the hero still meets LCP and contrast with the background running.

### 3.2 Section plan (`app/(marketing)/page.tsx`)

1. **Nav:** logo, Explore, For creators, For brands, Log in, **Get started** (Coral pill). Becomes a floating Navy pill on scroll.
2. **Hero:**
   - Headline with a word-by-word Text rise, e.g. "Post. Get views. **Get paid.**" with "Get paid." in Coral.
   - Subline and two CTAs: **Start earning** (creator sign-up) and **Launch a campaign** (advertiser sign-up).
   - Right side: a stack of three tilted app cards built from **real components** (a `StatCard` with a rolling "₦ earned" counter, a mini views curve, a leaderboard card), floating with gentle parallax. This is the "phone screens" look of the reference image.
   - Background: the React Bits background chosen in §3.1, with soft Coral and Cream SVG blobs on top. No video, to keep LCP fast.
3. **Live numbers strip:** rolling counters for active campaigns and categories (`GET /campaigns/categories` gives counts).
4. **Featured campaigns rail:** `GET /campaigns/featured`, horizontally scrolling Tilt cards. On mobile, a swipe deck.
5. **How it works:** two tabs, Creators / Brands, with a sliding pill. Three steps each, with a scroll-linked progress line.
   - Creators: link socials → join a campaign → submit your post → withdraw to your bank.
   - Brands: fund wallet → create campaign → approve creators → pay only for verified views.
6. **Bento grid** (React Bits Magic Bento as the frame): "Verified views only" (uptime bars), "Payouts in naira to any Nigerian bank" (slide-to-confirm demo), "Every kobo in a ledger" (stacked bars), "5 platforms" (platform icons orbit), "Creators across Nigeria" (dot globe).
7. **Trending campaigns:** `GET /campaigns/trending`, a leaderboard-style list with rank pills.
8. **Categories cloud:** chips with counts, linking to `/explore?category=…`.
9. **FAQ:** accordion (payout timing, holding period, verification, fees).
10. **Final CTA:** a Coral card on Navy with the two sign-up buttons.
11. **Footer.**

**Data and caching:** sections 3, 4, 7 and 8 are Server Components with `"use cache"` + `cacheLife('minutes')`, matching the backend's own 10-minute trending recompute. Each sits in its own `<Suspense>` with a skeleton, so the hero ships instantly.

**Performance budget:** LCP < 2.0 s on mid-range mobile; homepage JS < 150 kB gz; heavy blocks (globe, particles) are loaded with `next/dynamic` and only when scrolled into view.

---

## 4. App architecture

### 4.1 Folder layout

```
app/
  (marketing)/            page.tsx (homepage), explore/, campaigns/[id]/, about, legal
  (auth)/                 login, signup, forgot-password, reset-password, verify-email
  (app)/                  layout.tsx (dock/rail + header), role-gated below
    creator/              page (home), campaigns, submissions, submissions/[id], social, earnings, analytics
    advertiser/           page (home), campaigns, campaigns/new, campaigns/[id]/{overview,applications,submissions,analytics,edit}, analytics, billing
    wallet/               page, top-up, verify (Paystack return), withdraw, bank-account   (creator + advertiser)
    notifications/
    settings/             profile, security, (advertiser) business, (creator) kyc
    social/callback/[platform]/   OAuth return page
  admin/                  separate layout (dense tables), §5.5
  api/session/            login, refresh, logout, logout-all, change-password route handlers (§4.3)
components/ui/, components/motion/ (Bencho / React Bits derived + LICENSES.md), components/charts/
lib/api/                  client.ts, schema.d.ts (generated), hooks per area
lib/money.ts, lib/dates.ts, lib/status.ts, lib/auth/
proxy.ts
```

### 4.2 API client

- Generate types: `npx openapi-typescript http://localhost:8000/openapi.json -o lib/api/schema.d.ts` (script `npm run api:types`). Use `openapi-fetch` for a typed `fetch` wrapper.
  - Several backend routes return `ApiResponse[dict[str, Any]]` (lists, dashboards, analytics), so their generated types are loose. Write hand-typed interfaces for those in `lib/api/types.ts`, using the shapes in §1.3 and the analytics service (e.g. creator dashboard: `total_earnings, available_balance, pending_balance, total_views, active_campaigns, completed_campaigns, pending_submissions, approved_submissions, recent_transactions, recent_submissions, earnings_chart[{date, value}]`).
- The client middleware:
  1. Adds `Authorization: Bearer <access>` from memory.
  2. Unwraps the envelope, or throws `ApiError {status, message, errors, requestId}`.
  3. On `401`: runs the single-flight refresh (`POST /api/session/refresh` on the frontend, §4.3), then retries the request **once**. If refresh fails, it clears auth and sends the user to `/login?next=…`.
- Base URL: `NEXT_PUBLIC_API_URL` (e.g. `https://api.example.com/api/v1`). Data calls go **straight from the browser to the API** with `credentials: 'omit'`; only the Bearer header authenticates them.
  4. Adds `Idempotency-Key` and `X-Confirm-Password` when the caller passes them.
- **Server state:** TanStack Query in client components. Query keys per area (`['creator','dashboard']`, …). Mutations invalidate the related keys (e.g. withdraw → wallet, transactions, withdrawals).

### 4.3 Separate domains: the session layer (decided)

The frontend and the API are hosted on **separate domains**. Two backend behaviours make a plain browser-to-API login unworkable:

- The backend's refresh cookie is `SameSite=Strict`, so the browser never sends it on requests from the frontend's domain. (Browsers increasingly block third-party cookies anyway, so loosening it to `SameSite=None` would also be unreliable.)
- Keeping the refresh token in `localStorage` would expose a 7-day credential to any XSS bug. We won't do that.

**Design: a small session layer on the frontend server (Next Route Handlers), used only for the token endpoints.** Everything else goes from the browser straight to the API.

```
Browser ──(Bearer access token)──────────────────────────────► API (other domain, CORS)
   │
   └─► /api/session/* (Next Route Handlers, frontend domain)
          │  holds the refresh token in an HttpOnly cookie on the frontend domain
          └──(server to server, refresh token in body, visitor IP forwarded)──► API /auth/*
```

| Handler (`app/api/session/…/route.ts`) | Calls | Does |
|---|---|---|
| `POST login` | `POST /auth/login` | Stores `tokens.refresh_token` in cookie `cng_rt`; returns `{user, access_token, expires_in}` to the browser. Sets the `cng_role` hint cookie. |
| `POST refresh` | `POST /auth/refresh` with `{refresh_token}` in the body | Rotates `cng_rt`; returns a new access token. If the backend rejects the token, clears both cookies and returns `401`. |
| `POST logout` | `POST /auth/logout` (Bearer + `{refresh_token}`) | Clears both cookies. |
| `POST logout-all` | `POST /auth/logout-all` | Clears both cookies. |
| `POST change-password` | `POST /auth/change-password` | The backend issues new tokens; store the new refresh token. |

Register, verify email, forgot/reset password and resend verification don't involve the refresh token, so the browser calls them directly on the API.

**Cookie settings.**
- `cng_rt`: `HttpOnly; Secure; SameSite=Lax; Path=/api/session; Max-Age` = the backend's `refresh_expires_in`. It is never readable by page scripts.
- `cng_role`: `Secure; SameSite=Lax; Path=/`. It holds only the role, no token, and is used for routing (§4.4).
- `cng_at` (added during the build): the current access token, `HttpOnly; Secure; SameSite=Strict; Path=/api/session; Max-Age` = `expires_in`. `refresh` returns it as long as it has at least 2 minutes left, and only calls the API's `/auth/refresh` to rotate. Why: the API counts refresh against the `auth` limit (10 per minute per IP, shared with login), so calling it on every full page load locked users out after a few reloads. The client sends `{force: true}` after the API rejects a token, which skips the cache.

**Protecting the handlers.** They change session state, so each one:
- accepts `POST` only;
- rejects requests whose `Origin` isn't the frontend's origin;
- requires a custom header (`X-Requested-With: clipng`);
- never logs request bodies or tokens.

**Forwarding the visitor's IP (needed for rate limits).** The backend rate-limits login and refresh per client IP. It reads `X-Forwarded-For` only when the direct caller's IP is listed in `TRUSTED_PROXY_IPS`. Without a fix, every visitor's login would appear to come from the Next server's IP and share one rate-limit bucket, and session records would show the server's IP. Pick one:

- **B1 (recommended), a small backend change:** add a `BFF_SHARED_SECRET` setting. In `client_ip()` (`app/core/rate_limiter.py`), trust `X-Forwarded-For` when the request carries `X-BFF-Auth` equal to that secret (constant-time compare), in addition to the existing IP check. The handlers send the secret plus the visitor's IP (taken from the hosting platform's client-IP header) and the visitor's `User-Agent`. Add a backend test for: valid secret → forwarded IP used; missing or wrong secret → peer IP used.
- **B2, no backend change:** host the Next server where it has a fixed outbound IP, and add that IP to the backend's `TRUSTED_PROXY_IPS`. This doesn't work on hosts without static outbound IPs (most serverless hosts).

**Backend configuration for production:**
- `ALLOWED_ORIGINS` = the frontend origin.
- `FRONTEND_URL` = the frontend origin (used in email links).
- `PAYSTACK_CALLBACK_URL` = `https://<frontend>/wallet/verify`.
- `TRUSTED_HOSTS` = the API host.
- Plus `BFF_SHARED_SECRET` (B1) or `TRUSTED_PROXY_IPS` (B2).

**Frontend environment:**
- `NEXT_PUBLIC_API_URL`: the API base URL, used by the browser.
- `API_INTERNAL_URL`: the same API, used by the Next server; it can be a private address.
- `BFF_SHARED_SECRET`: server-only; never prefixed `NEXT_PUBLIC_`.

**Public data on the server.** Homepage and Explore Server Components call the public campaign endpoints directly through `API_INTERNAL_URL` with `"use cache"`. They need no auth or session.

**Local development:** frontend on `localhost:3000`, API on `localhost:8000`. The same design works unchanged; set `ALLOWED_ORIGINS=http://localhost:3000` (the backend default).

### 4.4 Auth flow

- **Login:** the form posts to `/api/session/login`. The browser receives `user` + an access token and keeps both in a React context (memory only).
- **Page load:** call `/api/session/refresh` once (the `cng_rt` cookie goes with it), then `GET /users/me` on the API. Show a splash skeleton until this settles.
- **Proactive refresh** about 60 s before `expires_in`, using the same single-flight promise. Pause it while the tab is hidden.
- **Logout:** `/api/session/logout`, then clear memory. "Log out everywhere" in settings uses `/api/session/logout-all`.
- **Cross-tab:** a `BroadcastChannel('auth')` so logout and refresh in one tab update the others. Use a `navigator.locks` lock so two tabs never refresh at the same time: the backend treats a reused refresh token as theft and revokes every session.
- **Route gating in `proxy.ts`:** it reads the `cng_role` hint cookie only to redirect anonymous visitors from `/creator/*`, `/advertiser/*` and `/admin/*` to `/login`, and to send each role to its own home. **The API is the real access check;** the hint is only for routing.
- Registration requires email verification. Show a "check your inbox" screen with **Resend** (rate-limited; show a cooldown), and handle `/verify-email?token=` from the email link. Do the same for `/reset-password?token=`.
- Password rules come back as server errors; also show a live checklist (length, not common) so users aren't surprised.

### 4.5 Money

- `lib/money.ts`: `formatNaira(kobo)` uses `Intl.NumberFormat('en-NG', {style:'currency', currency:'NGN'})` on `kobo / 100`. Use compact form (`₦1.2M`) on cards, full form in tables and confirm dialogs.
- `toKobo("1,250.50")` parses the string to integer kobo **without floats**, and rejects more than 2 decimals.
- Every money action shows a confirm step with the exact amount, fee and net (withdrawal: `amount`, `fee_amount`, `net_amount`).
- Never compute balances on the client. Always show what the API returns.

### 4.6 Uploads (`useUpload(purpose)`)

1. `POST /uploads/sign {purpose, content_type, size}` returns `{upload_id, upload_url, params, max_bytes}`.
2. Check `size <= max_bytes` locally before sending.
3. `POST` multipart to `upload_url` with `params` + `file`, with an XHR progress bar.
4. `POST /uploads/confirm {upload_id}` returns `{secure_url}` (null for private verification documents).
5. Pass `upload_id` to the owning endpoint (avatar, logo, campaign cover/assets, verification document, submission evidence).
6. On cancel or error, `DELETE /uploads/{id}`.

Purpose roles: avatar (all), logo / campaign image / video / asset (advertiser), verification document (creator + advertiser), submission evidence (creator). Hide upload controls a role can't use.

---

## 5. Screens

Each screen lists its endpoints and its signature motion.

### 5.1 Public

- **Explore** (`/explore`): filters as pill chips (category, platform), payout and budget range sliders, sort tabs (`newest | payout | budget | ending_soon | trending`), search (`/campaigns/search`, debounced 300 ms, min 2 chars). Filters live in the URL. Grid of Tilt cards with an infinite list.
- **Campaign detail** (`/campaigns/[id]`): cover, payout per 1,000 views as the big number, budget remaining as a progress ring, platforms, rules list, dates countdown, assets. CTA:
  - anonymous → **Sign up to join**
  - creator → **Join** (`POST /campaigns/{id}/apply`), or **Leave** (`DELETE`); if the campaign `applications_require_approval`, show "Pending approval"
  - advertiser owner → **Manage**

### 5.2 Creator (`/creator`)

- **Home:** "Hello, {name}" header. Top card: **available balance** (rolling counter) with **Withdraw**; pending balance and the holding-period note. Stat cards: total views, active campaigns, pending/approved submissions. `earnings_chart` as the image's curve with highlight dot. Recent submissions and transactions lists. (`GET /creators/dashboard`)
- **My campaigns:** tabs by application status (`GET /creators/campaigns?status=`). Each row leads to **Submit post**.
- **Submit post:** paste the URL, auto-detect the platform icon, check that it's one of the campaign's `target_platforms`, optional caption and evidence uploads (`POST /submissions`). Success: card flips to "Under verification".
- **Submissions** list and **detail** (`GET /submissions/{id}`): status timeline from `review_history`, views over time from `snapshots`, uptime bars for each verification check, flags explained in plain words, `settled_amount_gross`. Editable caption/evidence while allowed (`PATCH`).
- **Social accounts:** five platform tiles. **Connect** starts OAuth (`POST /creators/social-accounts/{platform}/connect` → `authorize_url`); `/social/callback/[platform]` posts `code` + `state` to `/callback`. Manual add (`POST /creators/social-accounts`) is shown as "Unverified, waiting for admin". Hold-to-remove.
- **Earnings:** summary (`total_earned, pending, available, locked, withdrawn`) + settlement history (`GET /creators/earnings`).
- **Analytics:** preset wheel/tabs `24h | 7d | 30d | 90d | custom`; views and earnings over time; campaign performance table; submission status donut; approval rate as a big %; top content as a leaderboard (`GET /creators/analytics`).
- **KYC / verification documents** in settings if withdrawals require KYC.

### 5.3 Wallet (creator and advertiser)

- **Wallet** (`GET /wallets/me`, `/wallets/me/transactions`): available / pending / locked cards; transaction list with type icons, direction (+/−) and status badges; cursor paging.
- **Top-up** (advertiser): amount → Pay button → `POST /payments/initialize` → redirect to `authorization_url`.
- **Verify** (`/wallet/verify?reference=` or `?trxref=`): `GET /payments/verify/{reference}`. Show `credited` → confetti + new balance; `already_processed` → same success state; pending → "We're confirming with Paystack" with polling (every 3 s, up to 60 s), then "We'll notify you" (the backend reconciles in the background).
- **Bank account** (creator): bank picker from `GET /payments/banks` (searchable), 10-digit account number → live `POST /payments/resolve-account` shows the account name → save (`POST /withdrawals/recipient`). Explain that the name must match the profile name. Only the last 4 digits are ever shown.
- **Withdraw** (creator): amount input with min/max/daily-limit hints, fee and net preview, **Slide to confirm** → `POST /withdrawals/request`. Then the withdrawal detail with a live status pill (`pending → processing → successful/failed`), poll while open, **Cancel** (hold) while `pending`. Handle "one open withdrawal at a time" and KYC errors with clear copy.

### 5.4 Advertiser (`/advertiser`)

- **Home** (`GET /advertisers/dashboard`): wallet balance + **Top up**; total budget / spent / remaining as a ring; total views; submissions pending/approved; campaign performance cards with CPM; recent activity.
- **Campaign builder** (`/advertiser/campaigns/new`), a 4-step wizard with a sliding progress pill:
  1. Basics: title, description, category, cover upload.
  2. Targeting: platforms (multi-chip), rules list, `applications_require_approval` toggle.
  3. Money: budget and payout per 1,000 views (elastic sliders + `MoneyInput`), minimum views, max views per creator. A live estimate card: "≈ X verified views, ≈ Y creators at min views".
  4. Dates and review.

  Mirror the backend validation on the client: budget ≥ minimum, payout ≤ budget, start not in the past, end ≥ start + 1 h, ≤ 365 days, max ≥ min views. Save as draft (`POST /advertisers/campaigns`), then **Submit for review**.
- **Campaign manager** (`/advertiser/campaigns/[id]`), tabs:
  - **Overview:** status; escrow funded/spent; **Fund** (amount + Slide to confirm, `Idempotency-Key`); Pause / Resume; Delete (draft only, hold).
  - **Applications:** approve/reject (`/applications/{aid}/{approve|reject}`).
  - **Submissions:** post previews with views and status.
  - **Analytics:** `GET /analytics/campaigns/{id}`, top creators leaderboard.
  - **Edit:** fields locked when `terms_locked`.
  - Show `rejection_reason` when rejected.
- **Analytics** (`GET /advertisers/analytics`): spend vs views stacked bars, per-campaign table.
- **Billing / transactions** (`/advertisers/billing`, `/transactions`).
- **Business profile:** company, website, industry, logo, verification documents, verification status banner.

### 5.5 Admin (`/admin`)

Same tokens, denser layout: tables first, cards for KPIs. Admins never self-register; they log in through the same form and land here.

- **Dashboard:** users / creators / advertisers, active and pending campaigns, pending submissions, deposits, funding, creator earnings, withdrawals, pending withdrawals (count + amount), platform revenue, user growth and revenue charts.
- **Users:** search and filter; detail with profile, wallet and security counters; suspend / reactivate / set status (reason required); advertiser verification; social account verify; KYC.
- **Campaigns:** review queue (`pending_review` first); approve (notes) / reject (reason); feature / unfeature; cancel.
- **Submissions:** queue with flagged first; approve / reject / flag; **record manual metrics** form (views, likes, comments, shares, notes ≥ 5 chars).
- **Withdrawals:** queue with `requires_review` first; review (approve / reject / reconcile) behind `ConfirmPasswordModal`.
- **Finance:** transactions, financial reports, revenue (date presets), webhooks state, ledger health (super admin).
- **Wallet adjustments and platform settings:** super admin only; password confirm; reason ≥ 10 chars; `Idempotency-Key` for adjustments. Show fee in basis points as a % preview.
- **Audit logs:** filterable table with a before/after diff view.

Hide super-admin actions for plain admins, and still handle a `403` gracefully.

### 5.6 Shared

- **Notifications:** bell with Coral unread dot in the header; sheet with the latest items; full page with mark-read / read-all. Poll every 60 s while the tab is visible. Each notification type maps to an icon and a deep link (e.g. `withdrawal_successful` → withdrawal detail).
- **Settings:** profile (name, phone, avatar), security (change password, which re-issues tokens; sessions list; log out everywhere).
- **Error pages:** `not-found.tsx`, `error.tsx` per segment, with blob art and the `request_id` when there is one.
- **Empty states** for every list, each with one next action ("Link your TikTok to start").

---

## 6. Staged build

Each stage ends with its exit criteria met and `npm run lint` + `npm run build` clean.

| Stage | Scope | Exit criteria |
|---|---|---|
| **0. Setup** | Install `motion`, `@tanstack/react-query`, `openapi-fetch`, `openapi-typescript` (dev), `zod`, `react-hook-form`, chart library. Add the env vars from §4.3 and an `api:types` script. Run the backend locally (`uvicorn app.main:app --reload`, seed with `python -m scripts.seed_data`). | The browser on `localhost:3000` gets seeded campaigns from `localhost:8000` (CORS works); types are generated. |
| **0b. Backend change B1** (in `clipNG-BD`) | `BFF_SHARED_SECRET` setting + trusted forwarded IP in `client_ip()` + tests (§4.3). Skip only if B2 is chosen. | Backend tests green, including the new ones; `ruff` clean. |
| **1. Design system** | Tokens (§2.2), Plus Jakarta Sans, every `components/ui` piece, motion house rules, motion pieces chosen under the sourcing rule (§2.5) with `LICENSES.md` filled in, a `/_kitchen-sink` page showing them all. | Kitchen sink matches the reference image's feel in brand colours; contrast checked; reduced-motion works; no paid blocks. |
| **2. API + auth** | Client, error mapping, `/api/session/*` handlers, single-flight refresh, cross-tab lock and sync, auth screens, email verify / reset, `proxy.ts` gating, role-aware app shell (dock / rail / header). | Register → verify → login → reload stays logged in → token refresh after 15 min → logout in one tab logs out the other. The refresh token never appears in page JS, `localStorage` or network responses to the browser. The backend's login rate limit counts per visitor, not per server. |
| **3. Homepage + public** | §3 and §5.1. | Lighthouse mobile ≥ 90 performance / 100 accessibility; data sections stream in behind skeletons. |
| **4. Creator** | §5.2 + social OAuth. | Seeded creator can join a campaign, submit a post, see it in submissions and analytics. |
| **5. Wallet + money** | §5.3 for both roles, uploads hook. | Paystack test card top-up credits the wallet once (refresh the verify page: still one credit); bank account resolve; withdrawal request → status updates; cancel works. |
| **6. Advertiser** | §5.4. | Create → submit for review → (admin approves) → fund → active; applications and submissions review work. |
| **7. Admin** | §5.5. | Every high-risk action prompts for the password; super-admin-only actions hidden for admins; audit log shows each action. |
| **8. Polish + quality** | Notifications, empty/error states, Playwright end-to-end tests for the flows in the exit criteria above, axe accessibility checks, motion review on a low-end phone. | E2E suite green against the seeded backend; no layout shift from animations. |

---

## 7. Decisions and open items

**Decided:**

1. **Theme:** Navy background with Cream cards, everywhere. No light theme.
2. **Homepage:** no MotionSites. Built from free React Bits and Bencho components (§3.1).
3. **Motion sources:** free/MIT Bencho blocks first, React Bits as the fallback, in-house `motion` code last; never paid blocks (§2.5).
4. **Hosting:** frontend and API on separate domains, with the session layer in §4.3.
5. **Brand:** **clipNG** on the homepage, page titles, emails and metadata. Update `metadata` in `app/layout.tsx` in Stage 1.

**Still open:**

1. **B1 or B2** (§4.3): change the backend to trust a shared-secret header (recommended), or host the frontend with a fixed outbound IP?
2. **The two production domains**, needed for `ALLOWED_ORIGINS`, `FRONTEND_URL`, `PAYSTACK_CALLBACK_URL` and `TRUSTED_HOSTS`.
3. **Logo:** none exists yet. Until there is one, use a wordmark: "clip" in Cream + "NG" in Coral, in Plus Jakarta Sans ExtraBold.

---

## 8. Build status (17 Dec 2026)

Stages 0 to 8 are built. The pages that exist:

- **Public:** `/`, `/explore`, `/campaigns/[id]`, `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/verify-email`.
- **Creator:** `/creator` (home), `/creator/campaigns`, `/creator/submit`, `/creator/submissions` and `/creator/submissions/[id]`, `/creator/social` and `/creator/social/callback/[platform]`, `/creator/earnings`, `/creator/analytics`.
- **Advertiser:** `/advertiser` (home), `/advertiser/campaigns`, `/advertiser/campaigns/new` (4-step wizard), `/advertiser/campaigns/[id]` with tabs (overview and funding, creators, submissions, analytics, edit), `/advertiser/analytics`.
- **Wallet:** `/wallet`, `/wallet/top-up`, `/wallet/verify`, `/wallet/bank-account`, `/wallet/withdraw`, `/wallet/withdrawals/[id]`.
- **Admin:** `/admin`, `/admin/campaigns`, `/admin/submissions`, `/admin/withdrawals`, `/admin/users` and `/admin/users/[id]`, `/admin/finance` (transactions, reports, webhooks, platform settings), `/admin/audit-logs`.
- **Shared:** `/notifications`, `/settings` (profile, business, security and sessions).

Checks: `npm run typecheck`, `npm run lint` and `npm run build` pass. `npm run test:e2e` (Playwright, desktop and mobile) passes against the local backend. The backend needs to be running for it.

**What the backend should look at:**

1. Seed accounts use `@seed.local` emails, which login validation rejects (`.local` is a special-use domain), so they can't sign in. Use a real-looking domain in `scripts/seed_data.py`.
2. Campaign applications return only `creator_id`. Brands approve creators without seeing a name, handle or follower count. Add a short creator summary to `GET /advertisers/campaigns/{id}/applications`.
3. There's no public read of withdrawal fee and limits, so the withdraw screen can't show the fee before the request. A small `GET /withdrawals/quote?amount=` (or public settings) would fix it.
4. Consider a separate, higher limit for `/auth/refresh` (keyed by token family) so it doesn't share login's 10/min/IP budget.
5. Set `SOCIAL_OAUTH_REDIRECT_URL=https://<frontend>/creator/social/callback` (the platform is appended).
