# Plan: the boop, next version of the signature effect

For whoever builds it: Codex, Claude, any other AI, or a person. You need nothing from earlier conversations, only this file and the ones under "Read first".

**Stage A is built and awaiting review. Stop here until the owner approves Stage B.** [What ships now](signature-effect.md) describes the implementation. The original plan follows, with “today” referring to `5ce98dc`. The owner agreed to the idea ("yeah lets do that"). As everywhere in this folder, plain text is what he agreed to and **Proposal** marks details he has not seen. Technical steps are the planner's advice; do it differently if you find something better, as long as "Done when" holds.

## In short

1. **Changing dogs becomes a boop.** A small, soft black star opens at the dog's collar and swells until it has swallowed her, pulling in the tips of her fur around its edge. It squishes, wobbles, and *boop*, it is a dot. The dot pops, fur sprays out, and the next dog stands there, complete. About one second, with the world in slow motion.
2. **One never sees a half-finished dog.** The black thing is the star, never the dog. Until it covers her she has her whole coat, her eyes and her collar, and so has the next one from her first picture on. Flying fur stays, but only outside the black.
3. **The opening gets a long version of its own**, 10 to 12 seconds, with all three dogs, and eerie.

**Two stages.** Build the change (stage A), show it to him, and start the long version (stage B) only after he has seen it.

## What the owner said

- About two photographs he took in the game: "dogs look kinda weird when theyre mid transformation."
- "the "Great" version is almost better, i almost wonder if we should make an even better longer more drawn out "great versioon" and just use an expanded/extracted/slightly slowed down version of the current great version for the transition. idk if the black silhouette is the right move or not, i wonder would it maybe be better for it to kinda disappear in like a signature black sorta boop?"
- To the answer that became this plan: "yeah lets do that, write a plan for updating the effect so that the next agent can implement it."

What follows from that:

| | |
|---|---|
| **The change** | the best of today's great version in about a second: the disc of fur, the bent light, the bright ring, the wave. Cute and squishy. Slow motion, so that a change in mid-air does not spoil the jump. The camera stays the player's. The new dog's moves work the moment one presses |
| **The opening** | their fur starts to lean, the daylight dies, three coats swirl in one big disc, then a second of total silence, then BLAM, and three boops, one for each dog |
| **Still true from before** | the dogs exactly as approved: shape, proportions, markings; one dog at a time; changing never gives back an ability used in the air; no howling; the dogs and the camera matter more than the surroundings |

## Read first

1. `AGENTS.md` in the main folder: the owner's rules. Above all: everything is code, no downloaded models, textures or sounds; show drafts early; say plainly what you did not test. The repository is public.
2. `game/README.md`: how to run, build and test, and its list of traps.
3. [signature-effect.md](signature-effect.md): what is built now and why it looks real. The star, the bending of light, the disc and the ring stay.
4. `src/fx/magic.js` (what happens when) and `src/fx/magic.wgsl.js` (how it looks). Then `dog_bend`, `hair_short` and `hair_guides` in `src/dog/dogs.wgsl.js`.

**Commit `5ce98dc` on branch `game` is the state to compare with and to go back to.** Put new commits on top; never replace it.

## Why the dogs look weird now

Today her hairs leave one by one, and in `hair_short` and `hair_long` a hair is *either* on her body *or* in the air. So in the middle of a change a bald body is left over.

- **Photograph 1, at the burst:** a smooth black body with a thin neck, naked ears and a face like a seal's. The eyes are white glowing rings (`gleam` in `EYE_FS`), the red collar and the tag sit on the bare neck.
- **Photograph 2, coming back:** the forehead has its colours, the muzzle is still black, bare painted skin shows at rump and legs. The hairs on their way home are long and straight, like a haystack, and those close to the lens are thick pale sticks.

More hair, more black or other timing will not cure that. A corgi without her coat is not her.

## The idea: make her smaller instead of taking her apart

`dog_bend` moves every point of her skin. At its very end, pull each point toward the middle of the star. Everything else is worked out afterwards from those points: normals, roots of the hairs, Nara's long guides, whiskers, shadows, motion for the steadying of the picture. So the whole coat comes along by itself, once the length and width of the hairs get the same factor. The star lies over her like a lid meanwhile. The fur that flies around it is extra: copies of her hairs. Her coat never loses one.

**This was worked out by reading the code and on paper. Nobody has tried it in the game yet.** The only thing tried: the shader pieces on this page compile, and `fx_size` gives the calculated numbers. If shrinking her makes trouble you cannot solve, leave it out: a star with a radius of half a metre covers her at full size, and the next dog stands behind the flash at full size. That is less cute, but it never shows half a dog either.

## The change, moment by moment

**Proposal:** all times and sizes. Real seconds from the press of the button.

| Time | What one sees |
|---|---|
| 0 | The controls belong to the new dog at once, as now. Within 0.05 s the world slows down to about a third |
| 0 to 0.26 | The star opens at the tag on her collar and swells to a radius of 24 cm. The fur near it leans in, the first hairs come loose and curve around it. From 0.08 s she is drawn together. At 0.23 s, when she is down to a third of her size, the last bit of her is covered |
| 0.23 to 0.46 | Gulp. The star wobbles like jelly. The disc of fur turns around it, light bends, the ring is bright. The great version has time for this, today's quick change has not (its star is gone after 0.17 s). So leave it these 0.2 seconds |
| 0.46 to 0.58 | The disc falls in, the star squashes flat and shrinks: *boop*, a dot 2 cm wide |
| 0.58 to 0.62 | only the dot |
| 0.62 | **Pop.** Flash, wave, loose fur in all directions. The next dog springs out of the dot, with coat, eyes and collar |
| 0.72 | She has her full size, goes a tenth over it for a blink, and is still at 0.83. By 0.87 the world has its own speed again |
| to 1.9 | the last loose hairs fade |

- The star is where the dog is: it moves with her and obeys the stick. The ring on the ground stays visible.
- Until the pop the world moves on by 0.23 s (now 0.11 s). That is one metre at a full run, or a good third of a jump.
- Another press before the pop only changes who comes out. After the pop a press is kept until 0.15 s have passed.
- Coming back after a fall uses only the part from 0.62 on, as now.

## The long version, moment by moment

**Proposal:** times and details. The order of events is agreed.

| Seconds | Picture | Sound |
|---|---|---|
| 0 to 2 | All three stand at the crater, noses in. The camera is close to the ground on the other side. Nothing happens, except that whiskers, ears and fur begin to lean toward the star | the world goes dull and fades, as if under water; a hum so low one hardly hears it |
| 2 to 4.5 | The daylight goes. In the end only the ring and the first glowing hairs give light | the hum beats slowly |
| 4.5 to 7 | Fur streams off all three (copies, the dogs stay furry) into one big disc of three colours. The dogs do not struggle. They just keep looking in | a slow swell |
| 7 to 7.6 | One after the other is drawn in, whole. The star gulps three times and is a little larger each time | three soft gulps |
| 7.6 to 8 | the disc falls in, the star squashes to a dot, the dot goes out | one small *boop* |
| 8 to 9 | Darkness. One single hair drifts through the picture | none at all, not even an echo |
| 9 | **BLAM.** The wave runs over the ground, and the daylight comes back behind it | everything at once |
| 9.4, 9.9, 10.4 | Three boops: a small star opens, pops, and a dog is there. Nara, Koba, Prana | a boop each, with cello, clarinet, whistle: a C major chord builds up |
| 11.5 | over | |

What makes it eerie is how calm it is: no shaking, no lightning, nobody afraid. Any button after the first second jumps to the BLAM.

## Stage A: the change

### Step 1. Make her smaller, whole

New text `SQUISH` in `magic.wgsl.js`. Give it to `K.bend` in `herd.js` and to everything that uses `FLIGHT`:

```wgsl
// how large a dog is at a place that is l metres from the star when she has her full size, at time t. 1: herself, 0.015: a speck inside the dot
fn fx_size(D: ptr<uniform, array<vec4<f32>, 384>>, b: u32, l: f32, t: f32) -> f32 { let m = (*D)[b + 121u].w; if (m < 0.5) { return 1.0; }
  let G = (*D)[b + 127u]; let far = min(l / (*D)[b + 126u].w, 1.0);
  if (m < 1.5) { let k = clamp((t - G.x - G.y * far) / G.z, 0.0, 1.0); return max(0.015, 1.0 - k * k * k * (k * (6.0 * k - 15.0) + 10.0)); }
  let y = max(0.0, t - G.x - G.y * (1.0 - far)); let w = G.z * sqrt(1.0 - G.w * G.w);
  return max(0.015, 1.0 - exp(-G.z * G.w * y) * (cos(w * y) + G.z * G.w / w * sin(w * y))); }
```

Row 127 now holds `gulp` for a dog who leaves (start, spread, duration) and `spring` for one who arrives (start, spread, stiffness, damping). In `dog_bend`, after the line that presses the paws flat:

```wgsl
var c = 1.0; if ((*D)[b + 121u].w > 0.5) { let A = (*D)[b + 121u].xyz; let v = w - A; c = fx_size(D, b, length(v), (*D)[b + 123u].x); w = A + v * c; }
```

and at the end store it: `(*skin)[i * 4u] = vec4<f32>(w, c);`. The fourth number of a point's place is always 1 now and nobody reads it.

- **Hairs.** In `COUNT`, `SHORT`, `LONG` and `SHADE`, multiply `k` by `(*skin)[v0].w` (read `v0` first). In `GUIDES`, multiply `k` by `(*skin)[v * 4u].w`, and also the two distances `0.0025 + 0.006 * s` and `0.020 + 0.075 * s`.
- **Eyes, collar, tag, tongue** are placed by `herd.shrink()`, which asks `Magic.skin()`. Give that the same formula: `k` is 1 minus the size, `at` is the middle of the star plus the way from it times the size. `shrink()` itself stays as it is.
- **Delete:** `fx_body` and its three uses (`PART_VS`, `PART_MORE`, `CAST_BODY`); `void_` and `line` in `PART_FS`; `gleam` in `EYE_FS`; the exceptions for black skin (0.58 in `COMPOSE`, the last `mg_dog` in `MAGIC`); every `fly` and `warm` branch in `SHORT`, `LONG` and `SHADE`. Keep the pull that lets the fur lean toward the star. Before deleting, save the part of `hair_short` that flies a hair: step 4 needs it.

*Look at it:* set the star's radius to 0 and play a change slowly. She has to shrink to a speck with her coat, eyes and collar in place, and the next one has to grow the same way. Nara cannot be played yet, but her long hair can be tried on her bed: `magic.start(2, …)` with `at` in the middle of her body.

*Must not change:* while no change is running the size is exactly 1, so dogs and meadow look as in `5ce98dc`. Compare close-ups of all three.

### Step 2. The star as a lid

- `F.soil` has three unused numbers. Use `y` for how much the star is squashed, `z` for the direction of that in the picture, `w` for the lid (1 while somebody leaves, otherwise 0).
- In `MAGIC`, in the loop that asks at five places what stands before the star, the dog no longer counts as long as the lid is on:

  ```wgsl
  let m = mg_dog(f, tn, uv + o * F.res.zw) * step(abs(d), 0.75); before += 0.2 * smoothstep(-0.35 * R, -0.35 * R - 0.08, d) * (1.0 - F.soil.w * m); dog += 0.2 * m;
  ```

  Inside the outline it is then black, outside one sees the whole dog. Walls and blocks in front still hide the star.
- Squash: wider by `1 + s`, lower by the same factor. Put it into a small function and send `q` through it at all three calls of `star_level`. `fx_bend` needs the same, or the hairs behind the star will not follow its outline.
- The star is rounder and plumper than now: points 0.12 instead of 0.20 (`starC.w`).
- `around().at()` in `play.js` already leads the star from the tag to the middle of her body. Let that take as long as the star grows, and keep the middle at least 0.95 radii above the floor (it is lower when she crouches).

*Look at it:* freeze at 0.05, 0.10, 0.15, 0.20 and 0.25 s, from behind, from the side, and from close and low.

### Step 3. The timing

- `quick(T)` in `magic.js` gets the start values below. `Magic.star` grows during `grow`, shrinks to `dot` during `boop`, stays a dot until the pop and is 0 from then on. `home(P)` becomes `0.38 * T`.
- `Play.pace()`: down to `1 - boopSlow` within 0.05 s, held until the pop, back within 0.25 s. The effect itself runs in real time, as now.
- `Magic.pulse`: the lens may still breathe with the effect, but by 1.5 degrees at most. The camera does nothing else.
- `body.js`: `SWAP_WAIT` goes. Instead `Play` tells the body before each step whether it may change: `body.free = !run?.burst || run.t > run.P.in + 0.15 * run.P.T`. Without a `Play`, as in `test/moves.mjs`, it always may. An early press is kept for 0.36 s, as now.
- `tune.js`, "Changing dogs": how long it takes (1 s, from 0.5 to 2), slow motion (0.65), squishiness (1, from 0 to 2: wobble, squash and how far she overshoots), brightness (1). **Give them new names** (`boopTime`, `boopSlow` …). The panel saves all numbers as soon as one has been moved, so the owner's browser may still hold `swapTime: 0.42`. Under the old name it would play the new effect more than twice too fast.
- Do not let the slider go below 0.5 s: at 0.4 s, pops could come more than three times a second.

A short test without a graphics card is worth it, `test/boop.mjs`: for 0.5, 1 and 2 s, does every point keep its order along the way to the star, is all of her inside the outline from 0.24 T until the pop, does she end within half a millimetre of her full size, are pops at least 0.34 s apart? With the start values the answer is yes; that much has been calculated.

```js
/* start values, calculated but not seen. Seconds for T = 1; multiply times by T, divide speeds by it */
in: 0.62, gulp: [0.08, 0.02, 0.24], spring: [0, 0.008, 30, 0.60],   // she goes in; she comes out: 98 % after 0.09 s, 109 % at 0.13 s, still after 0.21 s
star: 0.24, grow: [0, 0.26], boop: [0.46, 0.58], dot: 0.012, points: 0.12,
wobble: [0.23, 0.18, 7, 6], squash: 0.25,                           // starts, how much, how soon it dies, how often a second; and once flat before it shrinks
pull: [0, 0.10], go: [0.02, 0.16, 0.22], orbit: [0.32, 0.62], spin: 16, tilt: 0.55, roll: 0.28, fall: [0.46, 0.57], trail: 0.02,
glow: 2.2, ring: 15, dark: 0.8, wave: [3.2, 2.2, 0.09, 0.06, 0.9], flash: [1.5, 0.12], core: [8, 0.05], loose: [3200, 6, 1.3, 6], drawn: [450, 1.0, 2.6],
```

### Step 4. Fur in the air

A kernel of its own, `FUR`, built like `STRAYS`: it runs only while somebody leaves, takes an even sample of her strands (the first ones of the list, it is mixed already), flies them with `fx_path` (`start` is the root, `go` its turn), colours them with `fx_colour` and writes them into the flying list through counter 16. `T[9].y` and `.z` are free after step 1 and can hold how many copies there are and how much wider they are drawn. Start with a third of `hairFly`. The names are those of `hair_short`: `C` the middle of the star, `W` row 123, `r` four random numbers of the hair.

```wgsl
let whole = C + (p - C) / (*skin)[v0].w;                              // where this hair grows when she has her full size
let go = W.y + W.z * fx_turn(D, b, whole, r.y);                       // when its turn comes. Never from p: p moves while she shrinks, and the hair would change its mind on the way
let start = C + (whole - C) * fx_size(D, b, distance(whole, C), go);  // she was already a little smaller when it left
```

- In `fx_turn` the fur nearest to the star now goes first, because the edge of the star gets there first.
- Fade each one in over 0.03 s, let it vanish at the edge of the star as now, and fade it out close to the lens as `STRAYS` does.
- For Nara take every third copy from her long hair, drawn no longer than 5 cm.
- At first a hair is lit by the day. Roughly its colour times (`sunCol` × 0.16 + `fillCol` × 0.25) will do.

### Step 5. The pop

- Nothing flies home any more. The loose fur of `STRAYS` is flung out, glows, sinks and fades. More of it than now (`STRAYS` in `herd.js` from 1500 to about 4000).
- The slowest hair must outrun the growing dog, or it sticks out of her: in 0.1 s she reaches about 0.3 m. In `STRAYS` that means `0.55 + 0.75 * r²` instead of `0.20 + 0.95 * r²` for the speed.
- **Nothing in front of her face:** fade the hairs that fly toward the eye, within about 40 degrees of it.
- Wave, flash and light on the room as in the great version, only smaller.
- **Proposal, if it looks good:** the star takes a quarter of the daylight until the pop and gives it back within 0.35 s. That was impossible while one could change three times a second.

### Step 6. Sound

`leave()` swells until the disc falls in. New: a soft gulp when she is covered (a short tone sliding up, 180 to 320 Hz) and the **boop** at 0.56 s: a round tone falling from about 620 to 150 Hz in 0.1 s, a tiny click of air, a low thump under it. Cute, not loud, because one hears it a thousand times. Then the pop with the note of the new dog, as now. These numbers are a guess; nobody has heard them.

### Step 7. Test, push, show

Go through "Done when", then `scripts/push.sh "what is different to the eye"`. Show him a few stills and a short clip next to today's version, and a build he can play (`npm start` on his computer; `scripts/for-claude.mjs` makes the version for the page inside Claude). Then wait for his answer.

## Stage B: the long version

### Step 8. More than one dog at a time

`Magic.run` knows one dog who leaves and one who arrives. It needs a list: which dogs leave and when each one's turn comes, which arrive, when and where. `write()` then fills rows 121 to 127 for each of them. The shaders need nothing for that, every dog has rows of her own. One star and one wave are enough, because the boops come one after the other. `shows(i)` answers for each dog.

`BIG` and the old great version go. G and the cross up play the long version from then on.

**Proposal** for a start: the star is 6 cm in radius at 2 s, 16 cm at 7 s and 30 cm after the third gulp. The dogs go in at 7, 7.25 and 7.5 s, in 0.4 s each. The disc reaches from 0.4 to 0.95 m, its inner edge turns by 5 radians a second, and the fur leaves between 4.5 and 6.5 s. Row 126 holds the distance to a dog's farthest point: here about 1.1 m, not 0.52.

### Step 9. The light

- Until the BLAM the day is dimmed as in today's great version (`dusk`, down to 16 %).
- After it, the darkness is no longer the exposure of the whole picture but depends on the distance from the wave: `MAGIC` knows the place behind every pixel already (`z0`), and `spare0` and `spare1` in `frame.js` are free for the radius of the light and the darkness beyond it. The sky has no distance, so let it follow over 0.8 s.
- `start()` gets one more callback, `turn()`, at the moment of the BLAM. The opening will use it to exchange the world behind the wave.
- The BLAM and the first two boops fall into one second. Keep the light of the boops small, or together they break the limit of three flashes.

### Step 10. In the block room

- `Play.great()` puts the star 0.45 m in front of the dog, a hand's width above the floor, and the three dogs in a half circle behind it, looking in, with the camera on the other side: the shot from [opening.md](opening.md), point 4. Without level ground for that it says so and does nothing. The lid stays off here: the dogs come from behind the star and vanish behind it by themselves.
- Prana and Koba: `Runner.play()` takes a place to look at, and `meets` makes them look there. Nara: `sniff`, `nod` and `sit: 0` in `nara.want`. Afterwards Nara is back on her bed and the other dog is gone.
- Fur that leans: short hair does it already. Nara's long hair needs a pull toward the star in `hair_guides`, about 10 m/s² at the tips.
- The camera creeps closer until the silence, stands still in it, and is pushed back by the BLAM. It does not swing around: bright and dark blocks passing by in the dark counted as flicker the last time.
- **Proposal:** a dog who stands *behind* the star may be bent with everything else, so that their faces stretch around it. In the short change never.

### Step 11. Sound, test, show

The silence has to be real: cut the hall as well. No howling. Then as in step 7; the soak test should press G now and then, and must allow three dogs or none while the long version plays.

## Done when

1. **No half-finished dog.** Freeze a change every 0.02 s, and look from behind, from the side, and from close and low in front. Every time she is either whole or not to be seen. No bare skin, no glowing rings for eyes, no collar without a dog, no face in two colours, no haystack. Do the same with P (photo mode) in the running game, because that is how he found it.
2. The approved dogs and the meadow look as in `5ce98dc`.
3. `npm test`, `node test/soak.mjs 5` and `node test/course.mjs` (up to nine minutes) end as expected. The air dash is not given back.
4. **Never more than three flashes a second**, also while mashing the button; measured, see the appendix. Now: 2.5 in the great version, 3 while mashing. Whoever sets the computer to less motion gets less light and no pull of the lens, as now.
5. Fast enough: on the owner's computer at 2560 x 1440 on Ultra now 4.6 ms a picture without the effect, 4.7 with quick changes, 5.3 in the great version, 6.7 at worst. 16.7 is the limit.
6. Looked at on Low and on Ultra. The very first change is as smooth as the others (`warm` in `magic.js` draws everything once behind the loading screen; the new kernel has to be part of that).
7. Whatever you could not test is named. Never tested so far: a real controller, any graphics card but the RTX 5090, phones, `Play the Game.cmd` on Windows, and how the sounds come across.

## Traps

- **Which points go first.** Leaving: those nearest to the star. Arriving: the farthest. The other way round she is turned inside out for two or three hundredths of a second.
- **Keep the spread small** (0.02 and 0.008 s). That gives a little stretch, and the head keeps its shape within about 7 % as long as one can see it. With 0.12 s its far end would be more than twice as large as its near end.
- **She must never get to size 0.** Then no point has a direction any more, and one broken number can put out the light in a whole square of the screen.
- **Do not twist her.** Eyes and collar are placed separately and would have to be turned as well.
- `fx_size` in the shader and `Magic.skin()` in JavaScript are the same formula twice. If they differ, her eyes swim out of her head.
- Her springs feel the shrinking as a violent push. It is limited, so the coat should only ruffle. If it flutters, multiply the push in `dog_swing` by her size squared.
- Everything has to follow from the time alone, without remembering the picture before. Otherwise photo mode cannot freeze it.
- The other traps are in `game/README.md`. The one about "something black in a bright flash" is no longer needed after this.

## Afterwards

| File | What to change |
|---|---|
| `signature-effect.md` | rewrite: what it is now, lengths, numbers, sound, speed. Then delete this plan and its mention, if there is one |
| `opening.md` | seconds 22 to 31: the effect is about 11 s long, not 5 |
| `characters.md`, "Switching dogs" | slow motion; a second press before the pop |
| `game/README.md` | the paragraph on `src/fx/`, the row for G, what is not tested, the trap about 0.58 |
| `AGENTS.md`, row "The game" | it still says she is drawn hair by hair into the star, and names this plan as the next job |
| `docs/decisions.md` | one line for what you built and what he said to it. This round is in there already |

## Open, for him

Nobody has to wait for these; build the first answer.

1. In the opening, do the three boops drop the dogs next to each other, or Nara and Koba far away and only Prana in front of the camera? The second would lead straight to "Prana wakes in the driveway, alone". In the block room: next to each other.
2. Is a second right, or should the change be shorter? That is what the slider is for.

## Appendix: looking at single moments

There is no way to draw the game without a graphics card. On the owner's computer `npm start` is the simplest. From the cloud it was looked at in the browser pane of the Claude desktop app on that computer: an empty page took the styles and the body of `play/index.html`, set `window.GAME_BASE` to the raw GitHub address of `game/play/` at one commit, fetched `game.js` and imported it as a blob. While that pane is hidden it draws no pictures by itself, but `GH.run()` works all the same.

These helpers go into the browser console:

```js
/* puts the dog somewhere: metres, which way she looks, 0 Prana 1 Koba */
put = (x, y, z, yaw = Math.PI, who = 0) => { const P = GH.game.play; P.body.place(x, y, z, yaw); P.body.who = who; P.was = [...P.body.p]; P.here(); P.view.first = true; P.view.a = yaw; P.view.e = 0.24; P.acc = 0; P.freeze = 0; };

/* plays by itself: f(seconds) gives { x, z, jump: true, swap: true … } */
script = (f) => { const P = GH.game.play; let t = 0, was = {}; P.pad.read = () => { const o = { x: 0, z: 0, look: [0, 0], swipe: [0, 0], held: {}, hit: {} }, h = f(t) || {}; t += 1 / 60; o.x = h.x || 0; o.z = h.z || 0; o.look = h.look || [0, 0]; for (const k of ['jump', 'rush', 'crouch', 'swap', 'behind', 'menu', 'home', 'up', 'down', 'left', 'right']) { o.held[k] = !!h[k]; if (h[k] && !was[k]) o.hit[k] = true; } was = { ...o.held }; return o; }; };

/* goes on until the effect is t seconds old and stops there */
hold = async (t, { settle = 14, dt = 1 / 240 } = {}) => { const M = GH.world.magic; let n = 0; while (M.run && M.run.t < t && n++ < 3000) await GH.run(1, { dt: Math.min(dt, Math.max(1e-4, t - M.run.t)) }); await GH.run(settle, { dt: 0 }); return M.run ? M.run.t : 'over'; };
```

- `GH.run(n, { dt })` draws n pictures, with `timed: true` it also gives the milliseconds; `await GH.grab()` gives the finished picture as a data URL; `GH.game.manual = { pos: [...], at: [...], fov: 34 }` puts the camera anywhere, `null` gives it back. Set `GH.game.on = false` first, and reload the page when you are done: `script` takes the controls away.
- One frozen moment: `put(0, 0, 0.4, 2.2)`, `script(() => ({}))`, `await GH.run(40)`, then `script((t) => ({ swap: t < 0.05 }))`, `await GH.run(1)`, `await hold(0.15)`.
- A run from the side with three changes, two of them in the air: `put(-3, 0.95, -22.3, -Math.PI / 2)`, 80 pictures without any button (while the camera moves over, a held stick keeps its old meaning), then stick `x: 1`; change when `body.p[0]` passes −3.45, −8.35 and −11, jump at −4.93, −7.93 and −10.52. With today's version she lands every jump.

Flashes, after WCAG 2.2, 2.3.1: `wcag(await lumi(8))` gives the most flashes in any second in any third of the picture. A change counts when it gets at least a tenth brighter or darker on a quarter of that third. Brighter and darker spots are set against each other, because things that merely move give as many of the one as of the other; without that, a run past some blocks looks like flicker.

```js
lumi = async (seconds, dt = 1 / 60) => { const W = 48, H = 27, x = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true }), F = [], lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); x.imageSmoothingQuality = 'high';
  for (let t = 0; t < seconds; t += dt) { await GH.run(1, { dt }); const img = new Image(); img.src = await GH.grab(); await img.decode(); x.drawImage(img, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data; F.push(Float32Array.from({ length: W * H }, (_, i) => 0.2126 * lin(d[i * 4]) + 0.7152 * lin(d[i * 4 + 1]) + 0.0722 * lin(d[i * 4 + 2]))); } return { F, W, H }; };

wcag = ({ F, W, H }, { dt = 1 / 60, slot = 5, share = 0.25 } = {}) => { const N = F.length, n = Math.round(1 / dt), ww = W / 3, hh = H / 3, up = [], down = []; let worst = 0;
  for (let c = 0; c < W * H; c++) { const u = new Uint8Array(N), d = new Uint8Array(N); let lo = F[0][c], hi = lo, dir = 0; for (let k = 1; k < N; k++) { const v = F[k][c]; if (dir >= 0) { hi = Math.max(hi, v); if (hi - v >= 0.1 && v < 0.8) { d[k] = 1; dir = -1; lo = v; } } if (dir <= 0) { lo = Math.min(lo, v); if (v - lo >= 0.1 && lo < 0.8) { u[k] = 1; dir = 1; hi = v; } } } up.push(u); down.push(d); }
  for (let y = 0; y + hh <= H; y += 3) for (let x = 0; x + ww <= W; x += 4) { const net = new Float32Array(N), at = []; let last = 0; for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) { const c = (y + j) * W + x + i; for (let k = 0; k < N; k++) net[k] += up[c][k] - down[c][k]; }
    for (let k = 0; k < N; k++) { let s = 0; for (let q = Math.max(0, k - slot + 1); q <= k; q++) s += net[q]; const way = s >= share * ww * hh ? 1 : -s >= share * ww * hh ? -1 : 0; if (way && way !== last) { at.push(k); last = way; } } for (let k = 0; k < N; k++) worst = Math.max(worst, at.filter((e) => e >= k && e < k + n).length / 2); } return worst; };
```

`put`, `script` and `hold` were used like this for today's version. `wcag` was tried on made-up pictures: it counts 1, 2, 3 and 5 flashes a second correctly and says 0 for moving stripes. `lumi` was shortened for this page and has not been run in this form.
