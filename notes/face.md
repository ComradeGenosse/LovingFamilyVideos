# Nara's face, round 2 (branch nara-face)

What is where, and what I learned. Sheet: `slot 1 node scripts/narasheet.mjs '^(smile_front|macro_front|macro_34|in_arms_34|macro_left|sit_mexican_rug|front|quarterL|quarterR|happy)$'`, then
`CLOSE=0 python3 scripts/naraclose.py out/nara_face_2.jpg 640 'smile_front macro_front macro_34 in_arms_34 macro_left sit_mexican_rug' 'front quarterL quarterR happy'`.

- **Smile** (`face.js`): the edges of her lips were traced in smile_front and compared with the model's lip edges through the solved camera; the lower lip lies within 5 px of 2481 along her right side, the corner within 10. Prana's
  `grin` and most of `smile` are off once the mouth opens; `wide` (corner up and out), `draw` (back) and `taut` (upper lip off the lower one) take over. Wide fields, so nothing folds. `lean` moves her left lips in, also when shut.
  `teethSlim` narrows gums and teeth with the jaw, `mouth.js` the tongue; otherwise they come through the chin.
- **Why long hair curled at the ears:** `drape` in native/long.c pushes every joint of a guide clear of the skin by at least 0.005. A short guide has joints 0.004 to 0.01 apart, so it turns 30 degrees at every joint; on the thin sheet of the ear
  front and back cancel in `outside()`, so the push never ends and its direction is chance. And `grow()` in long.js multiplies the length by the weight, so hair at the border of a zone is short. Cure: long wisps only from the
  skull below the ear and the back of its foot, never shorter than 0.12, few instead of short at the border (`dens`). Everything short on the ear is ordinary coat (coat.js).
- **Cheeks** (`long.js`): `CHEEKLINE` is where long hair begins; before it the short coat grows longer (`cheek` in coat.js), behind it `EDGE` runs into `CHEEK`. The fringe is the part with `hang`. Tan at the root and dark red toward the tip, or the roots show as a hard edge.
- **Skull:** `temple` in warp.json narrows it by 17 % behind the eyes. The width of her face in the photographs is hair.
- A quick look without baking: bundle `lookdev.js` alone and use the baked `sculpt.js`; muscles can be tried through `st: { face: { wideL: 0.2 } }`.

Still different, worst first: when she lays her ears back, the real fringe hangs from the front edge of the ear and comes closer to the eye (macro_front); in profile the opening of the ear is hardly to be seen (couch_sleep_right, macro_left);
with a half-open, unsmiling mouth her corner lies further back and lower (profile_right_backlit); below the fold that runs back from the eye her cheek is paler (sit_mexican_rug, macro_left).
