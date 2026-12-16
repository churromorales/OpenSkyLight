# Visual timer and playful alarm sounds

Status: implemented. Further test execution is deferred at the user's explicit
request. The user also requested real recordings in place of synthetic animal
and fart sounds.

## Intent

Give the family a timer they can see and operate from every screen, with an
expressive countdown and a choice of gentle, classic, or funny alarm sounds.
The timer lives at the top right, as requested, and works with touch.

## Approaches

- **Extend the existing timer store and add a global timer control (recommended).**
  Keeps existing timers and the optional Home tile, while making countdowns and
  alarms available everywhere. A single alarm controller prevents duplicate audio.
- **Make a separate timer widget.** Easier to isolate visually, but would create
  two sets of timers and could play overlapping alarms. Avoid this duplication.
- **Only restyle the Home tile.** Smallest change, but does not meet the requested
  top-right placement and cannot alert reliably after leaving Home.

The recommendation and details below are implementation proposals, not additional
requirements supplied by the user.

## Experience

- A permanent timer button at the far right of the header opens a timer panel.
  While running, it shows a miniature progress ring, remaining time, and a count
  if several timers are active. Paused and finished states are clearly different.
- The panel has a large colorful countdown dial, large digits, an optional name,
  quick presets, and touch-friendly custom hours/minutes/seconds. Timers can be
  paused, resumed, extended by a minute, or canceled.
- Use the app's warm planner palette, with a teal-to-amber countdown and a playful
  finished state. Respect reduced-motion preferences. Keep text readable rather
  than relying on color to convey state.
- Each timer gets a selectable alarm: Gentle rings, Wind chimes, Kitchen bell,
  Arcade, Fart, Dog bark, Cat meow, and Duck quack. Show friendly sound cards with
  a separate preview button, a volume control, and a remembered default.
- Completion plays the chosen sound repeatedly and shows a dismissible alert
  above the app, including its screensaver. The alert offers Stop and Run again.
  Several finished timers are handled without layering several alarms.
- The existing Home tile uses the same timers, preferences, and global alarm.

Example header:

```text
Tuesday · 8:56 pm     Weather       Day Week Month Agenda     ◔ 04:32  +1
```

## State and audio

Extend the existing persisted Zustand store with pause state, each timer's sound,
and default sound/volume preferences. Keep absolute deadlines so running timers
survive reloads and catch up after the computer wakes. Preserve the current
five-minute grace period for recently finished timers; paused timers survive
reloads. Older saved timers default to Gentle rings.

Mount alarm playback once at the app level, independently of the Home tile or
panel. Starting a timer and previewing sounds initialize audio from a user
gesture. If several alarms finish, play one at a time and advance when dismissed.
Stop playback and scheduled audio when its timer is dismissed.

Generate classic chimes locally with Web Audio. Bundle real recordings for the
fart, cat, dog, and duck, with credits and their original asset licenses. Decode
these bundled clips in Web Audio and let each clip finish before repeating it.
All sounds work offline. Preview playback does not create timers or interrupt a
running alarm.

## Boundaries and validation

Build on the existing React/TypeScript app without adding dependencies. Custom
duration is positive and at most 24 hours. User-provided audio uploads, voice
commands, and phone-companion timer controls are outside this change.

Verify countdowns, pause/resume, extension, reload compatibility, and saved sound
preferences with unit tests. Exercise actual top-right controls, presets, custom
duration, preview playback, navigation away from Home, completion, and dismissal
in isolated Electron tests. Inspect the panel at 1280×800 and 1920×1080 in light
and dark themes. Run GUI tests outside the restricted environment to avoid the
macOS application-registration crashes diagnosed earlier.
