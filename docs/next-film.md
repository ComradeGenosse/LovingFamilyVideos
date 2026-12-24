# Next film: a longer scene with more dogs

What the owner said: "build on this and make a longer scene with more dogs". That is all that is decided. This page collects what the first film taught, so the next one starts further along.

**Koba is modelled** (`docs/koba.md`); he waits for the owner's yes. His files live in `src/dogs/koba/`, and Prana did not have to move: a dog folder holds only what differs. So step 2 of "A safe order" below is solved another way. Drawing two dogs in one picture (step 3) has not been started; the size sheet lays two separate drawings over each other. Both dogs are modelled at one scale, 25.3 inches to the unit, so nothing has to be resized when they meet.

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

## 3. What is built for one dog only

The film was written for a single dog. These are all the places that need work. None of it has been started.

| Place | Now | Needed |
|---|---|---|
| `src/head.js`, `body.js`, `frame.js`, `coat.js`, `markings.js`, `detail.js`, `photo.js`, `ears.js`, `eyes.js`, `mouth.js`, `nose.js`, `claws.js`, `face.js`, `collar.js`, `dress.js`, `pose.js`, `follow.js`, `dog.js`, and `COAT`, `DOG_SCALE`, `FUR`, `BODY`, `WALK` in `config.js` | constants of Prana | one folder per dog, see below |
| `src/fur.js` | imports eye, jaw and lid positions straight from Prana's `head.js`, and bone weights from her `coat.js` | hand them to `new Surface(…)` as part of the dog |
| `src/fur.js`, `prepare()` | light maps contain one dog and are centred on it. `deep_body()` and `deep_hair()` in `native/fur.c` empty a map before filling it | empty once, then add every dog that is near, so that dogs shade each other. Scale and fur swing (`Fr.scale`, `Fr.lag`) belong to one dog and must be set before each one is worked on. One dog uses 27 of at most 48 maps |
| `src/fur.js`, `render()` | empties the hair picture, draws one dog, finishes | empty once, call `draw()` for each dog, **nearest first**, finish once. Hairs are sorted within one call only. That is exact while the dogs do not touch; for cuddling, their hairs need one common order |
| `src/ambient.js` | the soft shadow on the ground is one square around one dog | a larger square, or one per dog |
| `src/motion.js` | motion blur follows one skin | a list of dogs |
| `src/main.js` | one dog, one key light aimed at her, how thin the fur is drawn is set per shot | per dog; thin the fur by how large the dog is in the picture |
| `src/timeline.js` | one performance, with times in seconds written into it; walking only straight ahead along z | one performance per dog, from its own list of actions and its own random numbers, so that two dogs never blink or step together |
| `src/collar.js` | red band, tag says "PRANA" | colour and name per dog |
| `scripts/bake.mjs` | writes one `dist/sculpt.js` | one file per dog |
| `scripts/render.mjs` | works for any length; notices changes in `film.js`, `sculpt.js`, `index.html` | also watch the new files; new file name |
| `scripts/music.py` | melody written by hand for exactly 32 beats; sounds for one dog | a new score; paws, tag and voice per dog |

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

**Exists:** standing, breathing, shifting weight, trotting straight ahead with paws that do not slide, head turn and tilt, gaze, blink, brows, ears that listen one at a time, sniff, pant, bark, smile, tail, fur that swings after a movement.

**Does not exist:** sitting, lying down, running, turning while walking, stairs, shaking, scratching, a play bow, carrying something, two dogs touching.

Tips:

- `poseBones()` already accepts a sideways position (`x`) and a direction (`yaw`), but the paws are planted for a straight path. For curves, plant each paw in the set and let it stay there until it lifts.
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

A desktop PC with many processor cores is far faster than the computer used here. With 24 cores and 64 GB of memory, `npm run render` starts eight renders side by side; `--jobs 12` asks for more. **This has never been measured.** Try 30 frames first: `npm run render -- --frames 345-374 --name speedtest`.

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
