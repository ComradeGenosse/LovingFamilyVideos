# Controls and feel

Played mostly with a controller, the owner's is a Steam Controller. The same buttons do the same kind of thing for every dog.

| Button | Does |
|---|---|
| A | jump; hold for the full height |
| LT | **Crouch:** Belly Slide, Spring Tail, Static Cling |
| RT | **Rush:** Zoomies, Charge, Glide |
| not placed yet | **Special:** Fetch, Power Wag, Soak & Shake |
| not placed yet | attack |
| Y | switch dogs, also in the air. With three dogs one button is not enough; *Proposal:* LB and RB, back and forward |

## What makes it tight

1. **Controls first, dog second.** An invisible shape answers at once and always the same; the dog's body leans, scrambles and catches up with it.
2. Jump height and dash distance never vary. Gaps are built around them.
3. Hidden help: a jump still counts just after an edge or just before landing, and corners are slipped past.
4. A dash or a switch interrupts almost everything.
5. The controls run on their own clock, 240 steps a second, whatever the picture does.
6. A ring on the ground shows where a jump comes down.
7. The hardest stretches are seen from the side, with the camera fixed.
8. Landing on an enemy bounces the dog up and gives the dash back.
9. Enemies show what they are about to do; a hit holds the picture still for a blink.

## The distances levels are built from

Measured in the first build with `npm test`. **Not final:** the owner has not tuned them yet. No level gets exact sizes before that.

| Move | Now |
|---|---|
| run | 4.4 m/s |
| jump | 0.85 m high; 2.7 m far while running |
| Zoomies | 2.4 m in 0.16 s |
| jump out of Zoomies | 3.5 m, nearly 5 m with perfect timing off an edge |
| jump plus Air Dash | 5.0 m |
| Belly Slide | 2.0 m, under anything at least 0.35 m high |
| Spring Tail | 1.7 m high |
| Charge | 4.6 m |

A gap that should *need* the Air Dash has to be wider than 5 m; the block room uses 5.9 m. `node test/course.mjs` shows how to check such things with a robot player.

**Sizes are not true to life.** A real car is far too low for a corgi to crawl under at 0.35 m, and shelves would be too high. The house has to be recognizable, but built around these distances.
