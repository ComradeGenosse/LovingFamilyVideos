# Prana film project: start here

This guide is for whoever continues the project: Codex, Claude, any other AI, or a person. It assumes you know nothing about the conversations that came before. Everything they decided is in this folder.

## What this is

"Prana Steps Out" is a finished 15-second 3D film. The owner's real corgi, Prana (she/her), peeks under the opening garage door of the owner's real house, trots down the driveway, tilts her head and smiles into the camera.

A second scene, **"Koba Comes Out"** (37.5 s), has both of the owner's corgis in it: Prana and Koba (he/him).

All of it is code: three.js, shapes made from formulas, a fur engine written for this film, music worked out sample by sample. There is no generative video model, and there are no downloaded models, textures or samples.

| | |
|---|---|
| Finished film | 15.0 s, 1920 × 1080, 30 frames per second, H.264 with sound; approved on 23 December 2026 ("yay we love it!") |
| Approved state | `film-1`, commit `64c18bf5`; pictures of it in `docs/approved/` |
| Koba, the second dog | approved on 24 December 2026 after three rounds ("that looks great go aehad nad render the scene please!"), his thicker legs and calmer movement in a fourth ("movement and legs are way better now"), tag `koba-4-approved`; `docs/koba.md`. **Keep him as he is, like Prana** |
| The scene with both dogs | "Koba Comes Out", **finished on 24 December 2026**: `film/Koba_Comes_Out_1080p.mp4`, tag `scene-1`; `docs/koba-comes-out.md` has the story, the files and how to change it. The owner approved the full render on 24 December 2026 ("looks good proceed with render"); it was made on his own computer in 16 minutes. It plays in his real garage with both cars, built from photographs: `docs/garage.md` |
| Nara, the third dog | **look approved by the owner on 26 December 2026 ("yeah its soft enough this works")**; her scene exists as a rough version only (`src/nara-scene/`, `scripts/narascene*`), her instrument is the cello, and there is no howling (he asked to remove it); `Render Nara.cmd` draws it: `docs/nara.md` (state, files, what still differs), `docs/nara-scene.md` (idea for her scene), `docs/team.md` (how several helpers worked at once) |
| The game | "Working title" (its first prototype was called "Golden Hour"), branch `game`, folder `game/`, live with three.js and WebGPU. The meadow, where one walks a camera around all three dogs, is approved ("its great!", commit `c984496`). Since then the first build one can play: a block room with Prana and Koba, to tune how it feels, and the signature effect: whoever leaves is drawn hair by hair into a small black star, and the next dog bursts out of it (`game/design/signature-effect.md`). **Next job in the game: change that effect, following `game/design/signature-effect-plan.md`** (planned and agreed on 27 December 2026, nothing of it built). Work on branch `game`; `main` does not have the game. `game/README.md` has everything, `game/design/README.md` the game design, one file per topic, with what is decided and what is only proposed; **the dogs in it are read out of this project, so change them here, not there** |
| Next | **another dog.** `docs/next-film.md` says what to ask for and what to change, `docs/koba.md` how the last one was made. `docs/start-prompt.md` is the text for a new chat |

## The owner's rules

These come from the owner's own messages. `docs/decisions.md` has the full wording.

1. **No generative video models. Keep the project editable.** The code stays the source of the film.
2. **Show first, render later.** Present each new or changed dog as stills beside its photos and wait for the owner's yes before any full render.
3. **Protect what is approved.** Set a git tag before changing an approved state. Do not change Prana's proportions.
4. **It has to be that dog**, one that "someone who knows her would immediately recognize". Compare with the photos through the same lens. Never hide a wrong shape with camera angle, light or extra fur.
5. **Work on what shows** at 1080p during normal playback.
6. **Do not keep the owner waiting.** Send drafts early. If a long job is one command, hand over a version that runs with a double-click or a single line, with nothing to fill in, and let the owner run it, unless they ask you to. Renders run on the owner's own PC, at full speed, without holding back for games. Once you say it is ready, leave it alone.
7. **Say plainly what you did not test.**

Also keep to this: this repository is public, and the owner is fine with the dogs and the house being seen. Other people are a different matter. Their faces are covered in the photos here; do the same with new photos before adding them. Remove place data from photos and videos. The garage photographs (licence plates, neighbours) stay out, and so do badges and plates on the cars.

## Run it

You need Node.js 20 or newer. FFmpeg comes with `npm install`. Python 3 with numpy and scipy is needed only for the music, and with opencv-python and pillow for the comparison sheets.

```
npm install                                         once
npx playwright install --only-shell chromium        once: the browser that draws the frames
npm run build                                       after any change in src/
npm run preview -- 60,225,400                       film frames as pictures: frames/p_060.jpg …
npm run check                                       is it still the approved film? compares five frames
npm run dogs                                        builds the other dogs (src/dogs/); koba.html then shows Koba with a double-click
npm run koba                                        builds Koba and draws his stills: frames/k_*.jpg
npm run render                                      the whole film: out/Prana_Steps_Out_1080p.mp4

npm run scene                                       the scene with both dogs: build it after any change in src/
node scripts/scene.mjs beats 28.7,60 0.5            moments of it as pictures: frames/s_0404.jpg …
npm run scene:music                                 its score and sounds, after a change of timing
npm run scene:render                                the whole scene: out/Koba_Comes_Out_1080p.mp4
```

Run every command from the project folder. `index.html` plays the film live in Chrome, `scene.html` the scene with both dogs. `lookdev.html` shows Prana alone and `koba.html` Koba, to turn and look at closely. All open with a double-click once `dist/` exists.

In a copy from a git repository, `dist/` is missing because it is generated: run `npm install`, then `npm run build`.

## Where things are

| Folder or file | What is in it |
|---|---|
| `src/config.js` | length, tempo, cuts, door times, coat colours, her size: the numbers people change most |
| `src/timeline.js` | the performance: her acting, the door and the camera, as plain functions of time |
| `src/head.js`, `body.js` | her shape, as formulas fitted to measurements |
| `src/coat.js` with `markings.js`, `detail.js`, `photo.js`, `ears.js` | what grows where, in which colour and direction. The last four are data read off her photos by `measure/` |
| `src/fur.js`, `native/fur.c` | the fur engine; `furwasm.js` is the compiled form |
| `src/face.js`, `pose.js` | 35 facial controls; how an acting state becomes joints and muscles |
| `src/dog.js` | puts one complete dog together |
| `src/scene/` | the scene with both dogs: story, acting, walking, camera and light (`docs/koba-comes-out.md`) |
| `src/dogs/koba/` | what is different about Koba. Files that are not there are taken from Prana; `scripts/dogs.mjs` explains how |
| `src/house.js`, `main.js`, `post.js`, `motion.js` | the set, the light of each shot, lens and colour, motion blur |
| `scripts/` | build, preview, check, render, music, comparison sheets |
| `measure/` | how the photos were measured: marked points, solved cameras, colour maps |
| `lab/` | small tools for looking closely; `lab/README.md` lists them |
| `docs/` | workflow, inputs, outputs, decisions, next film |
| `photos/`, `film/` | photos of both dogs and both finished films. |
| `game/` | the game with all three dogs (branch `game`), a project of its own |

`README.md` has a longer table, "I want to change…".

**Generated, never edit by hand:** `audio/scene.wav`, `audio/scene_events.json`, `dist/`, `src/furwasm.js`, `src/markings.js`, `src/detail.js`, `src/photo.js`, `src/ears.js`, `audio/soundtrack.wav`, `audio/events.json`.

## How one frame is made

`renderAt(t)` in `src/main.js` can draw any moment on its own, because everything is a function of time and nothing is remembered from the frame before.

1. `timeline.js` gives the camera, the door and Prana's acting state at time `t`.
2. `pose.js` turns the state into joint angles and facial controls. `fur.js` bends the skin and everything attached to it.
3. The surroundings are looked at from where she stands and boiled down to 14 soft lights (`ambient.js`).
4. The fur engine works out how far each light reaches into the coat and lights the skin.
5. three.js draws the set, skin, eyes, nose, mouth and collar.
6. The fur engine draws the hairs over that picture, on the processor, nearest hair first.
7. Motion blur, focus, glow and colour.

**Axes and sizes.** The set is in metres: y is up, the garage door stands at z = 0, the driveway runs toward +z, and x = 0 is the middle of the left garage door. Prana faces +z and +x is her left. She is modelled larger and scaled by `DOG_SCALE` (0.66), which makes her about 30 cm tall at the shoulder. Her head is modelled in "eye units": 1 is the distance between the outer corners of her eyes, and the origin lies midway between them.

## How to change something safely

1. `git status` should be clean, and `npm run check` should say "as approved".
2. Change one thing. Run `npm run build`. After a change of shape or coat it takes about a minute the first time, later about 15 seconds.
3. Look at it: `npm run preview -- <frames>`, `lookdev.html`, or `npm run sheet` for a comparison with the photos.
4. If the change was meant to leave the film alone, run `npm run check` again.
5. Commit with a sentence that says what is different to the eye. Tag what the owner approves.
6. Add a line to `docs/decisions.md` after every round with the owner, and correct any document that is no longer true.
7. To hand the whole project on as one file, zip the folder without `node_modules/`, `tools/`, `frames/`, `out/`, `ref/` and `dist/cache/`. Keep `.git/`, `dist/`, `photos/` and `film/`.

## Traps that cost time before

- **Source lines are very long.** A `//` comment put into the middle of a line switches off the rest of it. Use `/* … */`.
- **Fur hides mistakes in the shape.** Look at the bare sculpt too: `lookdev.html?bald=1`. That is how gaps beside the chin and gums poking through the jaw were found.
- **Judge by measuring, not by eye.** The first version was modelled by eye and rejected as "cursed". It became Prana once each feature was measured in photos with a solved camera.
- **Do not take colours from one photo.** Each photo has its own light. Compare the tan with the white fur beside it, and use several photos.
- **Browser flags matter.** `scripts/browser.mjs` uses `--use-angle=swiftshader-webgl`. Plain `swiftshader` takes about twice as long.
- **Work out the fur swing before posing a dog.** `followThrough()` moves the bones; done after the pose, eyes and collar float beside the dog.
- **Memory.** One render needs about 3 GB. `scripts/render.mjs` picks how many run side by side from the free memory.
- **A stopped render is not lost.** Run the same command again and it carries on. Finished pieces are in `out/pieces-…`; any change to the film starts a new set.
- **White hair can glitter.** The share of light bounced between hairs is limited to 0.92 in `native/fur.c`; higher values give coloured specks.
- **The letters on her tag** are written with a font of the computer: DejaVu Sans if it is there, otherwise Arial. On another system they can look a little different, and `npm run check` may point at the tag.
- **On Windows**, PowerShell may refuse `npm` because of its script policy. `node scripts/film.mjs` does the same as `npm run film`. `npm run music`, `npm run sheet` and the tools in `lab/` call `python3` and were only used on Linux.

## The owner's PC

Windows, Intel i9-14900K, 64 GB of memory. "Koba Comes Out" took 16 minutes there with 15 renders side by side; a render keeps about one core busy and needs 3 GB. At the first run the last step, joining the pieces, failed on Windows (FFmpeg did not find the pieces next to a list given with its whole path). It now runs from inside that folder; **this fix is tested on Linux, not yet on Windows.**

## Read next

- `docs/workflow.md`: how the film was made, step by step, with the command, input and output of each step
- `docs/inputs.md`: every photo and what it was used for, other sources, versions of the tools
- `docs/outputs.md`: every file that came out and how to make it again
- `docs/decisions.md`: what the owner asked for in each round, what was approved, what is still not perfect
- `docs/koba.md`: how Koba was made; `docs/koba-comes-out.md`: the scene with both dogs
- `docs/next-film.md`: more dogs and a longer scene: what to ask for, what to change in the code, how long it will take
