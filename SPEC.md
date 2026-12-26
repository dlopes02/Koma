# Koma — Technical Specification & Roadmap

## 1. Product Overview

**Koma** is a full-stack web application for unified visual tracking of **movies**, **TV series**, and **anime** in a single library, featuring normalized backend media caching, responsive optimistic tracking with virtual scrolling, and shareable public profiles with SQL-aggregated statistics and dynamic OpenGraph cards.

## 2. Core Stack

- **Framework:** Next.js 16 (App Router, `cacheComponents: true`, `partialPrefetching: true`) + React 19 + TypeScript (`strict: true`)
- **Styling & Design System:** Tailwind CSS 4 (single dark semantic theme: **Velvet Cinema** `#080705` / `#40434E` / crimson `#912F40` / `#702632` / `#FFFFFA` / gold `#EAB34B`), `framer-motion` animations & primitives, custom `KomaLogo` SVG + wordmark, global `<AccountMenu />`, `Bricolage Grotesque` + `Geist` + `Geist Mono`
- **Showcase & Trending Media Cache:** Server-side `getShowcaseMedia()` (`'use cache'` + `cacheLife('days')`) and `getHeroShowcasePool()` (`'use cache'` + `cacheLife('hours')`, also backing `getSpotlightRecommendations()`) fetching official TMDB & AniList posters/backdrops with Zod validation, strict host allowlist (`image.tmdb.org` / `s4.anilist.co`), rotating 5-item Hero batches, rotating 6-item empty-state Spotlight `⌘K` recommendations, and automatic *Velvet Cinema* SVG/gradient fallback
- **Internationalization:** Instant client-side `PT | EN` typed dictionary system (`PreferencesProvider` + `useI18n`, hydration-safe via `useSyncExternalStore`)
- **Virtualization:** `@tanstack/react-virtual` (`useWindowVirtualizer`, synchronous `useIsomorphicLayoutEffect` initial measurement, adaptive `gallery` 2–6 columns & `compact` 1–4 columns from `360px` to `1920px`)
- **Database:** PostgreSQL (Neon or Supabase compatible, pooled connections)
- **ORM & Migrations:** Drizzle ORM + `drizzle-kit` + `postgres` (`postgres.js`)
- **Validation:** Zod v4
- **Authentication & Security:** Better Auth (email/password + optional Google OAuth with auto-generated unique `username` & trusted account linking, password reset via Resend `fetch`, password change, password/username account deletion), sliding-window rate limiter, optional Cloudflare Turnstile CAPTCHA, global HTTP security headers
- **Testing:** Vitest

## 3. Architectural Principles

1. **Backend-Only External API Aggregation (Adapter Pattern & Cached Showcase):**
   - The frontend never calls external media APIs directly.
   - Server routes query **TMDB (REST)** and **AniList (GraphQL)** in parallel through typed adapters that normalize responses into a single `UnifiedMediaItem` contract with cross-provider deduplication.
   - Official showcase artwork for the unified catalog preview, ranked highlights, and split-screen auth panel is resolved server-side via `getShowcaseMedia()` (`src/lib/showcase/showcase-media.ts`) using Next.js 16 `'use cache'` with `cacheLife('days')`. In parallel, `getHeroShowcasePool()` (`'use cache'` + `cacheLife('hours')`) aggregates trending movies, TV series, and anime from TMDB and AniList to power both the rotating 5-trend Hero Stage (rotating batches on reload, every 5 minutes, or on manual `↻` trigger) and the rotating 6-item empty-state Spotlight `⌘K` recommendations (`getSpotlightRecommendations()`), with strict URL allowlisting and graceful fallback to *Velvet Cinema* artwork.
2. **Normalized Database Cache (`media_items`):**
   - TMDB TV season breakdowns are not persisted: `getCachedTmdbTvSeasons()` (`src/lib/media/tv-seasons.service.ts`, `'use cache'` + `cacheLife('days')`) fetches them on demand, and the pure helpers in `src/lib/media/tv-seasons.ts` map the stored cumulative `progress` to a season/episode position and back.
   - `media_items` only persists titles that users actually add to their library, avoiding unbounded catalog ingestion while keeping user entries fast and relational.
   - Composite uniqueness on `(source, external_id, type)` prevents numeric ID collisions between TMDB movies and TV shows.
3. **Public Profiles & SQL-Aggregated Stats:**
   - Public routes at `/u/[username]` and `GET /api/users/[username]` resolve usernames case-insensitively via a functional `lower(username)` unique index (`users_username_lower_unique_idx`).
   - Strict column projection (`id`, `name`, `username`, `avatarUrl`, `bio`, `createdAt`) guarantees `email`, `emailVerified`, passwords, tokens, and session metadata are never exposed publicly.
   - Profile statistics (`totalEntries`, `totalEpisodesWatched`, `averageScore`, `ratedCount`, `scoreSum`, counts by status/type, and 1–10 score distribution) plus Top 4 Highlights (`score >= 8`, ordered by `score DESC, updated_at DESC, id DESC`) are queried directly in PostgreSQL in parallel and rendered on `/u/[username]`.
4. **Responsive UX (360px–1920px), Server-Side Filtering & Sequential Optimistic Mutations:**
   - `/library` loads initial entries, SQL status/format/score totals, and cached Spotlight recommendations (`getSpotlightRecommendations()`) in parallel on the server, pairs a desktop slim rail with a mobile bottom navigation bar and compact mobile summary/share strip, uses the unified global `<AccountMenu />` across `/`, `/library`, and `/u/[username]` (with `pointerdown` outside-click handling and quick access to Library, Public Profile, Copy Link, Account Settings, and Sign Out), supports `⌘K`/`Ctrl+K` (Spotlight global search with rotating trending recommendations when empty) and `/` (local library filter) keyboard shortcuts, fetches filtered/sorted pages via `GET /api/entries` with `AbortController`, and updates SQL badges + live `averageScore` optimistically via `trackedStatusRef`, `trackedProgressRef`, and `trackedScoreRef` with rollback on error.
   - Optimistic UI updates serialize `PATCH` requests per `entryId` with a server-confirmed snapshot map (`confirmedEntriesRef`) so rapid `+1` episode clicks never race out of order and reliably roll back on error.
   - Widescreen window-virtualized media grids (`VirtualizedMediaGrid`) measure container width synchronously via `useIsomorphicLayoutEffect` + `ResizeObserver` to avoid initial column shifts, supporting `gallery` (2:3 vertical posters) and `compact` modes paired with deterministic cursor pagination.
   - Audited across `360px`–`1920px` in PT and EN: overflow-safe headers and poster overlays, touch-native modal close controls (`×` on mobile, `ESC` on desktop), and zero unintended horizontal scroll.
5. **Dark Theme & Bilingual Preferences (Zero FOUC, Hydration-Safe):**
   - Semantic CSS custom properties in `src/app/globals.css` power the single dark **Velvet Cinema** (`#080705`) theme with `framer-motion` transitions. The stored `pt` / `en` locale is applied before first paint via an inline `<head>` script and managed with its dictionaries in `PreferencesProvider`.

## 4. Directory Structure

```text
.
├── .env.example
├── drizzle.config.ts
├── SPEC.md
├── README.md
└── src/
    ├── app/                  # Next.js 16 App Router pages, layouts & API routes
    │   ├── api/              # Route handlers (/search, /auth/[...all], /entries, /entries/[id], /entries/export, /profile, /users/[username], /media/tv-seasons/[externalId], /health)
    │   ├── icon.tsx          # Dynamic 64x64 PNG Koma brand favicon (next/og)
    │   ├── apple-icon.tsx    # Dynamic 180x180 PNG Apple Touch Icon (next/og)
    │   ├── opengraph-image.tsx # Root landing page 1200x630 OpenGraph card (next/og)
    │   ├── error.tsx & not-found.tsx # Global Dark/Light + PT/EN error & 404 boundaries
    │   ├── robots.ts & sitemap.ts # Static SEO metadata for crawlers
    │   ├── forgot-password/ & reset-password/ # Split-screen password recovery flow
    │   ├── privacy/ & terms/ # Bilingual legal pages with TMDB/AniList attribution
    │   ├── library/          # Authenticated widescreen studio workspace (rail + mobile nav, Suspense + SSR entries & SQL counts)
    │   ├── login/ & register/ # Guest-guarded split-screen auth with optional Google OAuth, cached posters & Turnstile
    │   └── u/[username]/     # Panoramic shareable public profile, custom not-found & dynamic opengraph-image
    ├── components/
    │   ├── auth/             # AuthVisualPanel, GoogleAuthButton, PasswordInput, TurnstileWidget & split-screen forms
    │   ├── home/             # Widescreen Velvet Cinema LandingView (rotating 5-trend Hero Stage via getHeroShowcasePool, cached showcase) & Suspense-streamed session CTAs
    │   ├── legal/            # Bilingual LegalDocumentView for Privacy Policy and Terms of Use
    │   ├── library/          # MediaSearchBar (Spotlight ⌘K + rotating recommendations), EntryCard (gallery/compact), EntryDetailModal, ProfileSettingsModal & LibraryWorkspace; EntryDetailModal includes the season/episode breakdown for TMDB TV
    │   ├── profile/          # PublicProfileHeader, ProfileHighlightsStrip (Top 4), ProfileStatsPanel & PublicLibrarySection
    │   ├── providers/        # PreferencesProvider (Velvet Cinema Dark / Gallery White Light & PT/EN locale hooks)
    │   └── shared/           # AccountMenu, KomaLogo (SVG + wordmark), motion-primitives (framer-motion), VirtualizedMediaGrid (up to 6 cols) & LocaleControls
    ├── db/
    │   ├── index.ts          # Pooled postgres.js client (HMR-safe singleton) & Drizzle db
    │   ├── schema.ts         # PostgreSQL enums, tables, indexes, constraints & relations
    │   └── migrations/       # SQL migrations generated by drizzle-kit
    ├── lib/                  # Domain adapters, showcase cache, auth, security, email, i18n, services & Zod validation
    │   ├── adapters/         # TMDB (search + TV episode hydration) & AniList adapters
    │   ├── email/            # Transactional Resend email helper with dev console fallback
    │   ├── entries/          # Domain CRUD service, cursor pagination, export & anti-IDOR guards
    │   ├── i18n/             # Strictly typed PT & EN dictionaries + key-parity unit tests
    │   ├── media/            # TMDB TV season/episode mapping helpers (tv-seasons.ts) & cached service (tv-seasons.service.ts)
    │   ├── security/         # Sliding-window rate limiter & Cloudflare Turnstile verification
    │   ├── showcase/         # Cached getShowcaseMedia(), getHeroShowcasePool() & getSpotlightRecommendations() (TMDB + AniList, 'use cache')
    │   ├── users/            # Public profile service & PostgreSQL aggregation queries
    │   ├── auth.ts           # Better Auth server config (email/password + Google OAuth) & getSessionFromHeaders helper
    │   ├── auth-client.ts    # Better Auth React client with inferred username field
    │   └── validation/       # Zod v4 schemas (search, entries, profile & users)
    └── types/
        └── media.ts          # Shared contracts (UnifiedMediaItem, UserEntryDTO, PublicProfileResponse, ApiErrorResponse)
```

## 5. Data Model

### PostgreSQL Enums

- `media_source`: `'tmdb' | 'anilist'`
- `media_type`: `'movie' | 'tv' | 'anime'`
- `entry_status`: `'watching' | 'completed' | 'planned' | 'dropped'`

### Tables

1. **`users`**
   - Columns: `id` (UUID PK), `name`, `username`, `email`, `email_verified` (boolean, default `false`), `avatar_url`, `bio` (nullable text), `created_at` (timestamptz), `updated_at` (timestamptz).
   - Indexes:
     - `users_username_unique_idx` (`username`, unique)
     - `users_email_unique_idx` (`email`, unique)
     - `users_username_lower_unique_idx` (`lower(username)`, unique) — guarantees case-insensitive `/u/[username]` routing and registration uniqueness.
2. **`sessions`** (Better Auth)
   - Columns: `id` (UUID PK), `expires_at` (timestamptz), `token` (unique), `created_at` (timestamptz), `updated_at` (timestamptz), `ip_address`, `user_agent`, `user_id` (FK -> `users.id` ON DELETE CASCADE).
   - Indexes: `sessions_token_unique_idx` (`token`, unique), `sessions_user_id_idx` (`user_id`).
3. **`accounts`** (Better Auth)
   - Columns: `id` (UUID PK), `account_id`, `provider_id`, `user_id` (FK -> `users.id` ON DELETE CASCADE), `access_token`, `refresh_token`, `id_token`, `access_token_expires_at`, `refresh_token_expires_at`, `scope`, `password`, `created_at`, `updated_at`.
   - Indexes: `accounts_user_id_idx` (`user_id`).
4. **`verifications`** (Better Auth)
   - Columns: `id` (UUID PK), `identifier`, `value`, `expires_at` (timestamptz), `created_at` (timestamptz), `updated_at` (timestamptz).
   - Indexes: `verifications_identifier_idx` (`identifier`).
5. **`media_items`**
   - Columns: `id` (UUID PK), `external_id`, `source`, `type`, `title`, `poster_url`, `release_year` (smallint), `total_episodes` (integer), `updated_at` (timestamptz).
   - Indexes & Constraints:
     - `media_items_source_external_type_unique_idx` (`source`, `external_id`, `type`, unique)
     - `media_items_type_idx` (`type`)
     - `CHECK media_items_total_episodes_positive`: `total_episodes IS NULL OR total_episodes > 0`
6. **`user_entries`**
   - Columns: `id` (UUID PK), `user_id` (FK -> `users.id` ON DELETE CASCADE), `media_item_id` (FK -> `media_items.id` ON DELETE CASCADE), `status` (default `'planned'`), `progress` (integer, default `0`), `score` (smallint), `review` (text), `updated_at` (timestamptz).
   - Indexes & Constraints:
     - `user_entries_user_media_unique_idx` (`user_id`, `media_item_id`, unique)
     - `user_entries_user_status_idx` (`user_id`, `status`)
     - `user_entries_user_updated_at_idx` (`user_id`, `updated_at`)
     - `CHECK user_entries_progress_non_negative`: `progress >= 0`
     - `CHECK user_entries_score_range`: `score IS NULL OR (score >= 1 AND score <= 10)`

### Routes & Endpoints

- `GET /api/health` — Database connectivity probe (`SELECT 1`) returning `{ status: 'ok', database: 'connected', latencyMs, timestamp }` (`200`) or sanitized `503 degraded` with `Cache-Control: no-store`.
- `GET /api/search` — Parallel TMDB + AniList unified search with deduplication and `search` sliding-window rate limiting (`45/min` per IP).
- `GET|POST /api/auth/[...all]` — Better Auth handlers (sign-up, sign-in, optional Google OAuth `/sign-in/social` + `/callback/google` with automatic unique `username` generation and trusted account linking via `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, sign-out, session, `request-password-reset`, `reset-password`, `change-password`, `delete-user`) wrapped with `auth` rate limiting (`15/15m` per IP on sensitive actions including `/sign-in/social`) and optional Cloudflare Turnstile verification (`x-turnstile-token` on email/password actions only).
- `GET /api/media/tv-seasons/[externalId]` — TMDB TV season breakdown (`TvSeasonsResponse`): Zod-validated numeric `externalId` (`400 VALIDATION_ERROR`), per-IP rate limit using the `search` preset, `Cache-Control: public, s-maxage=86400, stale-while-revalidate=604800`, and graceful degradation to `200` with `totalEpisodes: null`, `seasons: []` and `no-store` when TMDB data is unavailable.
- `GET /api/media/details/[type]/[externalId]?lang=pt|en` — Public, read-only `MediaDetailsDTO` for `movie` / `tv` (TMDB) and `anime` (AniList), used by the landing page search: per-IP `search` rate limit, `400 VALIDATION_ERROR`, `404 NOT_FOUND` (unknown or adult-only title), `502 UPSTREAM_ERROR`, cached for a day. Missing `pt` synopses fall back to English.
- `GET /api/entries` — Authenticated library listing with status/type filters, sorting, and deterministic cursor pagination.
- `GET /api/entries/export` — Authenticated data portability export (`?format=json|csv`, `10/5m` rate limit) omitting PII (`email`, `userId`) and neutralizing CSV Formula Injection (`=`, `+`, `-`, `@`, `\t`, `\r`) with UTF-8 BOM.
- `POST /api/entries` — Authenticated entry creation (`60/min` `mutations` rate limit) with server-side TMDB TV `totalEpisodes` hydration, transactional `media_items` upsert, and `409 CONFLICT` duplicate protection.
- `PATCH /api/entries/[id]` — Authenticated anti-IDOR entry update (`60/min` `mutations` rate limit) with progress bounds enforcement and automatic `completed` transition.
- `DELETE /api/entries/[id]` — Authenticated anti-IDOR entry deletion (`60/min` `mutations` rate limit) preserving shared `media_items` cache (`204 No Content`).
- `PATCH /api/profile` — Authenticated user profile update (`name`, `avatarUrl`, `bio` up to 160 chars, `60/min` `mutations` rate limit) with `Cache-Control: no-store` and strict `{ id, name, username, avatarUrl, bio }` projection (never exposes `email`).
- `GET /api/users/[username]` — Public profile endpoint returning `PublicProfileResponse` (`profile` with `bio`, SQL `stats` with `scoreSum`, top 4 `highlights`, cursor-paginated `entries`) with `Cache-Control: public, s-maxage=30, stale-while-revalidate=60` and strict PII omission.
- `/forgot-password` & `/reset-password` — Editorial split-screen password recovery flow (generic enumeration-safe confirmation + `<Suspense>`-wrapped token reset).
- `/privacy` & `/terms` — Bilingual (`PT | EN`) Privacy Policy and Terms of Use pages including TMDB & AniList attributions.
- `/robots.txt` & `/sitemap.xml` (`src/app/robots.ts`, `src/app/sitemap.ts`) — Static crawler rules disallowing `/api/` and `/library`, plus cached static sitemap.
- `/icon` & `/opengraph-image` (`src/app/icon.tsx`, `src/app/opengraph-image.tsx`) — Dynamic `64x64` editorial favicon and `1200x630` root OpenGraph PNG generated via `next/og`.
- `/u/[username]` — Shareable read-only public profile page with bio, Top 4 Highlights strip (`score >= 8`), SQL KPIs, segmented format/status bars, 1–10 score histogram, abort-safe pagination, review modal, and virtualized grid.
- `/u/[username]/opengraph-image` — Dynamic `1200x630` PNG OpenGraph card generated via `next/og` (`ImageResponse`) with real user metrics and graceful brand fallback.

### Shared Contracts (`src/types/media.ts`)

- `MediaSource`, `MediaType`, `EntryStatus`
- `UnifiedMediaItem`: canonical normalized media payload returned by search adapters.
- `TvSeasonDTO` / `TvSeasonsResponse`: season number, name and episode count per season, returned by `GET /api/media/tv-seasons/[externalId]`.
- `UserEntryDTO`: serialized entry with nested `media` summary and ISO-8601 `updatedAt`.
- `PublicUserProfileDTO`: sanitized public user identity (`id`, `name`, `username`, `avatarUrl`, `bio`, `createdAt`).
- `UserProfileStatsDTO`: PostgreSQL-aggregated user metrics (`totalEntries`, `totalEpisodesWatched`, `averageScore`, `ratedCount`, `scoreSum`, `byStatus`, `byType`, `scoreDistribution`).
- `PublicProfileResponse`: composite payload returned by `GET /api/users/[username]` (`profile`, `stats`, `highlights`, `entries`).
- `ApiErrorResponse`: standardized structured error envelope with machine-readable `code` (`VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `TOO_MANY_REQUESTS`, `UPSTREAM_ERROR`, `INTERNAL_ERROR`), `message`, and optional field `details`.

## 6. Roadmap (Git Branches)

| Milestone | Branch | Scope | Status |
| --- | --- | --- | --- |
| **Milestone 1** | `feat/db-schema` | Next.js + Drizzle + PostgreSQL setup, core schema, shared contracts, initial SQL migration | Completed |
| **Milestone 2** | `feat/api-adapters` | TMDB & AniList adapters, parallel search with deduplication, `GET /api/search` | Completed |
| **Milestone 3** | `feat/entries-crud` | Better Auth integration, Zod-validated `/api/entries` CRUD, TMDB TV episode hydration, optimistic tracking | Completed |
| **Milestone 4** | `feat/public-profile` | Final UI/UX, virtual scrolling, `/u/[username]`, SQL stats & dynamic OG images | Completed |
| **Milestone 5 (v1.0)** | `feat/v1-redesign-polish` | Neo-Editorial widescreen redesign, Dark/Light themes, PT/EN i18n, server-side `/library` filtering, `PATCH /api/profile`, favicon & root OG | Completed |
| **Milestone 6 (v2.0)** | `feat/v2-production-launch` | Production rate limiting, optional Turnstile & Resend, password reset/change, account deletion, JSON/CSV export, bio & Top 4 Highlights, `Ctrl+K`, live average score, `/api/health`, `/privacy`, `/terms`, SEO & global error/404 | Completed |
| **Milestone 7 (v2.1)** | `main` (Velvet Cinema, Showcase & OAuth) | Velvet Cinema Dark/Light identity & `KomaLogo`, `icon.tsx` (64×64) + `apple-icon.tsx` (180×180), cached official TMDB/AniList showcase posters (`getShowcaseMedia()`), optional Google OAuth with auto-generated `username` & trusted account linking | Completed |
| **Milestone 8 (Audit)** | `fix/responsive-layout-audit` | Full responsive overflow & layout audit (`360px`–`1920px`), search dropdown overflow fixes, native clear icon cleanup | Completed |
| **Milestone 9 (Polish)** | `fix/final-ui-polish` | 360px header breathing room (PT/EN), poster overlay truncation guards, touch-native modal close controls (`×` / `ESC`), mobile `/library` summary & share strip, synchronous `VirtualizedMediaGrid` measurement, repository hygiene | Completed |
| **Milestone 10 (v2.2)** | `main` (Motion, Gallery White & Trending Pools) | `framer-motion` animations & Spotlight `⌘K` redesign, **Gallery White** (`#EEF1F6`/`#FFFFFF`) light theme overhaul, global `<AccountMenu />` with touch-safe `pointerdown`, rotating 5-trend Hero Stage (`getHeroShowcasePool()`), rotating Spotlight recommendations (`getSpotlightRecommendations()`), and final `360px` header/hero polish | Completed |
