# Playful avatars implementation plan

**Spec:** `docs/superpowers/specs/2026-12-13-playful-avatars.md`

- [x] Test avatar validation and person storage before implementing them.
- [x] Add a bounded avatar model, SVG artwork, nullable SQLite migration, and validated people API fields.
- [x] Add a live character picker and integrate it into profile editing with draft/apply/cancel behavior.
- [x] Replace initials with avatar-aware rendering on display and companion surfaces, retaining legacy fallbacks.
- [x] Verify typecheck, builds, unit tests, avatar Electron flow, and affected regressions; inspect screenshots.

Work in the current checkout. Do not create branches, commits, or hardcoded family defaults. Use no added dependencies. Backend watching already restarts the development app when service changes.

## Verification

- 210 unit tests pass across 28 files.
- Typecheck and production/companion builds pass.
- Avatar, Home, chores, PIN, companion, and calendar smoke Electron suites pass.
- Avatar interaction checks cover animal colors, outfits, combined accessories, cancel, initials reset, PIN, restart persistence, and a rendered phone companion image.
- Gallery and accessory screenshots inspected. Dark character colors use contrasting facial details.
- Live database migration is at version 3; Ojas=123 and Uma=178 remain intact.
- Final code review is an author self-review.
