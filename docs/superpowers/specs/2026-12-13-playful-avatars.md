# Playful profile avatars

Approved direction: a character builder for both people and animals, with colorful styling and cute accessories rather than a realistic portrait editor.

Profiles gain an optional locally saved avatar. Users edit it through Settings → Family. Existing profiles keep initials until explicitly customized; removing an avatar restores initials. Name, role, color, chores, and stars are preserved.

Characters include a person, cat, dog, bunny, fox, bear, panda, frog, unicorn, and robot. Style controls include playful body/fur colors, human hairstyles and hair colors, outfit styles and colors, and expressions. Accessories combine independently: holiday hats (Santa, elf, pumpkin, witch), party hat, crown, beanie, flowers, round glasses, sunglasses, heart glasses, and cheek decorations. A surprise button generates a playful combination.

Use app-native SVG illustrations with no external services, image downloads, accounts, or added dependencies. Validate all persisted choices and colors; arbitrary SVG, HTML, paths, and URLs are not accepted. Store avatar JSON in a new nullable SQLite column through the existing PIN-protected people API.

The same illustration appears in the family list, header filters, event person picker, chore boards, home tiles, rewards, and phone companion. Tiny calendar color dots remain color indicators.

The picker shows a large preview beside three sections: Character, Style, Accessories. Controls are touch-friendly, selection is explicit, and Apply/Cancel affect the profile draft only; the profile Save commits it. The existing app fonts and surrounding palette remain; the avatars use mint, lavender, rose, sky blue, and sunshine colors.

Verify validation and storage with unit tests, and character/accessory selection, cancel/reset, PIN protection, companion rendering, and restart persistence in Electron.
