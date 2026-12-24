# Next film: a longer scene with more dogs

What the owner said: "build on this and make a longer scene with more dogs". That is all that is decided. This page collects what the first film taught, so the next one starts further along.

**The first such scene exists:** "Koba Comes Out", 37.5 seconds with Prana and Koba (`docs/koba-comes-out.md`). Koba's files live in `src/dogs/koba/`, and Prana did not have to move: a dog folder holds only what differs. So step 2 of "A safe order" below is solved another way, and steps 3 to 8 have been done once for two dogs. Both dogs are modelled at one scale, 25.3 inches to the unit, so nothing has to be resized when they meet. **A third dog** needs its own folder in `src/dogs/`, a line in `cast` in `src/scene/main.js`, its resting paws in `src/scene/config.js` and a performance in `timeline.js`; the engine takes any number, up to 48 light maps in all.

Everything marked *estimate* is worked out from measurements of the first film, not tried.

## 1. Ask the owner first

Ask for these in one go. Suggest an answer to each, so that a short reply is enough.

1. **Which dogs?** Name, breed, she or he, rough height at the shoulder. Two other pets appear in Prana's photos (see `inputs.md`); are they meant?
2. **Photos of each dog** (list below).
3. **What happens?** Two or three sentences are enough. Who meets whom, what is the funny or tender moment, how does it end?
4. **Where?** The same house and driveway are ready. A new place has to be built from photos.
5. **How long?** Suggest 30 to 60 seconds. Length costs render time, not much else.
6. **What is each dog like?** Shy, bossy, clumsy, old? One word per dog shapes the whole performance.
7. **Collars, tags, harness?**

Then write the story down as a table of shots, like the one in `workflow.md`, and get a yes before building.

### Photos to ask for, for each dog

These were the photos that settled something for Prana, most useful first:

1. Face from the front, at the dog's eye level, daylight without direct sun, sharp
2. Exact side view of the head, left and right
3. Standing, whole dog from the side with all four paws visible, camera at shoulder height, left and right
4. Head from above, and from behind, for markings between and behind the ears
5. Three-quarter view of the face, left and right
6. Mouth closed and relaxed; mouth open
7. Close up: eyes, nose, inside of an ear, front paws
8. Next to Prana, or to something of known size. **Prana's own height was never measured. Ask for it too**
9. Ten seconds of phone video of the dog walking

Original files from the phone, no filters, no portrait mode, no screenshots. About 20 per dog is plenty.

## 2. Decide how much each dog needs

| | What it takes | Good for |
|---|---|---|
| **A dog measured like Prana** | all of Part A in `workflow.md`. For Prana this took many rounds; with the tools ready it should go faster | anyone seen close up |
| **A corgi made from Prana** | her shape with other proportions, colours and markings | another corgi at middle distance |
| **A dog in the background** | simple shape, thinner fur | far away, only |

What to expect from other breeds: the head and body are formulas fitted to Prana, so another breed means new curves in `head.js` and `body.js`, not a slider. Facial controls, eyelids, mouth, skeleton and leg movement are a good starting point if the new head is built in the same "eye units" with the same landmarks; expect to adjust them. **Short and medium coats are proven. Long, curly or wiry coats are not:** the fur engine draws a hair as two to five short pieces that follow the combing direction, with a slight wave, and curls or long locks were never tried. Floppy ears are not proven either; the ear is a stiff, upright shell with a bending tip.

## 3. What was built for one dog only, and how it is solved

The first film was written for a single dog. For the scene with Koba all of these places were opened up, without changing the first film.

| Place | How it works now |
|---|---|
| shape, coat, face, bones of one dog | `src/dogs/<name>/` holds only the files in which a dog differs from Prana; `scripts/dogs.mjs` puts them together. A dog sees its own files first |
| `src/fur.js`, `prepare()` | takes a list of dogs. Each has its own light maps, thinning, focus and fur swing (`options.each`); a dog within 2.5 m is drawn into the maps of the others, so they shade each other |
| `src/fur.js`, `render()` | draws the nearest dog first. That is exact while the dogs do not touch; for cuddling, their hairs would need one common order |
| shadow on the ground | one square per dog, joined where they overlap (`joinGround()`) |
| `src/motion.js` | motion blur follows every dog in the list |
| light, camera, thinning of the fur | `src/scene/main.js` |
| acting | one list of directions per dog in `src/scene/timeline.js`, each with its own random numbers, so two dogs never blink together |
| walking | `src/scene/walk.js`: any path, also a curved one; paws are planted in the set |
| rendering | `node scripts/render.mjs --film scene` |
| score | `scripts/scene_music.py` with `scripts/instruments.py`; boof, sniff, lick and paws per dog |
| `src/collar.js` | **still Prana's alone:** a red band whose tag says "PRANA" |

### A safe order

1. Leave the first film alone. Work on a branch or in a new folder; `film-1` stays as it is.
2. **Move first, change nothing.** Put Prana's files into `src/dogs/prana/` and let `buildDog()` take the dog as an argument. `npm run check` must still say "as approved".
3. **Test with two Pranas.** Put a second one beside her, shifted by a metre, with a different coat tone. This proves drawing order, shadows, ground shadow, motion blur and memory before any new dog exists. Look closely where one stands in front of the other.
4. Build the new dogs one at a time. Show each to the owner beside its photos. Go on only after a yes.
5. Rough version of the whole scene: small, thin fur, real timing (`scripts/strip.mjs` does this for the first film). Show it. Story and timing are cheap to change now and expensive later.
6. One full-size still per shot. Show them.
7. Sound.
8. Full render, handed over as something the owner can start, unless they ask you to run it.

## 4. Movement: what exists and what does not

**Exists:** standing, breathing, shifting weight, trotting and small steps along any path with paws that do not slide, turning while walking, head turn and tilt, stretching the neck, gaze, blink, brows, ears that listen one at a time, sniff, lick, pant, bark, smile, a small play bow, wagging, tail up and down, fur that swings after a movement. Two dogs nose to nose, a finger's breadth apart.

**Does not exist:** sitting, lying down, running, stairs, shaking, scratching, a deep play bow with the elbows on the ground, carrying something, two dogs leaning on each other.

Tips:

- Sitting and lying bend the hips far beyond anything tested. Expect to correct how the skin follows the bones (`weights()` in `src/coat.js`), and look at the bare sculpt while doing so.
- Dogs make a scene through **timing between them**: a look, a pause, a reaction half a second later. Plan who looks at whom in every shot.
- Prana's build is long and low, and each step is short. A longer-legged dog needs its own stride length (`STRIDE`) and rhythm.

## 5. Time and memory

Measured for one dog at 1920 × 1080 on two processor cores without a graphics card, one render alone (`lab/frametime.mjs` measures it on any computer):

| Shot | Hairs drawn | Fur | Everything else | One frame |
|---|---|---|---|---|
| house, dog far away | every 12th | 1.0 s | 2.9 s | 3.9 s |
| walk | every 2nd | 4.6 s | 3.6 s | 8.2 s |
| close-up | all | 7.3 s | 4.0 s | 11.3 s |

*Estimate:* one frame takes about 4 s, plus 5 s for each dog at middle distance (1 s far away, 7 s close up). Three dogs at middle distance: about 19 s a frame. A film of 60 seconds has 1800 frames, so about 9 to 10 hours for a single render on such a computer. Several renders side by side divide that, roughly by the number that fits.

Memory for one render is about 3 GB. *Estimate:* each further dog like Prana adds about 0.3 GB in the fur engine for hairs and skin, and 0.2 GB more if it keeps light maps of its own. The engine can address at most 4 GB, enough for about eight such dogs.

A desktop PC with many processor cores is far faster than the computer used here. With 24 cores and 64 GB of memory, `npm run render` starts as many renders as memory allows, 3 GB each. **Measured on 24 December 2026:** the 1125 frames of "Koba Comes Out" (two dogs, garage, both cars) took 16 minutes on the owner's i9-14900K with 64 GB, 15 side by side.

If that is still too slow, in this order:

1. Draw fewer hairs for dogs that are small in the picture. This is one number per dog and frame.
2. Work out light maps less often for dogs that hardly move.
3. Split the drawing of hairs over several processor cores.
4. Move the hairs to the graphics card. This is the largest step by far: a new engine, whose look has to be matched to the approved one.

## 6. What made the first film slow, and how to avoid it

- **Too little checking against photos at the start.** Solve the cameras first; everything else follows.
- **Fixing one place moved another.** Keep `npm run check` and the comparison sheets in the loop.
- **Long silences.** The owner wants to see something early, even if it is rough.
- **Perfecting things nobody sees.** Look at 1080p, at normal speed, before spending an hour on a detail.
