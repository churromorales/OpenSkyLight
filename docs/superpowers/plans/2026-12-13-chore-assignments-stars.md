# Chore assignments and star entry

User-requested changes: type reward costs instead of repeatedly tapping plus; assign one chore to several people; import Ojas's 123 and Uma's 178 existing stars.

## Design

Use editable numeric inputs with the existing on-screen keyboard and retain plus/minus shortcuts. Reject blank, fractional, negative, and out-of-range values before saving. Reward costs accept 1–9999 stars; chores accept 0–99.

Select several names in one chore editor. Each assignee completes the chore separately and earns its full star value unless the user chooses shared completion. Use a join table for assignments, retaining existing chore IDs, schedules, completions, and star history during migration. Update both display and companion completion requests with the person ID.

Add a PIN-protected balance editor for importing existing stars. Balance changes append the difference to the ledger instead of replacing history. Apply Ojas=123 and Uma=178 to their existing local profiles once, with a database backup, after validating the implementation. Do not embed family names or balances in application defaults or migrations.

## Steps

- [x] Add and run failing numeric validation and backend assignment/balance tests.
- [x] Implement numeric inputs, multi-person editors, and per-person completion requests.
- [x] Implement atomic assignment migrations and validated balance adjustments.
- [x] Verify unit tests, typecheck, production build, and Electron chore/reward flows.
- [x] Back up the user's database, apply the requested balances once, and verify.

## Results

- 203 unit tests pass across 27 files, including assignment migration and import safety.
- Typecheck and production/companion builds pass.
- Electron chores, chore-assignments, PIN, and companion suites pass.
- Existing profiles verified after import: Ojas=123, Uma=178.
- A consistent SQLite backup is saved beside the database before import.
- Chore completion uses the stated default of separate completion and full stars per assignee.
- Implementation and final review performed by the primary agent; delegation tooling did not deliver a readable task to the worker.
