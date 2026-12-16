# Google Photos Screensaver Implementation Plan

**Goal:** Add Google Photos as a screensaver and Home photo-tile source, using
Google's Ambient API and QR/device authorization. Preserve local folders.

**Authorization:** The user is comfortable with either Drive or Photos and has
accepted choosing the appropriate implementation. Implement Google Photos now.
Do not run tests until the user asks. Build and static type checking are allowed.

**Architecture:** A main-process service owns device authorization, encrypted
credentials/tokens, Ambient device registration, media refresh, and short-lived
image caching. Only opaque local photo URLs reach the renderer. Settings exposes
source selection, client setup, QR authorization, album selection, status,
refresh, and disconnect. Calendar credentials remain independent.

## Constraints from Google's current documentation

- Use a **TVs and Limited Input devices** OAuth client and the
  `photosambient.mediaitems` scope.
- Use UUID v4 request IDs for the streamlined device flow.
- Respect OAuth polling intervals and the device's recommended poll interval.
- Fetch a curated batch of at most 100 photos about every 15 minutes. The API
  permits 240 media-list calls per device per day; manual refresh is throttled.
- Base URLs expire after 60 minutes; refresh them proactively. Do not expose
  signed URLs or tokens to the renderer, or retain images indefinitely.
- Delete this Ambient device when disconnecting.
- API reference: https://developers.google.com/photos/ambient/guides/about

## Tasks

- [x] Add shared source/status types and typed, parent-gated IPC operations.
- [x] Implement the main-process OAuth/device/media service with cancellation,
  refresh-token persistence, timeout handling, and bounded in-memory caching.
- [x] Route cloud photos through the existing photo protocol and source switch.
- [x] Add screensaver settings, setup instructions, QR codes, and connection
  controls. Refresh photo lists on source/catalog changes.
- [x] Document Google Cloud setup and the online-photo behavior.
- [x] Build and typecheck. Leave test execution deferred.

## Progress

- Google Photos Ambient device OAuth, selection QR, device lifecycle and typed
  IPC are implemented.
- Settings has the local-folder / Google Photos source choice and setup flow.
- Main process proxies Google photo URLs and keeps image bytes in a bounded,
  short-lived memory cache.
- README explains personal Google Cloud setup.
- User explicitly requested tests be deferred. Tests have not been run.

## Decisions

- Keep cache in memory, bounded to 48 MiB, and expire image bytes after ten
  minutes. Google Photos is an online source; local folders remain available
  for fully offline use.
- Reuse the existing `screensaver:` IPC prefix and `osl-photo:` image scheme.
- Keep the source optional in stored settings for backward compatibility;
  existing installs continue using local folders.
