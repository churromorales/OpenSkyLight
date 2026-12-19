# Family Home Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Replace the sparse default home layout with the approved week/chores/Daily Brief composition, add a manual Sleep control, and make the Premier League section useful when tapped.

**Architecture:** Reuse the configurable 12 × 6 home tile grid and existing tile types, migrating only unchanged built-in default layouts. Use the current kiosk sleep overlay through explicit IPC, and add a cached public scoreboard service beside the BBC RSS headlines.

**Tech Stack:** React, TypeScript, Electron IPC, Vitest, Playwright Electron E2E, Luxon.

**Spec:** `docs/superpowers/specs/2026-12-18-home-dashboard-redesign.md`

## Global Constraints

- Fit the approved layout at 1200 × 800 while preserving the cool paper palette, Nunito body text, and Fraunces headings.
- Keep saved custom home layouts and scheduled sleep settings intact.
- Do not add a database migration or require API credentials.
- Show a clear unavailable state when external sports data is missing.

## Review Focus

- A custom home layout must remain untouched when the app starts.
- The previous unchanged built-in home layouts must migrate to the new default.
- A manual wake during scheduled sleep must respect the existing five-minute wake override.
- An ESPN response with no live games must show fixtures, not zero-zero results as completed scores.
- A missing RSS or scoreboard response must not leave the modal or home tile loading forever.

### Task 1: Repair Daily Brief IPC and loading state

**Files:**
- Modify: `src/shared/ipc/contract.ts`
- Modify: `src/preload/index.ts`
- Create: `src/renderer/src/features/home/dailyBriefText.ts`
- Modify: `src/renderer/src/features/home/tiles.tsx`
- Test: `tests/unit/ipcContract.test.ts`
- Test: `tests/renderer/dailyBriefText.test.ts`

- [x] Add tests for required IPC prefixes and resolved-empty League state.
- [x] Confirm the tests fail before the fix.
- [x] Use the shared IPC allowlist in the preload; include `whiteboard:` and `dailyBrief:`.
- [x] Show “No update available right now.” after the request resolves without a League story.
- [x] Verify unit tests, typecheck, build, and the real daily-brief IPC headline.

**Result:** `dailyBrief:get` now returns the BBC Premier League headline through the preload bridge.

### Task 2: Recompose the default home tiles

**Files:**
- Modify: `src/shared/home.ts`
- Modify: `src/renderer/src/features/home/tiles.tsx`
- Modify: `src/renderer/src/features/home/HomeView.tsx`
- Modify: `src/renderer/src/features/home/tileRegistry.tsx`
- Modify: `src/renderer/src/styles/global.css`
- Test: `tests/unit/homeLayout.test.ts`
- Test: `scripts/e2e-home.mjs`

- [x] Add a failing default-layout test for the 8 × 6 week calendar, 4 × 2 chores, and 4 × 4 Daily Brief arrangement.
- [x] Make `WeekAgendaTile` show all seven days in the approved four-by-two mini-calendar.
- [x] Add each child's balance beside their name in the chores tile.
- [x] Restyle the Daily Brief with readable lines and a distinct tappable Premier League row.
- [x] Migrate only the unchanged five-tile built-in layouts; preserve custom layouts.
- [x] Increase typography within tile bounds and verify the 1200 × 800 home E2E.

### Task 3: Remove Month from visible navigation

**Files:**
- Modify: `src/renderer/src/features/shell/Header.tsx`
- Modify: `src/renderer/src/App.tsx`
- Test: `scripts/e2e-calendar-layout.mjs`

- [x] Add an E2E assertion that Month is absent while Day, Week, and Agenda remain.
- [x] Remove Month from the segmented selector and map a saved Month default to Week.
- [x] Verify Week remains reachable through touch swipes and the other calendar views still work.

### Task 4: Add manual Sleep control

**Files:**
- Modify: `src/shared/ipc/contract.ts`
- Modify: `src/main/kiosk/kiosk.ts`
- Modify: `src/main/ipc/router.ts`
- Modify: `src/renderer/src/features/shell/Sidebar.tsx`
- Modify: `src/renderer/src/features/kiosk/KioskOverlays.tsx`
- Test: `tests/unit/kioskIdle.test.ts`
- Test: `scripts/e2e-kiosk.mjs`

- [x] Add a failing service test that manual sleep stays active until wake and scheduled sleep still takes precedence.
- [x] Add `kiosk:sleepNow` and `kiosk:wake` IPC handlers and reuse the existing sleep overlay.
- [x] Add a Sleep item to the left navigation and verify tap-to-wake without changing schedule settings.

### Task 5: Open a Premier League scores and headlines dialog

**Files:**
- Create: `src/main/services/premierLeagueService.ts`
- Modify: `src/shared/types/index.ts`
- Modify: `src/shared/ipc/contract.ts`
- Modify: `src/main/index.ts`
- Modify: `src/main/ipc/router.ts`
- Create: `src/renderer/src/features/home/PremierLeagueDialog.tsx`
- Modify: `src/renderer/src/features/home/tiles.tsx`
- Modify: `src/renderer/src/features/home/HomeView.tsx`
- Test: `tests/unit/premierLeagueService.test.ts`
- Test: `scripts/e2e-daily-brief.mjs`

- [x] Add service tests for live, completed, and upcoming scoreboard events.
- [x] Fetch and normalize ESPN scoreboard events with a short cache and request timeout.
- [x] Fetch the five latest RSS headlines when the dialog opens.
- [x] Show current match-window scores when available, upcoming fixtures otherwise, and a clear unavailable state on errors.
- [x] Close the dialog by tapping its backdrop and verify the headline row opens it.

### Final verification

- [x] Run `npm test`.
- [x] Run `npm run typecheck` and `npm run build`.
- [x] Run `node scripts/e2e-home.mjs`, `node scripts/e2e-calendar-layout.mjs`, `node scripts/e2e-kiosk.mjs`, and `node scripts/e2e-daily-brief.mjs`.
- [x] Run `git diff --check`.

## Final scope updates

- Chores are a compact summary with no individual task rows; the default display gives Daily Brief 74% of the right column.
- Both BBC Newsround and Premier League headline rows open a modal; headlines open a touch-scrollable article with Back navigation.
- Article requests allow only HTTPS BBC Sport/Newsround URLs, reject redirects, and return plain text.
- Decode decimal, hexadecimal, and double-encoded article entities.
- Remove the dark left stripe on home and Week/Day events.

## Verification

- Typecheck and production/companion builds passed.
- Full unit suite: 253 tests passed.
- Affected Electron suites: home, home-dashboard, calendar-layout, kiosk, daily-brief — 5/5 passed.
- Dashboard E2E checks both headline modals, in-modal article navigation, touch article scrolling, backdrop dismissal, and manual sleep/wake.
- Visual review: 1200×800 dashboard, Premier League dialog, and scrolled Newsround article screenshots in `shots/`.
- No database schema changes; default-layout compatibility is covered by unit tests.
