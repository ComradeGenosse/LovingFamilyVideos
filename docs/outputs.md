# Outputs: everything that came out, and how to make it again

## The films

| File | What | Made by |
|---|---|---|
| `film/Prana_Steps_Out_1080p.mp4` | the finished film, 58.5 MB, 15.0 s, 1920 × 1080, 30 fps, H.264 (quality CRF 16), sound AAC 256 kbit/s | `npm run render`, or a double-click on `Render Prana.cmd` on Windows → `out/Prana_Steps_Out_1080p.mp4` |

| `film/Koba_Comes_Out_1080p.mp4` | the scene with both dogs, 37.5 s, 1920 × 1080, 30 fps, H.264 (CRF 16), sound AAC 256 kbit/s. Made on the owner's own computer. 60.2 MB. In this version the small lamp reflections on the blurred cars look like clusters of dots; the code since then draws them as round soft lights, so a new render is slightly better | `npm run scene:render` → `out/Koba_Comes_Out_1080p.mp4` |

`film/` holds the finished ones. A new render goes to `out/` and never overwrites them.

Checked on the first film: 450 frames, right length, size and frame rate, no black or frozen stretch, loudness −17.2 dB on average and −3.8 dB at the peak. The picture was looked at in 25 sample frames. **Nobody but the owner has listened to it.**

The finished scene was checked too: 1125 frames, none frozen, hard jumps only at the seven cuts, loudness −15.4 LUFS, peak −3.5 dB. An overview is in `docs/approved/koba_comes_out_overview.jpg`.

## Pictures that show the approved state

In `docs/approved/`:

| File | What |
|---|---|
| `film_overview.jpg` | 25 moments of the film with time and frame number |
| `frame_060.jpg`, `frame_130.jpg`, `frame_225.jpg`, `frame_313.jpg`, `frame_400.jpg` | one full-size frame from each shot. `npm run check` compares against these |
| `sheet_1_markings.jpg` | photo and model side by side: blaze, nose, nape |
| `sheet_2_eyes_ears_mouth_body.jpg` | the same for eyes, ears, mouth, profile and body |

When the owner approves a new state, replace these files in the same commit.

## What the project itself produces

| Output | Command | Goes to | Time* |
|---|---|---|---|
| Baked shape and coat, bundled code | `npm run build` | `dist/sculpt.js` (38 MB), `dist/film.js`, `dist/lookdev.js` | 1 minute the first time, later 15 s |
| Fur engine, compiled | `npm run native`, then `npm run build` | `src/furwasm.js` | seconds |
| Music, sounds and their exact moments | `npm run music` | `audio/soundtrack.wav`, `audio/events.json` | about 10 s |
| Film frames as pictures | `npm run preview -- 60,225,400` | `frames/p_060.jpg` … | 10 s to start, then 7 to 11 s each |
| Quick look at a movement | `node scripts/strip.mjs 169 281 8` | `frames/strip/` | 2 to 3 s each |
| A part of the film with sound | `npm run render -- --frames 345-449 --name closeup` | `out/closeup.mp4` | about 10 minutes |
| The whole film | `npm run render` | `out/Prana_Steps_Out_1080p.mp4` | about 40 minutes |
| Both dogs and the scene, bundled | `npm run scene` | `dist/scene.js`, `dist/koba/sculpt.js` | 5 s; 20 s after a change of Koba's coat, 80 s after a change of his shape |
| Moments of the scene as pictures | `node scripts/scene.mjs beats 28.7,60 0.5` | `frames/s_0404.jpg` … | 10 s to start, then 5 to 15 s each |
| Quick look at the scene | `node scripts/scene.mjs strip 0 1124 3 0.4` | `frames/strip/` | 4 to 8 s each |
| Music and sounds of the scene | `npm run scene:music` | `audio/scene.wav`, `audio/scene_events.json` | about 10 s |
| The whole scene | `npm run scene:render` | `out/Koba_Comes_Out_1080p.mp4` | 10 to 16 s per picture and processor core on a small cloud computer, so one to two hours there; much faster on a PC with many cores |
| Is it still the approved film? | `npm run check` | screen; differing frames in `frames/check_*.jpg` | 2 to 3 minutes |
| Prana beside her photos | `npm run sheet` | `out/Prana_photo_beside_model.jpg` | 3 to 4 minutes |
| Close comparison of markings, eyes, ears, mouth, body | then `python3 scripts/sheet.py details` | `out/Prana_1_markings.jpg`, `out/Prana_2_eyes_ears_mouth_body.jpg` | seconds |

\* On a computer with two processor cores and no graphics card.

`frames/`, `out/`, `ref/` and `dist/` are not in git. Everything in them can be made again. `photos/` and `film/` **cannot be made again exactly**, so they are in git.

## Saved states

Every step of the work is in the git history. These are the points worth going back to:

The names of the states are git tags on the computer where they were made; they may be missing on GitHub. The commit number always works: `git checkout <number>`, or `git tag <name> <number>` to set the name again.

| Name | Commit | State |
|---|---|---|
| `checkpoint-1` | `ae86122d` | first Prana the owner accepted: measured head, real markings, new ears, eyes and neck |
| `refinement-2` | `5b26a7f5` | new fur engine, facial controls |
| `refinement-3` | `83b4acd0` | coat, ears and nose from new photos |
| `checkpoint-2` | `d5441bb3` | realism pass: true body proportions, light, lens and motion. The owner called it "excellent" |
| `refinement-4` | `d7be1ff1` | nose patch, blaze, nape, eyes, ears, calmer smile |
| `refinement-5` | `6e83deab` | lash lines and closed mouth |
| `film-1` | `64c18bf5` | **the approved film** |
| `koba-1` | `8e012e8` | Koba, round 1: head rejected |
| `koba-2` | `78b2790` | Koba, round 2: new head, mouth, eyes, ears, coat |
| `koba-3`, `koba-approved` | `06c3efc` | **Koba as approved:** measured size, build, legs and tail |
| `scene-1` | | "Koba Comes Out" as first shown in 1080p |
| `koba-1` | `8e012e86` | Koba, first round |
| `koba-2` | `78b27905` | Koba, second round: new head |
| `koba-approved` | `06c3efca` | Koba approved: size and standing |
| `koba-4-approved` | `27ccd9b1` | Koba with thicker legs and calmer movement, approved |
| `scene-1` | `ed81baec` | "Koba Comes Out" finished, garage and both cars, the finished film in `film/` |

The names are git tags in the owner's zip package. They could not be uploaded to GitHub, so use the commit number there. Every commit up to `film-1` is part of `main`; Koba and the scene are on the branch `two-dogs`.

To look at an old state without touching the present one:

```
git worktree add ../prana-checkpoint-2 d5441bb3
cd ../prana-checkpoint-2
npm install
npm run build
```

Then open `lookdev.html`. In states before `film-1`, `npm install` does not bring the browser tool along; add `npm install playwright@1.63.0` if you want to render there.

The generated files in `dist/` were taken out of the history to keep it small (the full history was almost 1 GB, now under 10 MB). `npm run build` makes them again for any tag.
