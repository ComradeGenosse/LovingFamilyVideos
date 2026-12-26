# Golden Hour: walk around Prana, Koba and Nara

A first prototype of a game. The three dogs from the films stand, stroll, sniff, lie down and look at you in a meadow in low evening light, and you move a camera around them. Everything is drawn live on the graphics card with three.js and WebGPU. As in the films there is no generative video and there are no downloaded models, textures or samples.

The dogs are the approved ones. Their shapes, muscles, skeletons, coats and markings are read out of the film project by `bake/`, not modelled again. **Change a dog in the film project, never here.**

## Play

- **Windows:** double-click `Play Golden Hour.cmd` in the main folder. *Never run on Windows so far.*
- **Anywhere, with Node.js 20 or newer:** `cd game`, then `npm start`. Nothing has to be installed for that; the finished game is in `play/`.
- It needs an up-to-date Chrome or Edge with WebGPU and a strong graphics card. Opening `play/index.html` with a double-click does not work, because browsers do not let such a page load its data.

| | |
|---|---|
| drag, wheel | look around, come closer |
| right drag | shift the picture |
| W A S D, Q E, Shift | walk freely, down and up, faster |
| 1 2 3 4, or click a dog | follow Prana, Koba, Nara, all three |
| C | call the dogs: they come and smile |
| O | film camera, moves by itself |
| P | photo: the moment stands still and is exposed like a real photograph, then `Save picture` |
| M, B, R, F, H | menu, benchmark, frame rate, full screen, hide everything |

A game controller and fingers are built in too, but were not tried on real ones.

## How fast it is

Measured on 26 December 2026 on the owner's computer (RTX 5090), with the camera flight of the built-in benchmark, 240 pictures each. Time on the graphics card per picture in milliseconds; 16.7 is enough for 60 pictures a second.

| Setting | Drawn at | Average | Slowest 1 % |
|---|---|---|---|
| Low | 1715 × 965 | 4.5 | 9.8 |
| Medium | 2176 × 1224 | 5.1 | 8.0 |
| High | 2560 × 1440 | 7.2 | 12.4 |
| **Ultra** | 2560 × 1440 | **10.5** | **14.8** |
| Cinematic | 3200 × 1800 | 13.7 | 15.3 |

Running live on Ultra: 103 frames a second on average, but the slowest 1 % at 42, the longest wait 50 ms. The card was not the reason for those (it needed 14.3 ms at most in 99 of 100 frames); the browser sometimes skips a turn. So: 60 on average with room to spare, **not yet a perfectly even 60.** The processor needs about 2 ms per frame. Starting takes 2 to 5 seconds once the 28 MB are loaded.

On a 4K screen Ultra draws 2560 × 1440 and builds the 4K picture from many frames that are each shifted a little.

## What is not there or not tested

- Phones, tablets, and any graphics card other than the RTX 5090. The phone layout was looked at on the computer only.
- Sound. There is none.
- The dogs trot but do not run, jump, bark, play or climb. Only Nara sits and lies down. They stay within about five metres of the middle, and the grass remembers steps only there.
- Now and then two heads touch for half a second when the dogs greet each other.
- Bark on the trees is plain when you stand right in front of it. The owner said not to worry about the surroundings; the dogs and the camera come first.

## Where things are

| | |
|---|---|
| `src/main.js` | the game: start, one frame, settings, photo, benchmark |
| `src/game/` | `eye.js` the camera, `ui.js` everything written on the screen, `film.js` film camera and benchmark flight |
| `src/dog/brain.js` | what each dog wants and how the paws step; `WHO` at the top holds the three temperaments |
| `src/dog/herd.js`, `dogs.wgsl.js` | bends the dogs, moves and lights every hair. `parts.wgsl.js`: skin, eyes, nose, mouth, collar |
| `src/dog/film/` | the film's own movement code. **Generated** by `bake/poselib.mjs` |
| `src/world/` | meadow, trees, flowers, sky, air |
| `src/engine/` | renderer, shadows, light, lens and colour; `quality.js` holds the settings from Low to Cinematic |
| `play/` | the finished game. **Generated**: `npm install` once, then `npm run build` after a change in `src/`. `play/data/` comes from `bake/` |

After a dog has changed in the film project: `node bake/extract.mjs .. prana` (or `koba`, `nara`) and `node bake/poselib.mjs ..`

## Try things without a graphics card

`node scripts/shot.mjs out.png 'w=960&h=540&q=test'` draws one picture on the processor. It takes minutes and shows only whether something is right, not how fast it is. In the running game, `GH` in the browser console draws single moments: `GH.game.manual = { pos: [0.3, 0.34, 2.3], at: [0, 0.26, 0], focus: 2.1 }`, then `await GH.run(60)`. `await GH.run(240, { fly: 24, timed: true })` gives the times in the table above.

## Traps that cost time

- **A shadow picture that is never emptied.** three.js draws no more corners than the list of places has, so the triangle that should have wiped the shadows drew nothing. Every shadow ever cast stayed, and the longer one played, the duller everything became. Look at the game again after some minutes of play, not only at the first frame.
- **`//` in the middle of a long line** switches off the rest of the line, as in the film project.
- **One random number per hair, not per pixel.** With the same number for all hairs of a pixel, long coats turn see-through from afar.
- **three.js switches shadow lookups off on every Android phone.** `makeRenderer` in `engine/stage.js` switches them on again; without that the screen stays black.
- **Short coats lie flat.** Shading them like long ones makes white muzzles grey in full sun.
