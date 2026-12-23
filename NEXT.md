# Where this stands (paused Tuesday 22 December 2026, evening)

Request being worked on: "Do the proportions and do another realism pass. Goal is true photorealistic realism and that
you're actually looking at Prana. Change whatever is necessary to make it better."
Still in force: no render of the full film until it is approved. A short motion test is fine.

Done in this pass, all committed:
- back lengthened and legs, chest, paws fitted to the standing photos
- nose, muzzle, chin and lip line from the true-profile photo; white border measured, feathered hair by hair
- eyes: opening traced on nine photo views (rounder), nearly black iris, thin lids, brownish skin round them, real surroundings reflected
- no stray white hairs on the jaw, calmer coat tones, sandy instead of yellow cheeks, single hairs visible on the white of the face
- collar sunk into the ruff with shade under it, domed metal tag
- lamp further to the side, white balance per shot, house darker and more muted like the real photo

Next:
1. Small tweak: more red in the collar (from a distance the hairs over it look like black stitches). src/collar.js: red a little brighter, fewer black shapes. Then `bash /home/claude/tools/build.sh`.
2. Motion test again (about 10 minutes with two renders side by side): frames 236-281 and 345-449, check for flicker, join to deliver/v6/Prana_motion_test.mp4.
   The pieces already finished before the pause are in out/pieces-*; they are only reused if nothing was rebuilt.
3. Stills 130, 200, 268, 330, 388, 425; before-and-now sheet (/home/claude/tools/before.py); photo sheet (node scripts/sheet.mjs, python3 scripts/sheet.py /home/claude/deliver/v6). Check that no people are visible.
4. Check index.html and lookdev.html, README (a frame now takes 6 to 10 seconds, the full film about 30 minutes with two renders), tag refinement-4, zip the project without photos and test it.
5. Deliver, then ask whether to render the full 15-second film.
