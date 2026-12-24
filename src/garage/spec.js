// The owner's garage in numbers. OWNER OF THIS FILE: survey.
// Real metres. x to the right for someone looking at the house from the street, y up, z toward the street. Origin: on the floor, in the middle of the LEFT door opening, in the plane of the doors.
// Seen from the street the left bay is x -1.71 … 1.44, the right bay 1.44 … 4.52; the inside is z < 0. The film scales the whole group by FILM (its openings are 2.70 m wide instead of 2.44).
// SURVEY VERSION 2: room, ceiling, doors and all 17 cameras solved together. Sure to about 2 cm in x and y, 5 cm in z. Cars and things on the floor follow in the next version, still marked (guess). Read the numbers, never copy one.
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
  curb: { h: 0.24, d: 0.085 }, // RIGHT wall: concrete footing that stands out below the drywall, from the back corner to the door
  houseDoor: { z0: -6.33, z1: -5.49, h: 2.03, sill: 0.57, casing: 0.065 }, // white six-panel door in the LEFT wall; its casing touches the back corner (outer edge of the casing z -6.40 … -5.42, top 2.67). It lies more than half a metre above the garage floor: wooden steps lead up to it (hidden behind the black shelf)
  soffit: [ // boxes hanging below the ceiling: [x0, x1, z0, z1, height of the underside]
    [-1.71, 4.52, -1.87, -1.63, 2.915], // the beam across the whole garage
    [0.40, 2.375, -6.43, -1.87, 3.105], // the wide box from the back wall to the beam, between the bays
    [-1.71, -0.565, -6.41, -5.80, 3.22], // the small box in the back left corner
  ],
  joints: { x: 1.44, z: -3.57 }, // sawn joints of the slab: one along the drive between the bays, one across
  // the open doors: four sections of 0.533, hanging level under the ceiling. y: underside at the joint nearest the street / at the inner end; z1: first joint seen from the street, z0: inner end (top edge of the door)
  doorOpen: { y1: 2.34, y0: 2.38, z1: -0.60, z0: -2.20 },
  // the cars: middle, front and rear in z, outside measures. The left one stands with its REAR to the street, the right one with its FRONT to the street. A yard of free floor lies between the doors and both cars: the dogs need z -0.85 … 0 across the whole garage (guess)
  carLeft: { x: 0.02, rear: -0.95, front: -5.49, w: 1.84, h: 1.39, wheelbase: 2.74, wheel: 0.66 }, carRight: { x: 2.93, front: -0.95, rear: -5.92, w: 1.96, h: 1.44, wheelbase: 2.96, wheel: 0.70 },
  opener: { left: { x: 0, y: 2.32, z: -3.15 }, right: { x: 2.892, y: 2.32, z: -3.15 } }, // middle of the lamp housings (guess)
};
