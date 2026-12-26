# The scene with all three dogs

**Where it stands (26 December 2026).** The owner approved Nara's look and this scene, watched a rough version with three soundtracks, chose **the cello** for her and said about the howl: "too mechanical lets just remove that from the scene entirely". So nobody howls any more, neither in the picture nor in the music. In its place: she sits down and snaps three times, and at the end all three smile and rock to the music. Do not bring the howl back. Next: he looks at the quick version drawn on his own PC, then starts the full film there. Where the plan further down still speaks of howling, singing or "arooo", this paragraph counts.

## The files

| File | What it does |
|---|---|
| `src/nara-scene/config.js`, `timeline.js` | length, shots, slow motion; what every dog does; the camera; the wind |
| `src/nara-scene/main.js`, `nara-scene.html` | hands one moment after the other to the stage for three dogs (`src/trio/main.js`); the light of each shot |
| `scripts/narascene.mjs` | `build`; `beats 4,12,24 0.4 2` single moments; `rough 0.35 2 2` the film as small pictures in `frames/rough/`, carries on where it stopped |
| `scripts/narascene_events.mjs` | when each paw lands -> `audio/nara_scene_events.json` |
| `scripts/narascene_score.py` | the soundtrack -> `audio/nara/scene_nara.wav` |

Slow motion: her directions for beats 16 to 32 are written on beats 100 to 108, and `world()` in `config.js` leads from the film's time to hers. If the steps change, run the events and the score again. The film: double-click `Render Nara.cmd` (1 quick look, 2 full film), or `node scripts/film.mjs --film nara [--quick]`. Tried on Linux only.

## The idea in three sentences

It starts where "Koba Comes Out" ends: Prana and Koba side by side on the drive, the same evening. A warm gust of wind, and out of the glowing garage comes Nara in slow motion, hair streaming like in a shampoo commercial, while the other two stare. Then she throws her head back like in the owner's video, lets out a very silly "arooo", squeezes in between them, and all three sing.

Joined to "Koba Comes Out" it makes one film of about 75 seconds with all three; it also works alone.

## Shots (80 beats at 128 a minute, 37.5 seconds)

| Shot | Beats | What happens | Music |
|---|---|---|---|
| together | 0 – 8 | Prana and Koba as they ended. Wind in their fur; one ear turns, then the other; both look round | whistle and clarinet hum, a harp shimmers |
| glow | 8 – 16 | The open garage, light from behind: a very fluffy outline with a glowing edge | the band drops out; the first long note of her instrument |
| entrance | 16 – 32 | Slow motion. She trots toward us, every lock swinging a moment after her | half time, her tune; harp runs when the hair swings |
| stare | 32 – 38 | Koba's tail stops in the middle of a wag. Two heads tilt the same way | two plucked notes |
| toss | 38 – 48 | She stops, looks over her shoulder, the fringes at her ears follow; a slow blink | her tune comes to rest |
| arooo | 48 – 54 | Head back, ears flat, a very silly song; then she snaps at the air, three times, exactly on the beat, the way she does in the owner's video | the band trips over its own feet; snap, snap, snap |
| looks | 54 – 60 | Prana looks at Koba. Koba looks at Prana | a question, an answer |
| trio | 60 – 80 | She squeezes in between them and sits. Three heads tilt one after the other, then three noses go up | all three tunes at once |

## What it needs that does not exist yet

Slow motion (time runs at half speed for one dog and the camera; everything is a function of time, so that is one line), light from behind strong enough to make the hair glow, Nara sitting down as a movement, three dogs in one picture for 9 seconds.

Estimate, not measured: "Koba Comes Out" took 16 minutes on the owner's PC. With a third dog and her long hair, about twice as long.
