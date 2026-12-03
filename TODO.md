# Frontend TODO — Muse SPA

> **Source of truth:** `docs/STATUS.md`, `AGENT.md`, `docs/agent/WEB_INTERFACE_GUIDELINES_PLAN.md`, `PERFORMANCE.md` (in AGENTS.md)
> **Last sync:** 2026-11-30
> **Commands:** All from `frontend/` — `npm run check` (lint+type-check+test:unit+build)

---

## ✅ COMPLETED (2026-11-30)
- Scaffolded Vite + Vue 3 + TS + Router + Pinia + Vitest + Playwright + ESLint/Prettier
- `npm run check` green (lint+typecheck+tests+build) - *with current mocked setup*
- MSW mock server + handlers scaffolded (`src/mocks/`)
- Auth flow modules exist (`useAuth` composable, `user-auth` store, route guards)
- Storage isolated for tests (`safe-local-storage.ts`)
- Design tokens CSS variables in `src/assets/css/main.css`
- i18n fa/en with RTL switch and key-parity test
- App shell with persistent PlayerBar in `App.vue`
- **Convert Swagger 2.0 → OpenAPI 3 + Generate Types** (Item 1) ✅
  - Upgraded backend swaggo to v2 (OpenAPI 3.1)
  - Generated new spec from backend annotations
  - Copied to `frontend/contracts/openapi.json`
  - Ran `npm run api:types` → generated `src/api/schema.d.ts`
  - Added `src/api/schema.d.ts` to ESLint ignore
  - All frontend checks pass: `npm run check` ✅
- **Implement MSW Handlers** (Item 2) ✅
  - Complete auth endpoints: login, register, refresh, logout, me, forgot-password
  - Catalog: tracks (list, detail, lyrics, similar), albums (list, detail, tracks), artists (list, detail, top-tracks, albums, related, follow), genres (list, detail, tracks)
  - Library: liked tracks/albums, followed artists, play history (list, recent, record)
  - Playlists: CRUD, tracks management (add, remove, reorder), public/me listings
  - Player: playback info, stream (redirect mode), cover
  - Public media: audio/cover streaming
  - Search: unified search across tracks/albums/artists/playlists
  - Recommendations: for-you, popular, recent, best, mood
  - Uploads: preflight, complete, discard, slots, drafts
  - Social: clubs, activity feed
  - Notifications: list, mark read
  - User settings: profile get/update
  - All handlers use realistic mock data with pagination, filtering, auth checks
  - `npm run check` ✅ (lint 0 errors, typecheck, 70 tests pass, build)

---

## 📋 IMPLEMENTATION PLAN

### Phase F1: Auth & API Client (Week 1) — **CURRENT**
1. **Convert Swagger 2.0 → OpenAPI 3 + Generate Types** (Item 1)
   - Convert `contracts/openapi.json` to OpenAPI 3.x
   - Run `npm run api:types` → generates `src/api/schema.d.ts`
   - Fix all TypeScript errors from generated types

2. **Implement MSW Handlers** (Item 2)
   - All auth endpoints + track/playlist/album/artist/genre
   - Library favorites endpoints

3. **Wire Login/Register UI** (Item 3)
   - Invite code field, token persistence, 401 interceptor
   - Error messages per backend error code (i18n)

### Phase F2: Upload Pipeline (Week 2)
4. **Upload Pipeline** (Item 4) - `useUpload.ts` + `PageUpload.vue`
   - 9-step pipeline with unit tests

### Phase F3: Library & Player (Week 3)
5. **Library + Player** (Item 5)
   - `PageLibrary.vue`: search, sort, infinite scroll, favorites
   - Player: single HTMLAudioElement, queue, Media Session, keyboard

### Phase F4: Now Playing & Lyrics (Week 4)
6. **Now Playing + Lyrics** (Item 6)
   - `PageNowPlaying.vue`, `LyricsView.vue` with synced rendering

### Phase F5: Playlists (Week 5)
7. **Playlists CRUD** (Item 7)

### Phase F6: Polish (Week 6)
8. **Dynamic cover colors** (Item 8)
9. **PWA + Service Worker** (Item 9)
10. **Skeletons + Empty states + Error boundary** (Item 10)

### Phase F7: E2E & A11y (Week 7)
11. **Playwright E2E + Axe** (Item 11)

### Ongoing: WIG Compliance & Architecture
12-20. See detailed items below

---

## 🔴 CRITICAL (Blocking CI / Phase F1)

### 1. Convert Swagger 2.0 → OpenAPI 3 + Generate Types ✅ DONE (2026-11-30)
- Upgraded backend `swaggo/swag` to v2 (OpenAPI 3.1)
- Fixed swagger annotations in player/dto.go and video/handler.go
- Generated spec from backend: `swag init -g cmd/api/main.go --v3.1`
- Copied to `frontend/contracts/openapi.json`
- Ran `npm run api:types` → generated `src/api/schema.d.ts`
- Added `src/api/schema.d.ts` to ESLint ignore
- All frontend checks pass: `npm run check` ✅

### 2. Implement MSW Handlers for All Auth/Track/Playlist Endpoints ✅ DONE (2026-11-30)
- Created comprehensive handlers in `src/mocks/handlers.ts` covering:
  - Auth: login, register, refresh, logout, me, forgot-password
  - Catalog: tracks (list, detail, lyrics, similar), albums (list, detail, tracks), artists (list, detail, top-tracks, albums, related, follow), genres (list, detail, tracks)
  - Library: liked tracks/albums, followed artists, play history (list, recent, record)
  - Playlists: CRUD, tracks management (add, remove, reorder), public/me listings
  - Player: playback info, stream (redirect mode), cover
  - Public media: audio/cover streaming
  - Search: unified search across tracks/albums/artists/playlists
  - Recommendations: for-you, popular, recent, best, mood
  - Uploads: preflight, complete, discard, slots, drafts
  - Social: clubs, activity feed
  - Notifications: list, mark read
  - User settings: profile get/update
- All handlers use realistic mock data with pagination, filtering, auth checks
- `npm run check` ✅ (lint 0 errors, typecheck, 70 tests pass, build)

### 3. Wire Login/Register UI with Invite Code + Token Store + 401 Handling ✅ DONE (2026-12-01)
- **Files updated:**
  - `src/components/auth/RegisterForm.vue` — Added invite code field with Ticket icon, validation, i18n
  - `src/composables/auth/useRegisterForm.ts` — Added inviteCode to form, validation, error handling
  - `src/services/api/auth/types.ts` — Added inviteCode to RegisterPayloadSchema
  - `src/locales/en.json`, `fa.json` — Added invite code translations (en/fa)
- **Already working (pre-existing):**
  - Token persistence in `user-auth` store via `safeLocalStorage` + js-cookie
  - 401 interceptor with automatic token refresh in `request-factory.ts`
  - Login form with validation, error display, remember me
  - Auth route guards (`auth-guard`, `login-guard`, `maintenance-guard`)
- **Test:** `npm run check` ✅ (lint 0 errors, typecheck, 70 tests pass, build)
  - Axios interceptor: 401 → clear tokens → redirect to `/login`
  - Error messages per backend error code (i18n keys)
- **Test:** Login → token stored → API calls authenticated; expired token → auto-refresh → retry; 401 on bad creds → toast

---

## 🟠 HIGH Priority (Phase F2-F4)

### 4. Upload Pipeline (Phase F2)
- **Composable:** `src/composables/useUpload.ts`
- **Steps (from AGENTS.md):**
  1. Reject early: non-audio MIME/ext, > backend limit (from `/me` usage)
  2. Read tags: `music-metadata.parseBlob(file)` → metadata
  3. Derive from filename: `Artist - Title.mp3` fallback
  4. Normalize cover: byte sniff → decode → 720x720 JPEG q0.88 (<300KB)
  5. SHA-256: `crypto.subtle.digest`
  6. Preflight: `POST /uploads/preflight` → handle 409/413/415/429
  7. Upload to Blob: audio + cover, `onUploadProgress`, explicit contentType
  8. Create track: `POST /tracks` → add to library store
  9. Discard on failure: `POST /uploads/discard`
- **UI:** `PageUpload.vue` — drag-drop, queue, progress, usage meter
- **Concurrency:** Max 2 files; states: queued → reading → uploading% → done/error (retry)
- **Test:** Unit tests for each step (mocked API); e2e with `tests/fixtures/tiny.mp3`

### 5. Library + Player (Phase F3)
- **Library (`PageLibrary.vue`):**
  - Search box, sort, infinite scroll (cursor pagination)
  - Favorites toggle (optimistic UI)
  - Delete with confirmation dialog
  - Grid/list view toggle
- **Player (`src/services/player/`):**
  - Single `HTMLAudioElement` in `audio-engine.ts` (critical rule)
  - Queue manager: next/prev, shuffle (no immediate repeat), repeat modes
  - Media Session API: metadata, action handlers
  - Persist: volume, shuffle, repeat, last track, position (localStorage try/catch)
  - Keyboard: Space=play/pause, arrows=seek 5s, N/P=next/prev, M=mute
  - Error handling: `audio.play()` rejection → Snackbar (autoplay, expired URL)
- **PlayerBar:** Persistent in `App.vue` (never stops on navigation)
- **Test:** Track plays from Blob URL on desktop + mobile

### 6. Now Playing + Lyrics (Phase F4)
- **NowPlayingView (`PageNowPlaying.vue`):** Full-screen player, queue, lyrics
- **LyricsView (`src/components/music/LyricsView.vue`):**
  - Fetch `GET /tracks/{id}/lyrics` → fallback embedded
  - Source label: embedded / LRCLIB / manual
  - "Find again" dialog: `POST /lyrics/refresh` with title/artist
  - Timing nudge: ±0.5s (persisted per track)
  - Click line → seek
- **Synced rendering:**
  - Scroll via `transform: translate3d` + CSS transition (not `scrollTo`)
  - Only update lines within ±6 of active
  - Karaoke fill: gradient on inline span (`background-clip: text`, `box-decoration-break: slice`)
  - `dir="auto"` on lines; RTL aligns end with transform-origin right
  - Manual scroll pauses auto-follow ~3s
- **Plain lyrics:** Normal scrollable text block
- **Test:** Unit tests for `parseLrc`, `findActive`; component test for LyricsView

---

## 🟡 MEDIUM Priority (Phase F5-F7)

### 7. Playlists CRUD (Phase F5)
- **Pages:** `PagePlaylists.vue`, `PagePlaylistDetail.vue`
- **Features:**
  - Create, rename, delete playlists
  - Add/remove tracks from track context menu
  - Reorder: drag-drop OR move up/down buttons
  - Play playlist (adds to queue)
  - Collaborative editing (WebSocket sync via `useCollaborativePlaylist`)
- **Test:** CRUD + reorder + collaborative sync

### 8. Dynamic Cover Colors (Phase F6)
- **Composable:** `useAlbumColors.ts`
- **Flow:** Dominant color from normalized cover → sets `--c-*` CSS variables at runtime
- **Transition:** Smooth color transition on track change
- **Visualizer:** Behind feature flag; enable only if CORS confirmed on audio

### 9. PWA + Service Worker (Phase F6)
- **Manifest:** `public/manifest.webmanifest` — name, icons, theme_color
- **SW:** Cache app shell only (never audio); `workbox` config in `vite.config.ts`
- **Features:** Install prompt (`PwaInstallPrompt.vue`), update toast (`PwaUpdateToast.vue`)

### 10. Skeletons + Empty States + Error Boundary (Phase F6)
- **Skeletons:** `HomeSkeleton.vue`, `SkeletonLoader.vue` for all list views
- **Empty states:** `AppEmptyState.vue` — no library, no playlists, no search results
- **Error boundary:** `ErrorBoundary.vue` wraps routes; shows friendly error + retry

### 11. Playwright E2E + Axe (Phase F7)
- **Config:** `playwright.config.ts` — baseURL from `E2E_BASE_URL`
- **Test suite:**
  1. Login with `E2E_EMAIL`/`E2E_PASSWORD`
  2. Upload `tests/fixtures/tiny.mp3`
  3. Find in library
  4. Play track
  5. See lyrics area
  6. Logout
- **Axe checks:** Run on login, library, now-playing pages
- **CI:** `npm run test:e2e` in GitHub Actions

---

## 🟢 LOW Priority / Polish

### 12. Web Interface Guidelines (WIG) — `docs/agent/WEB_INTERFACE_GUIDELINES_PLAN.md`

| Epic | Status | Components |
|------|--------|------------|
| WIG-01: Eliminate `transition: all` | ✅ Done (~20 components) | — |
| WIG-02: `prefers-reduced-motion` | ✅ Done (~8 components) | — |
| WIG-03: Explicit `width`/`height` on images | ⏳ Pending | `CoverImage.vue`, `AppImage.vue` |
| WIG-04: Skip-to-main-content link | ⏳ Pending | `LayoutAuth.vue` |
| WIG-05: Error messages with remediation | ⏳ Pending | `LoginForm.vue`, `RegisterForm.vue` |
| WIG-06: Placeholder typography `...` → `…` | ⏳ Pending | `AppLoader.vue`, `MusicTopbar.vue` |
| WIG-07: `outline: none` without focus replacement | ⏳ Pending | `ContextMenu.vue` |

### 13. RTL/LTR Consistency
- **Issue:** Some components use hardcoded `left`/`right` instead of logical properties
- **Fix:** Audit all components; replace with `margin-inline-start`, `padding-block`, `inset-inline-end`, `text-align: start`
- **Icons:** Prev/next, chevrons flip in RTL; play/pause do not
- **Test:** Switch to `fa` locale; visual regression check

### 14. Accessibility Gaps
- **Missing:** `aria-label` on icon buttons, `role="slider"` + `aria-valuetext` on progress
- **Focus:** Visible focus rings on all interactive elements
- **Keyboard:** All flows reachable by keyboard
- **Test:** `npm run test:e2e` with axe

### 15. Performance Budgets
- **Initial JS:** < 200 KB gzip (excluding fonts)
- **Lazy-load:** Views, upload code (`music-metadata`), lyrics view
- **Lists:** Windowed/virtualized or paginated (max ~200 DOM rows)
- **Animations:** Only `transform` + `opacity`; no `backdrop-filter`, large blur, animated box-shadows
- **RAF loop:** Max 1 (lyric fill + progress); stops when paused
- **Honor:** `prefers-reduced-motion`

### 16. Missing Favicon
- **Files:** `public/favicon.ico`, `vite.config.ts` manifest config
- **Fix:** Add Muse logo as favicon + apple-touch-icon

### 17. Wrong App Title ("Achive" not "Muse")
- **Files:** `index.html`, `App.vue`, SEO meta tags
- **Fix:** Replace all occurrences with "Muse"

---

## 🏗️ Architecture (Long-term)

### 18. Frontend Organized by Type → Feature Modules
- **Current:** Files split across `components/`, `composables/`, `pages/`, `services/`, `stores/`
- **Target:** Feature-based structure (per AGENTS.md domain organization)
- **Migration:** Incremental; one domain at a time (auth → library → player → social → admin)

### 19. Schema Versioning for Frontend-Backend Contracts
- **Risk:** Frontend Zod schemas drift from backend responses
- **Action:** CI job: `npm run api:pull` → `npm run type-check` → fail on drift

### 20. Single HTMLAudioElement Enforcement
- **Rule:** Only ONE `HTMLAudioElement` in `audio-engine.ts`
- **Guard:** ESLint rule or runtime check in dev — warn on second instantiation

---

## 🧪 Testing Debt

| Area | What's Missing | Target |
|------|----------------|--------|
| Unit: `parseLrc`, `findActive` | Required | 100% |
| Unit: queue logic | Required | 100% |
| Unit: filename→tags guess | Required | 100% |
| Unit: cover type sniffing | Required | 100% |
| Unit: i18n key parity | Required | 100% |
| Unit: upload pipeline | Required (mocked API) | 100% |
| Component: `PlayerBar` | Play/pause, disabled when no track | 100% |
| Component: `UploadQueue` | All states | 100% |
| E2E: Login → upload → play → lyrics → logout | Required | Critical path |
| Axe: login, library, now-playing | Required | 0 violations |

**Commands:**
```bash
npm run check              # lint + type-check + test:unit + build
npm run test:unit          # Vitest
npm run test:e2e           # Playwright
npm run lint               # ESLint
npm run type-check         # vue-tsc --noEmit
```

---

## 📋 Current Phase Status (from `docs/STATUS.md`)

### Phase F0 — Scaffold and Deploy ✅ COMPLETE
- [x] Vite + Vue 3 + TS + Router + Pinia + Vitest + Playwright + ESLint/Prettier
- [x] `npm run check` green, GitHub Action runs it
- [x] `tokens.css`, `base.css`, `rtl.css`, self-hosted fonts, `ui/` primitives
- [x] i18n fa/en with RTL switch and key-parity test
- [x] App shell: header, routes as empty screens, PlayerBar skeleton
- [x] Deployed preview URL loads, deep links work, `dir="rtl"` in fa

### Phase F1 — Auth and API Client 🔴 IN PROGRESS
- [x] `contracts/openapi.json` pinned from backend
- [ ] `api:types` works, typed client (needs OpenAPI 3 conversion)
- [ ] Login/register (with invite code), token store, route guards, 401 handling, logout
- [ ] Errors from API shown with translated messages per error code

### Phase F2 — Upload ⏳ PENDING
- [ ] Pipeline with unit tests, UploadView with queue and usage meter
- [ ] Verified against real deployed API with `tests/fixtures/tiny.mp3`

### Phase F3 — Library and Player ⏳ PENDING
- [ ] Library list with search, sort, infinite scroll, favorites, delete
- [ ] Player engine, queue, PlayerBar, Media Session, resume, keyboard, error snackbars
- [ ] Track plays from Blob URL on desktop and phone

### Phase F4 — Now Playing and Lyrics ⏳ PENDING
- [ ] NowPlayingView, LyricsView (synced + plain), find-again, .lrc import, timing nudge

### Phase F5 — Playlists ⏳ PENDING
- [ ] CRUD, add/remove from track menu, reorder, play playlist

### Phase F6 — Polish Seams ⏳ PENDING
- [ ] Dominant color from cover sets `--c-*` at runtime (smooth transition)
- [ ] Visualizer behind flag (enabled only if CORS confirmed)
- [ ] Web app manifest + SW (app shell only)
- [ ] Skeletons, empty states, error boundary

### Phase F7 — E2E and Accessibility ⏳ PENDING
- [ ] Playwright suite + axe checks green in CI against preview deployment

---

## 🔧 Environment Setup (Human-Only)

1. **GitHub repo:** Create + push
2. **Vercel link:** `vercel link` → create project; set `VITE_API_BASE_URL` (Production + Preview)
3. **CORS:** Add frontend origin to API's `CORS_ALLOWED_ORIGINS`; redeploy API
4. **Test account:** Provide `E2E_EMAIL`, `E2E_PASSWORD`, invite code for e2e

---

## 📝 Notes

- **Contract sync:** Backend changes → `npm run api:pull` → fix types → note in `docs/STATUS.md`
- **Never:** Commit secrets/.env, hardcode colors/sizes outside `tokens.css`, hardcode API host, disable failing test, add dep without why in commit
- **Measure, don't assume:** Browser/platform behavior → check once → write to `docs/LEARNINGS.md`
- **One task at a time:** Small commits (<200 lines), Conventional Commits

---
[{
	"resource": "/mnt/windows/nvme0n1p6/projects/music/frontend/src/pages/app/PageSearch.vue",
	"owner": "typescript",
	"code": "2551",
	"severity": 8,
	"message": "Property 'audio_url' does not exist on type '{ durationSeconds: number; explicit: boolean; id: string; isPublic: boolean; playCount: number; title: string; albumId?: string | null | undefined; artistId?: string | null | undefined; artists?: { ...; }[] | undefined; ... 5 more ...; trackNumber?: number | ... 1 more ... | undefined; }'. Did you mean 'audioUrl'?",
	"source": "ts-plugin",
	"startLineNumber": 655,
	"startColumn": 22,
	"endLineNumber": 655,
	"endColumn": 31,
	"modelVersionId": 1,
	"origin": "extHost1"
},{
	"resource": "/mnt/windows/nvme0n1p6/projects/music/frontend/src/pages/app/PageSearch.vue",
	"owner": "typescript",
	"code": "2339",
	"severity": 8,
	"message": "Property 'streamUrl' does not exist on type '{ durationSeconds: number; explicit: boolean; id: string; isPublic: boolean; playCount: number; title: string; albumId?: string | null | undefined; artistId?: string | null | undefined; artists?: { ...; }[] | undefined; ... 5 more ...; trackNumber?: number | ... 1 more ... | undefined; }'.",
	"source": "ts-plugin",
	"startLineNumber": 659,
	"startColumn": 22,
	"endLineNumber": 659,
	"endColumn": 31,
	"modelVersionId": 1,
	"origin": "extHost1"
}]

*Generated from STATUS.md, AGENT.md, WEB_INTERFACE_GUIDELINES_PLAN.md, AGENTS.md — 2026-11-30*