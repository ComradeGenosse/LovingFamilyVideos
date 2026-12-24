# Koba

The owner's second corgi, he/him. Status: modelled, stills shown on 23 December 2026, **waiting for the owner's yes**. Not animated, not in any scene.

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

Run `node measure/koba/mesh.mjs` first; the Python tools read what it writes to `ref/`. The solving scripts overwrite `solution.json` and `warp.json`: commit before running them.

## Not known, not tested

- **Body length, leg length and height are Prana's.** No photo shows him standing from the side. A standing photo from each side settles it (`BODY`, `LEG`).
- His size next to Prana is a guess: the same.
- How he carries his tail when standing or walking is a guess.
- No photo shows a collar, so he has none. `COLLAR_ON` in his `config.js` turns one on; the tag would still say PRANA.
- Walking, wagging and most expressions were never drawn. Only: closed mouth, smile, eyes nearly shut, ears turned.
- From the front, the back edge of the tan cheek hangs a little lower and darker than in the photo.
- Two photos show people. They are not in the repository.
