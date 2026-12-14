# Whiteboard Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Add the approved Home whiteboard, drawing tools, and local persistence.

**Architecture:** A protected Home mode setting selects a canvas instead of the tile grid. A dedicated SQLite-backed IPC API saves bounded stroke documents; a renderer store serializes writes and preserves history between screen switches.

**Tech Stack:** Existing React, TypeScript, Zustand, Canvas 2D, Electron, Zod, SQLite, Vitest, and Playwright.

**Spec:** `docs/superpowers/specs/2026-12-13-whiteboard-design.md`

## Global Constraints

- No added dependencies.
- Preserve the dashboard layout when enabling/disabling.
- Keep mode configuration PIN-protected; allow drawing while locked.
- Keep drawing surface white and controls at least 48px.
- Do not create commits or branches without the user's request.
- Work in the user's existing checkout so the running development app receives the feature.

## Review Focus

- Interrupted pointer input must not leave drawing stuck.
- Rapid saves and navigation must not overwrite newer ink.
- Expansion and resize must retain proportions and erasure.
- IPC must reject nonfinite coordinates and oversized documents.
- PIN locking must not block drawing or permit settings changes.

### Task 1: Drawing model and storage

**Files:** `src/shared/whiteboard.ts`, `src/main/services/whiteboardService.ts`, `tests/unit/whiteboard.test.ts`, shared settings/types, IPC schema/contract/router, preload, and main service wiring.

**Interfaces:** `WhiteboardDocument`, `WhiteboardStroke`, `WhiteboardHistory`, `editWhiteboard`, `undoWhiteboard`, `redoWhiteboard`, `boardPoint`, `whiteboardDocumentSchema`, and `createWhiteboardService(settings)`.

- [x] Write tests for history branching, clear/undo, coordinate mapping, malformed/oversized documents, and SQLite round trips.
- [x] Run `npm test -- tests/unit/whiteboard.test.ts`; expect missing-module failure.
- [x] Implement bounded stroke documents, history helpers, storage service, and typed validated IPC.
- [x] Re-run focused tests; expect success.

### Task 2: Home mode and canvas controls

**Files:** `src/renderer/src/features/whiteboard/Whiteboard.tsx`, `drawing.ts`, `whiteboardStore.ts`, `src/shared/whiteboardStore.ts`, `tests/unit/whiteboardStore.test.ts`, `src/renderer/src/features/home/HomeView.tsx`, and `scripts/e2e-whiteboard.mjs`.

**Interfaces:** `Whiteboard` renders the saved board; the store exposes load, commit, undo, redo, and retry. Home saves `whiteboardEnabled` alongside the existing layout.

- [x] Write an Electron test for enabling mode, tools, actual ink pixels, pointer cancellation, expand/collapse, restoring tiles, and relaunch persistence.
- [x] Verify new tests fail before implementation: the store/model tests reported missing modules. The initial Electron test stalled under Node 26, so subsequent interaction tests use Node 22.
- [x] Implement uniformly scaled canvas rendering, pointer capture, serialized saving, touch controls, and Customize toggle.
- [x] Build and run the end-to-end test; expect success.

### Task 3: Regression verification and documentation

**Files:** `README.md`, `scripts/e2e-all.mjs`, and tests as needed.

- [x] Document activation, tools, local saving, and restored dashboard behavior.
- [x] Run focused tests, typecheck, build, and existing Home/PIN end-to-end tests.
- [x] Review the complete diff and resolve material findings.

## Results

- 193 unit tests pass across 24 files.
- Typecheck and production/companion builds pass.
- Home, PIN, and Whiteboard Electron suites pass on macOS using Node 22.
- Native touch cancellation, ignoring a second touch, pen input, pixel-level erasing, undoable clear, navigation, fullscreen resize, locked drawing, validation, and restart persistence pass.
- Author review catches and fixes silent database read failures and makes the drawable rectangle visible inside its letterboxed viewport.
- Independent review tooling did not return usable review output; final review is an author self-review.
- Existing `package-lock.json` edits are preserved.
