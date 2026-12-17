# Daily Brief Implementation Plan

> **For agentic workers:** Use this plan task by task in the current session.

**Goal:** Replace meal planning on all visible surfaces with a child-friendly
Daily Brief while preserving saved meal data.

**Architecture:** Reuse the existing RSS parser/service with two fixed feed
presets behind a dedicated `dailyBrief:get` channel. Store a small curated
joke/word set in shared code and select one pair deterministically per local
date. Render the same four categories in the home tile and companion app;
remove the calendar meal strip.

**Tech Stack:** TypeScript, React, TanStack Query, existing RSS/IPC and
companion RPC pipelines.

**Spec:** `docs/superpowers/specs/2026-12-16-daily-brief.md`

## Global Constraints

- Replace meal-planning UI on the calendar, home screen, and phone companion.
- Keep existing meal tables and stored records intact.
- Show one child-focused headline, one safe joke, one profanity-free word and
  definition, and one Premier League headline.
- Do not run tests unless the user asks.

## Review Focus

- Old saved home layouts containing a `meals` tile still render and can be
  saved after conversion to `dailyBrief`.
- The untouched previous default layout becomes three four-column sections;
  customized layouts keep their arrangement.
- A failed RSS feed does not hide the joke, word, or other feed item.
- Daily joke and word remain stable across refreshes on one local date.
- Companion access to the brief does not expose general RSS feed selection.
- Existing meal records and database schema remain untouched.

### Task 1: Shared daily content and feed presets

**Files:**
- Create: `src/shared/dailyBrief.ts`
- Modify: `src/shared/rss.ts`

- [x] Add a curated set of kid-friendly jokes and profanity-free words with
  plain definitions.
- [x] Export deterministic `jokeForDate(date)` and `wordForDate(date)` helpers.
- [x] Add fixed Newsround and Premier League feed presets, excluded from the
  general News tile picker.
- [x] Implement the `dailyBrief:get` service over those fixed feeds; tests
  remain unrun by user instruction.

### Task 2: Replace meal home tile compatibly

**Files:**
- Modify: `src/shared/types/index.ts`
- Modify: `src/shared/home.ts`
- Modify: `src/shared/ipc/schemas.ts`
- Modify: `src/renderer/src/features/home/tileRegistry.tsx`
- Modify: `src/renderer/src/features/home/tiles.tsx`
- Modify: `src/renderer/src/api/hooks.ts`

- [x] Replace the `meals` tile type with `dailyBrief`, update its default size,
  label, and description.
- [x] Convert legacy stored `meals` tile entries to `dailyBrief` in
  `sanitizeLayout`, preserving tile identity and custom geometry; normalize
  the untouched previous default layout to equal-width columns.
- [x] Render exactly the four requested items. Keep the Newsround headline
  prominent and fit the other three items into the existing tile.
- [x] Show only the headline when news is available; omit source labels and
  empty-news copy in the compact home tile.
- [x] Make the default dashboard columns equal width and normalize only the
  untouched previous default layout.
- [x] Leave the existing configurable News tile available separately.

### Task 3: Replace calendar and companion meal UI

**Files:**
- Modify: `src/renderer/src/features/calendar/TimeGrid.tsx`
- Modify: `src/renderer/src/styles/global.css`
- Modify: `src/companion/src/App.tsx`
- Modify: `src/companion/src/api/hooks.ts`
- Modify: `src/shared/ipc/companionChannels.ts`
- Modify: `src/shared/ipc/contract.ts`
- Modify: `src/main/index.ts`
- Modify: `src/main/ipc/router.ts`
- Modify: `src/main/services/dailyBriefService.ts`
- Create: `src/companion/src/pages/DailyBriefPage.tsx`
- Delete: `src/renderer/src/features/meals/Meals.tsx`
- Delete: `src/companion/src/pages/MealsPage.tsx`

- [x] Remove the Meals row and editor from day/week calendar views.
- [x] Replace the companion Meals tab with a read-only Daily Brief tab.
- [x] Add a dedicated read-only `dailyBrief:get` IPC channel and expose only
  that channel through the companion allowlist.
- [x] Keep the meal database tables, service, and IPC handlers unchanged.

### Task 4: Final verification

- [x] Run `npm run typecheck`.
- [x] Run `npm run build`.
- [x] Run `git diff --check`.
- [ ] Do not run tests unless the user asks.
