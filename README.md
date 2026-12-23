# Prana Steps Out: editable three.js project

15 seconds, 1080p, 30 FPS. Everything is code: no generative video, no downloaded models, textures or samples.

## See it live
Open `index.html` in Chrome (double-click works). While it plays, her fur is drawn thinner so that it keeps up; pause for the full coat.
`lookdev.html` shows Prana alone in neutral light, for working on the character: drag to turn her, scroll to come closer or step back, and use the sliders for smile, mouth and eyes. Add `?bald=1` to see the bare sculpt.

## Change things
| I want to change… | File |
|---|---|
| coat colours, fur amount, tempo, when the door opens | `src/config.js` |
| acting: blinks, gaze, head tilts, ears, breathing, weight shifts, walk; camera moves | `src/timeline.js` |
| what each expression does to her face (grin, brows, cheeks, lips, nostrils) | `src/face.js` |
| head shape, ears, eyelids, mouth (measured from her photos) | `src/head.js` |
| neck, chest, body, legs | `src/body.js` |
| the length of her back, in metres added between ribs and hips (0 = the earlier, shorter build) | `BODY.longer` in `src/config.js` |
| how big she is next to the house | `DOG_SCALE` in `src/config.js` |
| what grows where: fur length, direction, colour | `src/coat.js` |
| the pink patch and dark skin above her nose, the freckles, the blaze, the thread of white between her ears, the patches on her nape | the traced outlines at the top of `src/coat.js` (`PINK_TOP`, `NOSE_BLACK`, `TOPSPECKS`, `BLAZE_R`, `BLAZE_L`, `NAPE`) |
| face markings, fur direction and fine colours, read off the photos | `src/markings.js`, `src/detail.js` (made by `measure/`) |
| how light or dark each part of her face is, and the inside of her ears, read off the photos | `src/photo.js`, `src/ears.js` (made by `measure/residual.*`, `measure/bake_photo.py`, `measure/ears.*`); `PHOTO` in `src/coat.js` sets how strongly the first one counts |
| how strands are shaped, shaded and shadowed | `native/fur.c` (then `npm run native`) |
| how light spreads through the coat (bounce, passing on, dark roots) | `furLook.pass` in `src/fur.js` |
| the soft light her surroundings throw on her, and her shadow on the ground | `src/ambient.js` |
| eyes and lid edges, nose, gums, teeth and tongue, claws | `src/eyes.js`, `src/nose.js`, `src/mouth.js`, `src/claws.js` |
| lashes, whiskers and the long hairs over her eyes | `src/dog.js` |
| how the fur swings after a movement | `src/follow.js` |
| assembly | `src/dog.js` |
| collar and name tag | `src/collar.js` |
| the house, garage, porch, garden, the concrete | `src/house.js` |
| lighting for each shot | `LOOK` in `src/main.js` |
| depth of field, glow, colour grade | `src/post.js` |
| motion blur | `src/motion.js` (add `?still=1` to the page to switch it off) |
| music and sound effects | `scripts/music.py` |

## Render the film on your computer
On Windows, double-click `Render Prana.cmd`. Anywhere else, with Node.js 20 or newer, run `node scripts/film.mjs` in this folder.
The first time it fetches a browser and FFmpeg into this folder. It uses as many processor cores as it sensibly can, keeps what is done if you stop it, and writes `out/Prana_Steps_Out_1080p.mp4`.

## Rebuild and export
Needs Node 20+, FFmpeg, and Python 3 with numpy and scipy (Python is for the music and the comparison sheets).

    npm install
    npm install playwright && npx playwright install chromium
    npm run build                      # after any change in src/ (re-sculpts Prana if her shape changed)
    npm run native                     # only after a change in native/fur.c; needs clang and lld
    npm run preview -- 0,90,240,420    # still frames into frames/
    node scripts/sheet.mjs             # Prana through the lenses of her photos, into frames/ (then: PHOTOS=folder python3 scripts/sheet.py, and the same with the word details behind it)
    npm run render                     # the whole film -> out/Prana_Steps_Out_1080p.mp4
    npm run render -- --frames 345-449 --name closeup    # only some frames, with their sound
    npm run render -- --minutes 9      # stop after nine minutes; run it again to carry on

The fur is worked out on the processor, so a render takes about eight to twelve seconds a frame, and the full film a little under an hour in one go or about 40 minutes with two renders side by side. `GPU=1` moves everything else to a graphics card. With 8 GB of memory two renders can run side by side, each with its own part of the film (`--frames 0-281` and `--frames 282-449`); run the plain command afterwards and it joins the finished pieces.

Her photographs are not part of this project, only what was measured from them (`measure/`).
