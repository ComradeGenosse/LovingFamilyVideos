// The owner's garage in numbers. OWNER OF THIS FILE: survey.
// Real metres. x to the right for someone looking at the house from the street, y up, z toward the street. Origin: on the floor, in the middle of the LEFT door opening, in the plane of the doors.
// Seen from the street the left bay is x -1.67 … 1.45, the right bay 1.45 … 4.48; the inside is z < 0. The film scales the whole group by FILM (its openings are 2.70 m wide instead of 2.44).
// SURVEY VERSION 1 (first solve of 11 photographs): widths and heights are good to about 3 cm, depths (z) to about 12 cm; it will be refined, so read the numbers, never copy one.
export const FILM = 2.70 / 2.44;
export const S = {
  // FIXED by the house front of the film, do not change: opening, left, right. (8 x 7 feet: the two doors are alike; measured pier between them 0.43 … 0.45.)
  opening: { w: 2.44, h: 2.13 },
  left: { x0: -1.22, x1: 1.22 }, right: { x0: 1.672, x1: 4.112 }, // the openings; between them the pier
  wallL: -1.67, wallR: 4.48, wallB: -6.44, // inner faces: left, right, back (the wide part of the back wall, x > 0.17)
  ceiling: 3.26, // the high ceiling, the same height in both bays, from the back wall to the beam
  // the back wall has a shallow chimney-like breast: between x0 and x1 it stands forward (its face is at z); left and right of it the wall is at wallB
  backSteps: [{ x0: -0.75, x1: 0.17, z: -6.37 }],
  // the ceiling between the beam and the wall with the doors: it is lower than the high one and slopes down to the street (under the pent roof)
  frontCeiling: { z0: -1.67, y0: 3.05, z1: 0, y1: 2.95 },
  curb: { h: 0.17, d: 0.10 }, // concrete footing that stands out below the drywall along the side walls (guess)
  houseDoor: { z0: -6.38, z1: -5.52, h: 2.03, sill: 0.52, casing: 0.06 }, // white six-panel door in the LEFT wall, its casing touches the back corner; it lies half a metre above the floor, wooden steps (hidden behind the black shelf) lead up to it
  soffit: [ // boxes hanging below the ceiling: [x0, x1, z0, z1, height of the underside]
    [-1.67, 4.48, -1.90, -1.67, 2.87], // the beam across the whole garage
    [0.42, 2.37, -6.44, -1.90, 3.06], // the wide box from the back wall to the beam, between the bays
    [-1.67, -0.53, -6.44, -5.84, 3.165], // the small box in the back left corner
  ],
  joints: { x: 1.45, z: -3.62 }, // sawn joints of the slab: one along the drive between the bays, one across
  // the cars: middle, front and rear in z, outside measures. The left one stands with its REAR to the street, the right one with its FRONT to the street. A yard of free floor lies between the doors and both cars: the dogs need z -0.85 … 0 across the whole garage (guess)
  carLeft: { x: 0.02, rear: -0.95, front: -5.49, w: 1.84, h: 1.39, wheelbase: 2.74, wheel: 0.66 }, carRight: { x: 2.93, front: -0.95, rear: -5.92, w: 1.96, h: 1.44, wheelbase: 2.96, wheel: 0.70 },
  opener: { left: { x: 0, y: 2.32, z: -3.15 }, right: { x: 2.892, y: 2.32, z: -3.15 } }, // middle of the lamp housings (guess)
};
