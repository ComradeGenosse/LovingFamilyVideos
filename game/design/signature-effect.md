# The signature effect

Press **E** or **Y** in the block room. A black star opens at the tag on Prana’s collar, swallows her whole, wobbles and squashes to a dot. A soft boop, a spray of fur, and Koba stands in her place. It works both ways, even mid-jump.

**The owner has tried it: "yeah that looks way better".** The [plan](signature-effect-plan.md) also describes a longer opening with three dogs. That work has not started. G and cross up still play the earlier single-dog version with its own camera, dimming daylight and a pop at 2.95 s.

## Playing through it

The controls change hands immediately. Position, speed and stride carry over, and a spent air dash stays spent. A second press before the pop changes who comes out without restarting the sound or the clock. A press in the first 0.15 s after the pop is held until that interval ends. The player keeps the camera. The lens moves by at most 1.5 degrees.

In **Tuning → Changing dogs**, the defaults are 1 second, 65% slow motion, 1× squishiness and 1× burst brightness. Duration ranges from 0.5 to 2 seconds. Times in this table scale with it.

| Seconds after pressing | What happens |
|---|---|
| 0–0.05 | The world slows to 35% speed. The star follows the moving dog. |
| 0.08–0.26 | The dog shrinks toward the star. By 0.24 s she fits inside. The star grows to a radius of 24 cm. |
| 0.23–0.46 | A gulp, a wobble and a disc of golden fur. Light bends around a cool white rim. |
| 0.46–0.62 | The disc falls in. The star flattens, then holds as a 2.4 cm dot for 0.04 s. |
| 0.62–1.00 | The pop lights the floor and sends out a wave. The new dog springs past full size and settles. Normal speed returns at 0.87 s. |
| Until 1.92 | Loose fur drifts and fades. |

Coming back from a fall starts at the pop. P freezes the switch so one can walk the camera around it.

## How the coat stays whole

- `src/fx/magic.js` sets the clock and uniforms. `fx_size` in `magic.wgsl.js` and `Magic.skin()` in JavaScript use the same easing and damped spring. The nearest points go in first, the farthest come out first. A 1.5% minimum preserves triangle directions.
- `dog_bend` scales the posed skin. Roots, normals, whiskers, shadows and motion follow it. Hair length, width and the long guides scale too. The eyes, collar, tag and tongue follow on the CPU. A second soft floor contact keeps the paws above ground during the overshoot.
- The star covers the departing dog. A wall in front can still cover the star. The same stretched outline governs the light, the disc and the flying hairs. Strong bending waits until the face is covered.
- `hair_fur` in `src/dog/dogs.wgsl.js` copies a sample of the mixed strands. Only a few leave early, so the disc cannot cover her face before the star does. The inward spiral and the loose hairs at the pop are separate. None has to find its way back to the skin.
- `src/play/sound.js` makes the rising swell and gulp, the falling boop at 0.56 s with a breath and a low thump, and the pop with Koba’s clarinet or Prana’s whistle. The sound graph is prepared while the game loads.

## Checks on 27 December 2026

- `npm test` includes `test/boop.mjs`. The five-minute soak and full course also passed. For the GPU tests, see the helpers at the end of the [plan](signature-effect-plan.md).
- Chrome on Windows, RTX 5090, Ultra at 2560 × 1440. The first switch took about 5 ms of GPU time per frame. The repeated-switch test averaged about 5 ms, below the 16.7 ms budget. These are GPU measurements, not a promise of an even frame rate.
- Rapid switching and short durations reduce the disc light, bending and flash. Reduced motion further dims the effect and removes the lens pull. The project’s luminance check measured at most three flashes in a second in the tested views, including rapid presses at 0.5 s and maximum burst brightness. This is an in-house check, not an accessibility certification.
- Checked Low and Ultra, close views, the side and rear, and P photo mode. Audio was rendered with Web Audio and checked for clipping. A physical controller, other GPUs, phones, tablets and listening through the player’s speakers remain untested.
