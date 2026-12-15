# Readable family calendar

Use the supplied Skylight reference to improve readability: a left navigation rail, compact date/time controls, named family filters, a crisp calendar surface, hour lines, and large pastel event blocks with avatar badges. Preserve the app's existing data, views, person filtering, editing, meals, and seven-day navigation.

Primary hardware: a 15-inch 1920×1080 touchscreen. At native resolution use 20px event titles, larger hour rows, and roughly 56–76px navigation targets. Retain a usable 1280×800 layout for development or operating-system display scaling.

Week and Day use the same 24-hour timeline. Day headers and all-day events stay visible while the timeline scrolls. Events are positioned by local start time and duration; overlaps appear side by side, including visually expanded short events. Events crossing midnight are clipped into their respective day columns without losing edit access. Preserve device-zone behavior across DST.

Keep at least 48px touch targets, clear dark text on pastel event fills, multi-line titles, readable start/end times, and a current-time line. Multiple assignees produce soft diagonal color bands and their avatar badges. Display all seven days when space allows; on narrow windows scroll horizontally instead of shrinking text indefinitely.

Move Home, Calendar, Chores, Lists, and Settings into the left rail. Keep Day/Week/Month/Agenda view controls accessible from every screen. Calendar palettes adapt to dark mode without reducing event contrast. Other features retain their existing layout and behavior.

An empty timeline tap starts an event at the selected local time. Initial scrolling favors events on the focused date, falling back to the week's earliest event. Full-day scrolling remains available. No event or profile data is rewritten.
