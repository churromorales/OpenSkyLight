# Home whiteboard

Approved design: a Whiteboard toggle in Home → Customize temporarily replaces the dashboard. Disabling it restores the existing tile layout. Drawings survive switching screens, disabling the board, resizing, and restarting the app.

The board accepts finger, capacitive stylus, active pen, and mouse input through Pointer Events. It provides a named color palette, small/medium/large pens, a stroke eraser, undo/redo, confirmed clear, and expand/collapse. Erasing removes ink along the pointer path. Clear is undoable. Expansion covers the header, with a visible collapse button and Escape support.

## Approach

A Home mode preserves the family's tile layout without needing to remove tiles or find free grid space. A regular tile would be cramped on the default full grid; a separate navigation tab would miss the requested Customize entry.

Use the existing React, TypeScript, Electron IPC, and SQLite stack, with no added dependencies. Store strokes in logical 1600×900 coordinates and scale uniformly to fit the available area. Keep the drawing surface white in both themes so saved ink retains its colors. Use the application's existing typography, rounded controls, and warm palette for the toolbar, with touch targets of at least 48px.

Layout:

    Whiteboard     Saved                 Expand
    [colors] [Small Medium Large] [Pen Eraser] [Undo Redo Clear]
    +------------------------------------------------------+
    |                                                      |
    |                    drawing surface                   |
    |                                                      |
    +------------------------------------------------------+

The mode setting remains behind the existing parental PIN gate. Drawing uses dedicated validated IPC channels and a private SQLite settings key, so children can draw without unlocking administration. The phone companion does not expose these channels.

Bound drawing sizes at the IPC boundary. Serialize saves and retain unsaved edits in the renderer store if a write fails; show a retry action. Limit undo history in memory. Persist finished strokes immediately, not only on unmount. Reject additional pointers while a stroke is active, retain completed input on pointer cancellation, and keep gestures from scrolling the board.

## Validation

Unit tests cover history branching, undoable clear, coordinate conversion, validation, persistence, and PIN behavior. Electron end-to-end tests cover enabling/disabling, all drawing controls, pointer input, fullscreen resizing, and persistence across relaunch.
