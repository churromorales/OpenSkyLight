# OpenSkyLight

An open-source, fully standalone family calendar display — a [Skylight Calendar](https://myskylight.com) alternative with no subscription, no cloud account, and no Home Assistant. One Electron app owns the whole touchscreen: calendar, family member color coding, Google sync, weather, chores, rewards, lists, a Daily Brief, news, live cameras, and a photo screensaver.

## What it looks like

The customizable home screen — a big clock and a 3-day weather glance in the
header, with drag-and-drop tiles for today's events, the week ahead, a Daily Brief,
chores progress, and star balances:

![Home screen](docs/screenshots/home.png)

At sunset it switches itself to a slate dark palette (here with a live news tile
swapped in):

![Home screen in dark mode](docs/screenshots/home-dark.png)

| Week view | Touch-first event editor |
| --- | --- |
| ![Week view](docs/screenshots/week.png) | ![Event editor](docs/screenshots/editor.png) |

| Month view | Chore board with star rewards | Family lists |
| --- | --- | --- |
| ![Month view](docs/screenshots/month.png) | ![Chores](docs/screenshots/chores.png) | ![Lists](docs/screenshots/lists.png) |

The phone companion app (pair by QR, served by the display itself — no cloud):

| Lists on your phone | Chores on your phone |
| --- | --- |
| ![Companion lists](docs/screenshots/companion-lists.png) | ![Companion chores](docs/screenshots/companion-chores.png) |

Every screenshot is generated from a clean install by `node scripts/shot-readme.mjs`,
which seeds demo data through the app's real IPC layer — so they stay honest.

## Status

**All planned milestones (M0 – M6) complete**, plus auto-update and a customizable home screen:

- **Customizable Home screen** (the default view): a 12×6 tile dashboard you
  arrange yourself — drag, resize, add, and remove tiles in a PIN-gated edit
  mode with snap-to-grid ghosts. Thirteen tile types: today's events, this-week
  agenda, weather, chores progress, star balances, any list, a Daily Brief,
  clock, cycling photos, news headlines, live cameras, BirdNET-Go bird
  detections (clock and weather
  tiles are off by default — the header already shows both). Tapping a tile
  opens its related view when one exists.
- **Bird detections (BirdNET-Go)**: point a tile at your
  [BirdNET-Go](https://github.com/tphakala/birdnet-go) instance on the LAN and
  see the latest birds it heard — species, confidence, and a photo — refreshing
  every ~20 seconds. Photos are proxied through the kiosk so the sandbox stays
  intact; paste the dashboard URL and the app trims it to the right address.
- **IP camera tiles (RTSP)**: add any camera's rtsp:// URL and watch it live on
  the home screen (~1s latency). The bundled ffmpeg remuxes the camera's H.264
  stream without transcoding (near-zero CPU) to a token-guarded localhost
  WebSocket; camera URLs (which contain credentials) are encrypted with the OS
  keystore (DPAPI on Windows, the system keyring on Linux) and never leave the
  main process. Cameras must provide an H.264 stream (set the
  camera substream to H.264 if tiles show "unavailable").

- Week / Day / Month / Agenda (List) views, touch-first with ≥48px targets
- Family member profiles with per-person colors and filter chips
- Local calendars with full event create/edit/delete from the screen
- Recurring events (daily/weekly/monthly/yearly, weekday picker, end date) with
  Google-style **this / this-and-following / all** edit and delete scopes
- **Two-way Google Calendar sync**: loopback OAuth with PKCE (your own free
  Google Cloud credentials), incremental pull with sync tokens (60s polling),
  push of local edits with If-Match etags and last-writer-wins conflict
  resolution, person assignments round-tripped via extended properties
- **ICS feed subscriptions** (read-only, conditional GET, 30-minute refresh)
- **Weather header** via Open-Meteo (no API key): current conditions plus the
  next two days right in the header (on wide displays), tap for the full 5-day
  forecast; city search and °F/°C in settings
- **Parental PIN lock** (scrypt-hashed, enforced in the main process): settings,
  calendar/people management, and sync configuration sit behind a 4–8 digit PIN
- **Chores & routines**: per-child daily/weekly/one-time chores grouped into
  morning/evening routines on a per-person chore board with big tap-to-check
  circles; parents manage definitions behind the PIN
- **Star rewards**: completed chores earn stars (append-only ledger, balance is
  always the sum); kids redeem rewards from the board, parents approve pending
  redemptions in settings
- **Custom lists** (groceries, to-dos, anything): color-coded cards with
  tap-to-check items, clear-done, shared by the whole family
- **Daily Brief**: one child-focused Newsround headline, a reviewed kid-friendly
  joke, a profanity-free word and definition, and the latest Premier League
  headline. The curated joke and word change each day.
- **Phone companion app**: scan a QR code to pair, view the Daily Brief, and
  edit lists and chores from any phone on your Wi-Fi — served by the display
  itself, no cloud (see "Companion app" below)
- **Photo screensaver**: show local photos or selected Google Photos albums.
  After the configured idle time, photos crossfade with a clock overlay.
  Images are served through the kiosk's sandbox-safe photo protocol.
- **Sleep schedule**: the screen goes dark on a nightly window (overnight
  ranges supported), the display power-save blocker is released so the OS can
  power the panel down, and a tap wakes it for five minutes
- Launch-on-startup toggle, single-instance lock, crash auto-relaunch
- Built-in on-screen keyboard: tap a text field to type with letters, Shift,
  numbers, symbols, and backspace; tap **Done** or outside the field to dismiss.
  Forms stay above the keyboard, and numeric fields open on the number layout
  (no reliance on the Windows touch keyboard).
- Cool gray surfaces, soft family pastels, and restrained blue accents
  (Fraunces + Nunito)
- **Dark mode that follows the sun**: by default the display switches to a slate
  dark palette at sunset and back at sunrise — sun times computed locally from
  your weather location (no network), falling back to 7pm–7am without one.
  Settings → General → Appearance also offers always-Light / always-Dark.

### Calendar layout

**Week** and **Day** show a scrollable hour grid. Events sit at their start times,
use their durations for height, and appear side by side when they overlap.
Pastel fills identify the assigned family member; shared events use diagonal
color bands and avatar badges. All-day events and day headings stay visible
while scrolling. Tap an empty time slot to create an event at that time, or tap
an event to edit it.

The layout is sized for a **15-inch 1920×1080 touchscreen**, with larger text
and touch controls at that resolution. Smaller windows retain readable columns
and allow horizontal scrolling. Home, Calendar, Chores, Lists, and Settings are
on the left; Day/Week/Month/Agenda controls and named family filters are at the top.

### Visual timers

Tap **Timer** at the top right of any screen. Pick a preset or enter hours,
minutes, and seconds, optionally name it, then tap **Start timer**. A colorful
dial shows the time remaining; pause, resume, add a minute, or run several
timers at once. The header keeps the next countdown visible between screens.

Choose **Gentle rings**, **Wind chimes**, **Kitchen bell**, **Arcade**, **Fart**,
**Dog bark**, **Cat meow**, or **Duck quack**. Tap a sound's play button to
preview it and adjust **Volume**; your choices are remembered for future
timers. Every sound works offline.

The fart, cat, dog, and duck options use real recordings, with credits available
in the sound picker. Classic rings, chimes, and arcade tones are generated locally.

When time is up, the chosen sound repeats and an alert appears over any screen,
including the screensaver. Tap **Stop** or **Run again**. Timers and their
individual sounds survive reloads, including paused timers. The optional Home
timer tile shares the same timers.

### Playful profile avatars

Open **Settings → Family**, choose a person, and tap **Customize avatar**.
Pick a person, cat, dog, bunny, fox, bear, panda, frog, unicorn, or robot.
Use **Style** for bright character colors, hairstyles, outfits, and expressions;
use **Accessories** to mix holiday hats, crowns, flowers, sunglasses, heart
glasses, and cheek decorations. **Surprise me** makes a random combination.

Tap **Use this avatar**, then **Save** on the profile. Avatars appear in the
header, home tiles, chore boards, rewards, event person picker, and phone
companion. Everything is drawn and saved locally, with no account or download
required. **Use initials** restores the original letter badge.

### Chores and star balances

In **Settings → Chores**, select one or more people when adding or editing a
chore. The chore appears on each selected person's board; each person checks it
off separately and earns the full star value. Changing assignments keeps past
completions and earned stars intact. Phone companions support the same
assignments and separate checkoffs.

Type a reward's **Cost in stars** or a chore's star value directly using a
physical keyboard or the numeric on-screen keyboard. Plus/minus shortcuts
remain available. Rewards cost 1–9999 stars; chores award 0–99.

To carry over stars from another system, enter each person's current total under
**Settings → Chores → Star balances**, then tap **Save balance**. This adds a
ledger adjustment and preserves chore and reward history. Balance changes
require the parent PIN when one is configured.

### Whiteboard

1. On **Home**, tap the pencil button to **Customize** (enter your parent PIN if set).
2. Turn on **Whiteboard**, then tap **Done**.
3. Draw with a finger, capacitive stylus, active pen, or mouse.

Choose from eight ink colors and **Small / Medium / Large** stroke sizes.
Switch between **Pen** and **Eraser**, use **Undo / Redo**, or **Clear** the
board after confirming. Clear can also be undone. **Expand** fills the screen;
**Collapse** (or Escape) returns to the normal view.

Finished strokes save automatically to the device's SQLite database. The drawing
survives navigation, app restarts, and switching Whiteboard off. If a save fails,
the board keeps the unsaved drawing in memory and shows **Retry**.

Whiteboard temporarily replaces the Home tiles. To restore your dashboard,
open **Customize**, turn Whiteboard off, and tap **Done**. Your tile arrangement,
chores, and lists stay intact. Changing this setting requires the parent PIN
when configured; drawing does not. Whiteboard is available on the display only,
not through the phone companion.

### Companion app (phones)

Phones on your home Wi-Fi can view the **Daily Brief**, edit **lists and
chores**, and see a read-only week agenda:

1. On the display: Settings → General → **Companion app** → enable
2. Tap **Pair a phone** and scan the QR code with the phone's camera
3. On the phone, use the browser's **Add to Home Screen** — it installs like an
   app with its own icon

How it works and what to know:

- The display itself serves the app on your network (default port 8420) — no
  cloud, no accounts; everything stays in your house. Each QR scan pairs one
  device; **Unpair all devices** in settings revokes every phone at once.
- Pairing lives behind the parental PIN. A paired phone can edit lists and
  chores and read Daily Brief content, but cannot reach settings, sync
  credentials, cameras, or arbitrary news feeds.
- If a phone can't connect, allow OpenSkyLight through **Windows Firewall**
  (Private networks) on the kiosk machine, or on Linux run
  `sudo ufw allow 8420/tcp`.
- Away-from-home access: run [Tailscale](https://tailscale.com) on the kiosk
  and your phone and it works from anywhere, unchanged. (Traffic on your LAN is
  plain HTTP — fine for a home network, which is the threat model here.)

### Google Photos screensaver

1. In Google Cloud, create a project and enable the **Google Photos Ambient API**.
2. Configure the OAuth consent screen. For a personal test installation, use
   External and add your Google account as a test user.
3. Create an OAuth client with application type **TVs and Limited Input devices**.
4. On the display, open **Settings → General → Photo screensaver → Google Photos**.
   Enter the client ID, client secret, and a display name, then save.
5. Tap **Connect Google Photos**, scan the displayed QR code with your phone,
   sign in, and choose the albums to show on the display.

The Ambient API requires a separate OAuth client from Google Calendar. Google
requires review before an app can offer this connection to the public; personal
installations can use their own Cloud project and configured test users. Google
Photos needs an internet connection. Local folders remain available for offline
photo slideshows. The display asks Google for a fresh photo list every 15
minutes and refreshes Google photo URLs before they expire.

### Connecting Google Calendar

1. Create a free Google Cloud project, enable the **Google Calendar API**
2. Configure an OAuth consent screen (External, add yourself as a test user)
3. Create an OAuth client of type **Desktop app**
4. In the app: Settings → Calendars → paste the client ID + secret → Save & connect
5. Sign in via the browser window that opens, then choose which calendars to sync

### Ideas for later

Recipe storage, drag-to-reorder lists, portrait-layout pass, hard panel
power-off via the Win32 API, AI imports (Magic Import-style), companion
mobile/web access.

## Releases and auto-update

Installed apps check GitHub Releases every 6 hours (and shortly after boot).
Updates download in the background, show a "Restart now" pill on the display,
and install themselves silently at 03:30 if nobody taps it.

To ship a release:

```bash
npm version patch        # or minor/major — bumps package.json and creates the tag
git push --follow-tags
```

The `Release` GitHub Action builds the installer on a Windows runner, runs the
test suite, and publishes the release; every kiosk picks it up automatically.

## Kiosk setup (Windows)

1. `npm run dist`, then run the installer from `dist/` on the kiosk machine
2. In the app: Settings → General → enable **Launch on startup**
3. Windows Settings: set power options so the OS never sleeps (the app manages
   display dimming through its own sleep schedule), enable auto-login
4. The installed app runs fullscreen kiosk by default; launch with
   `OpenSkyLight.exe --windowed` if you ever need a window

## Kiosk setup (Linux)

Tested on Linux Mint 22 (Ubuntu 24.04 base) on an X11 session.

1. `npm run dist -- --publish never`, then on the kiosk:
   `sudo apt install ./dist/openskylight_<version>_amd64.deb`
2. In the app: Settings → General → enable **Launch on startup** (writes
   `~/.config/autostart/openskylight.desktop`)
3. In the desktop settings: enable auto-login, and turn off the desktop's own
   screensaver, screen lock, and suspend (including on lid close)
4. Panel power-off during the sleep schedule uses `xset dpms` (package
   `x11-xserver-utils`, usually preinstalled). On Wayland, or without `xset`,
   the app falls back to a black screen
5. Optional: `sudo apt install fonts-noto-color-emoji` for emoji, and
   `sudo ufw allow 8420/tcp` if the firewall is on (for the companion app)
6. Without a system keyring (gnome-keyring or KWallet), Google sign-ins and
   camera URLs are stored unencrypted in `~/.config/openskylight`; Settings
   shows a warning when that is the case
7. The installed app runs fullscreen kiosk by default; launch with
   `openskylight --windowed` if you ever need a window

## Kiosk setup (macOS)

Build an Apple Silicon disk image on a Mac with:

```bash
npm install
npm run dist:mac
```

Open `dist/OpenSkyLight-<version>-arm64.dmg`, drag **OpenSkyLight** to
**Applications**, then launch it. The packaged app starts fullscreen kiosk.
To open it in a window, run
`/Applications/OpenSkyLight.app/Contents/MacOS/OpenSkyLight --windowed`.

This local build is unsigned. On first launch, Control-click OpenSkyLight in
Applications and choose **Open**, then confirm the macOS prompt. Public
distribution without that prompt requires Apple Developer ID signing and
notarization.

The app database and settings are stored separately from the `.app` bundle in
`~/Library/Application Support/OpenSkyLight/`. Rebuilding the app or replacing
it in Applications does not remove this folder. Quit OpenSkyLight before
installing an update. For an extra backup, copy that folder somewhere safe
while the app is closed.

## Development

```bash
npm install        # also rebuilds better-sqlite3 for Electron
npm run dev        # windowed dev mode; hot reload UI, restart Electron on backend changes
npm run dev:kiosk  # fullscreen kiosk in dev; close any running dev instance first
npm run dev:companion    # companion web app with hot reload (proxies /api to a running kiosk)
npm test           # unit tests (run inside Electron's Node for the native module)
npm run typecheck
node scripts/e2e-smoke.mjs   # launches the built app and creates an event end-to-end
npm run dist       # NSIS installer + portable exe (Windows), .deb (Linux)
npm run dist:mac   # DMG and ZIP (macOS, built for the current Mac architecture)
```

Production builds run fullscreen kiosk by default; pass `--windowed` to opt out.
Data lives in SQLite at `%APPDATA%/openskylight/openskylight.db` on Windows,
`~/.config/openskylight/openskylight.db` on Linux, and
`~/Library/Application Support/OpenSkyLight/openskylight.db` on macOS. Updates
replace only the app bundle; the database remains in the user data folder.

## Architecture

- **Electron + React 19 + TypeScript**, bundled with electron-vite
- **SQLite (better-sqlite3 + Drizzle)** in the main process is the single source of truth
- Renderer is fully sandboxed; all access goes through a **typed IPC contract**
  (`src/shared/ipc/contract.ts`) with zod validation at the main-process boundary
- Recurrence is stored as RRULE masters + exception rows and expanded at query
  time in `src/shared/recurrence/expand.ts` (rrule + Luxon, DST-safe, heavily unit-tested)
- State: TanStack Query over IPC + Zustand for view state
