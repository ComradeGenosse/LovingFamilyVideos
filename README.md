# Prana Steps Out: editable three.js project

15 seconds, 1080p, 30 FPS. Everything is code: no generative video, no downloaded models, textures or samples.

## See it live
Open `index.html` in Chrome (double-click works). While it plays, her fur is drawn thinner so that it keeps up; pause for the full coat.
`lookdev.html` shows Prana alone in neutral light, for working on the character. Add `?bald=1` to see the bare sculpt.

## Change things
| I want to change… | File |
|---|---|
| coat colours, fur amount, tempo, when the door opens | `src/config.js` |
| acting: blinks, gaze, head tilts, ears, breathing, weight shifts, walk; camera moves | `src/timeline.js` |
| what each expression does to her face (grin, brows, cheeks, lips, nostrils) | `src/face.js` |
| head shape, ears, eyelids, mouth (measured from her photos) | `src/head.js` |
| neck, chest, body, legs | `src/body.js` |
| the length of her back (0 = approved proportions, 0.12 = closer to her photos) | `BODY.longer` in `src/config.js` |
| what grows where: fur length, direction, colour | `src/coat.js` |
| face markings, fur direction and fine colours, read off the photos | `src/markings.js`, `src/detail.js` (made by `measure/`) |
| how strands are shaped, shaded and shadowed | `native/fur.c` (then `npm run native`) |
| eyes, nose, gums, teeth and tongue, claws | `src/eyes.js`, `src/nose.js`, `src/mouth.js`, `src/claws.js` |
| how the fur swings after a movement | `src/follow.js` |
| assembly, collar and tag | `src/dog.js` |
| the house, garage, porch, garden | `src/house.js` |
| lighting for each shot | `LOOK` in `src/main.js` |
| depth of field, glow, colour grade | `src/post.js` |
| music and sound effects | `scripts/music.py` |

## Rebuild and export
Needs Node 20+, FFmpeg, and Python 3 with numpy and scipy (Python is for the music and the comparison sheets).

    npm install
    npm install playwright && npx playwright install chromium
    npm run build                      # after any change in src/ (re-sculpts Prana if her shape changed)
    npm run native                     # only after a change in native/fur.c; needs clang and lld
    npm run preview -- 0,90,240,420    # still frames into frames/
    node scripts/views.mjs             # Prana alone from the directions of the newer photos, into frames/
    npm run render                     # the whole film -> out/Prana_Steps_Out_1080p.mp4
    npm run render -- --frames 345-449 --name closeup    # only some frames, with their sound
    npm run render -- --minutes 9      # stop after nine minutes; run it again to carry on

The fur is worked out on the processor, so a render takes about ten seconds a frame on two cores. `GPU=1` moves everything else to a graphics card.

The version saved before the fur, eye and mouth refinement is in `Prana_Checkpoint_1.zip`.
