# Family Home Dashboard

## Intent

At a glance on a 1200 × 800 touchscreen, the home screen should show the week, today's chores, family star balances, and the Daily Brief in readable text without leaving large empty columns.

## Approved design

Use the existing customizable tile grid and arrange its default tiles as a week calendar taking roughly two thirds of the screen, with a short chores summary above a taller Daily Brief in the right column (26% / 74% of its height). Put each child's star balance next to their name in the chores panel. Preserve the current cool paper palette, Nunito body text, Fraunces headings, and larger tile typography shown in `design-previews/home-1200-prototype.html`.

The calendar uses seven day cards in a four-by-two layout. Chores show only avatars, names, star badges, completion counts and progress bars; no individual task rows. The Daily Brief gives readable space to kid-safe news, the joke, the word, and the Premier League update. Selecting the Premier League row opens a dialog with the five latest BBC Sport headlines and a scores/fixtures section. Tapping the backdrop closes it. Kid-safe news opens a matching BBC Newsround headline dialog. Both lists open selected articles in the same dialog, with Back navigation, readable text, decoded HTML entities, and native touch scrolling. Skip programme links and prefer Newsround articles.

## Touch and navigation

Keep Day and Week calendar views. Remove Month from the visible view selector and send a saved Month default to Week. In the Week and Day grids, dragging vertically scrolls through hours; horizontal swipes step by week or day. The gesture starts anywhere inside the calendar grid.

Add a Sleep button in the left navigation. It activates the existing sleep overlay without changing the scheduled sleep settings. Touching the overlay wakes the display; scheduled sleep behavior remains intact.

## Data

Use the BBC Sport Premier League RSS feed for headlines. Use ESPN's public Premier League scoreboard endpoint for live, completed, or upcoming fixtures in its current match window. Show upcoming fixtures when there are no current or recent scores. If either source has no data, show a clear unavailable state instead of a permanent loading message.

## Constraints and non-goals

- Keep the home tile customization feature and preserve user-edited layouts.
- Migrate only unchanged built-in default layouts to the new arrangement.
- Do not add a database migration or require API credentials.
- Keep the Month view implementation available internally if needed for compatibility, but do not expose it in navigation.
- Keep the approved prototype separate from production code.
