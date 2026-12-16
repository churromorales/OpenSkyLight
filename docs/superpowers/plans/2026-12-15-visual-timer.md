# Visual Timer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Put an expressive visual timer at the top right with selectable classic and funny alarm sounds.

**Architecture:** Extend the persisted timer store and optional Home tile. A global runtime owns countdown updates and alarm playback; a header control opens the visual timer panel. Audio synthesis is independent of the state and UI implementation.

**Tech Stack:** React 19, TypeScript, Zustand, Web Audio, Vitest, Electron/Playwright.

**Spec:** `docs/superpowers/specs/2026-12-15-visual-timer-design.md`

## Global Constraints

- No new dependencies; sounds work offline.
- Custom duration is positive and at most 24 hours.
- Preserve existing timers and the five-minute completion grace period.
- GUI tests run outside the restricted execution environment.
- Work in the current checkout so the running development app can show the change.
- Leave changes reviewable in the workspace; do not publish or merge.

## Review Focus

- Paused timers survive long reloads without expiring.
- Older or malformed saved state never prevents app startup.
- Alarms fire after leaving Home and do not overlap if several timers complete.
- Sound previews stop cleanly and never stop the real alarm.
- Header controls and panel remain usable at 1280×800 with the touch keyboard.

## Visual direction

Keep Fraunces for the countdown and Nunito for controls. Retain paper #f5efe3,
card #fffdf8, ink #34302a; use teal #329c95, amber #e8ac48, and coral #d95b3a
for the shrinking clock face. The countdown dial is the one expressive element;
presets and sound cards stay compact. Sound cards use short names and playful
icons. The panel uses two columns on wide displays and one column when narrow.
Reduced motion disables celebratory movement. Existing theme variables drive
the dark appearance.

### Task 1: Countdown state and persistence

**Files:** `src/shared/countdown.ts`, `src/renderer/src/stores/timerStore.ts`,
`tests/unit/countdown.test.ts`.

**Interfaces:** `KitchenTimer` has id, label, endsAt, durationSec, soundId,
optional pausedRemainingMs. Helpers produce remaining seconds, pause/resume,
one-minute extension, and validated restored timers. Store exports `useTimers`
with add/cancel/pause/resume/extend, defaultSound, volume, and preference setters.

- [ ] Write failing tests for countdown, paused reload, extension, legacy state,
  invalid durations and corrupt saved state.
- [ ] Run `npm test -- tests/unit/countdown.test.ts`; confirm missing behavior.
- [ ] Implement helpers and extend store; preserve the `osl-timers` storage key.
- [ ] Repeat targeted tests; expect all pass.

### Task 2: Classic and playful alarm audio

**Files:** `src/shared/timerSounds.ts`, `src/renderer/src/lib/alarm.ts`,
`tests/renderer/alarm.test.ts`.

**Interfaces:** sound IDs `gentle`, `chimes`, `bell`, `arcade`, `fart`, `dog`,
`cat`, `duck`; catalog exports `TIMER_SOUNDS`, `TimerSoundId`, `isTimerSoundId`.
Audio exports `unlockAudio(): void`, `previewSound(id, volume): void`,
`stopPreview(): void`, `startAlarm(id?, volume?): () => void`.

- [ ] Write failing lifecycle tests for repeated playback, stopping scheduled
  sources, independent previews, and safe unavailable audio.
- [ ] Run targeted audio tests; confirm missing behavior.
- [ ] Implement original local synthesized sounds, a single repeating alarm
  and short independent previews with bounded gain.
- [ ] Run audio tests; expect all pass. This task can proceed independently
  from Task 1 using the fixed sound IDs above.

### Task 3: Header dial, panel, and global completion

**Files:** `src/renderer/src/features/timer/TimerControl.tsx`,
`src/renderer/src/features/timer/useTimerClock.ts`,
`src/renderer/src/features/shell/Header.tsx`, `src/renderer/src/App.tsx`,
`src/renderer/src/features/home/tiles.tsx`,
`src/renderer/src/styles/global.css`, `scripts/e2e-visual-timer.mjs`.

**Interfaces:** consume Tasks 1–2. `TimerControl` appears last in the header;
`TimerRuntime` is mounted once in App. Runtime chooses the oldest completed
timer and advances on dismissal. Home tile uses the same store and no audio.

- [ ] Write an Electron test that expects the header Timer control, custom
  duration and sound selection, previews, pause/resume, reload persistence,
  completion away from Home, and stop/run-again behavior.
- [ ] Run outside the restricted environment; expect absent Timer control.
- [ ] Build the panel, progress dial, global alarm notice and shared tile state.
- [ ] Run build/typecheck, the new test and existing timer/keyboard/layout suites.
- [ ] Inspect light/dark screenshots at 1280×800 and 1920×1080.

### Task 4: Final verification and documentation

**Files:** `README.md`, `scripts/e2e-all.mjs`.

- [ ] Document the top-right control, sounds and volume.
- [ ] Register the new suite; run all unit tests, build, and typecheck.
- [ ] Review the complete diff and address substantive findings.
- [ ] Confirm the control is in the built app and report the verification.

## Execution ledger

- Ruling: implement now in the shared checkout following the user's “where is
  it?” correction; do not add another design or execution approval round.
- Pre-flight: Task 3 consumes the exact state and audio interfaces above;
  Task 1 can use the sound type produced by Task 2.
- Task 1: implemented countdown state, pause/resume, extension, restoration, and
  persistent per-timer sound/default volume.
- Task 2: implemented classic chimes and replaced the four synthetic funny/animal
  effects with bundled real recordings after user feedback. Sources and asset
  licenses are documented in `src/renderer/src/assets/timer/ATTRIBUTION.md`.
- Task 3: implemented header control, visual panel, global queued alarms,
  completion above the screensaver, previews, and replay.
- Task 4: documentation and suite registration implemented.
- Ruling: the user explicitly requested no further tests until asked. All test
  execution is stopped. Earlier end-to-end checks covered the initial timer UI;
  final changes to recorded playback have not been tested.
- Ruling: keep development in the shared checkout. Agent dispatch did not yield
  usable output; implementation and source review were performed inline.
