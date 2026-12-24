# "Koba Comes Out": the scene with both dogs

37.5 seconds, 1920 × 1080, 30 frames per second, 80 beats at 128 beats a minute. The same house, evening, lens and music style as the first film, and Prana exactly as approved there.

The story was suggested to the owner together with the third round of stills, and he said: "that looks great go aehad nad render the scene please!" (24 December 2026).

> Prana trots out and waits, and Koba peeks around the garage door. He comes out wagging, and they end side by side with a head tilt.

## The eight shots

Times are in beats; one beat is 0.469 s. Frame = beat × 14.06.

| Shot | Beats | Seconds | What happens | Camera |
|---|---|---|---|---|
| house | 0 – 9 | 0 – 4.2 | Evening. Both garage doors go up, the left one first. Prana stands behind the left car and sets off | glides in from the street |
| out | 9 – 17 | 4.2 – 8.0 | She trots down the drive, pleased with herself | walks backward in front of her and round her |
| wait | 17 – 27 | 8.0 – 12.7 | She stops. Nobody behind her. She looks at us, looks back, tilts her head at us, and calls into the garage: boof | low, slowly nearer |
| peek | 27 – 39 | 12.7 – 18.3 | Nobody between the two cars. A nose, one eye, two ears. He ducks away, comes creeping back, tilts his head and smiles | at the door post, slowly nearer |
| call | 39 – 47 | 18.3 – 22.0 | Over her shoulder: she tilts her head, he tilts his; she the other way, he too; and out he comes | behind her; the focus goes from her to him |
| koba | 47 – 54 | 22.0 – 25.3 | He trots out, tail up and wagging | in front of him, round to the other side |
| meet | 54 – 63 | 25.3 – 29.5 | Nose to nose, sniffing. He kisses her on the nose, she pulls back, he bows: play with me | from the side, in front of the evening sky |
| pair | 63 – 80 | 29.5 – 37.5 | Side by side. She looks at him, he looks at her, both look at us. She tilts her head, he copies her, then both together. He goes boof, she stares at him, and both smile | in front of them, slowly nearer |

## Where things are

| File | What is in it |
|---|---|
| `src/scene/config.js` | length, tempo, on which beat each shot starts, when the door moves, where the paws of each dog stand |
| `src/scene/timeline.js` | **the performance**: what each dog does, written as directions in beats, and the camera |
| `src/scene/actor.js` | turns directions into a pose. The list of everything a dog can be told is at its top |
| `src/scene/walk.js` | trotting and small steps along any path, also a curved one. Each paw is planted in the set and stays there until it lifts, so nothing slides |
| `src/scene/main.js` | draws it; the light of each shot is in `LOOK` |
| `src/dogs/koba/follow.js` | how Koba's fur, ears and tail swing |
| `scripts/scene.mjs` | build, single pictures, quick look at a movement |
| `scripts/scene_events.mjs`, `scene_music.py`, `instruments.py` | the moments the sound has to hit, the score, the little band and the dogs' noises |
| `scene.html` | plays the scene live in Chrome |

## Change it and look at it

```
npm run scene                                    after any change in src/: builds both dogs and dist/scene.js
node scripts/scene.mjs beats 28.7,35.2,60 0.5    these moments as pictures, half size: frames/s_0404.jpg …
node scripts/scene.mjs strip 0 1124 3 0.4        every third frame, small and with thin fur: frames/strip/
npm run scene:music                              after a change of timing or music: audio/scene.wav
npm run scene:render                             the whole scene: out/Koba_Comes_Out_1080p.mp4
npm run scene:render -- --frames 380-548 --name peek      one shot, with its sound
```

On Windows, a double-click on `Render Koba.cmd` renders the whole scene and fetches what it needs.

`npm run scene:render` carries on where it stopped, like the render of the first film.

Directions look like this: `roll: [[69, 0], [69.6, -0.36], [71.6, -0.35], [72.2, 0.34]]` means "head straight at beat 69, tilted by beat 69.6, held, tilted the other way by 72.2". Moments are lists of beats: `boofs: [75.0]`, `blinks: [[64.6], [67.7]]`.

The paw sounds follow the performance by themselves. The melody is written by hand to 80 beats.

## Sound

Prana's voice in the music is the whistle, with her tune from the first film. Koba's is a small clarinet, and his tune has the wag in it: two notes back and forth. In the call and at the end the instruments ask and answer exactly when the heads tilt.

## What two dogs needed in the engine

- **One picture.** `FurPass` in `src/fur.js` takes a list of dogs. The near one is drawn first, then the one behind; that is exact as long as they do not cuddle.
- **They shade each other.** A dog within 2.5 m is drawn into the light maps of the other (`deep_more()` in `native/fur.c`), and their shadows on the ground are joined.
- **Each has its own thinning, fur swing and focus** (`options.each`). How many hairs are drawn follows from how large the dog is in the picture.
- **The fur swing has to be worked out before a dog is posed**, because working it out moves the bones. The other way round, eyes and collar float beside the dog.
- **One fur density per dog and shot**, worked out from the moment the dog is nearest. When it followed the camera instead, the fur changed its pattern in the middle of a shot.
- **A soft foreground.** Seen over her shoulder, Prana is out of focus right in front of the lens, and her outline has to melt over the sharp garage behind her (`foreground` in `src/post.js`, used in the shot "call" only).
- Motion blur (`src/motion.js`) follows every dog in the list.
- **A wag stays in the rear.** `rear` in `pose.js` swings the rump round the shoulders; chest and head keep still. When the whole dog swayed with the tail, it looked like a jitter from the front.

## Not perfect, not tested

- The double-click version ran on the owner's Windows PC: all frames in 16 minutes, but the last step (joining the pieces) failed and was done by hand. It has been changed since; **not yet tested on Windows.** `scene.html` in a browser window was never tried; the scene is made for rendering, not for live playback.

The first film comes out the same as before: `npm run check` says "as approved", with no difference at all.
