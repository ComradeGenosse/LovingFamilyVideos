# Workflow: how the film was made

The order below is the one that worked. Each step names what goes in, what to run, what comes out, and how to tell that it is good. Run all commands from the project folder.

```
photos ─► marked points ─► solved cameras ─► shape ─► markings, colours, hair direction ─► coat
                                               │                                             │
                                               └────────────► comparison with the photos ◄───┘
                                                                     │  owner says yes
story ─► acting and camera ─► stills and motion test ─► owner says yes ─► sound ─► full render ─► film
```

## Part A: building a dog from photos

Do this once per dog. For Prana it took most of the work, in several rounds.

| # | Step | In | Run or edit | Out | It is good when |
|---|---|---|---|---|---|
| 1 | Choose photos | `photos/` | look at all of them; pick about 12 sharp ones of the head from different directions, plus two of the whole dog standing | a list with short names | left, right, front, above and three-quarter views are all covered |
| 2 | Mark points | the chosen photos | `measure/landmarks.py`: pixel positions of eye corners, nose, nostrils, mouth corners, bases of the ears. `lab/gridcrop.py` enlarges a part of a photo with its pixel grid | points for each photo | each point can be found again within a few pixels |
| 3 | Solve cameras | the points | `python3 measure/solve.py` | `measure/solution.json`: where each photo was taken from, its lens, and the points in 3D. **It starts from nothing: cameras added later in step 4 are lost, so commit first** | `python3 measure/overlay.py` draws circles that sit on the marked crosses (`ref/overlay.jpg`) |
| 4 | Add further photos | points, or places on the model | `lab/pnp.py`, `lab/pnp3.py`, improved with `lab/refit.py` | more cameras in the same file | the outline of the model sits on the photo |
| 5 | Whole-body cameras | two standing photos | `python3 measure/bodycam.py` | `measure/body.json`: cameras, and how long her back is | paws and back line up |
| 6 | Shape the head | cameras, photos | `src/head.js`: curves read off the photos with `lab/pick.mjs`; `src/body.js` for neck, trunk, legs, paws | the sculpt; `npm run build` | `lookdev.html?bald=1` already looks like the dog without any fur |
| 7 | Markings | cameras, photos | `node measure/grid.mjs`, `python3 measure/markings.py`, `python3 measure/bake_markings.py`; fine borders traced by hand at the top of `src/coat.js` | `src/markings.js` | `lab/marks2.mjs` with `lab/marks2.py` draws the model's white border onto the photo and it fits |
| 8 | Fine colour and hair direction | cameras, photos | `node measure/eyegrid.mjs`, `python3 measure/tint.py`, `python3 measure/flow.py`, `python3 measure/bake_detail.py` | `src/detail.js` | hair flows the way it does in the photos (`ref/flow.jpg`) |
| 9 | What still differs in colour | pictures of the model through the photos' cameras | `node scripts/sheet.mjs`, `node measure/residual.mjs`, `python3 measure/residual.py`, `python3 measure/bake_photo.py more` (the first time `new`) | `src/photo.js` | the differences shrink from round to round |
| 10 | Inside of the ears | the same, after `measure/residual.mjs` | `node measure/ears.mjs`, `python3 measure/ears.py` | `src/ears.js` | folds and pink skin sit where the photos show them |
| 11 | Coat | all of the above | `src/coat.js`: length, density, lift, direction and colour for each place; `native/fur.c` for how a hair is shaped and lit | about 1.83 million hairs | single hairs, soft borders, no felt or plastic look |
| 12 | Eyes, nose, mouth, collar | close-up photos | `src/eyes.js`, `src/nose.js`, `src/mouth.js`, `src/collar.js` | | see "What made her look alive" below |
| 13 | Compare | photos | `npm run sheet`, then `python3 scripts/sheet.py details` | sheets in `out/` with photo and model side by side, same lens, similar light | someone who knows the dog recognizes it at once |
| 14 | **Owner's yes** | sheets, stills | | git tag | the owner says so |

Steps 7 to 10 were repeated whenever the shape or the cameras changed, because they look colours up through the cameras.

Every command of steps 3 and 5 to 10 was run once more on 23 December 2026, on a copy of the project with the photos as they are now, and worked. The last look of Prana also contains many corrections by hand in `src/`, so running the steps again changes her colours slightly. Do that on a branch.

**Raw results are kept** in `measure/raw_*.np*`, so colours can be baked again without the photos.

### What made her look alive

- **Eyes:** eyelids with a real thickness, a pale moist lower edge, a dark lash line, a visible dark brown iris, one small point of light in each eye. Too much gloss looked like glass beads.
- **Ears:** thin and hollow with cartilage folds, not solid paddles. Light shines through the skin.
- **Mouth:** corners that lift and push the cheeks up. The lower jaw turns around its real joint. Gums, flat front teeth and small canines sit inside the lips.
- **A quiet, lopsided resting smile** that is never quite still.
- **Asymmetry everywhere:** markings, ears, brows, gaze.

## Part B: making the film

| # | Step | In | Run or edit | Out | It is good when |
|---|---|---|---|---|---|
| 15 | Set | the night photo of the house | `src/house.js`, in true metres | house, garage, porch, garden | proportions match the photo |
| 16 | Timing | the music's tempo | `src/config.js`: 128 beats per minute, cuts on beats | `CUTS`, `SHOTS`, `DOOR`, `WALK` | cuts and footsteps land on the beat |
| 17 | Acting and camera | the story | `src/timeline.js` | `pose(t)`, `camera(t)`, `doorOpen(t)` | `node scripts/strip.mjs 169 281 8` shows the movement quickly in small, thin-furred pictures (`frames/strip/`) |
| 18 | Light for each shot | stills | `LOOK` in `src/main.js` | | her coat keeps its real colour in every shot |
| 19 | Stills | | `npm run preview -- 60,130,225,313,400` | `frames/p_*.jpg` | look at the busiest moments at full size |
| 20 | Motion test | | `npm run render -- --frames 345-449 --name closeup` | `out/closeup.mp4`, with sound | nothing flickers, slides or pops |
| 21 | **Owner's yes** | stills, motion test | | git tag | |
| 22 | Sound | the exact moments of paw-falls and door | `npm run music` | `audio/events.json`, `audio/soundtrack.wav` | sounds land on the picture |
| 23 | Full render | everything | `npm run render`, or a double-click on `Render Prana.cmd` | `out/Prana_Steps_Out_1080p.mp4` | 450 frames, 15.0 s, no black or frozen stretch |

If the timing changes, run `npm run music` again: the paw-fall sounds come from the performance, but the melody is written by hand to 32 beats.

### The five shots

`docs/approved/film_overview.jpg` shows them.

| Shot | Time | Frames | What happens | Camera |
|---|---|---|---|---|
| house | 0 – 2.81 s | 0 – 84 | The house at night. At 1.25 s the garage door starts to rise, warm light spills out | glides in from the street |
| reveal | 2.81 – 5.63 s | 85 – 168 | Prana peeks under the door, her ears pop up on beat 8, she tilts her head and smiles | low, close to the ground |
| walk | 5.63 – 9.38 s | 169 – 281 | She trots out, steps on the beat, looking around | swings from her left to her right |
| side | 9.38 – 11.48 s | 282 – 344 | She trots past | low, from the side |
| closeup | 11.48 – 15 s | 345 – 449 | She stops, blinks, tilts her head twice, gives one small bark, and smiles | slowly comes closer; fades out |

## How long things take

Measured on a cloud computer with two processor cores and no graphics card.

| | |
|---|---|
| `npm run build` after a change of shape or coat | about 1 minute the first time, later about 15 s |
| one full-size frame with one dog | 7 to 11 s, alone on the computer |
| the full 15 s film, two renders side by side | about 40 minutes |
| memory for one render | about 3 GB |

About 60 % of a frame is fur, worked out on one processor core. More cores help by running more renders side by side (`--jobs`). `--gpu` lets a graphics card draw everything but the fur; it was hardly used, and the picture can then differ a little.
