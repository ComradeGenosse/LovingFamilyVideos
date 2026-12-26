# Nara’s face · 26 December 2026

Branch `nara`, starting at `62f9784`. The owner asked for the “First of all” section only. The face is ready for review. Approval is still open.

## What changed

- `src/dogs/nara/head.js` eases the taper behind and below the eyes. At the fullest part of the cheek the original cheek and temple reductions are eased by 68% and 52% respectively. The effect fades out toward the lips, eyes and ear roots. A sample midway along the cheek gained 0.068 eye units per side. The crown rises up to 0.040 eye units between the ears.
- `measure/nara/warp.py` applies the same change to the measurement mesh. The fitted numbers in `warp.json` still anchor the eyes, smile and ears. Changing those numbers across the whole skull would move these features too.
- `src/dogs/nara/coat.js` gives the cheek a finer, denser nap, softens the tan on her left muzzle and the dark patch at the lip corner, and lifts a small area of hair on the crown. The white blaze retains its traced edges.
- `src/dogs/nara/long.js` moves the main run of long cheek hair back. The first strands are thinner and grow in gradually by density. Cutting every guide short at the boundary left a visible line in the first test.
- `src/dogs/nara/eyes.js` warms the brown of the iris. The pupil, catchlights, lids and eye geometry use their previous settings.

## What still differs, most visible first

1. In `macro_left` the cheek is still darker under the eye and the lower edge is more distinct than in the photograph. In `sit_mexican_rug` a few separate strands still catch the light at the transition to the ruff.
2. The crown has a rounder outline, though the hair between the ears is more orderly than hers.
3. The exposed iris reads brown more easily. The eyes still look darker in some views, especially beside the bright reflections in `in_arms_34`.

The nine numbered items in [the handoff](nara-handoff.md) were outside this pass. None is marked resolved.

## Checks and stills

The photo source was the small cleaned copies in `photos/nara`, prepared with `python scripts/nararef.py`. No sharper set was supplied. All photos, comparison sheets and model pictures remained outside Git.

I checked the bare surface and full hair at the original camera settings. The first trial looked too wide in front. The final shape keeps the eye centres, ear roots, lip corners and sampled lid and lip curves in their previous positions. A local run of the round-trip test with Windows output paths found zero errors over 0.001 eye units among 28,507 vertices. The smallest sampled volume factor was 0.364. The JavaScript and Python mappings agreed within 0.000001 eye units on the test sample.

Full hair at the scripts’ standard sizes yielded 25 views from `scripts/narasheet.mjs`, 14 poses from `scripts/naraposes.mjs`, 18 checks from `lab/hairsheet.mjs` and 11 group pictures from `scripts/trio.mjs` after `node scripts/trio.mjs build`. I also ran `scripts/narasheet.py`, `lab/hairsheet.py` and `scripts/naracards.py`. Compare the two main photos above first. Check `smile_front`, `macro_front`, `macro_34` and `in_arms_34` for width and expression.

### Windows preview note

The shared builder matches a forward slash before a measurement filename. On this Windows checkout the viewer loaded Prana’s camera table, then stopped at the first Nara photo. I used the viewer’s existing `addCam` function in the ignored preview bundle only. After the last build of Nara or the trio, this PowerShell command registers her exact solved cameras for the comparison scripts. A rebuild replaces the bundle.

```powershell
node -e "const fs=require('fs'), {cams}=require('./measure/nara/solution.json'); fs.appendFileSync('dist/nara/lookdev.js','\nfor(const [n,c] of Object.entries('+JSON.stringify(cams)+')) window.addCam(n,c);\n')"
```

### Approved dogs

**`npm run guard` exited 1 on both the original checkout and this revision.** Windows, Intel Core i9-14900K, Node 24.22.3, Playwright Chromium 153.0.8010.12. Ten of 15 frames passed the stored reference comparison. The same five failed both times.

| Film | Frames flagged |
|---|---|
| Prana Steps Out | 400 |
| Koba Comes Out | 183, 309, 506, 703 |

The largest difference was along the garage door jamb in frame 506. It persisted on Linux on this PC with Chromium 159.0.8154.112, the browser version recorded in the reference file. I could not reproduce the original Xeon environment.

For an independent check, I built the untouched sources from `62f9784` in a separate directory and compared SHA-256 hashes on the same Windows PC. All 15 full-size guard JPEGs matched the revision byte for byte. So did `dist/film.js`, `dist/scene.js`, `dist/sculpt.js` and `dist/koba/sculpt.js`. No approved model, shared renderer, camera, guard threshold or reference changed. A passing check against the original references is still outstanding.

**Added by Claude, 26 December 2026:** on the kind of computer that drew the references (Linux, Chromium 159) `npm run guard` passes for this revision, all 15 frames the same to the last bit. The five flagged frames come from the difference between computers.

## Untested

No comparison with the sharper originals, owner approval, movement, fur dynamics, sound checks or film render. The group pictures used the existing still presets. No scene or animation work was done.
