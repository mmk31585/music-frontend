# Muse Frontend — AGENTS.md

Scope: this directory is the Vue 3 SPA (git submodule). Backend API is in `backend/` (separate module `music`).

## Quick Facts
- Framework: Vue 3 (Composition API + `<script setup>`), TypeScript strict
- Build: Vite 7
- State: Pinia 3
- UI Components: PrimeVue 4 + Tailwind CSS v4
- Routing: Vue Router 4
- HTTP Client: Axios + custom request factory
- Validation: Zod 4
- i18n: vue-i18n (fa/en, RTL-first)
- Testing: Vitest (unit), Playwright (e2e), axe (a11y)
- Lint/Format: ESLint + Prettier + Stylelint
- Fonts: Vazirmatn (self-hosted), one Latin font via @fontsource
- Package Manager: npm

## Commands (run from `frontend/`)
```bash
npm run dev            # Vite dev server with HMR (port 5173)
npm run build          # Type-check + production build
npm run lint           # ESLint check
npm run type-check     # vue-tsc type check
npm run test:unit      # Vitest unit tests
npm run test:e2e       # Playwright e2e tests
npm run audit:ci       # Production-only npm audit
npm run api:types      # Regenerate schema.d.ts from contracts/openapi.json
npm run api:pull       # Download openapi.json from API + regenerate types
```

## Layout
```
src/
├── assets/             # CSS (main.css, fonts.css), fonts (Vazirmatn)
├── components/         # UI components by domain (see below)
├── composables/        # 50+ composables (useAuth, usePlayer, etc.)
│   └── social/         # Social-specific composables
├── layouts/            # LayoutMusicApp, LayoutAuth, LayoutAdmin, LayoutEmpty
├── pages/              # Page components organized by domain
├── plugins/            # Axios client, request factory
├── router/             # Vue Router config + domain route files + middleware
├── services/           # API modules, audio engine, WebSocket, storage
├── stores/             # Pinia stores (user-auth, player, permissions, etc.)
├── types/              # TypeScript type definitions
├── utils/              # PrimeVue preset, Persian utilities, formatters, helpers
├── locales/            # i18n (fa.json, en.json)
├── mocks/              # MSW handlers for testing
├── tests/              # Unit tests for composables, stores, router
├── App.vue             # Root component with PlayerBar
└── main.ts             # App entry point
tests/                  # Playwright e2e tests
docs/                   # STATUS.md, TOOLING_PLAN.md
contracts/              # Pinned openapi.json from backend
public/                 # Static assets
AGENT.md                # Frontend-specific agent notes
PERFORMANCE.md          # Performance guidelines
package.json
vite.config.ts
tsconfig.json
eslint.config.ts
vitest.config.ts
playwright.config.ts
Dockerfile
vercel.json
.env.example
```

---

## Component Organization (`src/components/`)

| Domain | Components | Purpose |
|--------|------------|---------|
| `admin/` | UploadMediaDialog, TrackFormDialog, IngestionReview*, ArtistFormDialog, AlbumFormDialog, AdminStatCard, AdminSectionHeader, AdminGenresCard, AdminEmptyState, AdminDeleteConfirm, AdminAudioPreview, AdminArtistsCard, AdminAlbumsCard, CatalogQuickActions | Admin CRUD, ingestion review, catalog management |
| `auth/` | RegisterForm, LoginForm, AuthHeroPanel | Authentication forms |
| `common/` | Button, Avatar, Dialog, Form, Loader, Skeleton, AppPageContainer, AppLogo, AppImage, AppFormDialog, AppEmptyState, CoverImage, CountUp, ContextMenu, GuestUpgradePrompt, GuestPlayGate, PageTransition, PwaUpdateToast, PwaInstallPrompt, ErrorBoundary, AvatarImage, AppAvatar, AppLoader, AppImage | Design system primitives |
| `music/` | Profile components (GenreDNA, UserHero, StatCard, ProfileTabs, NowPlayingCard, NowPlayingBadge, MusicIdentitySection), Home components (HomeTrackCard, HomeSocialCard, HomeSectionHeader, HomeQuickPlayCard), Player components, Social components (ReactionButton, NotificationItem) | Music-specific UI |
| `social/` | TrackPickerDialog, RoomQueueList, RoomNowPlayingHero, RaiseHandButton, MusicClubCard, LiveRoomStage, LiveRoomCard, ListeningPartyCard, HandRaiseQueue, DiscussionThread, DiscussionCard, CreateWizard, CreateDiscussionDialog, CreateClubDialog, ClubDiscussionThread | Social features (clubs, rooms, stage, parties) |
| `contribution/` | ContributionSubmitForm, ContributionLeaderboard, ContributionHistory | Community contributions |
| `gamification/` | GamificationXPBar, GamificationLeaderboard, GamificationChallenges, GamificationBadges | XP, badges, challenges |
| `tips/` | TipButton | Tipping |
| `video/` | VideoCard, VerticalVideoPlayer, NowPlayingStrip | Video playback |

---

## Composable Catalog (`src/composables/`)

### Core Composables
| Composable | Purpose |
|------------|---------|
| `useAuth` | Auth state, login/logout/register, token management |
| `usePlayer` | Playback state, queue, controls, media session |
| `useLibrary` | User library (tracks, albums, artists), favorites, search |
| `useUpload` | Upload pipeline, queue management, progress tracking |
| `useCatalogSearch` | Catalog search with debounce, filters, pagination |
| `useTheme` | Theme state, dark/light, color extraction from cover |
| `useRTL` | RTL/LTR direction, locale-aware layout |
| `usePermissions` | Role-based permission checks |
| `useFeatureFlags` | Runtime feature flag evaluation |
| `useAppToast` | Toast notifications (success, error, info) |
| `useDiscover` | Recommendations, mood explorer, AI discoveries |
| `useHomeFeed` | Home page sections data fetching |
| `useHomePage` | Home page state coordination |
| `useLibrary` | Library management |
| `useUpload` | Upload pipeline |
| `useUserProfile` | Profile data, stats, settings |
| `useTrackContextMenu` | Track right-click menu actions |
| `useShortcuts` | Keyboard shortcuts (Space, arrows, N/P/M) |
| `useScrollReveal` | Intersection observer animations |
| `useSwipe` / `useVerticalSwipe` | Touch gesture handling |
| `useLongPress` | Long press detection |
| `useLoading` | Loading state management |
| `useOnlineStatus` | Online/offline detection |
| `useNotificationCount` | Unread notification badge |
| `useMaintenance` | Maintenance mode state |
| `useGuestSession` | Guest mode handling |
| `useFeatureFlags` | Feature flag evaluation |
| `usePermissions` | Permission checks |
| `useReputation` | User reputation score |
| `usePwa` | PWA install/update prompts |
| `usePlayerPiPController` | Picture-in-Picture for player |
| `useDocumentPictureInPicture` | Document PiP API |
| `useRequest` | Request deduplication/cancellation |
| `useAIRecommendations` | AI recommendation helpers |
| `useAlbumColors` | Dominant color extraction |
| `useImageLoader` | Progressive image loading |
| `useCollaborativePlaylist` | Collaborative playlist editing |
| `useIngestionReviewContext` | Ingestion review state |
| `useContextMenu*` | Context menu state/position/keyboard |

### Social Composables (`src/composables/social/`)
| Composable | Purpose |
|------------|---------|
| `useStageSocket` | Stage WebSocket connection (live rooms) |
| `useRoomQueueSocket` | Room queue WebSocket (party rooms) |
| `useSocialShare` | Share to social platforms |

---

## Service Layer (`src/services/`)

### API Modules (`src/services/api/`)
Each module follows the pattern:
```
module/
├── index.ts        # Exports
├── routes.ts       # API endpoint definitions
├── types.ts        # TypeScript types (from schema.d.ts)
├── enums.ts        # Enums
└── *.ts            # Domain-specific (e.g., radio.ts, clubs.ts)
```

| Module | Endpoints | Description |
|--------|-----------|-------------|
| `auth` | `/auth/*` | Login, register, refresh, logout, invite validation |
| `catalog` | `/catalog/*` | Artists, albums, tracks, genres, search |
| `library` | `/library/*` | Favorites, play history, recently played |
| `playlist` | `/playlists/*` | CRUD, tracks, collaborators, reorder |
| `upload` | `/uploads/*` | Preflight, complete, discard, presigned URLs |
| `player` | `/player/*` | Stream, session, media session metadata |
| `social` | `/social/*` | Clubs, rooms, stage, discussions, follows, ratings |
| `recommendation` | `/recommendations/*` | Daily discoveries, radio, mood, AI playlist |
| `lyrics` | `/lyrics/*` | Fetch, search, timing nudge, sources |
| `subscription` | `/subscriptions/*` | Plans, checkout, webhooks, portal |
| `creator` | `/creator/*` | Dashboard stats, payouts, track performance |
| `gamification` | `/gamification/*` | XP, badges, challenges, leaderboards |
| `reputation` | `/reputation/*` | Score, tiers, events |
| `contribution` | `/contributions/*` | Submit, review, history, leaderboard |
| `moderation` | `/moderation/*` | Reports, actions, appeals |
| `notification` | `/notifications/*` | List, preferences, mark read |
| `permissions` | `/permissions/*` | Roles, permissions, feature flags |
| `reactions` | `/reactions/*` | Toggle, counts |
| `queue` | `/queue/*` | Queue management, modes |
| `history` | `/history/*` | Listening history, stats, export |
| `analytics` | `/analytics/*` | Events, metrics (admin) |
| `video` | `/videos/*` | Upload, stream, comments, live |
| `ai` | `/ai/*` | Embeddings, lyrics generation, mood tagging |
| `importcmd` | `/import/*` | Bulk import jobs |
| `media` | `/media/*` | Assets, presigned URLs |
| `covers` | `/covers/*` | Cover art upload, variants |
| `users` | `/users/*` | Profile, settings, avatar |
| `tips` | `/tips/*` | Tip transactions |
| `sse` | `/events/*` | Server-sent events |
| `feature-flags` | `/feature-flags/*` | Flag evaluation |

### Player Services (`src/services/player/`)
| File | Purpose |
|------|---------|
| `audio-engine.ts` | Single HTMLAudioElement owner, play/pause, seek, volume |
| `queue-manager.ts` | Queue logic: next/prev, shuffle (no immediate repeat), repeat modes |
| `preload-manager.ts` | Preload next track, abort on skip |
| `media-session.ts` | Media Session API: metadata, action handlers |
| `index.ts` | Unified exports |

**Critical Rules:**
- Only ONE `HTMLAudioElement` for entire app (owned by `audio-engine.ts`)
- Never create second audio element
- Handle `audio.play()` rejections (autoplay policy, expired URL) → show Snackbar
- Persist: volume, shuffle, repeat, last track, last position in localStorage (try/catch)
- Keyboard: Space=play/pause, arrows=seek 5s, N/P=next/prev, M=mute (ignore in inputs)

### WebSocket (`src/services/socket/`)
| File | Purpose |
|------|---------|
| `client.ts` | WS connection, reconnection, message routing |
| `index.ts` | Exports |

### Storage (`src/services/storage/`)
| File | Purpose |
|------|---------|
| `safe-local-storage.ts` | Try/catch wrapper for localStorage (Safari private mode) |
| `index.ts` | Exports |

---

## State Management (`src/stores/`)

| Store | State | Actions |
|-------|-------|---------|
| `user-auth` | user, accessToken, refreshToken, isAuthenticated | login, logout, refresh, updateProfile |
| `player` | currentTrack, queue, playbackState, volume, shuffle, repeat, history | play, pause, next, prev, seek, addToQueue, setMode |
| `permissions` | userRoles, permissions, featureFlags | hasPermission, hasRole, checkFlag |
| `feature-flags` | flags (record) | getFlag, isEnabled |
| `locale` | currentLocale (fa/en) | setLocale, toggle |
| `maintenance` | isMaintenance, message | checkMaintenance |
| `page-loader` | loadingRoutes (Set<string>) | startLoading, finishLoading |

---

## Routing (`src/router/`)

### Route Files
| File | Routes | Auth |
|------|--------|------|
| `routes/auth.ts` | `/login`, `/register`, `/forgot-password` | public |
| `routes/app.ts` | `/`, `/home`, `/library`, `/playlists/*`, `/upload`, `/search`, `/track/:id`, `/album/:id`, `/artist/:id`, `/profile/:id`, `/settings`, `/now-playing`, `/recommendations/*`, `/social/*`, `/gamification`, `/creator/*` | private |
| `routes/admin.ts` | `/admin/*` (dashboard, users, tracks, catalog, ingestion, analytics, moderation, permissions, subscriptions, media, cache) | admin |

### Middleware (`src/router/middleware/`)
| Guard | Purpose |
|-------|---------|
| `auth-guard.ts` | Redirect to `/login` if not authenticated |
| `login-guard.ts` | Redirect to `/` if already authenticated |
| `maintenance-guard.ts` | Show maintenance page if enabled |
| `internal/logout.ts` | Handle logout cleanup |
| `internal/index.ts` | Internal navigation helpers |

### Layouts
| Layout | Used By |
|--------|---------|
| `LayoutMusicApp` | Main app (persistent PlayerBar, sidebar) |
| `LayoutAuth` | Auth pages (centered, no PlayerBar) |
| `LayoutAdmin` | Admin pages (sidebar, topbar) |
| `LayoutEmpty` | Error pages, maintenance |

---

## Pages (`src/pages/`)

### App Pages (`src/pages/app/`)
| Page | Route | Description |
|------|-------|-------------|
| `PageHome` | `/` | Hero, trending, mood, AI discoveries, editorial, continue listening, community |
| `PageLibrary` | `/library` | Search, sort, infinite scroll, favorites, grid/list toggle |
| `PagePlaylists` | `/playlists` | List, create, filter |
| `PagePlaylistDetail` | `/playlists/:id` | Tracks, reorder, play, share, collaborate |
| `PageUpload` | `/upload` | Drag-drop, queue, progress, usage meter |
| `PageUploadReview` | `/upload/review` | Review pending uploads |
| `PageSearch` | `/search` | Unified search (tracks, artists, albums, playlists) |
| `PageTrack` | `/track/:id` | Track detail, lyrics, credits, similar |
| `PageAlbum` | `/album/:id` | Album detail, tracks, credits |
| `PageArtist` | `/artist/:id` | Artist detail, top tracks, albums, related |
| `PageUserProfile` | `/profile/:id` | Profile, tabs (tracks, playlists, stats, social) |
| `PageUserSettings` | `/settings` | Language, usage, notifications, account |
| `PageNowPlaying` | `/now-playing` | Full-screen player, queue, lyrics |
| `PageRecommendations` | `/recommendations` | Hub for all recommendation types |
| `PageRecommendationsForYou` | `/recommendations/for-you` | Personalized |
| `PageRecommendationsPopular` | `/recommendations/popular` | Trending |
| `PageRecommendationsRecent` | `/recommendations/recent` | New releases |
| `PageRecommendationsBest` | `/recommendations/best` | Top rated |
| `PageRecommendationsHub` | `/recommendations/hub` | All categories |
| `PageAIMoodExplorer` | `/ai/mood` | Valence/energy mood explorer |
| `PageAIPlaylistGenerator` | `/ai/playlist` | Natural language → playlist |
| `PageMusicVideos` | `/videos` | Video library |
| `PageMusicVideo` | `/videos/:id` | Video player, comments |
| `PageRoomLive` | `/rooms/:id` | Live room (stage, queue, chat) |
| `PageClubDetail` | `/clubs/:id` | Club detail, discussions, members |
| `PageClubsBrowse` | `/clubs` | Browse clubs |
| `PagePartyDetail` | `/parties/:id` | Party room (synced playback) |
| `PageSocial` | `/social` | Social hub (feed, follows, activity) |
| `PageNotifications` | `/notifications` | Notification center |
| `PageSubscriptions` | `/subscriptions` | Subscription management |
| `PageCreatorDashboard` | `/creator` | Analytics, payouts, track performance |
| `PageGamification` | `/gamification` | XP, badges, challenges, leaderboard |
| `PageContributions` | `/contributions` | Submit, review, history |
| `PageListeningStats` | `/stats` | Listening statistics |
| `PageRecentlyPlayed` | `/recently-played` | History with filters |

#### Home Sub-Pages (`src/pages/app/home/`)
| Component | Section |
|-----------|---------|
| `HomeHero` | Hero banner |
| `TrendingChart` | Trending tracks |
| `MoodDiscovery` | Mood-based recommendations |
| `AIDiscoveries` | AI-generated discoveries |
| `EditorialDiscover` | Editorial picks |
| `ContinueListening` | Resume playback |
| `CommunityActivity` | Social activity feed |
| `ArtistSpotlight` | Featured artist |
| `PersianHighlights` | Persian content highlights |
| `QuickActionsGrid` | Quick action shortcuts |
| `MiniWidgets` | Small widgets |
| `HomeSkeleton` | Loading skeleton |

#### Recommendation Sub-Pages (`src/pages/app/recommendations/`)
| Page | Route |
|------|-------|
| `PageRecommendationsHub` | `/recommendations` |
| `PageRecommendationsForYou` | `/recommendations/for-you` |
| `PageRecommendationsPopular` | `/recommendations/popular` |
| `PageRecommendationsRecent` | `/recommendations/recent` |
| `PageRecommendationsBest` | `/recommendations/best` |

### Admin Pages (`src/pages/admin/`)
| Page | Route | Description |
|------|-------|-------------|
| `PageAdminDashboard` | `/admin` | Overview stats, charts |
| `PageAdminUsers` | `/admin/users` | User management, roles, ban |
| `PageAdminTracks` | `/admin/tracks` | Track CRUD, moderation |
| `PageAdminTrackDetail` | `/admin/tracks/:id` | Track detail, edit |
| `PageAdminAlbums` | `/admin/albums` | Album CRUD |
| `PageAdminAlbumDetail` | `/admin/albums/:id` | Album detail, edit |
| `PageAdminArtists` | `/admin/artists` | Artist CRUD |
| `PageAdminArtistDetail` | `/admin/artists/:id` | Artist detail, edit |
| `PageAdminCatalog` | `/admin/catalog` | Catalog overview |
| `PageAdminIngestion` | `/admin/ingestion` | Ingestion jobs list |
| `PageAdminIngestionReview` | `/admin/ingestion/:id/review` | Multi-step review |
| `PageAdminImport` | `/admin/import` | Bulk import |
| `PageAdminImportArtist` | `/admin/import/artist` | Artist import |
| `PageAdminMedia` | `/admin/media` | Media assets |
| `PageAdminVideoUpload` | `/admin/videos/upload` | Video upload |
| `PageAdminVideos` | `/admin/videos` | Video management |
| `PageAdminSubscriptions` | `/admin/subscriptions` | Subscription plans, transactions |
| `PageAdminPermissions` | `/admin/permissions` | RBAC management |
| `PageAdminModeration` | `/admin/moderation` | Reports, actions |
| `PageAdminAnalytics` | `/admin/analytics` | Platform analytics |
| `PageAdminCache` | `/admin/cache` | Cache management |
| `PageAdminSettings` | `/admin/settings` | Platform settings |
| `PageAdminContributions` | `/admin/contributions` | Contribution moderation |
| `AdminGenresPage` | `/admin/genres` | Genre management |
| `AdminAlbumsPage` | `/admin/albums` | Album list (legacy) |
| `AdminArtistsPage` | `/admin/artists` | Artist list (legacy) |

### Auth Pages (`src/pages/auth/`)
| Page | Route |
|------|-------|
| `PageLogin` | `/login` |
| `PageRegister` | `/register` |
| `PageForgotPassword` | `/forgot-password` |

### Error Pages (`src/pages/errors/`)
| Page | Route |
|------|-------|
| `PageNotFound` | `/*` (404) |
| `PageMaintenance` | `/maintenance` |

### Onboarding (`src/pages/onboarding/`)
| Page | Route |
|------|-------|
| `PageGenreOnboarding` | `/onboarding/genres` |

---

## i18n & RTL

### Configuration
- Default locale: Persian (`fa`), English (`en`) supported
- RTL-first CSS using logical properties (`margin-inline-start`, `padding-block`, `inset-inline-end`, `text-align: start`)
- Vazirmatn font self-hosted (WOFF2: regular, light, bold)
- Locale persisted in localStorage
- `<html lang dir>` updated on language change

### Translation Files
- `src/locales/fa.json` — Persian (complete)
- `src/locales/en.json` — English (complete)
- Key parity enforced by unit test

### Persian Utilities (`src/utils/persian.ts`)
- Number formatting: `Intl.NumberFormat('fa-IR')`
- Date formatting: `Intl.DateTimeFormat('fa-IR')`
- Duration: `m:ss` with locale digits only in UI text
- Mixed text: `dir="auto"` + `unicode-bidi: plaintext` on track titles/artists
- Icons that imply direction (prev/next, chevrons) flip in RTL; play/pause do not
- Playback controls keep conventional order (prev, play, next) in both directions

---

## Design Tokens Contract

**No hardcoded colors, spacing, radii, font sizes, durations, or easings anywhere except `src/assets/css/main.css` (CSS variables).**

| Category | Variables |
|----------|-----------|
| Colors | `--c-primary`, `--c-on-primary`, `--c-primary-container`, `--c-on-primary-container`, `--c-secondary-container`, `--c-on-secondary-container`, `--c-tertiary`, `--c-surface`, `--c-surface-low`, `--c-surface-container`, `--c-surface-high`, `--c-surface-highest`, `--c-on-surface`, `--c-on-surface-variant`, `--c-outline`, `--c-outline-variant`, `--c-error`, `--c-on-error` |
| Space | `--s-1` (4px) through `--s-8` (64px) on 4px scale |
| Radius | `--r-xs 4px`, `--r-sm 8px`, `--r-md 12px`, `--r-lg 16px`, `--r-xl 28px`, `--r-full 999px` |
| Type | `--t-display`, `--t-headline`, `--t-title`, `--t-body`, `--t-label` |
| Motion | `--m-dur-short 150ms`, `--m-dur-med 300ms`, `--m-dur-long 500ms`, `--m-ease-std cubic-bezier(.2,0,0,1)`, `--m-ease-dec cubic-bezier(.05,.7,.1,1)`, `--m-ease-acc cubic-bezier(.3,0,.8,.15)`, `--m-ease-spring cubic-bezier(.34,1.45,.64,1)` |
| Elevation | Tonal surface colors, not shadows |
| z-index | `--z-base 0`, `--z-player 10`, `--z-sheet 20`, `--z-dialog 30`, `--z-snack 40` |

**Initial values:** Dark theme (primary `#d0bcff`, surface `#141218`, on-surface `#e6e0e9`, Material 3 dark roles). Runtime recoloring from album cover.

### Primitive Component Props (Stable APIs)
| Component | Props |
|-----------|-------|
| `BaseButton` | `variant: 'filled' \| 'tonal' \| 'outlined' \| 'text'` |
| `IconButton` | `icon`, `aria-label`, `variant` |
| `Chip` | `label`, `removable`, `icon`, `variant` |
| `Dialog` | `visible`, `header`, `modal`, `styleClass` |
| `Sheet` | `visible`, `position`, `header` |
| `TextField` | `v-model`, `label`, `type`, `error`, `hint` |
| `Snackbar` | `message`, `severity`, `action` |
| `Slider` | `v-model`, `min`, `max`, `step` |
| `Tabs` | `v-model`, `tabs[]` |
| `Skeleton` | `variant`, `width`, `height` |

Views never contain raw `<button>` styling — always use primitives.

---

## ADR Index (Frontend Decisions)

| ADR | Title | Status | Date |
|-----|-------|--------|------|
| F-001 | Vue 3 + Vite + Pinia + PrimeVue + Tailwind v4 | Accepted | 2025-01 |
| F-002 | Token-Only Styling (CSS Variables) | Accepted | 2025-01 |
| F-003 | RTL-First with Logical Properties | Accepted | 2025-01 |
| F-004 | Single HTMLAudioElement (audio-engine.ts) | Accepted | 2025-02 |
| F-005 | Persistent PlayerBar in App.vue | Accepted | 2025-02 |
| F-006 | Direct Upload to Vercel Blob (API gives token) | Accepted | 2025-03 |
| F-007 | OpenAPI Typescript Generation (openapi-typescript + openapi-fetch) | Accepted | 2025-03 |
| F-008 | vue-i18n with fa/en, Locale in localStorage | Accepted | 2025-03 |
| F-009 | PrimeVue Primitives with Stable Prop APIs | Accepted | 2025-04 |
| F-010 | Transform-Only Animations (no layout thrash) | Accepted | 2025-04 |
| F-011 | Lyrics Sync via Transform + Binary Search | Accepted | 2025-05 |
| F-012 | WebSocket for Real-Time (Social, Stage) | Accepted | 2025-06 |
| F-013 | Cover-Driven Dynamic Colors (dominant color extraction) | Accepted | 2025-07 |
| F-014 | PWA: App Shell Only, No Audio Caching | Accepted | 2025-08 |
| F-015 | MSW for Mocking in Tests | Accepted | 2025-08 |

---

## Performance Budgets (`PERFORMANCE.md`)

- Initial JS < 200 KB gzip (excluding fonts)
- Lazy-load: views, upload code (`music-metadata`), lyrics view
- Long lists: windowed/virtualized or paginated (max ~200 DOM rows)
- Animate only `transform` and `opacity`
- No `backdrop-filter`, no large blur, no animated box-shadows
- One `requestAnimationFrame` loop max (lyric fill + progress), stops when paused
- Honor `prefers-reduced-motion`
- Accessibility: keyboard reachable, visible focus rings, `aria-label` on icon buttons, `role="slider"` with `aria-valuetext` on progress
- Run axe in Playwright suite on login, library, now-playing

---

## Upload Pipeline (Frontend)

`src/composables/useUpload.ts` orchestrates:

1. **Reject early**: not audio MIME/extension, or > backend limit (from `/me` usage)
2. **Read tags**: `music-metadata.parseBlob(file)` → title, artist, album, albumArtist, genre, year, track/disc no, duration, bitrate, sample rate, embedded lyrics (plain/LRC), embedded picture
3. **Derive from filename**: if tags missing → `Artist - Title.mp3` (strip leading track numbers/underscores)
4. **Normalize cover**: sniff bytes (JPEG `FF D8`, PNG `89 50 4E 47`, GIF `47 49 46`, WebP `RIFF....WEBP`, BMP `42 4D`), decode with `createImageBitmap` (fallback `Image.decode()`), center-crop to square, resize 720x720, fill background (PNG transparency), encode JPEG q0.88 (<300 KB). On decode fail → upload without cover (gradient placeholder)
5. **SHA-256**: `crypto.subtle.digest` over file
6. **Preflight**: `POST /uploads/preflight` → stop on 409/413/415/429 with clear messages
7. **Upload to Blob**: audio then cover, `onUploadProgress`, explicit `contentType` from extension map (browsers give empty `file.type` for flac/opus), pathname `u/<userId>/audio/<uuid>.<ext>`
8. **Create track**: `POST /tracks` with all metadata → on success add to library store
9. **Discard on failure**: `POST /uploads/discard` if step 8 fails after upload

**Concurrency**: max 2 files at a time. States: queued → reading → uploading% → done/error (with retry button)

---

## Lyrics System

`src/services/lyrics/` (or composable):

- `parseLrc.ts`: Parse `[mm:ss.xx]`, `[mm:ss]`, `[mm:ss:xx]`, multiple timestamps/line, ignore `[ar:]` tags and `<mm:ss.xx>` word tags, sort by time, collapse consecutive empty lines. No timestamps → plain lines. Unit tests for all.
- `sync.ts`: `findActive(lines, time)` by binary search (last line with `t <= time`). Unit tested.
- `LyricsView.vue`: Fetch from `GET /tracks/{id}/lyrics`, fallback to embedded. Source label (embedded/LRCLIB/manual), "find again" dialog (`/lyrics/refresh`), timing nudge (±0.5s), click line to seek.
- **Synced rendering**: Scroll with `transform: translate3d` on track element + CSS transition (not `scrollTo({behavior:'smooth'})`), only touch lines within 6 of active, karaoke fill via gradient on inline span (`background-clip: text`, `box-decoration-break: slice`), `dir="auto"` on lines, RTL lines align end with transform origin right. Manual scroll pauses auto-follow ~3s.
- **Plain lyrics**: Normal scrollable text block.

---

## Testing Gates

- `npm run check` (lint + type-check + test:unit + build) must be green before commit
- Unit tests required for: `parseLrc`, `findActive`, queue logic, filename→tags guess, cover type sniffing, i18n key parity, upload pipeline (mocked API)
- Component tests: `PlayerBar` (play/pause, disabled when no track), `UploadQueue` states
- Playwright e2e: login, upload `tests/fixtures/tiny.mp3`, find in library, play, see lyrics, logout + axe checks

---

## Environment Variables

| Name | Notes |
|------|-------|
| `VITE_API_BASE_URL` | Base URL of music-api, no trailing slash. Dev default: `http://localhost:3000` |
| `E2E_BASE_URL`, `E2E_EMAIL`, `E2E_PASSWORD` | Only for Playwright, never committed |

---

## Contract Sync

When backend changes:
1. `npm run api:pull` — downloads `$VITE_API_BASE_URL/openapi.json` → `contracts/openapi.json`, runs `api:types`
2. Fix TypeScript errors
3. Note in `docs/STATUS.md`
4. Never edit `src/api/schema.d.ts` by hand

---

## Working Agreement (Every Session)

1. **Start**: Read this file, `docs/STATUS.md`, `docs/BLOCKERS.md`, last 20 lines of `docs/LEARNINGS.md`. Run `git status` + `npm run check`.
2. **One task at a time**: One bullet of one phase. Small commits (<200 lines), Conventional Commits.
3. **After every task**: Run `npm run check`. Commit only when green. Update `docs/STATUS.md` (phase, done, next 3 tasks, open questions).
4. **When something fails**: Fix first error only, rerun. After 3 failed attempts → write to `docs/BLOCKERS.md`, move to next task.
5. **Learn**: Non-trivial bug/surprise → append to `docs/LEARNINGS.md`: `date | symptom | cause | fix | rule for next time`.
6. **Decisions**: Stack/contract/token changes → `docs/decisions/NNN-title.md`.
7. **Feedback**: `docs/feedback/INBOX.md` collects `- [date] [source: user|test|agent] [area] text`. Read at session start; convert to STATUS.md tasks.
8. **Contract sync**: Backend changes → `npm run api:pull`, fix types, note in STATUS.md.
9. **Never**: Commit secrets/.env, hardcode colors/sizes outside tokens.css, hardcode API host, disable failing test, add dep without why in commit, start later phase before earlier acceptance list fully ticked.
10. **Measure, don't assume**: Browser/platform behavior (audio CORS, Range seeking, iOS autoplay, bundle size) → check once, write to `docs/LEARNINGS.md`.

---

## Human-Only Tasks

1. Create GitHub repo and push
2. `vercel link` → create project; set `VITE_API_BASE_URL` (Production + Preview) to API URL
3. Add frontend origin to API's `CORS_ALLOWED_ORIGINS` and redeploy API
4. Provide test account (`E2E_EMAIL`, `E2E_PASSWORD`) and invite code for e2e

---

## Key Files Quick Reference

| Concern | File |
|---------|------|
| App entry | `src/main.ts` |
| Root component | `src/App.vue` (PlayerBar) |
| Router config | `src/router/index.ts` |
| Route definitions | `src/router/routes/*.ts` |
| Middleware | `src/router/middleware/*.ts` |
| Pinia stores | `src/stores/*.ts` |
| API client | `src/plugins/axios.ts`, `src/plugins/request-factory.ts` |
| API modules | `src/services/api/*/index.ts` |
| Player engine | `src/services/player/audio-engine.ts` |
| Queue manager | `src/services/player/queue-manager.ts` |
| WebSocket | `src/services/socket/client.ts` |
| Design tokens | `src/assets/css/main.css` |
| i18n setup | `src/locales/index.ts` |
| OpenAPI contract | `contracts/openapi.json` |
| Generated types | `src/api/schema.d.ts` |
| Performance guide | `PERFORMANCE.md` |
| Agent notes | `AGENT.md` |

---

Last updated: 2026-11-30