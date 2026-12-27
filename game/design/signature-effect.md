# The signature effect

One effect that belongs to this game, for every kind of magic change: **the great transformation in the opening, switching dogs, and teleporting.** The owner asked for it to look "cool as fuck and real". **Built on 26 and 27 December 2026** as the dog change in the block room; he has seen it since: the dogs look "kinda weird" in the middle of a change, and the great version is "almost better". It is going to change, see [signature-effect-plan.md](signature-effect-plan.md). The code is in `src/fx/`.

## The idea: she is drawn hair by hair through a tiny black star

It has the same look as the Nadir, black in the middle with light bending around it, because the same force is at work. What the Nadir swallows, the dogs' magic gives back.

| Part | What one sees |
|---|---|
| 1. Pull | her coat leans toward the star, tail, paws and ears first. Under it she is completely black, and her eyes light up |
| 2. Star | the hairs swirl round it as a glowing disc, the inner ones faster, as planets do. Whatever lies behind is pulled out of shape |
| 3. Point | everything falls in, the star shrinks to a point; for a blink there is nothing |
| 4. Burst | the coat of the next dog flies out in all directions, a shock wave runs through air and floor |
| 5. Bloom | the hairs come home along curves, first to the chest, tail and ears last, and cool from gold to their own colour |

It uses what no other game has: real single hairs. The dogs' shapes and markings are never changed; every hair ends where it belongs.

## Three lengths

| | Lasts | State |
|---|---|---|
| Changing dogs | 0.42 s, the burst after 0.17 s | built. The dog can be steered all the time; place, speed and stride carry over. Time runs a third slower for a blink |
| Teleporting | the second half alone, about 0.25 s | built for coming back after a fall. *Proposal:* the first half here, the second there |
| The great version | about 5 s, the burst after 2.95 s | built, for one dog: G, or the cross up. **The star takes the daylight, and the burst brings it back.** The camera goes a third of the way round, so that whoever comes out looks at the player. In the opening it is meant for all three dogs at once, and the wave runs over the whole neighborhood; *that part is not built* |

## Sound

First every sound is drawn away in a rising swell, then a gap, then a deep boom and glitter. On top comes one short note of the dog who appears: whistle for Prana, clarinet for Koba, cello for Nara; together they are a C major chord. In the opening all three at once. No howling.

## Rules

- It must never hide where the dog is or where she will land.
- **No more than three flashes a second.** That is the limit of the web's accessibility rules (WCAG 2.2, 2.3.1) for people sensitive to flashes. So nobody can change dogs more than three times a second; an earlier press is kept and comes a moment later. Only the great version dims the day, because with the short one the whole picture would flicker. Whoever sets the computer to show less motion gets a third of the light and no pull of the camera.
- It has to run at full speed: the bending is done once on the finished picture, and the hairs are those the dog already has. Measured on the owner's computer at 2560 x 1440 on Ultra: 4.6 ms a picture without it, 4.7 with quick changes, 5.3 in the great version, 6.7 at worst. 16.7 would be enough for 60 pictures a second.
- Everything follows from the time alone, so photo mode can freeze it at any moment and one can walk around it.

## What makes it look real

- **The light bends as it does around a black hole.** The formula was fitted to exactly calculated light paths and is within one percent of them. That gives the thin bright ring, and the far side of the disc shows above the star, as in the pictures physicists make. Only the outline is not physics: a circle pressed into a star with five soft points, by a formula of our own.
- **The hairs fly in strands, not as dots:** each draws a line of its own way, and eddies keep neighbours together. That idea comes from the makers of Returnal, who told how they built their particles.
- **Two colours only:** gold from the dogs' own coats and black, with one cold line around the star.

## The numbers

In the Tuning panel under "Changing dogs": how long it takes, how much time slows down, how bright the burst is. Everything else is at the top of `src/fx/magic.js`, `quick` for the short and `BIG` for the great version, with an explanation of each number.
