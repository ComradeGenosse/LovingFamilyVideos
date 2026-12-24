# Koba

The owner's second corgi, he/him. **Approved on 24 December 2026** (tag `koba-approved`): "that looks great go aehad nad render the scene please!" He plays in "Koba Comes Out" (`docs/koba-comes-out.md`).

- **Round 1** (23 December, tag `koba-1`): shown, **head rejected**. The owner: "look at kobs head, his face/snout is all pulled out and elongated can you fix it and make it more real loking", "like u made him look like he has a tiny jaw lol".
- **Round 2** (24 December, branch `koba-v2`, tag `koba-2`): new head, eyes, ears, mouth and coat. Shown.
- **Round 3** (24 December, tag `koba-3`): his real size, build, legs and tail, after the owner sent two kitchen photos and a video of both dogs. **Approved.**
- **Round 4** (24 December, after the rough version of the scene): "the coba has kind of little thin stick legs". Legs and paws about a quarter thicker, hair hanging down under his chest. Approved the same day together with his calmer movement ("movement and legs are way better now"), tag `koba-4-approved`.

## Round 4: legs

How wide his legs are had never been measured, only how long. Three pictures show it: `leaves` (sitting, seen from the front; the scale comes from his eyes), the kitchen video from the front, and the picture on the mat. With the fur on, from the front: paw 1.85 inches across, just above it 1.4, wrist 1.65, forearm 1.8 to 2.2. Round 3 had 1.4, 1.1, 1.25 and 1.5 to 1.8. The hind legs were about a fifth too thin below the hock. The numbers are in `LEGS` and `TOE` in `body.js`; `fringe` in `coat.js` is the longer hair under the chest, which hides the smooth line that made the legs look stuck on.

## Round 3: size and build

All of it measured in the kitchen, where both dogs stand on the same floor: `measure/koba/kitchen/README.md` has the numbers. **One unit is 25.3 inches (0.64 m), for both dogs.**

- **Taller, on longer legs.** About 14 inches at the shoulder against Prana's 12½. The difference is all leg: his belly is 6½ inches off the floor, hers 3. Heights go from her to him and back through `lifted()` and `lowered()` in `body.js`, so the code that dresses him can go on thinking in her heights.
- **Shallower chest, tucked belly, shorter back** (`BODY.longer` 0.135, hers 0.19). From the front the chest is a wedge.
- **Hind feet well under him** (`UNDER` in `pose.js`), front paws narrower than hers (too narrow, see round 4), pale claws (`claws.js`).
- **Tail:** a full brush, about 10 inches, smooth tan and a long white fan at the end. At ease it hangs down his thighs and the white end curls forward (`tailUp` -1, the resting pose); happy it goes up over his back (`tailUp` 0.9, `tailCurl` 1.5).
- **Coat:** white belly to the groin, a paler ridge along the shoulder blade with a dark seam behind it, longer hair on the bib and rump.
- **Neck:** he walks with his head stretched far forward. Prana's skin weights folded the bib into a sharp crease there; on him the front of the neck gives way evenly (`neckShare` in `coat.js`).

Small things still visible: the waves in the coat over his rump are only hinted at; in the photo on the mat the model's rump stands about an inch too far out.

## Round 2: what was wrong, what changed

Why round 1 was wrong:

- In both side photos his chin is sunk in a pillow, and the edge of the pillow had been measured as his jaw.
- The neck filled the space right behind the chin, so the rear half of the jaw disappeared.
- His eyes were about a quarter too large for his head, which stretched the snout to fit.
- **Prana's mouth muscles.** Hers tuck the lower jaw up behind the upper lips when the mouth shuts. On him that hid about 6 mm of jaw that had been measured correctly. His own muscles are in `src/dogs/koba/face.js`.

What changed:

- Two more photos show jaw and throat free (`selfie`, `lookup`; people painted out). Where he touches the pillow the outline now counts as "at least this far" (`'rest'` in `outline.py`).
- The head is made from his own copy of the form, `form.js`, stretched by `head.js` with 21 numbers. Eye size is one of them (23 % smaller than Prana's). The fit forbids a dip behind the brow and dents in the cheeks.
- The underside of the jaw was measured with the fur on, against the outline in the photos (`fur_vs_outline.py`): it stays within about 4 mm of it from chin to throat, except at the corner of the mouth when he looks up (6 mm).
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
- Long legs for a corgi, a short back, a tucked white belly.
- A long full tail, tan with a white end.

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

- **Sniffing along the ground was never drawn.** In the kitchen video his head goes far forward when he walks (`neckPitch` about 0.8, `headPitch` about -0.9). In the scene he trots with his head up.
- No photo shows a collar, so he has none. `COLLAR_ON` in his `config.js` turns one on; the tag would still say PRANA.
- Drawn as movement, in the scene: trotting, small steps, wagging, peeking round a corner, sniffing, a lick, a play bow, a boof, head tilts, looking round.
- Drawn as stills: standing, tail down and up, mouth shut to wide open, smiling, eyes shut, ears and head turned, neck stretched, low and high.
- Three of the first photos show people. One is not in the repository; from `selfie` and `lookup` only the dog was kept, the rest is painted over. The kitchen video stays out: it carries the place where it was filmed, and a person is in it.
