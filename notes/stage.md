# Stage: working log

What this helper owns: `scripts/guard.mjs`, `docs/approved/koba/`, `src/trio/`, `trio.html`, `scripts/trio.mjs`, `scripts/triostills.mjs`, `scripts/naracards.py`, `scripts/naraposes_draw.mjs`, `photos/nara/`.

## Done

**The guard** (`npm run guard`, `npm run guard -- quick`). Draws five frames of film 1 and ten of the scene with Koba and says for Prana, Koba, house, garage and light whether they are unchanged.

- The references were drawn from the untouched project and are the same to the last bit as the approved state.
- The approved stills of film 1 come out here to the last bit as well, so on this kind of computer (Chromium 159, Linux) anything but "the same to the last bit" is a real change.
- **Film 1 is not quite free of memory.** The shadow of the porch lamp is worked out once, in the first frame that is drawn, with the garage door as it stands then. Frame 225 drawn on its own differs from frame 225 drawn after frame 60 by up to 3.7 levels at the edge of the slab. So `npm run check -- 225` says DIFFERENT although nothing has changed; `npm run check` (all five) and the guard (always draws frame 60 first) are right.

**The stage for all three dogs** (`src/trio/main.js`, `trio.html`, `scripts/trio.mjs`). House, garage, cars, lamps and lens are a copy of `src/scene/main.js`; `node scripts/trio.mjs same` draws frame 997 of the finished scene on both and finds no difference. `draw(m)` draws one moment and knows nothing of the one before, so a timeline can use it later. Three dogs at film size with Nara's long hair: 4.4 GB at most, about 20 s a picture after a minute of loading.

- `watch` turns head and eyes toward the camera, another dog or a place. `nose` puts one dog nose to nose with another. After every picture the script says how near the dogs' skins come, and shouts when one stands inside the other.
- Light from behind (`look.back`) moves the lamp of the garage instead of adding one: every added lamp makes the browser prepare all surfaces of the set again (0.9 GB, a minute).
- `wind`: `gust` in Nara's pose, 1 = as strong as the weight of her hair.

**Photographs for the repository** (`scripts/naraphotos.py`, `photos/nara/`): 17 photographs and 9 of the 12 small pictures of the collage, one picture from the video. No metadata. `crops.json` says which part of the original each one shows. The same at full size, with everything at its old place, is in `ref/nara_clean/` (not in git).

Left out because they show more than the dogs: `bed_three`, collage 05, 09 and 11.
Partly covered or cut away: `in_arms_34`, `in_arms_front`, `couch_sleep_right`, `nap_with_koba`, `bed_curled`, collage 02 and 08.
