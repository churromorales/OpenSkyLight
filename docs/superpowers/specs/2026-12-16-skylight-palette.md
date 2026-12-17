# Soft Skylight Palette

Status: approved by the user for the whole application; existing family
profiles should also change. The user will judge the appearance themselves.

## Intent

Apply the supplied family-calendar reference's cool, muted pastel palette
through the application while keeping OpenSkyLight's current layouts, type, and
touch behavior.

## Approaches

- **Use the palette throughout the app (selected).** Recolor shared light/dark
  tokens, controls, calendar grid, and family/event colors. This follows the
  user's request to use the palette for the whole app.
- **Only recolor calendar events.** Keeps the current linen-and-ember theme,
  but does not match the supplied reference's gray surfaces and blue controls.
- **Rebuild the layout to copy the screenshot.** Goes beyond the palette request
  and would replace existing layouts and interactions.

## Palette and behavior

- Cool near-white canvas and pure-white cards, with light gray-blue separators
  and softened ink.
- Event and profile colors use coral, mint, sage, sky, lavender, rose, peach,
  and muted gold from the reference screenshot.
- Use a restrained blue accent for primary actions and focus, with coral and
  gold retained for status and warning meaning.
- Dark mode gets a coordinated slate background and light pastel events.
- Make calendar hour lines lighter in light mode and clear but quiet in dark
  mode.
- Preserve layout, fonts, and custom avatar artwork. Existing family profiles
  are recolored to the nearest new family swatch. Standard built-in calendar
  and list colors are mapped to their new equivalents; user-customized calendar
  and list colors are kept.

## Data and validation

Append an atomic SQLite migration for the existing family colors. New profiles
and other default color choices use the new palette. Do not rewrite earlier
migrations. The user will test and judge the visual change. Build and typecheck
the app; do not run tests unless the user asks.
