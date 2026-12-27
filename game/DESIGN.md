# The game: what was agreed

Agreed with the owner on 26 December 2026. A collecting game like Banjo-Kazooie, opened up piece by piece like a metroidvania, with the three dogs as the characters. It stays on this engine (three.js, WebGPU), not Unreal.

**First of all it has to feel tight.** The owner asked for "silksong level platforming in a 3d game". So the order of work is: controls, tuned in the block room, then levels built around those numbers, then looks.

## How one plays

- Run, jump, one attack button, and three more that are the same for every dog: **Crouch, Rush, Special**. Another button changes the dog at any time, also in the air; the new one jumps in with a hit.
- The other two dogs follow.
- Each dog gets two ways of moving and one ability for fighting or puzzles. Every power is found, not given: at the start Prana can only run, jump and nip. Each new power opens one way forward and a few secrets one has seen before.

| | Crouch | Rush | Special |
|---|---|---|---|
| **Prana**, small and fast | Crawls through low gaps; pressed while running, she slides on her belly | **Zoomies:** simply a dash, for timing and for presses. Later also in the air | **Fetch:** catches things in the air and flings them back. Her long-range attack, and the only way to hit far switches, with a shot an enemy has fired. Whoever fires it has to come back, so that nobody gets stuck. Also carries keys |
| **Koba**, the strong one | Coils his tail: **Spring Tail**, twice the height of a jump | **Charge:** breaks cracked walls. Until he has it, those walls cannot be broken by anything | **Power Wag:** a gust that pushes enemies back, turns fans and lifts Nara |
| **Nara**, all fur | **Static Cling:** charged up on carpet she sticks to walls and climbs | **Glide** | **Soak and Shake:** soaks up water, shakes it out: grows vines, puts out fires, shorts machines |

## Where

Driveway (home) → Garage (Koba joins; Spring Tail and Charge; boss: the leaf blower) → Meadow (Zoomies, Nara, Glide, Soak and Shake; boss: the sprinkler) → Hills (Static Cling, Power Wag, air dash; boss: a giant hair dryer) → the Vacuum's den. The first places are small and closed in; what is missing keeps one from going on, as in any metroidvania.

Golden bones open new places, treats pay for upgrades. The music changes with the dog: whistle for Prana, small clarinet for Koba, cello for Nara. No howling.

## Fighting

Enemies are machines, mostly robot vacuums. A few hits make them dizzy, then one jumps on the power button. Prana is best against those that shoot, Koba against armour, Nara against swarms and anything electric. Powers recharge after a moment; there is no magic meter. All dogs share one health bar, get tired and wake up on the last dog bed, which is also where the game saves. A beaten boss gives the next big power.

## What makes it tight

1. **Controls first, dog second.** An invisible shape answers at once and always the same; the dog's body leans, scrambles and catches up with it.
2. Jump height and dash distance never vary. Gaps are built around them.
3. Hidden help: a jump still counts just after an edge or just before landing, and corners are slipped past.
4. A dash or a change of dog interrupts almost everything.
5. The controls run on their own clock, 240 steps a second, whatever the picture does.
6. A ring on the ground shows where a jump comes down.
7. The hardest stretches are seen from the side, with the camera fixed.
8. Jumping on an enemy bounces her up and gives the dash back.
9. Enemies show what they are about to do; a hit holds the picture still for a blink.
