# The survey of the garage

Where the 17 photographs in `ref/garage/` were taken from, and how large the garage is. Everybody else reads the results from `src/garage/spec.js` and `cams.json`.

| File | In it |
|---|---|
| `points.json` | what was read in the photographs: 781 pixel positions of the room, with names, and those of the cars and things |
| `solve.py` | the calculation; `python3 measure/garage/solve.py` takes about 15 seconds and says how far the result is from the published cameras (0), `--write` saves it |
| `cams.json` | camera of every photograph for `scripts/garage.mjs`: place, point looked at, up, vertical angle, mean error in pixels |
| `solution.json` | every solved number with its formal uncertainty, the cars, the things |
| `overlay.py` | draws the solution as lines over a photograph (into `/tmp/`, because the photographs must not leave `ref/`) |

## Method

1. Straight edges (corners, ceiling, beam, joints, door openings, joints of the open doors) were marked by eye and then moved by the computer to the strongest step in brightness; corners and small things were read by eye in enlargements.
2. All cameras and all dimensions were solved together so that the marks fit best; marks that do not fit count little. Yardsticks: door openings 2.44 m wide, door sections 0.533 m high, wheelbases 2.74 and 2.96 m.
3. Then, with the cameras held fixed, the two cars were placed as rigid bodies and the things on the floor and walls by crossing their lines of sight.

Mean error: 0.6 to 2.0 pixels in photographs 1245 pixels wide. g15 is the weakest (2.0), g16 the best but with few marks (18).

## Results and how sure they are

| | Value (m) | Sure to |
|---|---|---|
| side walls | x -1.71 and 4.52 | 3 cm |
| back wall | z -6.43, its middle part 8 cm forward | 8 cm |
| high ceiling | 3.31 | 3 cm |
| beam | underside 2.915, z -1.87 to -1.63 | 2 cm, z 4 cm |
| wide box, small box | undersides 3.105 and 3.22 | 2 cm |
| pier between the doors | 0.444 (the film has 0.452: 8 mm, nothing had to be moved) | 1 cm |
| joints of the slab | x 1.44, z -3.57 | 1 cm, z 4 cm |
| left car | x 0.02, z -0.83 to -5.37, straight | 1 cm, z 2 cm, 0.1 degrees |
| right car | x 2.76, z -0.48 to -5.46, yaw 0.044 (2.5 degrees) | 1 cm, z 5 cm, 0.15 degrees |
| lamps | (0, 2.37, -2.93) and (2.835, 2.375, -2.95) | 1 cm, z 3 cm |

The uncertainties in `solution.json` only say how well the marks agree with each other. The column above is larger on purpose: with other yardsticks (without the door sections, or with loose wheelbases) walls and ceiling moved by 3 to 4 cm, once by 10 cm at the left wall, and the back wall by 10 to 15 cm.

**Depth is the weakest direction.** Both cars come out a little too long, the left by about 1 %, the right by up to 4 %, so the back of the room may really be 10 to 15 cm nearer than written.

**The ends of the right car are a compromise.** Its wheels put the nose at z -0.58, the point in the middle of its nose at about -0.42; -0.48 lies between them, with the car's known length. `solve.py` prints the figure from the wheels alone. The yaw is certain: with the car set straight the mirrors miss the photographs by up to 68 pixels.

## Not measured

- The inner face of the wall with the doors: `frontWall` is set by the film's house front.
- The footing on the left wall (taken to be like the one on the right), the steps to the house door, and whatever the cars hide.
- Car lengths, widths, heights and wheelbases are the makers' usual figures, not measurements.
