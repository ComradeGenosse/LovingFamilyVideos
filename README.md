# Prana Steps Out: editable three.js project

15 seconds, 1080p, 30 FPS. There is a second scene, **"Koba Comes Out"** (37.5 seconds), with Prana and Koba: `docs/koba-comes-out.md`. Everything is code: no generative video, no downloaded models, textures or samples.

**To continue this project in a new chat**, with Claude, Codex or any other AI, copy the text from `docs/start-prompt.md`. The AI's own guide is `AGENTS.md`; Codex and Claude Code read it by themselves.

| You want to know… | Read |
|---|---|
| how the film was made, step by step | `docs/workflow.md` |
| what went in: photos, words, tools | `docs/inputs.md` |
| what came out, and how to make it again | `docs/outputs.md` |
| what was decided and why | `docs/decisions.md` |
| how the second dog, Koba, was made | `docs/koba.md` |
| the scene with both dogs: story, files, how to change it | `docs/koba-comes-out.md` |
| what more dogs or a longer film need | `docs/next-film.md` |
| the game with all three dogs, how to play and change it | `game/README.md` |

## See it live
Open `index.html` in Chrome (double-click works). While it plays, her fur is drawn thinner so that it keeps up; pause for the full coat.
`scene.html` plays the scene with both dogs in the same way, and `koba.html` shows Koba alone.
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
| the garage with both cars in the scene with Koba | `src/garage/`, explained in `docs/garage.md` |
| lighting for each shot | `LOOK` in `src/main.js` |
| depth of field, glow, colour grade | `src/post.js` |
| motion blur | `src/motion.js` (add `?still=1` to the page to switch it off) |
| music and sound effects | `scripts/music.py` |
| anything in the scene with both dogs | `src/scene/`, see `docs/koba-comes-out.md` |

## Render the films on your computer
On Windows, double-click `Render Prana.cmd` for the first film or `Render Koba.cmd` for the scene with both dogs. Anywhere else, with Node.js 20 or newer, run `node scripts/film.mjs` in this folder.
The first time it fetches a browser and FFmpeg into this folder. It uses as many processor cores as it sensibly can, keeps what is done if you stop it, and writes `out/Prana_Steps_Out_1080p.mp4`.

## Rebuild and export
Needs Node.js 20 or newer. FFmpeg comes with `npm install`. Python 3 with numpy and scipy is only for the music, and with opencv-python and pillow for the comparison sheets.

    npm install
    npx playwright install --only-shell chromium
    npm run build                      # after any change in src/ (sculpts Prana again if her shape changed)
    npm run native                     # only after a change in native/fur.c; needs clang and wasm-ld
    npm run preview -- 0,90,240,420    # still frames into frames/
    npm run check                      # is the film still the approved one?
    npm run music                      # after a change of timing or music
    npm run sheet                      # Prana through the lenses of her photos, side by side; needs photos/ -> out/
    npm run render                     # the whole film -> out/Prana_Steps_Out_1080p.mp4
    npm run render -- --frames 345-449 --name closeup    # only some frames, with their sound
    npm run render -- --jobs 4         # how many renders work side by side; left out, as many as the computer has room for
    npm run render -- --minutes 9      # stop after nine minutes; run it again to carry on
    npm run scene                      # the scene with both dogs: build it after any change in src/
    npm run scene:music                # its music, after a change of timing
    npm run scene:render               # the whole scene -> out/Koba_Comes_Out_1080p.mp4

The fur is worked out on the processor. On a computer with two cores a frame takes about seven to eleven seconds and the full film about 40 minutes. Each render needs about 3 GB of memory. `--gpu` moves everything but the fur to the graphics card; the picture can then differ a little.

Her photographs are in `photos/` and the finished film is in `film/`. The film renders without the photographs; what was measured from them is in `measure/`.
