# Dancing Poop Screensaver

## Intent

Add a playful screensaver option where a stick-limbed poop emoji wanders around the full display, cycles through silly dances and ten detailed costumes, and occasionally reveals the Word of the Day.

## Goals

- Keep the existing photo screensaver as the default option.
- Add a selectable “Dancing poop” mode and make Preview work without a photo folder.
- Size the character to about 10% of the display height.
- Move it across varied positions on the screen and cycle through dancing, marching, twerking, skipping, and hip-hop-inspired moves.
- Draw simple stick-figure arms and legs around the poop emoji body.
- Transform between classic, cowboy, sombrero-and-guitar, pink tracksuit, tank top, superhero, astronaut, chef, disco, and soccer costumes.
- Keep each costume visible for about 5.5 seconds, with an energetic, polished transformation between looks.
- Give the cowboy colorful toy revolvers and the soccer costume cleats, a goal, a timed kick, and a ball shot that scores.
- Once per screensaver session, reveal the profanity-free Word of the Day and its definition.
- Keep the current screen visible as a softly blurred, dim backdrop behind the dancer.
- Preserve existing idle activation and tap-to-dismiss behavior.

## Non-goals

- Adding sound or using external artwork.
- Changing the photo source, idle timer, sleep overlay, or activation rules.

## Design

Add `screensaver.mode` with `photos` and `dancingPoop` values, defaulting to `photos`. Normalize older saved screensaver settings to that default, and validate mode changes through the existing settings IPC.

Render a dedicated animation component inside the existing kiosk overlay when this mode is selected. Use a responsive 10vh character with joint-anchored SVG stick limbs, short CSS dance animations, and randomized viewport positions. Layer the costumes as detailed SVG art and animate each change with a bright, dimensional flip-and-sparkle. During the soccer look, stage a cleat kick, ball flight, and goal celebration. Show the daily word and definition once as a small scroll. Unmounting the overlay clears its timers and animation state.

The settings sheet lets the family switch between Photos and Dancing poop. Its existing Preview control remains available for either mode.

## Constraints

- Keep the existing photo screensaver path unchanged.
- Respect reduced-motion preferences by stopping movement and using a static character without an animated trail.
- Keep overlay interaction and dismissal behavior unchanged.
