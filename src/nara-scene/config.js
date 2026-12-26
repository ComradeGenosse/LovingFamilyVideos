// "Nara Comes Out" (working title): the third scene, with all three dogs. It begins where "Koba Comes Out" ends. Length, tempo and shots.
export const FPS = 30, BPM = 128, BEATS = 80, WIDTH = 1920, HEIGHT = 1080;
export const beat = (n) => (n * 60) / BPM, DURATION = beat(BEATS);
export const PLAN = [['together', 0], ['glow', 8], ['entrance', 16], ['stare', 32], ['toss', 38], ['snaps', 48], ['looks', 54], ['trio', 60]];
export const SHOTS = PLAN.map((p) => p[0]), CUTS = [...PLAN.map((p) => beat(p[1])), DURATION];
// Slow motion: the entrance lasts 16 beats, but she lives only 8 in it. Her directions for it are written on a clock of their own, beats 100 to 108.
export const SLOW = { from: 16, to: 32, at: 100, rate: 0.5 };
export const world = (t) => { const b = (t * BPM) / 60; return b >= SLOW.from - 1e-6 && b < SLOW.to - 1e-6 ? beat(SLOW.at + (b - SLOW.from) * SLOW.rate) : t; }; // film time -> the dogs' own time
export const film = (w) => { const b = (w * BPM) / 60; return b >= SLOW.at - 1e-6 ? beat(SLOW.from + (b - SLOW.at) / SLOW.rate) : w; };
export const PAWS = { front: [0.080, 0.20], hind: [0.086, -0.48] }; // Nara's, as in scripts/naraposes.mjs
export const SNAPS = [51, 52, 53, 78.5]; // on these beats her jaws clap shut
