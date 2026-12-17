# Daily Brief

Status: implementation authorized by the user.

## Intent

Replace meal planning on all visible surfaces with a family-friendly Daily
Brief. It should give the household four short daily items: one child-focused
news headline, a kid-friendly joke, a profanity-free word and definition, and
one Premier League update.

## Scope and preservation

- Replace the default Meals home tile with Daily Brief and convert saved
  `meals` home-tile entries to `dailyBrief`. Normalize an unchanged previous
  default layout to three equal-width columns; preserve custom layouts.
- In the compact home tile, show only the Newsround headline when available;
  omit source labels and empty-news status copy. Keep the labeled sections in
  the larger companion view.
- Replace the companion app's Meals tab with a read-only Daily Brief.
- Remove meal planning from the calendar's day/week grid.
- Keep meal tables and stored records intact; do not delete or rewrite meal
  data.
- Keep the existing configurable general News tile as a separate feature.

## Content and sources

- Use BBC Newsround's RSS feed for the child-focused headline.
- Use BBC Sport's Premier League RSS feed for the league update. “Update”
  means the newest Premier League headline, not a live score table.
- Select jokes and word/definition pairs from bundled, reviewed lists using the
  local calendar date. These lists do not use a random or generated content API.
- Show one item per category. Feed failures should leave the other categories
  visible with a clear short fallback.

## Design

The default dashboard uses three equal four-column sections. Within its small
Daily Brief tile, the headline appears without source or category labels; the
other three items use short labels. If no headline is available, omit it rather
than filling the tile with status text.

Reuse the existing RSS service behind a dedicated typed `dailyBrief:get`
channel. Add the two fixed feed presets, but do not expose arbitrary RSS feeds
through the paired companion API. The home tile and companion page request the
same brief. Keep the four items visually distinct: the Newsround headline gets
the strongest treatment, with joke, word, and Premier League lines arranged
beneath it.

## Approaches considered

- **Replace all visible meal-planning UI (selected).** Matches “instead of meal
  planning” across the calendar, home screen, and companion app. Retains stored
  meal data so the change is reversible.
- **Replace only the home tile.** Leaves meal-planning controls in the calendar
  and phone app, which conflicts with the user's later clarification to replace
  meals on all surfaces.
- **Add Daily Brief alongside Meals.** Preserves the meal workflow but does not
  replace it.

## Validation

Build and typecheck the desktop and companion apps. Do not run tests unless the
user asks.
