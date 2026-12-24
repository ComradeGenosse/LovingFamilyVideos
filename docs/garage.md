# The garage with both cars

"Koba Comes Out" plays in front of the owner's real garage. It was built from 17 photographs he took from the drive and from inside on 24 December 2026, by several helpers at the same time, each with one file. The first film keeps its own simple garage inside `src/house.js`; it comes out unchanged.

**The photographs are not in this repository and must not be added:** they show licence plates and the neighbours' houses. Only measured numbers were kept (`src/garage/spec.js`, `measure/garage/`).

## What the owner asked for

> i want both cars in there and can they be as accurate to real life as possible? this is just a fun personal project im making for my wife because i love her. She loves the dogs so much, and her car too which is the left one.

> is it possible to jsut get the geometry of the cars correct then, but leave all identifying badges off, my wife would be really happy if it at least looked like the silhoutte of her car, infringing details can be left out

So size, proportions, stance and outline of both cars are measured from the photographs. Badges, lettering, plates, the makers' grilles, lamp graphics, bumper shapes and wheel designs are left out; plain parts of our own take their place. Keep it that way.

## Where things are

| File | In it |
|---|---|
| `src/garage/spec.js` | every shared number, in real metres. Read it from there, never copy one |
| `src/garage/room.js` | walls, ceiling, beam, floor, footing, door to the house with its steps |
| `src/garage/doors.js` | both doors with tracks, springs, openers; `door(open, shake, 'left' or 'right')` |
| `src/garage/left.js` | mower, trimmer, wire shelf, black shelf, bin |
| `src/garage/right.js` | lumber rack with the tools, freezer, plugs and cables |
| `src/garage/carleft.js`, `carright.js` | her coupe (left), his fastback (right) |
| `src/garage/materials.js`, `lights.js`, `reflect.js` | surfaces, daylight as in the photographs, evening light as in the film, what paint and glass mirror |
| `src/garage/index.js` | puts it all together for the film, 1.107 times larger, because the film's door openings are 2.70 m wide instead of 2.44 |
| `src/garage/README.md` | the rules the helpers worked by: axes, budgets, how a part looks |
| `measure/garage/` | how the 17 cameras and the room were solved, and how sure the numbers are |

## Look at it and change it

`node scripts/garage.mjs --parts all --cam film:118,film:600 --evening --out /tmp/%c.jpg` shows what the film camera sees, without dogs and house front, in a few seconds. `--cam "look:0,1.5,3:0,1,-3:60"` looks from anywhere. With the photographs in `ref/garage/` (`g01.png` … `g17.png`, never in git), `--cam g06 --beside` puts photograph and model next to each other.

- In the film both cars stand 15 cm deeper than in reality (`ROOM_FOR_DOGS` in `index.js`), so that two corgis fit between bumper and door.
- What the paint mirrors is looked at once, with both doors open (`mirrors()`), including a strip of evening sky that nobody else sees (`lights.js`, the last panels in `evening()`). Without it her black boot has no shape at night.
- The wing of the house beside the garage has a notch (`inside: false` in `src/house.js`); it would otherwise cover the garage's left wall by 9 cm.

## How close it is

Room and doors agree with the photographs to about 2 cm across and 5 cm in depth. The outline of her car agrees with the traced photographs to about half a centimetre from behind, above and the right rear, and to 1 to 2 cm at the front, which the film never shows; his to about half a centimetre from the front and the side. Known differences: the real floor rises about 6 cm toward the back, ours is flat; hidden sides of things are guessed.
