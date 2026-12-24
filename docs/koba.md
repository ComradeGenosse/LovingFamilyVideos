# Koba

The owner's second corgi, he/him. Not animated, not in any scene.

- **Round 1** (23 December, tag `koba-1`): shown, **head rejected**. The owner: "look at kobs head, his face/snout is all pulled out and elongated can you fix it and make it more real loking", "like u made him look like he has a tiny jaw lol".
- **Round 2** (branch `koba-v2`): **unfinished, shelved on 23 December in the evening** at the owner's request. Head shape rebuilt and fitted; the surface (eyes, fur, colours) is still to do. Not yet shown as a finished round; there is no yes.

## Round 2: where it stands

Why round 1 was wrong: in both side photos his chin is sunk in a pillow, and the edge of the pillow had been measured as his jaw. The neck then filled the space right behind the chin, so the rear half of the jaw disappeared. His eyes were also about a quarter too large for his head, which stretched the snout to fit.

Done:

- Two more photos show jaw and throat free (`selfie`, `lookup`; people painted out). Where he touches the pillow the outline now counts as "at least this far" (`'rest'` in `outline.py`).
- The head is made from his own copy of the form, `src/dogs/koba/form.js` (shorter coat on jaw and throat, throat behind the jaw, flatter ear root), stretched by `head.js` with 21 numbers instead of twelve. Eye size is one of them (eyeball and lids 23 % smaller than Prana's). The fit forbids a dip behind the brow and dents in the cheeks.
- The filler under the chin is gone from the neck in `body.js`. The parts of the sculpt are now looked for where the stretch puts them, otherwise dark slits appear at the seams.
- The fit follows all eleven photos; the outline of the finished, furry model was laid over seven of them and stays within a few pixels, ears aside. In the three-quarter view from the front the crown is still slightly high.

Next, in this order:

1. The closed mouth. In both side photos and in `selfie` the line between his lips cannot be seen, fur covers it. On the model it is a dark line with a drawn-back corner, and that makes the jaw look like a thin strip although its depth is right. Hide it in fur. Along the front of the lips there are also small dark marks, new since the chin moved: find and close them (`koba.html?bald=1`).
2. Trace the patch again on the new head (`borders.py` -> `markings.js`); from the front the white blaze is now a little wide.
3. Eyes: darker iris, no pale line on the lower lid, softer rim. The grey airbrushed spots above and below the eyes become single dark hairs.
4. White fur: less exposure, so its shape shows. Tan: more difference from hair to hair, less orange.
5. Rows of whisker dots on the upper lip, a narrower black fringe above the nose, a wetter nose, darker insides of the ears.
6. Rest pose: nose raised 7 to 10 degrees, ears turned slightly outward (they look like blades from the side when they point dead ahead).
7. Chest fur in smooth strands instead of a sheepskin pattern.
8. `npm run build && npm run check`, stills beside all photos including side view photo / round 1 / round 2, then wait for the yes.

Helpers, all run from the project folder: `node scripts/dogs.mjs koba` (build, 45 s), `node scripts/kobasheet.mjs 'profR|selfie'` (his photos' lenses -> `frames/k_*.jpg`), `python3 scripts/kobasheet.py out.jpg 480 profR selfie` (pairs), `measure/koba/helpers/`: `overlay.py` (fit over photos), `clay.py` (bare shape, first row = round 1; writes `/tmp/cl.jpg`), `outline_over_photo.py` (outline of the furry model over the photo), `shots.mjs` (free views, e.g. with `shots_head.json`), `roundtrip*.mjs` (is the stretch reversible; bundle `head.js` to `/tmp/kh.mjs` with esbuild first).

## See him

`npm install`, `npm run dogs`, then open `koba.html`. `npm run koba` draws the stills, then `python3 scripts/kobacards.py` lays them out beside the photos (`docs/koba/` has the sheets as shown).

## What makes him Koba

- White face with one tan patch over the left eye, cheek and foot of the left ear. The right eye stands in white fur, with dark hairs at its corners.
- Right ear tan, white hair and pink skin inside. Left ear tan along the front, white along the outer edge and at the tip.
- Black nose with two round lobes on top and a pink wedge running down between them. Rosy skin up the bridge.
- Narrower head and slimmer ears than Prana, longer-looking muzzle, amber-brown eyes, pink lower lip with black spots.
- White collar all round the neck, white front legs and feet, a white stripe down the front of each thigh, dark hairs on the back.
- A full tail, tan with a white tip.

## How he was made

1. Points marked on nine photos: `measure/koba/landmarks.py`. Outlines traced: `outline.py`.
2. `solve.py`, then `solve_shape.py` find the cameras and, at the same time, twelve numbers that stretch Prana's head into his (`warp.json`). `fit.py` draws the result over the photos.
3. `src/dogs/koba/head.js` applies the same stretch to everything on the head, so eyes, lips, teeth, nose and facial muscles come along. The area round the eyeball moves as one piece and stays round.
4. The patch was traced on seven photos and thrown onto the head: `borders.py` -> `src/dogs/koba/markings.js`.
5. Colours were compared against the white fur beside them: `hue.py`.
6. Tail: four joints. `tail` wags; `tailUp`, `tailCurl`, `tailYaw` in the pose lift, roll and turn it.

Points and outlines are now on eleven photos and the stretch has 21 numbers, see round 2 above.

Run `node measure/koba/mesh.mjs` first; the Python tools read what it writes to `ref/`. The solving scripts overwrite `solution.json` and `warp.json`: commit before running them.

## Not known, not tested

- **Body length, leg length and height are Prana's.** No photo shows him standing from the side. A standing photo from each side settles it (`BODY`, `LEG`).
- His size next to Prana is a guess: the same.
- How he carries his tail when standing or walking is a guess.
- No photo shows a collar, so he has none. `COLLAR_ON` in his `config.js` turns one on; the tag would still say PRANA.
- Walking, wagging and most expressions were never drawn. Only: closed mouth, smile, eyes nearly shut, ears turned.
- From the front, the back edge of the tan cheek hangs a little lower and darker than in the photo.
- Three photos show people. One is not in the repository; from `selfie` and `lookup` only the dog was kept, the rest is painted over.
