# Koba

The owner's second corgi, he/him. Not animated, not in any scene.

- **Round 1** (23 December, tag `koba-1`): shown, **head rejected**. The owner: "look at kobs head, his face/snout is all pulled out and elongated can you fix it and make it more real loking", "like u made him look like he has a tiny jaw lol".
- **Round 2** (24 December, branch `koba-v2`, tag `koba-2`): new head, eyes, ears, mouth and coat. **Shown, waiting for the owner's yes.**

## Round 2: what was wrong, what changed

Why round 1 was wrong:

- In both side photos his chin is sunk in a pillow, and the edge of the pillow had been measured as his jaw.
- The neck filled the space right behind the chin, so the rear half of the jaw disappeared.
- His eyes were about a quarter too large for his head, which stretched the snout to fit.
- **Prana's mouth muscles.** Hers tuck the lower jaw up behind the upper lips when the mouth shuts. On him that hid about a centimetre of jaw that had been measured correctly. His own muscles are in `src/dogs/koba/face.js`.

What changed:

- Two more photos show jaw and throat free (`selfie`, `lookup`; people painted out). Where he touches the pillow the outline now counts as "at least this far" (`'rest'` in `outline.py`).
- The head is made from his own copy of the form, `form.js`, stretched by `head.js` with 21 numbers. Eye size is one of them (23 % smaller than Prana's). The fit forbids a dip behind the brow and dents in the cheeks.
- The underside of the jaw was measured with the fur on, against the outline in the photos (`fur_vs_outline.py`): it stays within about 6 mm of it from chin to throat, except at the corner of the mouth when he looks up (10 mm).
- Where his eyes sit along the snout was left to the photos as a free number once more: they are where they should be.
- Lips: the lower one comes forward under the nose and meets the upper one edge to edge, to the sides it goes in behind it.
- Eyes: nearly black, with a soft dark surround of skin and single dark hairs instead of a mauve ring, hardly any wet line on the lower lid.
- Ears: they open right down to the head, with a rim in front, and are lined with mauve skin all the way (`earPit` in `form.js`). At rest they turn slightly outward. How he holds them was measured in every photo (`ears.mjs`); seen from the far side they open forward.
- Coat: short and sleek, whisker dots where they are in the photos (`dots.mjs`), long white whiskers, deeper tan, natural white, a white chin.
- Tail: even length at the white tip. `tailUp` and `tailCurl` turned it the wrong way; now up is up.

Small things still visible: in the three-quarter view from the front the crown is slightly high, and at the foot of his left ear there is a small fold that looks like a nick from some angles.

Helpers, all run from the project folder: `node scripts/dogs.mjs koba` (build, 65 s after a change of shape, 16 s after a change of coat), `node scripts/kobasheet.mjs 'profR|selfie'` (his photos' lenses -> `frames/k_*.jpg`), `python3 scripts/kobasheet.py out.jpg 480 profR selfie` (pairs), `measure/koba/helpers/`: `overlay.py` (fit over photos), `clay.py` (bare shape, first row = round 1; writes `/tmp/cl.jpg`), `outline_over_photo.py` (outline of the furry model over the photo), `shots.mjs` (free views, e.g. with `shots_head.json`), `slice.mjs` (cuts through the posed head, `AXIS=x` for lengthways: how the lips meet), `fur_vs_outline.py` (furry outline against the traced one, in hundredths of an eye unit), `roundtrip*.mjs` (is the stretch reversible; `ears.mjs` writes the `/tmp/kh.mjs` they need).

## See him

`npm install`, `npm run dogs`, then open `koba.html`. `npm run koba` draws the stills, then `python3 scripts/kobacards.py` lays them out beside the photos (`docs/koba/` has the sheets as shown).

## What makes him Koba

- White face with one tan patch over the left eye, cheek and foot of the left ear. The right eye stands in white fur, with dark hairs at its corners.
- Right ear tan, white hair and pink skin inside. Left ear tan along the front, white along the outer edge and at the tip.
- Black nose with two round lobes on top and a pink wedge running down between them. Rosy skin up the bridge.
- Narrower head and slimmer ears than Prana, longer-looking muzzle, eyes so dark a brown that they look black indoors, pink lower lip with black spots.
- White collar all round the neck, white front legs and feet, a white stripe down the front of each thigh, dark hairs on the back.
- A full tail, tan with a white tip.

## How he was made

1. Points marked on nine photos: `measure/koba/landmarks.py`. Outlines traced: `outline.py`.
2. `solve.py`, then `solve_shape.py` find the cameras and, at the same time, twelve numbers that stretch Prana's head into his (`warp.json`). `fit.py` draws the result over the photos.
3. `src/dogs/koba/head.js` applies the same stretch to everything on the head, so eyes, lips, teeth, nose and facial muscles come along. The area round the eyeball moves as one piece and stays round.
4. The patch was traced on seven photos and thrown onto the head: `borders.py` -> `src/dogs/koba/markings.js`.
5. Colours were compared against the white fur beside them: `hue.py`.
6. Tail: four joints. `tail` wags; `tailUp`, `tailCurl`, `tailYaw` in the pose lift, roll and turn it.

Since round 2: points and outlines on eleven photos, 21 numbers.

Run `node measure/koba/mesh.mjs` first; the Python tools read what it writes to `ref/`. The solving scripts overwrite `solution.json` and `warp.json`: commit before running them.

## Not known, not tested

- **Body length, leg length and height are Prana's.** No photo shows him standing from the side. A standing photo from each side settles it (`BODY`, `LEG`).
- His size next to Prana is a guess: the same.
- How he carries his tail when standing or walking is a guess.
- No photo shows a collar, so he has none. `COLLAR_ON` in his `config.js` turns one on; the tag would still say PRANA.
- Walking and wagging were never drawn. Drawn: mouth shut to wide open, smiling, eyes shut, ears turned, tail up and curled.
- Three photos show people. One is not in the repository; from `selfie` and `lookup` only the dog was kept, the rest is painted over.
