# Chore Quick Add Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a bottom-right quick-add popup on the main Chores screen that persists descriptions, schedule dates, deadlines, recurrence, and assignment mode.

**Architecture:** Extend the existing chore record with nullable description and deadline fields while keeping `anchorDate` as the first scheduled date. Reuse the existing chore create/update IPC, recurrence expansion, assignees, and Up for Grabs behavior.

**Tech Stack:** React, TypeScript, Zod, Drizzle, better-sqlite3, SQLite migrations, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-16-chore-quick-add-design.md`

## Global Constraints

- `Date` is the first scheduled day; `Due Date` is an independent optional deadline.
- One-time, daily, and weekly recurrence retain their current behavior.
- Existing chores and completion dates retain their existing meaning.
- Up for Grabs chores have no assignees; assigned chores have one or more active family members.
- Tests were previously deferred, but the user has now asked to test all features added today.

## Review Focus

- Existing database rows still load with empty descriptions and no deadline after migration.
- Repeated chores first appear on the selected Date and are not delayed by their Due Date.
- A chore with a deadline can be edited without losing its deadline or description.
- Switching to Up for Grabs removes assignees; switching to Assign requires at least one family member.
- Description text remains readable in the main Chores columns without obscuring completion controls.

## Files

- Modify `src/shared/types/index.ts` for chore descriptions and deadline dates.
- Modify `src/shared/ipc/schemas.ts` for validated description and deadline inputs.
- Modify `src/main/db/schema.ts` and append a migration in `src/main/db/migrations.ts`.
- Modify `src/main/services/choresService.ts` to persist and return the new fields.
- Modify `src/renderer/src/features/chores/ChoresView.tsx` for the floating button and popup.
- Modify `src/renderer/src/features/settings/SettingsSheet.tsx` so descriptions and deadlines remain editable.
- Modify `tests/unit/choresService.test.ts` and `tests/unit/choreAssignments.test.ts` for persistence, date, and assignment behavior.

### Task 1: Persist chore description and deadline

- [x] Add optional nullable `description` and `deadlineDate` to chore DTOs and create/update inputs; include description in day DTOs.
- [x] Validate descriptions up to 2000 characters and deadlines as ISO dates.
- [x] Add `description` and nullable `deadline_date` columns through an appended migration; leave existing `due_date` values untouched as schedule anchors.
- [x] Persist and return both fields in chore create, update, list, and day responses.
- [x] Add service tests for round-trip persistence, a deadline independent of recurrence, and old rows defaulting to no description/deadline.

### Task 2: Add the main-screen quick-add flow

- [x] Add a small accessible floating plus button at the bottom right of `ChoresView`, including when there are no chores.
- [x] Create a dialog with Title, Description, Date, optional Due Date, repeat toggle, and Assign / Up for Grabs mode.
- [x] Default Date to `focusedDate`, deadline blank, repeat off, assignment to Assign, stars to one, and routine to Anytime.
- [x] When repeat is on, offer daily or weekly; expose weekday chips for weekly schedules.
- [x] For Assign mode, show multi-select family members; require at least one selection. For Up for Grabs, clear assignees.
- [x] Save through `useChoreMutations().create` and rely on existing query invalidation to refresh the view.
- [x] Render descriptions under chore titles when present.

### Task 3: Preserve editing and verify the day’s changes

- [x] Load and save description and deadline in the Settings chore editor without changing its existing schedule or assignment controls.
- [x] Add a test that updates a chore’s title/assignees while preserving its description and deadline unless those fields are explicitly changed.
- [x] Run the complete unit test suite with `npm test`.
- [x] Run `npm run typecheck`, `npm run build`, and `git diff --check` to verify all changes made today, including Daily Brief, calendar touch scrolling, Up for Grabs, and this quick-add flow.
