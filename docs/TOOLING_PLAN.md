# Frontend Tooling Plan (OpenCode)

Scope: Playwright test agents, `agent-browser`, `web-design-guidelines` for `frontend/`.

## Installed / added

- **Playwright test agents (OpenCode loop)**: `npx playwright init-agents --loop=opencode`
  - `frontend/opencode.json`: MCP `playwright-test` (`npx playwright run-test-mcp-server`) + subagents `playwright-test-planner|generator|healer` with scoped tools/prompts.
  - Prompts: `frontend/.opencode/prompts/playwright-test-{planner,generator,healer}.md`
  - Seed/plan dirs: `frontend/seed.spec.ts`, `frontend/specs/README.md`
- **Skills** (`.agents/skills/`, repo root): `agent-browser`, `web-design-guidelines` (OpenCode-discoverable).
- **agent-browser CLI**: installed globally; Chrome installed (`~/.agent-browser/browsers/...`).
  - Core loop: `open` → `snapshot -i` → act on `@eN` refs → re-`snapshot -i`. Use `--session <id>` on every command.
- **web-design-guidelines skill**: fetches latest Vercel UI guidelines on review; target `frontend/src/**/*.vue`.

## OpenCode setup

- Run OpenCode from `frontend/` so `frontend/opencode.json` (Playwright MCP + agents) is active.
- Ensure deps: `npm install`.
- App under test: `npm run dev -- --host 0.0.0.0 --port 3000`.

## Workflows

### 1) Test planning → generation → healing (Playwright agents)

1. **Planner** (`playwright-test-planner`): explore app, produce plans in `specs/` via `planner_save_plan`.
2. **Generator** (`playwright-test-generator`): turn plan scenarios into Playwright specs.
3. **Healer** (`playwright-test-healer`): debug failing tests, patch specs.

### 2) UI/UX & accessibility audit (`web-design-guidelines`)

- Invoke skill and target files/patterns.
- Skill fetches latest guidelines and reports terse `file:line` findings.

### 3) Exploratory UI automation (`agent-browser`)

- Always use task session: `agent-browser session id --scope worktree --prefix <task>`.
- Core: `open` → `snapshot -i` → act on `@eN` → re-snapshot after changes.

### 4) Recent fixes (type errors blocking compilation & UI)

| File                                            | Fix                                                                                                                                        |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/components/FloatingNav.vue`                | Moved `handleClick`/`handleKeydown` to module scope so `onUnmounted` can remove listeners (2 TS errors fixed)                              |
| `src/components/common/Avatar.vue`              | Renamed prop `name` → `fullName` (conflicts with `window.name`/`TypeScript`), fixed `sizeClass` binding to `props.size`                    |
| `src/components/admin/TrackFormDialog.vue`      | Added `audio_url` to `ExistingTrack` type definition                                                                                       |
| `src/utils/persian.ts`                          | Fixed `toPersianDigits`/`formatTimePersian` type annotations (`as const`, `Number()` guard)                                                |
| `src/utils/helpers.ts`                          | Made `onImgError` parameter optional (`e?: Event`) for Vue `@error` binding                                                                |
| `src/pages/app/PageSearch.vue`                  | Fixed `playAllSearchResults` mapping to use `t.artists?.[0]?.name` / `t.coverUrl` / `t.durationSeconds` from SearchTrackSchema (camelCase) |
| `src/components/layouts/app/MobileNavPanel.vue` | Updated Avatar prop from `:name` to `:fullName`                                                                                            |
| `src/components/auth/LoginForm.vue`             | Fixed invalid `transition:` class token, removed mobile-unfriendly `autofocus`, switched focus styles to `:focus-visible`                  |
| `src/pages/app/PageHome.vue`                    | Marked decorative error icon `aria-hidden="true"`                                                                                          |
| `vitest.config.ts`                              | Excluded Playwright `seed.spec.ts`/`specs/**` from Vitest to prevent false suite failure                                                   |

## Quality gates

- `npm run type-check` — passes (0 errors)
- `npm run lint` — 250 `Unexpected any` warnings (pre-existing, pragmatic); 0 new errors introduced
- `make test` — backend Go tests pass; frontend unit tests run via `vitest`

## Recommended next steps

1. Run `playwright-test-planner` on key journeys (home, auth, search, library) and save plans under `specs/`.
2. Run `playwright-test-generator` from approved plans; organize specs by feature.
3. Run `web-design-guidelines` audit on `src/components/**/*.vue`, fix a11y/contrast/semantics.
4. Run `agent-browser` smoke checks on critical routes after each fix cycle.
5. Periodically re-run `npm run type-check` and `npm run lint` to catch regressions early.
