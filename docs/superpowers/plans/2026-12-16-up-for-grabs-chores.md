# Up for Grabs Chores Implementation Plan

> **For agentic workers:** Implement task by task in the current session.

**Goal:** Add shared claimable chores that award their stars to one selected
family member.

**Architecture:** Add `upForGrabs` on chore definitions and `sharedClaim` on
completion rows. The main service enforces one claim per chore/date; both
chores screens call the same completion API after the avatar picker selection.
Existing assigned chores and star history stay unchanged.

**Tech Stack:** TypeScript, React, Drizzle, better-sqlite3, SQLite migrations.

**Spec:** `docs/superpowers/specs/2026-12-16-up-for-grabs-chores.md`

## Global Constraints

- Existing chores default to assigned mode.
- One grab chore has at most one completer and one star award per date.
- A completion picker uses active family members, with avatar above name.
- Do not run tests unless the user asks.

## Review Focus

- Legacy chores and completions remain valid after the migration.
- A selected person must be an active family member.
- Concurrent claims cannot award stars twice.
- Uncompleting a grab chore reverses only that completion's award.
- Multi-assignee chores still allow each assigned person to earn stars
  separately.

### Task 1: Data and API

**Files:**
- Modify: `src/shared/types/index.ts`
- Modify: `src/shared/ipc/schemas.ts`
- Modify: `src/shared/ipc/contract.ts`
- Modify: `src/main/db/schema.ts`
- Modify: `src/main/db/migrations.ts`
- Modify: `src/main/ipc/router.ts`

- [x] Add `upForGrabs` to chore DTO/create/update inputs and day rows.
- [x] Permit no assignees only when creating/updating a grab chore.
- [x] Add an atomic migration with defaults preserving existing chores and
  completions, and a unique partial index for shared claims.

### Task 2: Service semantics

**Files:**
- Modify: `src/main/services/choresService.ts`
- Test source: `tests/unit/choreAssignments.test.ts`

- [x] Create and update grab chores without assignees.
- [x] Return one unfinished grab row, then one completed row associated with
  its claimant.
- [x] Validate claimants and award stars atomically, enforcing one completion
  per chore/date.
- [x] Preserve normal assigned/multi-assignee behavior and existing reversal.
- [x] Add tests for one claim, star award/reversal, invalid claimants, and
  preserving multi-assignee behavior. Do not run tests.

### Task 3: Main chores UI

**Files:**
- Modify: `src/renderer/src/features/settings/SettingsSheet.tsx`
- Modify: `src/renderer/src/features/chores/ChoresView.tsx`

- [x] Add an assigned / **Up for Grabs** choice to the parent chore editor.
- [x] Show unfinished grab chores in a shared column.
- [x] Open **Who completed it?** on tap and show active family avatars with
  names below; close after a successful claim.
- [x] Show completed chores under their chosen family member.

### Task 4: Phone companion

**Files:**
- Modify: `src/companion/src/pages/ChoresPage.tsx`

- [x] Add the shared grab section and the same avatar/name completion picker
  so the new chore type remains usable from the phone companion.

### Task 5: Final verification

- [x] Run `npm run typecheck`.
- [x] Run `npm run build`.
- [x] Run `git diff --check`.
- [ ] Do not run tests unless the user asks.
