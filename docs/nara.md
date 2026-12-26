# Nara

The owner's long-haired corgi ("our long haired corgi", also called a fluffy), she/her. The third dog, after Prana and Koba. **Her look is approved (26 December 2026).**

## Where she stands (26 December 2026)

**The rounder face is the approved one.** Her cheeks fill out below the eyes, the crown rises gently between her ears and the short coat blends into finer side hair. The tan on her left muzzle fades more gradually and the irises show more brown. Compare `macro_left` and `sit_mexican_rug` first, then check the width in `smile_front`, `macro_front` and `in_arms_34`. The traced blaze, eye placement, smile and photo cameras stay as fitted. The owner has not approved Nara yet.

The face pass is documented in [the handback](nara-handback.md). All 15 guard pictures were byte-identical to a fresh build of `62f9784` on the same Windows PC. **The reference guard still fails on this PC** for the same five frames in both builds. The approved files and guard are untouched.

| What | Where | Draw or make it again |
|---|---|---|
| Head, markings, eyes, mouth, ears | `src/dogs/nara/{form,head,eyes,face,mouth,nose,markings}.js`, `[HEAD` … `HEAD]` in `coat.js`, `measure/nara/`, `notes/face.md` | `node scripts/dogs.mjs nara`, then `node scripts/narasheet.mjs` |
| Long hair | `native/long.c` (engine), `src/dogs/nara/long.js` (the groom), `marks.js` (colours on the body), `notes/hair.md` | `npm run native`, then the same |
| Build and poses | `body.js`, `pose.js`, `skinning.js`, `scripts/naraposes.mjs`, `notes/body.md` | `node scripts/naraposes.mjs` |
| With Prana and Koba | `src/trio/main.js`, `scripts/triostills.mjs`, `notes/stage.md` | `node scripts/trio.mjs` (4.7 GB of memory) |
| Cards for the owner | `scripts/naracards.py` | `python3 scripts/naracards.py` |
| Sound | `scripts/nara_music.py`, `scripts/instruments.py`, `audio/nara/`, `notes/nara-audio.md` | `python3 scripts/nara_music.py`, `python3 scripts/nara_check.py` |
| Idea for her scene | `docs/nara-scene.md` | not built |

The cheek still shows a little shadow where it meets the ruff, particularly on her left. The nine items in [the original handoff](nara-handoff.md) remain deferred. The previous stills and sound samples were shown privately. This pass covered only the face in stills.

**Open questions to the owner:** her look, her size beside the others, her voice (cello, French horn or muted trumpet), the scene.

## What makes her Nara (read off her photographs, 24 December 2026)

"Left" and "right" are always **hers**. When she looks at the camera, her right is on the left of the picture.

- **Long, silky hair, everywhere but on the face, the upper ears and the paws.** From the back it falls down her sides like a skirt, on the floor when she sits. Over the back and rump it lies in loose, crimped waves (`walk_behind`, `couch_sleep_right`). It parts into locks with thin, see-through ends; it is not a cloud of fluff.
- **Fringes at the ears.** Long wisps grow from the front edge and the foot of each ear and fall past the cheek to the jaw, pale blond strands over darker red ones; seen from the front they stand out like sideburns. A small tuft stands up at the inner foot of the ear. The upper third of the ear is short-haired and round at the tip; inside, mauve-pink skin and pale hairs.
- **A big white bib** from the chin down to between the front legs, long and slightly wavy, ending in points.
- **Feathered legs:** tan down to the elbow, white below, with long cream-white hair hanging from the back of the forearm almost to the floor. Small white paws, pink skin showing between the toes, tufts of hair. Cream "trousers" behind, white in the middle under the rump.
- **No tail to be seen:** a tuft of tan hair curls over where it would be, white hair below it (`walk_behind`).
- **Coat** deeper and redder than Prana's on the body (they lie side by side in `sofa_with_prana` and `behind_with_prana`), darker hairs along the spine and withers, paler gold toward the ends of the skirt; the face sandier, like Prana's.

**Face**

- **The blaze is her signature.** From the nose up: broad white on top of the muzzle, narrowing between the eyes to a line as thin as a thread, then opening on the forehead into a white patch like a small flame or upright diamond. The thread meets the patch at its **right** edge (her right); the patch widens toward her left. Above it narrows again and runs on as a thin line between the ears to the nape.
- **The muzzle differs from side to side.** On her right the whole side is white, back to below the eye. On her left the tan comes forward along the side almost to the nose and lip, and only the top is white, fading into grey ticking near the nose.
- **A small bare pink patch** right above the black nose, with uneven black skin at both sides of it and a few dark freckles (`macro_front`, `macro_34`).
- Eyes dark brown, almond-shaped, black rims; a smudge of dark hairs above the inner corner of each eye, stronger over her right; paler brows. A fold runs back from the outer corner (`macro_left`).
- Her muzzle is slim and fairly long, the forehead softly rounded. Black nose, black lips; a dark patch at the corner of the mouth shows on her left (`macro_34`, `macro_left`). Long black and white whiskers.

**Neck**

- Behind the ears a white patch on the nape, reaching down further on her **right**, where it ends in a long white lock behind the ear. Behind it a band of tan runs round the neck. On her **left** shoulder the white of the chest reaches up the side of the neck nearly to the nape.

**Character** (photographs and video): cuddly, dreamy, a little vain-looking until she opens her mouth. She lies on her back with a toy penguin, sleeps on everybody, rests her chin on the window sill. In the video she sits, throws her head right back with flat ears and smacks and "talks" with an open mouth.

## The photographs

The originals stay with the owner. People, family pictures and tattoos are covered in the copies in `photos/nara/`; the video is not in the repository, because it carries the place where it was filmed and a person is in it.

| Name | Size | What it shows |
|---|---|---|
| `smile_front` | 2481 × 1653 | sitting, front, wide smile, sharp (long lens). The whole pattern of the face |
| `macro_front` | 2481 × 1653 | face from the front, very close, warm light |
| `macro_34` | 2481 × 1653 | the same, turned a little; we see more of her left |
| `macro_left` | 2481 × 1653 | her left side, chin on the sofa, sharp |
| `in_arms_front`, `in_arms_34` | 2196 × 1653, 1245 × 1653 | from the front and a little above, daylight; good for the head's true proportions |
| `bed_curled` | 1245 × 1653 | curled up, head from her right front |
| `sit_mexican_rug` | 1239 × 1653 | sitting, her right side and face, black harness: bib, feathered leg, skirt |
| `sit_plants` | 1245 × 1653 | sitting, from her front left, whole dog, pink light |
| `profile_right_backlit` | 1239 × 1653 | her right profile, mouth open, light from behind, very close (wide lens); Prana behind |
| `couch_sleep_right` | 2205 × 1653 | asleep, head from her right and behind: ear fringe, nape, locks |
| `window_left` | 2196 × 1653 | lying, her left side: ear fringe, bib, forearm feathers, back |
| `walk_behind` | 1245 × 1653 | standing on a walk, from above and behind, pink harness: nape, back, rump |
| `behind_with_prana` | 1653 × 1653 | sitting, from behind her left, beside standing Prana |
| `sofa_with_prana` | 2205 × 1653 | both asleep on their sides: colours and size against Prana |
| `nap_with_koba` | 1245 × 1653 | lying beside Koba, smiling |
| `splat_floor` | 1239 × 1653 | flat on the floor from the front and above, hind legs out |
| `bed_three` | 2196 × 1653 | all three dogs from behind |
| `collage` | 1101 × 1653 | twelve small pictures: right profile, on her back, curled, walking from above |
