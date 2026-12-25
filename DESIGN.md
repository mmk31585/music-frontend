# MUSE Frontend — `DESIGN.md` (`Direction A: Tehran After Dark`)

> Authoritative design guide for `music-frontend` (`frontend/src/`).  
> Detailed specs live in the parent repo at `docs/design/{01-design-direction,02-design-system,tokens,components,03-information-architecture,04-core-user-flows,05-screen-specifications,06-design-review-and-handoff}.md`.

## 1. Visual Identity
- **Direction:** **Tehran After Dark** — calm nocturnal obsidian surfaces paired with **Firoozeh Turquoise (`#2DD4BF`)** and sparse **Warm Saffron Amber (`#F59E0B`)** accents.
- **Not Spotify:** Never reintroduce `#10b981` emerald as the default brand accent. Keep chrome quiet so album artwork and Persian lyrics carry the emotion.

## 2. Core Tokens (Source of Truth: `src/assets/css/main.css`)
- **Surfaces:** `--surface-0: #07080b` (canvas) · `--surface-sidebar: #0a0b10` · `--surface-1: #0d0f14` · `--surface-2: #13151d` · `--surface-3: #191c26` · `--surface-4: #202430` · `--surface-popover: #171a24` · `--surface-dialog: #141720`.
- **Accents:** `--accent: #2dd4bf` · `--accent-hover: #5eead4` · `--accent-active: #14b8a6` · `--accent-text: #042f2e` · `--accent-warm: #f59e0b` · `--accent-warm-subtle: rgba(245,158,11,0.14)`.
- **Text (WCAG AA-oriented):** `--text-primary: rgba(255,255,255,0.94)` · `--text-secondary: rgba(255,255,255,0.72)` · `--text-tertiary: rgba(255,255,255,0.58)` · `--text-muted: rgba(255,255,255,0.50)`.
- **Focus:** `--focus-ring: 0 0 0 2px #07080b, 0 0 0 4px #2dd4bf`.
- **Radius:** `4px` (`xs`), `6px` (`sm`), `10px` (`md`), `14px` (`lg`, cards/artwork), `20px` (`xl`, dialogs/sheets), `9999px` (`full`, pills/play buttons).

## 3. Typography & RTL/LTR
- Self-host Persian fonts (`fonts.css`) — never rely on Google Fonts at runtime for critical UI text.
- **Never hardcode `dir="rtl"` on individual pages.** Drive `dir` from the active `vue-i18n` locale on the document root; use `dir="auto"` on mixed Persian/English track titles and search inputs.
- Use logical CSS properties (`ps-*`, `pe-*`, `ms-*`, `me-*`, `text-start`, `text-end`).
- Use `font-variant-numeric: tabular-nums` for durations, timestamps, track indices, and OTP inputs.
- Lyrics line-height: `1.85` for Persian script (`max-w-[34ch–40ch]`).

## 4. Navigation & Responsive Shell
- **Primary Nav (3 items only):** **Home (`/`)** · **Search (`/search`)** · **Library (`/library`)**. Keep experimental beta pages (social rooms, clubs, gamification, AI, videos, creator) out of primary nav.
- **Mobile (`< 640px`):** Docked `56px` Mini Player **directly above** 3-item Bottom Nav (`safe-area-inset-bottom`). Minimum touch target `44×44px`.
- **Desktop (`>= 1024px`):** Fixed `240px` Sidebar + `72px` full bottom player bar + max content width `1440px`.

## 5. Interaction, Motion & Accessibility Rules
- **Motion:** Only animate `transform`, `opacity`, `color`, `background-color`, `border-color`. **Never use `transition-all` / `transition: all`.** Always honor `prefers-reduced-motion: reduce`.
- **Focus:** Never leave bare `outline-none` / `outline: none` without a `:focus-visible` replacement using `--focus-ring`.
- **Errors & Auth:** Never force logout on standard HTTP `403` permission denials or transient `auth-guard` API errors.
- **Feedback:** Use optimistic toggles + Undo toasts for reversible actions (unlike, remove from playlist); reserve confirmation dialogs strictly for destructive deletes (Delete Playlist, Account Deletion).
- **States:** Every list/view must define Loading (geometry-matched skeleton), Empty (1 clear recovery CTA), Error (inline Retry), and Success states.
- **Localization:** Route all titles, `#route-announcer` text, toasts, and error messages through `vue-i18n`.
