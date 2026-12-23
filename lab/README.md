# Small tools for looking closely

Used while building Prana. Run them from the project folder, for example `node lab/lens.mjs 400 760,300,480 eye`. Results go to `frames/`. They need Python with numpy, scipy and opencv-python, were used on Linux only, and most need `photos/`. Each command below was run once with exactly these values on 23 December 2026.

A "camera" is the short name of a photo in `measure/solution.json`; the list is in `docs/inputs.md`. Boxes are `left,top,right,bottom` in pixels of the photo.

## Photo against model

| Tool | What it does | Example |
|---|---|---|
| `asphoto.mjs` | draws the model through the lens of a photo → `frames/a_grass.jpg` | `node lab/asphoto.mjs grass 130,0,730,600 900 '{"smile":0.24}'` |
| `sidebyside.py` | puts the photo beside it, with a grid to read positions → `frames/c9.jpg` | `python3 lab/sidebyside.py grass_portrait grass 130,0,730,600 700 grid` |
| `gridcrop.py` | a part of a photo, enlarged, with its pixel grid, for marking points | `python3 lab/gridcrop.py frames/crop.jpg grass 300 200 300 140 4 20` |
| `marks2.mjs`, `marks2.py` | the border of the model's white fur drawn onto the photo → `frames/c9.jpg` | `node lab/marks2.mjs grass 130,0,730,600 900` then `python3 lab/marks2.py grass_portrait grass 130,0,730,600 1.5` |
| `pick.mjs` | where a pixel of a photo lies on the head, in eye units | `node lab/pick.mjs grass "437,321 345,255"` |
| `pickbody2.mjs` | the same on the body, in metres | `node lab/pickbody2.mjs right "600,900 700,950"` |
| `lidtrace.py`, `eyeover.py` | eye openings traced on several photos, and the model's drawn over them → `frames/c5.jpg` | `python3 lab/lidtrace.py`, `python3 lab/eyeover.py` |
| `hue.py` | colours of the face against her white fur, photo and model | `node lab/asphoto.mjs grass 200,30,660,490 900 '{"smile":0.24}'` then `python3 lab/hue.py` |
| `sidecolor.py` | the same along her side | `node scripts/bodycmp.mjs` then `python3 lab/sidecolor.py` |
| `texture.py` | how strong the hair structure is at each size | `node scripts/sheet.mjs grass` then `python3 lab/texture.py grass` |

## Cameras for further photos

| Tool | What it does |
|---|---|
| `pnp.py` | camera from marked points with the names of `measure/landmarks.py`. `python3 lab/pnp.py` solves the example at the end of the file and only prints it; add `save` to store it |
| `pnp3.py` | camera from any points of the model and their places in the photo. Writes into `measure/solution.json` |
| `refit.py` | improves a camera with spots seen in both pictures. Writes into `measure/solution.json`; uses `pick2.mjs` |

The last two were not run again after they moved here, because they change `measure/solution.json`. Commit before you use them.

## Finding out what is wrong in a picture

| Tool | What it does | Example |
|---|---|---|
| `lens.mjs` | a part of a film frame drawn large → `frames/eye.jpg` | `node lab/lens.mjs 400 760,300,480 eye` |
| `variants.mjs` | one frame with different settings, side by side → `frames/c9.jpg` | `node lab/variants.mjs 400 '[{"n":"as in the film"},{"n":"without the large lamp","js":"film.LOOK.closeup.key=0"}]' 560,60,800,1000 0.6` |
| `insidepaint.mjs` | what lies at a pixel of a film frame under the fur: skin, gum, tooth, tongue | `node lab/insidepaint.mjs 400 "960,540;960,600"` |
| `slices.mjs`, `slices.py` | cross-sections of the muzzle with gums and teeth | `node lab/slices.mjs '{"smile":0.55,"jaw":0.3}' frames/slices.json` then `python3 lab/slices.py frames/slices.json frames/slices.jpg` |
| `orbit.mjs` | her head from any side in plain light → `frames/c5.jpg` | `node lab/orbit.mjs '[{"yaw":0},{"yaw":0.7},{"yaw":1.57}]'` |
| `mouthviews.mjs` | mouth closed, barely open and half open, from three sides → `frames/c1.jpg` | `node lab/mouthviews.mjs` |
| `frametime.mjs` | where the time goes in whole film frames | `node lab/frametime.mjs 225,400` |
| `perf.mjs` | the same for the single steps of the fur engine | `node lab/perf.mjs` |
