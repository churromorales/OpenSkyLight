# Dancing Poop Screensaver Implementation Plan

> **For agentic workers:** Implement task-by-task in the current session.

**Goal:** Add a selectable dancing poop screensaver with jointed stick limbs, whole-screen movement, ten transforming costumes, a soccer goal celebration, and the daily word scroll.

**Architecture:** Persist a screensaver mode in existing app settings, normalize old settings to Photos, and render an isolated animated component in the kiosk overlay.

**Tech Stack:** React, TypeScript, Zod, CSS, Electron, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-16-dancing-poop-screensaver.md`

## Tasks

### Task 1: Persist and select a screensaver mode

- Add `screensaver.mode` with `photos` and `dancingPoop`, defaulting old settings to `photos`.
- Validate mode through the existing settings patch schema.
- Add a Photos / Dancing poop selector and make Preview available in either mode.

### Task 2: Animate the character

- Add a dedicated overlay component with an emoji body, joint-anchored stick figure limbs, five dance moves, randomized positions, ten costumes, and the daily word scroll.
- Hold each costume for about 5.5 seconds and animate transitions; stage a soccer kick and goal celebration.
- Respect reduced-motion preferences; retain current tap-to-dismiss behavior.
- Add E2E coverage for mode selection, preview, all dance changes, body/limb alignment, movement, blurred backdrop, paper texture/seams, and the daily word scroll.

### Task 3: Verify

- Run focused screensaver E2E and all unit tests.
- Run `npm run typecheck`, `npm run build`, and `git diff --check`.
