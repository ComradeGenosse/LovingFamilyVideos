# Handoff: Nara's 3D model

For whoever continues the **3D modeling of Nara** (Codex, 26 December 2026) and hands it back to Claude afterwards. Branch: `nara`.

## The job
Finish Nara as still pictures: shape, face, coat, poses. Nothing else. She is recognisable already; what is left is a short list, not a new start. The owner has seen the pictures of this state. He has not approved her, and he has given no list of changes yet: anything he says himself comes before the list below.

**Not part of the job:** sound and music, the story and the scene, animation, any film render, `main`.

## Rules that must hold
1. Read `AGENTS.md` first, then `docs/nara.md` (what makes her Nara, the photographs), then `notes/face.md`, `notes/hair.md`, `notes/body.md` (what was learned).
2. **Prana and Koba are approved and stay exactly as they are.** Do not touch `src/dogs/koba/`, Prana's files directly in `src/`, or `native/fur.c`. `src/fur.js`, `src/dress.js`, `src/furwasm.js` and `src/trio/` are shared: additions only, with no effect unless a dog asks. Never run the guard with `--save`.
3. No generated images or models, no downloaded models, textures or fonts. Everything stays editable code.
4. **The repository is public.** No original photographs or video frames in it, nothing that shows or describes people. Sheets with photographs stay in `out/`, the photographs in `ref/`; git ignores both.
5. Do not change what already fits: the traced borders of the blaze, face colours, eyes, closed mouth and smile, the cameras in `measure/nara/solution.json`, the smooth flanks, nape and white rump.
6. Source lines are very long: a `//` comment in the middle of a line switches off the rest of it. Use `/* */`.

## What still differs from the photographs, worst first
| # | What is wrong | Photographs | Where |
|---|---|---|---|
| 1 | Ears laid back: the fringe hangs too far from the eye. Hers hangs from the front edge of the ear, close to the eye | `macro_front`, `macro_34` | ears and `hang` in `long.js`; why short hair curls there: `notes/face.md` |
| 2 | Sitting: a pale golden band runs along the haunch, and its hair rolls in behind the hind foot | `sit_plants`, `sit_mexican_rug` | hip and knee in `long.js`, `thighFront` in `marks.js`, `drape()` in `native/long.c` |
| 3 | The cheek just below the fold that runs back from the eye should be paler | `sit_mexican_rug`, `macro_left` | `face()` in `coat.js` |
| 4 | Feathers of the forelegs too even: hers are fewer, longer single wisps, some brownish at the elbow | `sit_mexican_rug` | `FEATHER` in `long.js` |
| 5 | Waves on the back have about 1.5 times the contrast of the photograph | `walk_behind` | `BACK` in `long.js` |
| 6 | In profile the opening of the ear hardly shows | `couch_sleep_right`, `macro_left` | `form.js`, `head.js`, ears in `coat.js` |
| 7 | Mouth half open without a smile: the corner sits too high and too far forward | `profile_right_backlit` | `face.js`, `mouth.js` |
| 8 | Below the corner of the mouth the first white locks part like a comb | `macro_left` | cheeks and throat in `long.js` |
| 9 | Body perhaps a little too red (red/green 3.2 against 2.2 in one photograph, 2.7 against 2.5 in another). Judge several photographs before changing it | `sit_mexican_rug`, `walk_behind` | `bodyTan` in `marks.js` |

Two or three rounds are enough: the owner has said that polishing reaches diminishing returns. Stop when the list is done or a change no longer shows at 1080p.

## Set up
Node.js 20 or newer, Python 3. On Windows use `python` for `python3`, and `npm.cmd` if PowerShell refuses `npm`.
```
npm install
npx playwright install --only-shell chromium
python3 -m pip install numpy opencv-python pillow
python3 scripts/nararef.py
node scripts/dogs.mjs nara
```
`nararef.py` prepares the photographs in `ref/nara_clean/` from the small copies in `photos/nara/`. If the owner has put his sharper set there, it keeps those. Only a change in `native/` needs `clang` and `wasm-ld`, then `npm run native`.

## Work
```
node scripts/dogs.mjs nara                                             build her after every change
node scripts/narasheet.mjs "^(front|quarterL)$" "fur=0.35"             quick stills -> frames/n_*.jpg
node scripts/narasheet.mjs                                             all views, full hair
python3 scripts/narasheet.py out/face.jpg 480 smile_front macro_front macro_34 macro_left sit_mexican_rug       photo beside model
node scripts/naraposes.mjs "^(sit|lie|arooo|happy)$"                   poses -> frames/pose_*.jpg
node lab/hairsheet.mjs                                                 body through the photo lenses, sides and poses
python3 lab/hairsheet.py out/hair.jpg                                  the sheet of them
node scripts/trio.mjs build                                            all three dogs, once before the next line and after every change
node scripts/trio.mjs                                                  with Prana and Koba (5 GB of memory)
npm run guard                                                          Prana, Koba and both films unchanged?
```
`slot 1` and `slot 2` in older notes were a queue on another computer: leave them out. The bench `lab/hairctx.mjs`, `lab/hairlab.mjs` writes to `/tmp/coat` and is for Linux and Mac.

Fix one thing, build, look at the picture beside at least two photographs (every photo has its own light), commit with a sentence that says what is different to the eye.

## Handing back
1. `npm run guard` passes (all 15 frames).
2. Draw everything once with full hair: `narasheet.mjs`, `naraposes.mjs`, `trio.mjs build`, `trio.mjs`.
3. Write `docs/nara-handback.md`: what changed to the eye, file by file; what still differs, worst first; the guard's result and on which computer; what was not tested.
4. Update "Where she stands" in `docs/nara.md`, commit, push to `nara`. Do not merge into `main`.
5. Tell the owner it is ready and give him the commit. Claude then draws her again, shows him the new pictures and goes on with sound and scene after his yes.
