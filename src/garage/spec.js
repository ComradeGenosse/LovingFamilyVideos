// The owner's garage in numbers. OWNER OF THIS FILE: survey.
// Real metres. x to the right for someone looking at the house from the street, y up, z toward the street. Origin: on the floor, in the middle of the LEFT door opening, in the plane of the doors.
// Seen from the street the left bay is x -1.71 … 1.44, the right bay 1.44 … 4.52; the inside is z < 0. The film scales the whole group by FILM (its openings are 2.70 m wide instead of 2.44).
// SURVEY VERSION 3: room, ceiling, doors and all 17 cameras solved together (sure to about 3 cm in x and y; in z 3 cm near the doors, 8 cm at the back wall); then both cars and the lamps, cameras held fixed. The room's numbers are the same as in version 2. How it was done and how sure it is: measure/garage/README.md. Read the numbers, never copy one.
export const FILM = 2.70 / 2.44;
export const S = {
  // FIXED by the house front of the film, do not change: opening, left, right. (8 x 7 feet: the two doors are alike; the measured pier between them is 0.444, the film's 0.452.)
  opening: { w: 2.44, h: 2.13 },
  left: { x0: -1.22, x1: 1.22 }, right: { x0: 1.672, x1: 4.112 }, // the openings; between them the pier
  frontWall: { z1: -0.12 }, // inner face of the wall with the doors. Set by the film's house front, NOT measured (in reality the plaster is at z = 0)
  wallL: -1.71, wallR: 4.52, wallB: -6.43, // inner faces: left, right, back (the wide part of the back wall, x > 0.14)
  floorSlope: 0.010, // the slab rises toward the back: y = floorSlope * -z, 6 cm at the back wall. Small; ignore it unless something stands visibly wrong
  ceiling: 3.31, // the high ceiling, the same height in both bays, from the back wall to the beam
  // the back wall has a shallow breast: between x0 and x1 it stands 7 cm forward (its face is at z); left and right of it the wall is at wallB
  backSteps: [{ x0: -0.785, x1: 0.143, z: -6.35 }],
  // the ceiling between the beam and the wall with the doors slopes down to the street like the pent roof above it (about 19 degrees); behind the beam it starts far above the beam's underside
  frontCeiling: { z0: -1.63, y0: 3.64, z1: 0, y1: 3.07 },
  curb: { h: 0.24, d: 0.085 }, // concrete footing that stands out below the drywall along the side walls. Measured on the right wall (sure to 1 cm); the left wall has one too, seen behind the wire shelf
  houseDoor: { z0: -6.33, z1: -5.49, h: 2.03, sill: 0.57, casing: 0.065 }, // white six-panel door in the LEFT wall; its casing touches the back corner (outer edge of the casing z -6.40 … -5.42, top 2.67). It lies more than half a metre above the garage floor: wooden steps lead up to it (hidden behind the black shelf)
  soffit: [ // boxes hanging below the ceiling: [x0, x1, z0, z1, height of the underside]
    [-1.71, 4.52, -1.87, -1.63, 2.915], // the beam across the whole garage
    [0.40, 2.375, -6.43, -1.87, 3.105], // the wide box from the back wall to the beam, between the bays
    [-1.71, -0.565, -6.41, -5.80, 3.22], // the small box in the back left corner
  ],
  joints: { x: 1.44, z: -3.57 }, // sawn joints of the slab: one along the drive between the bays, one across
  // the open doors: four sections of 0.533, hanging level under the ceiling. y: underside at the joint nearest the street / at the inner end; z1: first joint seen from the street, z0: inner end (top edge of the door)
  doorOpen: { y1: 2.34, y0: 2.38, z1: -0.60, z0: -2.20 },
  // the cars, measured. x: middle of the car; front and rear: its ends in z, along its own middle line; yaw: rotation.y in radians about the point (x, 0, (front + rear) / 2).
  // left: REAR to the street, dead straight (yaw -0.002 +- 0.002, so 0). x sure to 1 cm, z to 2 cm.
  // right: NOSE to the street, and it really stands askew by 2.5 +- 0.15 degrees: the middle of the nose is at x 2.87, the middle of the tail at x 2.65. x sure to 1 cm, z to 5 cm.
  // free floor between the doors and the cars as it really is: 0.83 on the left, only about 0.48 in front of the right car's nose (its corners are rounded and stand further back). A dog can walk z -0.80 ... 0 for x -1.1 ... 1.85; right of that the nose is in the way.
  carLeft: { x: 0.02, rear: -0.83, front: -5.37, w: 1.84, h: 1.39, wheelbase: 2.74, wheel: 0.66, yaw: 0 }, carRight: { x: 2.76, front: -0.48, rear: -5.46, w: 1.96, h: 1.44, wheelbase: 2.96, wheel: 0.70, yaw: 0.044 },
  // middle of the lamp housings, measured (x and y sure to 1 cm, z to 3 cm). The housing is small: see openerSize. Black front to the street, the lamp glass is its back and underside; the back of the glass is at z -3.02 (left) and -3.04 (right)
  opener: { left: { x: 0, y: 2.37, z: -2.93 }, right: { x: 2.835, y: 2.375, z: -2.95 } }, openerSize: { w: 0.235, h: 0.135, d: 0.18 },
  // plates on the walls, measured, sure to 2 cm. On the back wall [x, y]: door control, light switch, the large plate with the yellow plug, the white outlet with the black cable, the outlet in the right corner. left: [z, y] on the left wall, behind the far end of the wire shelf
  plates: { control: [-1.54, 1.81], switch: [-1.50, 1.55], power: [0.415, 1.23], outlet: [1.675, 1.23], corner: [4.36, 0.94], left: [-2.90, 1.22] },
  lampHolder: [1.385, -4.06], // [x, z] of the bare bulb: middle of the wide box; the bulb hangs down to y 2.98
  // where things really stand, for comparison. NO PART READS THIS. [x, y, z] unless it says otherwise; sure to 2 cm in x and y, 3 to 5 cm in z
  measured: {
    shelfWire: { wallSide: -1.56, aisleSide: -1.23, street: -1.51, house: -2.40, top: 1.43, decks: [0.18, 0.57, 0.98, 1.375] }, // middles of the posts
    shelfBlack: { wallSide: -1.58, aisleSide: -1.24, street: -4.24, house: -4.98, topWallSide: 1.69, topAisleSide: 1.56, lowPart: { aisleSide: -1.19, top: 0.84 } },
    bin: { x0: -1.65, x1: -1.27, street: -4.09, bottom: 0.38, top: 0.85 }, // the beige one; it stands on a grey box
    mower: { wheelLow: [-1.36, 0.13, -0.61], wheelsHigh: [[-1.39, 0.86, -0.58], [-1.39, 0.83, -1.15]], bagTop: [-1.70, 1.58, -1.02] },
    rack: { foot: [4.24, 0.03, -3.35], top: [4.33, 1.39, -3.40], farEnd: -5.26, shelf: 0.71 }, // front post; leans toward the wall
    freezer: { x0: 1.90, x1: 2.80, street: -5.68, top: 0.89 },
    pullHandles: [[0, 1.65, -2.815], [2.835, 1.66, -2.85]], trackEnds: [[-1.29, 2.315, -2.555], [1.27, 2.34, -2.56], [1.62, 2.34, -2.55], [4.14, 2.30, -2.54]],
    rightWall: { timer: [-3.055, 1.21], shovelTop: [-3.50, 1.75], stripStreetEnd: [-2.25, 0.38] }, // [z, y]
  },
};
