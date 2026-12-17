# Chore Quick Add Design

## Intent

Let a parent add a chore directly from the main Chores screen using a touch-friendly popup, with its description, schedule dates, repeat setting, and family assignment saved with the chore.

## Goals

- Add a small floating plus button at the bottom right of the main Chores screen.
- The popup has Title, Description, Date, optional Due Date, a repeat toggle, and an assignment mode toggle.
- “Date” is the first scheduled day; “Due Date” is an independent optional deadline.
- Repeating chores use the existing daily or weekly recurrence behavior. One-time chores appear only on Date.
- “Up for Grabs” has no assignees. “Assign” lets the user select one or more family members.
- Preserve existing chore behavior and data.

## Non-goals

- Changing how stars, routines, or chore completions work.
- Adding end dates or custom recurrence patterns in this popup.

## Approaches

- **Extend the existing chore model (recommended):** Keep `anchorDate` as the first scheduled day and add persisted description and optional deadline fields. Reuse the current recurrence and assignee model. This preserves existing schedules and avoids overloading the occurrence date used by completions.
- **Replace the existing date model:** Rename the schedule anchor and retrofit the current `due_date` column as a deadline. This would require a broad migration and risks changing the meaning of existing chore occurrences.

## Design

Add `description` and `deadlineDate` to chore records, IPC schemas, and DTOs, backed by a new SQLite migration. Keep the existing `due_date` column as the schedule anchor, exposed as `anchorDate`; add a separate nullable `deadline_date`. Include description and deadline in both the main-screen add popup and the existing Settings chore editor so they can be maintained later.

The popup defaults Date to the currently focused calendar day, Due Date to blank, repeat to off, and assignment to “Assign.” When repeat is enabled, offer the existing daily and weekly schedules. Selecting “Assign” shows family member chips with multi-select; selecting “Up for Grabs” clears those selections. New chores use the existing one-star default and anytime routine.

Show a saved description beneath a chore title on the main Chores screen. Keep deadline independent of recurrence display and completion behavior.

## Constraints

- Maintain compatibility with existing SQLite databases through an appended migration.
- Keep shared input validation aligned across IPC and service layers.
- Do not run tests unless the user asks.
