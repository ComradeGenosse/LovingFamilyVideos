# Nara's hair: working log (hair helper)

**How it works.** Short undercoat (`coat.js`, `native/fur.c`), long hair on top (`src/dogs/nara/long.js` says where, how long and what kind; `native/long.c` lays it over the posed body in every frame). `src/dress.js` hands 33 numbers per place to the engine (`LN`, the same number is in `src/fur.js`, `lab/hairlab.mjs` and the list `D_…` in `long.c`).

**Round 2, what is new**
- `step` and `crimp` (long.js): 0 = neighbours wave together, 1 = every lock for itself; height of the wave out of the coat. On her back the wave runs along the real length of the body (`stretched(z)`): with the squeezed `z` of the sculpt every lock was out of step and the back became a mat of ringlets.
- `rag`: how unequal in length the locks are (soft layers in the bib). `fly`: single hairs. `fine`: thickness.
- Feathers behind the forearm: all start in the same direction in space, not relative to the skin. That keeps a wisp together; before, a thin leg spread every lock into straws. A strand is on average half as long as the `len` of its place.
- A limb that is folded turns its hair up: `drape()` lets it fall (`fold`), measured by how much higher the combing points than at rest. On the floor hair covers 0.6 of its length, lies loosely and keeps its thickness. What she sits on is pressed short, and hanging hair does not take its direction from hair that lies on the floor below it (before, the haunch stood out like a crinoline).
- The front of the thigh, the shin and the fold before the thigh are red, not pale (`thighFront` in marks.js): sitting and lying they are on top.
- Swing (`follow.js`): 1.5 swings a second, late, quiet after about 1.3 s; ears, cheeks and ruff follow the head. Measured on a turn, a step and a shake; wind up to three times the weight of the hair looked at, nothing explodes.

**Tools.** Quick bench without a browser (25 s, then 4 s a picture): `node lab/hairctx.mjs` (again after a change in coat.js or marks.js), `node lab/hairlab.mjs jobs.mjs outdir`. The sheet: `node scripts/dogs.mjs nara`, `node lab/hairsheet.mjs`, `python3 lab/hairsheet.py out/nara_hair_2.jpg` (photographs: stays in `out/`).

**Still different, worst first.** (1) The feathers are still a little too even; hers are fewer, longer single wisps, some brownish at the elbow. (2) Seen close, the waves on her back have about one and a half times the contrast of the photograph. (3) Right below the corner of the mouth the first white locks part like a comb. (4) Sitting, the hair of the haunch still rolls in a little behind the hind foot, and the haunch catches a golden light band on top.

**Not tested.** Movement was only looked at in single pictures. Slopes, sofas, other dogs touching her.
