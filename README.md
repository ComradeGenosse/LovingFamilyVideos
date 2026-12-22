# Prana Steps Out: editable three.js project

15 seconds, 1080p, 30 FPS. Everything is code: no generative video, no downloaded models, textures or samples.

## See it live
Open `index.html` in Chrome (double-click works). `lookdev.html` shows Prana alone in neutral light, for working on the character.

## Change things
| I want to change… | File |
|---|---|
| coat colours, fur amount, tempo, when the door opens | `src/config.js` |
| acting: blinks, head tilts, ears, walk; camera moves | `src/timeline.js` |
| head shape, ears, eyelids, mouth, nose (measured from her photos) | `src/head.js` |
| neck, chest, body, legs | `src/body.js` |
| what grows where: fur length, direction, colour | `src/coat.js` |
| her face markings, read off the photos | `src/markings.js` (made by `measure/`) |
| hair strands and fur shading | `src/fur.js` |
| eyes, tongue, collar, assembly | `src/dog.js` |
| face and body poses | `src/pose.js` |
| the house, garage, porch, garden | `src/house.js` |
| lighting for each shot | `LOOK` in `src/main.js` |
| depth of field, glow, colour grade | `src/post.js` |
| music and sound effects | `scripts/music.py` |

## Rebuild and export
Needs Node 20+, FFmpeg, and Python 3 with numpy and scipy (Python is only for the music).

    npm install
    npm install playwright && npx playwright install chromium
    npm run build                      # after any change in src/ (re-sculpts Prana if her shape changed)
    npm run preview -- 0,90,240,420    # still frames into frames/
    npm run render                     # everything -> out/Prana_Steps_Out_1080p.mp4

With a graphics card, set the environment variable `GPU=1` before `npm run render`.
