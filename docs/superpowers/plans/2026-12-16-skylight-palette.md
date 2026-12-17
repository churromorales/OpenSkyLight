# Soft Skylight Palette Implementation Plan

**Goal:** Apply the supplied muted calendar palette across OpenSkyLight.

**Files:** `src/shared/styles/tokens.css`,
`src/shared/types/index.ts`, `src/shared/calendarLayout.ts`,
`src/main/db/migrations.ts`, `src/main/db/client.ts`,
`src/renderer/src/styles/global.css`,
`src/renderer/src/components/ui.tsx`,
`src/renderer/src/components/DateTimePickers.tsx`,
`src/renderer/src/components/PinDialog.tsx`,
`src/renderer/src/features/home/HomeView.tsx`,
`src/renderer/src/features/home/tiles.tsx`,
`src/renderer/src/features/shell/Header.tsx`,
`src/renderer/src/features/shell/Sidebar.tsx`,
`src/renderer/src/features/calendar/EventEditor.tsx`,
`src/renderer/src/features/settings/SettingsSheet.tsx`,
`src/renderer/src/features/meals/Meals.tsx`,
`src/renderer/src/lib/format.ts`.

- [x] Scope approved: whole UI, recolor current family profiles, lighten
  calendar grid.
- [x] Change shared light/dark palette and use blue for primary controls.
- [x] Introduce the muted family palette and color migration, preserving custom
  calendar/list colors.
- [x] Update direct color literals and lighten hour/separator lines in the
  desktop app and companion app.
- [x] Build, typecheck, and check the diff. Tests remain deferred for the
  user's own review.

Implementation note: migration 004 uses fixed internal table identifiers and
binds only color values. SQLite does not accept a `?` placeholder for a table
name; the rejected `UPDATE ?` form was removed after it caused startup to fail.
