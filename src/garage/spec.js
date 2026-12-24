// The owner's garage in numbers. OWNER OF THIS FILE: survey.
// Real metres. x to the right for someone looking at the house from the street, y up, z toward the street. Origin: on the floor, in the middle of the LEFT door opening, in the plane of the doors.
// Seen from the street the left bay is x -1.6 … 1.45, the right bay 1.45 … 4.55; the inside is z < 0. The film scales the whole group by FILM (its openings are 2.70 m wide instead of 2.44).
// Numbers marked (guess) come from standard sizes and are to be replaced by measured ones. Everybody else reads them from here and never copies a number.
export const FILM = 2.70 / 2.44;
export const S = {
  // FIXED by the house front of the film, do not change: opening, left, right. (8 x 7 feet: the two doors are alike.)
  opening: { w: 2.44, h: 2.13 },
  left: { x0: -1.22, x1: 1.22 }, right: { x0: 1.672, x1: 4.112 }, // the openings; between them the pier
  wallL: -1.58, wallR: 4.55, wallB: -6.40, // inner faces: left, right, back (guess)
  ceiling: 2.90, // (guess)
  curb: { h: 0.17, d: 0.10 }, // concrete footing that stands out below the drywall along the side walls (guess)
  houseDoor: { z0: -6.05, z1: -5.24, h: 2.03, sill: 0.30 }, // white six-panel door in the LEFT wall near the back corner (guess)
  soffit: [ // boxes hanging below the ceiling: [x0, x1, z0, z1, height of the underside] (guess)
    [-1.58, 4.55, -1.25, -0.95, 2.62],
    [1.10, 2.75, -6.40, -1.25, 2.55],
  ],
  joints: { x: 1.45, z: -3.05 }, // sawn joints of the slab: one along the drive between the bays, one across (guess)
  // the cars: middle, front and rear in z, outside measures. The left one stands with its REAR to the street, the right one with its FRONT to the street. A yard of free floor lies between the doors and both cars: the dogs need z -0.85 … 0 across the whole garage (guess)
  carLeft: { x: 0.02, rear: -0.95, front: -5.49, w: 1.84, h: 1.39, wheelbase: 2.74, wheel: 0.66 }, carRight: { x: 2.93, front: -0.95, rear: -5.92, w: 1.96, h: 1.44, wheelbase: 2.96, wheel: 0.70 },
  opener: { left: { x: 0, y: 2.32, z: -3.15 }, right: { x: 2.892, y: 2.32, z: -3.15 } }, // middle of the lamp housings (guess)
};
