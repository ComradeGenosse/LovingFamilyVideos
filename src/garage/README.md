# The garage: rules for everyone who builds it

Several people build this garage at the same time. Read this page first; it is what keeps the parts fitting together.

**What it is for.** The owner makes a short film with his two corgis as a present for his wife. It plays in front of and inside their real garage. The garage behind the dogs has to be *theirs*: they should recognise it at first sight. It is seen from outside, through the open left door, in the evening, mostly at 3 to 9 metres and often a little out of focus; in the first shot from the street and in one shot over a dog's shoulder it is sharp.

## Place and scale

- **Real metres.** x to the right for someone looking at the house from the street, y up, z toward the street. Origin: on the floor, in the middle of the left door opening, in the plane of the doors. The inside is z < 0.
- All shared numbers are in `spec.js` and are handed to every part as `S`. **Never copy a number out of it; read it**, because the survey replaces guesses with measurements while you work. Your part has to follow when a wall moves.
- The film scales the finished group by `FILM` (1.107). Nobody else scales anything.

## Who owns what

| Part | File | In it |
|---|---|---|
| survey | `spec.js`, `measure/garage/` | camera of every photograph, all shared numbers; later the comparison of model and photographs |
| room | `room.js` | walls, ceiling, soffits, floor, curb, house door, outlets, vents |
| doors | `doors.js` | the two sectional doors seen from inside, tracks, hangers, openers, pull cords, the timber round the openings |
| left | `left.js` | everything along the left wall and in the back left corner: mower, trimmer, wire shelf, black shelf, bins |
| right | `right.js` | everything along the right wall and the back wall: lumber rack with the tools, freezer, recycling bin, cables and plugs |
| carleft, carright | `carleft.js`, `carright.js` | the two cars |
| look | `materials.js`, `lights.js` | every surface, daylight as in the photographs, evening light as in the film |
| lead | everything else | `kit.js`, `preview.js`, `index.js`, `scripts/garage.mjs`, the film itself, git |

**Files that everybody loads (`spec.js`, `materials.js`, `lights.js`, `reflect.js`, `kit.js`) must work at every moment.** Write the new version to `/tmp/garage/<part>/`, try it (`node --check`, one picture), then move it into place in one go. Everybody else looks at `spec.js` again before each round.

**Write only to your own files.** If you need something from another part, say so in your report or send the lead a message; do not edit it. **Do not run git, do not build the film** (`npm run …`, `scripts/scene.mjs`, `scripts/dogs.mjs`), and do not touch `src/dogs/`, `src/scene/`, `src/house.js` or the dogs' files. Put scratch files and pictures into your own folder `/tmp/garage/<part>/`.

## What a part looks like

```js
import { Kit, at, canvas, rounded } from './kit.js';
import { rng } from '../sdf.js';                 // const R = rng(7): the only randomness allowed
export function build({ THREE, M, S }) {         // M: materials.js, S: spec.js
  const k = new Kit(); k.box(M.lumber, 0.09, 1.2, 0.04, x, y, z, { ry: 0.1 });
  return { group: k.group() };                   // doors.js also returns door(open, shake)
}
```

Paint and glass mirror the garage itself. A part that has such surfaces returns `shiny: [its own clones of the materials]` and `mirror: [x, y, z]`, the point their surroundings are looked at from; the viewer and the film do the rest (`reflect.js`).

`kit.js` joins everything of one material into one mesh. That matters: the film is drawn by the processor, without a graphics card.

- **Budget:** room 25 000 triangles, doors 60 000, left 120 000, right 90 000, each car 90 000; at most 25 meshes a part; built in under 1.5 seconds. `--count` shows it.
- **Everything is code:** no downloaded models, pictures or fonts. Patterns are drawn on a canvas (`canvas()`, at most 1024 pixels wide). The same picture every time: no `Math.random`, no clock.
- **No brand names, logos, badges, slogans or licence plates**, neither as text nor as a shape. A cardboard box is plain, a tool is lime green and grey without a name, a plate holder is empty. Tools and cars are of our own design: right size, right colours, right place, but not a copy of a maker's product.
- **The two cars** are there because the owner asked for them; the left one is his wife's, and she should recognise it by its outline. Size, proportions, stance, roofline and the outline of the glass as a whole come from the photographs, as exactly as you can. What is a maker's own styling stays out, as agreed with the owner: badges, lettering, plates, the grille shape, the graphics of the lamps, nose panel, window-corner kink, bumper sculpture, wheel design. Plain parts of our own take their place.
- **No people**, and none of the neighbours' houses or cars.
- The photographs in `ref/garage/` show licence plates and the neighbourhood. **They must never leave `ref/`** (not in git) except inside comparison pictures under `/tmp/garage/`. Never write down what is on a plate.
- Dogs walk here: keep z -0.80 … 0 free of anything across x -0.95 … 1.85 (the mower and the wire shelf stand further left).

## Looking at it

```
node scripts/garage.mjs --parts left --cam g07 --beside --out /tmp/garage/left/%c.jpg      through the lens of photograph g07, next to it (once the survey has solved it)
node scripts/garage.mjs --parts left,room --cam "look:-0.6,1.2,-0.5:-1.4,0.8,-2.2:55" --out /tmp/garage/left/a.jpg      from anywhere: place : looked at : vertical angle
node scripts/garage.mjs --parts all --cam film:600,film:100 --evening --out /tmp/garage/left/%c.jpg      what the film camera sees
```

`--clay` shapes only, `--blend` laid over the photograph, `--open 0.5` left door half open, `--size 1200` larger, `--count` triangles. At most three pictures are drawn at a time on this computer; the command waits its turn by itself. **Never start a browser any other way**: the memory is only just enough. Look at your pictures with the Read tool, and look at the photographs the same way.

Work in rounds: build, look, compare with the photographs, correct. Get the big shapes, their size and place right first, then colour, then detail. Think of the distance it is seen from: a wire shelf needs its wires, a paint tin needs no label.

## The photographs (`ref/garage/`)

| | Taken from | Shows best |
|---|---|---|
| g01 | inside, back left corner, high, toward the street; very wide lens | whole ceiling, beam and soffits, hangers, openers, both doors, right wall in the distance |
| g02 | inside, back of the left bay, toward the street; very wide | left wall with both shelves, left door from below, header, pier with its studs |
| g03 | inside, back of the right bay, over the freezer, toward the street; very wide | right wall, lumber rack, ceiling texture, joints of the slab |
| g04 | right door, high, looking in | back wall, right wall with rack and curb, opener, yellow plug |
| g05 | left door, high, looking in | back wall, house door in the left corner, black shelf, beige bin, wire rack leaning on the wall |
| g06 | left door, straight in | back wall with its steps, soffit, left wall, opener with the red cord |
| g07, g08, g09 | left door, looking along the left wall | mower, trimmer, wire shelf and what is on it |
| g10 | street side of the left door | door panels and struts from below, everything in the left bay |
| g11 | left door, right half | aisle between the cars, back wall, soffit, joints |
| g12 | between the doors | aisle, yellow plug and its cable, hangers |
| g13 | right door, right half | lumber rack, tote, recycling bin, right wall, curb, outlet |
| g14 | right jamb | right door from below, whole back wall |
| g15, g16 | street, straight into the right bay | right bay as a whole |
| g17 | drive | front of the house, both bays open |
