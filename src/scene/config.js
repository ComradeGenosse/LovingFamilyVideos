// "Koba Comes Out": the second scene, with both dogs. Length, tempo and shots; the numbers people change most.
export const FPS = 30, BPM = 128, BEATS = 80, WIDTH = 1920, HEIGHT = 1080;
export const beat = (n) => (n * 60) / BPM, DURATION = beat(BEATS); // 20 bars = 37.5 s
// name of each shot and the beat it starts on
export const PLAN = [['house', 0], ['out', 9], ['wait', 17], ['peek', 27], ['call', 39], ['koba', 47], ['meet', 54], ['pair', 63]];
export const SHOTS = PLAN.map((p) => p[0]), CUTS = [...PLAN.map((p) => beat(p[1])), DURATION];
export const DOOR = { start: beat(1), end: beat(7.6) }, DOOR2 = { start: beat(1.9), end: beat(8.5) }; // the left garage door, and the right one a moment after it
export const SCALE = 0.66; // the size of both dogs in the set, as in the first film
// where the paws of each dog stand at rest (metres, in the dog's own frame): beside the middle, ahead of the root. Has to agree with LEG in body.js; main.js checks it
export const PAWS = { prana: { front: [0.088, 0.20], hind: [0.092, -0.48] }, koba: { front: [0.084, 0.20], hind: [0.088, -0.37] } };
