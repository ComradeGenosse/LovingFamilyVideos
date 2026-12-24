# How big Koba is

Measured on 24 December from two photos and one 16-second video of both dogs in the kitchen. The video is **not** in this repository: it carries the place where it was filmed, and a person walks through it. Kept are four crops that show only the dogs (`photos/koba/kitchen_*.jpg`).

**One unit of the models is 25.3 inches (0.64 m), for both dogs.** Prana was built without a scale; this is the first time it was measured.

| In inches | Koba | Prana |
|---|---|---|
| shoulder, on the coat | 13.2 to 13.8 | 12.0 to 12.8 |
| back and rump | 13.3 to 14.5 | 12.0 to 13.5 |
| breastbone or belly above the floor | 6.2 to 6.9 | 3.2 |
| elbow | 6.0 to 6.9 | 2.6 to 3.0 |
| wrist, hock | 2.7 to 3.1, 3.4 to 3.7 | 1.1, 1.9 |
| front to hind paws, standing | 13 to 14.6 | 15.5 |
| front paw across | 1.85 (first read as 1.7; corrected with the photo among the leaves, see `docs/koba.md`, round 4) | not measured |

With the size left free, the models come out at 24.0 to 26.2 inches per unit for Koba (five pictures) and 25.6 for Prana (the picture that shows both). So the dogs are right against each other to about 4 %, half an inch in height.

How:

1. `cam1.py`, `cam2.py`, `cameras.py`: where the camera stood in each photo and in seven moments of the video, from the dishwasher (23.8 inches wide), the cabinet doors and handles, and the floorboards. Run them from this folder. Check: the kitchen mat was not used, and comes out 36 to 37 inches long, as such mats are. Result: `cams.json`.
2. `inches.py`: sizes straight from marked points, without any model.
3. `marks.py`, then `fit.mjs`: stands the finished models into the pictures. Size fixed; only the place on the floor and the pose are free (`SIZE=1 python3 .../marks.py` frees the size too). Result: `fit.json`.
4. `stills.mjs`, then `python3 scripts/kobacards.py`: the sheet `docs/koba/Koba_3_size_and_standing.jpg`.

In the video: count frames from 0 at 29.917 per second.

Learned on the way: left and right paws are easily mixed up when a dog is seen from behind; work out which side each paw is on before believing a bad fit. And a body that is cut off by the edge of the picture bends any way it likes unless the bend is held back.
