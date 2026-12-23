# Inputs: everything that went into the film

There are four kinds: the owner's photos, the owner's words, sounds and shapes made from nothing but code, and the tools. Nothing else was used: no downloaded models, textures, samples or fonts, and no output of a generative image, video or music model.

## 1. The owner's photos

38 photos in `photos/`: 37 with Prana, one of the house. The scripts look in `photos/`; the setting `PHOTOS=folder` points them somewhere else. The film builds and renders without the photos, because the measurements are in `measure/`.

About these copies: they have the full size of what the owner sent and were saved as JPEG at quality 96 (`grass_portrait` is the file exactly as sent). They carry no location data. **In five of them people's faces are covered with a grey area** (marked "covered" below), and in `profile_over_sofa_back` the whole person. A computer screen (`bed_looking_at_hand`) and an envelope (`car_beside_roses`) are covered too. The owner has the untouched originals.

"Camera" is the short name in `measure/solution.json` (head) or `measure/body.json` (whole body). A photo with a camera can be laid exactly over the model.

### Measured: these shaped the model

| Photo | Camera | Shows | Used for |
|---|---|---|---|
| `grass_portrait` | grass | face from the front in neutral daylight | **the most important one:** coat colours, closed mouth, eyes, both ears, hair direction |
| `face_closeup_window` | macro | face very close, light from a window | pink patch above the nose, freckles, eyelids, iris |
| `bed_from_front_above_sun` | top | head from the front and above, sun | shape of the white blaze, thin white line between the ears, nose from above |
| `true_profile_right_sun` | side | exact side view of the head, her right | length and height of the muzzle, lips, chin, forehead |
| `open_smile` | smile | wide open smile, heart stickers; covered | teeth, gums, tongue, corners of the mouth. The model smiles more quietly, as the owner asked |
| `cushion_mouth_closed` | cute | mouth closed, slight lopsided smile, pink light | her resting expression, the "colorful cushion" photo in the owner's messages. Not for colours |
| `office_sofa_three_quarter` | office | from her front left | shape of cheek and muzzle; also shows the terrier |
| `red_ball_head_low` | ball | head low, from her left | muzzle, ear, red and black collar, bone-shaped tag |
| `sofa_with_terrier` | sofa | calm face, from above | face at rest; also shows the terrier |
| `shark_costume_looking_up` | shark | looking up, from the front | both ears, wide forehead |
| `car_red_harness` | car | in the car, ears wide | sharp eyes, spread of the ears |
| `car_beside_roses` | roses | head resting, 12 megapixels | right eye, single hairs |
| `profile_over_sofa_back` | profile | half profile, her right; covered | muzzle from the side |
| `asleep_on_side` | sleep | asleep, her right | closed eyelids, length of the muzzle |
| `grey_blankets` | grey | head tilted, among blankets; covered | proportions from above |
| `nape_from_behind` | nape | back of the head and neck | backs of the ears, white neck. This camera is only approximate |
| `standing_right_side` | right (body) | whole dog standing, her right, from above | length of the back, legs, shoulder marking |
| `standing_left_side` | left (body) | whole dog standing, her left, from behind | the same from the other side, rump and thighs |

### Looked at, not measured

| Photo | Shows | Helped with |
|---|---|---|
| `back_from_above` | back and nape from above | colour and hair direction on the back |
| `right_ear_and_cheek_sun` | right ear and cheek, sun | folds and skin inside the ear |
| `head_down_sun` | crown and right ear from above, sun | hair on the crown, base of the ear |
| `car_face_sun` | face close up in the sun, red harness | inside of the ear, eyes in hard light |
| `looking_down_small_crop` | head lowered, small picture | cheek and ear from the left |
| `yawning_in_basket` | mouth wide open | how far the jaw opens |
| `looking_back_over_shoulder` | sitting, seen from behind | haunches, back |
| `bed_left_profile` | lying, left profile; legs of a person | left side of the head |
| `bed_looking_at_hand` | lying, from behind right; a hand | shoulders, ruff |
| `sitting_looking_up_left` | sitting on a carpet; tip of a shoe | chest and ruff |
| `striped_cushion` | lying, from above | markings on the forehead |
| `basket_from_above`, `bed_front_far`, `bed_from_above_far` | whole dog from above | proportions |
| `leather_sofa_with_white_pet` | lying on a leather sofa beside a white pet | front legs |
| `christmas_profile_dark` | profile in dim light | outline |
| `evening_sofa` | in dim light beside a person, no face | nothing in particular |
| `held_in_arms`, `on_shoulders` | carried by people; covered | size next to a person |

### The house

`house_at_night` is the only picture of the house. It shows the front at night, with the lamps on. `src/house.js` was built from it by eye in plausible true sizes: doors 2.70 × 2.36 m. **No camera was solved for it, and no real measurement of the house is known.** Everything the photo does not show is invented or missing: there is no back and no side yard, the rooms behind the windows are only hinted at, and the inside of the garage is made up.

### Other pets in these photos

They may matter for a film with more dogs:

- **A small shaggy terrier type**, tan with a grey back, floppy ears, yellow harness: `sofa_with_terrier` (lying, asleep, whole body), `office_sofa_three_quarter` (awake, side of the head).
- **A small white pet with large upright ears** in a black jumper with a skull: `leather_sofa_with_white_pet`, seen only from behind. It is not certain from the photo that this is a dog.

Names, breeds and whether they should appear are unknown. Ask the owner.

## 2. The owner's words

Every request is in `docs/decisions.md`, the longer ones word for word. They are the specification.

## 3. Made by code

| | Where |
|---|---|
| House, garden, garage, collar, tag | `src/house.js`, `src/collar.js` |
| Prana's shape, coat, eyes, mouth | `src/`, from the measurements in `measure/` |
| Music and all sounds, including paws, garage door and bark | `scripts/music.py` works them out from formulas |
| What her eyes reflect | `src/env.js` paints it |

Two numbers are assumptions, not measurements: her height at the shoulder, about 30 cm, taken from the usual size of the breed, and the size of the house.

## 4. Tools

| Tool | Version used | For |
|---|---|---|
| Node.js | 22.24.0 here; 20 or newer works; the Windows starter fetches 26.15.1 | everything |
| three.js | 0.188.0 | drawing |
| esbuild | 0.28.2 | bundling into `dist/` |
| Playwright with its Chromium | 1.63.0 | drawing frames without a window |
| FFmpeg | 6.1.1 here; `@ffmpeg-installer/ffmpeg` 1.1.0 comes with `npm install` | the video file |
| Python | 3.13, with numpy 2.5.3, scipy 1.18.1 | music, solving cameras |
| opencv-python, pillow | 5.0.0, 13.0.0 | measuring photos, comparison sheets |
| clang with wasm-ld | 18.1.3 | only after a change in `native/fur.c` (`npm run native`) |

`package-lock.json` fixes the exact versions. `src/shadows.js` and `src/ambient.js` replace pieces of three.js shader code by text search, so **check the picture carefully after any update of three.js**. If a piece is not found, the first one says so in the browser console.
