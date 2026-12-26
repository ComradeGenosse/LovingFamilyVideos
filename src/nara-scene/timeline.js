// Who does what, when, and where the camera is. Times in beats, places in metres, as in src/scene/timeline.js; the ways of moving are the same (src/scene/actor.js).
//   together  Prana and Koba as they ended; wind; they look round      glow      an outline in the lit garage          entrance  Nara in slow motion
//   stare     two heads tilt the same way                              toss      a look over her shoulder              arooo     she sings, then snap, snap, snap
//   looks     "did you hear that?"                                     trio      she squeezes in between, all three tilt, all three sing
import { world, beat, BPM, CUTS, SHOTS, DURATION, PAWS, SNAPS } from './config.js';
import { PAWS as OLD, SCALE } from '../scene/config.js';
import { clamp, mix, ease, glide, TROT, WALKING } from '../scene/walk.js';
import { actor, kf } from '../scene/actor.js';
const B = beat, CAD = BPM / 60, still = (x, z, yaw = 0) => () => [x, z, yaw], K = (L) => (Array.isArray(L) ? L.map(([b, v]) => [B(b), v]) : L);
// Singing and sitting are laid over what the actor does. song: 0 … 1, head right back; jaw: how far the mouth is open while she sings
const SONG = { neckPitch: -0.12, headPitch: -0.82, headYaw: 0, smile: 0.30, tongue: 0.10, earL: 0.75, earR: 0.75, lidL: 0.55, lidR: 0.55, squint: 0.2, lookX: 0, lookY: 0.2 };
const HERS = { neckPitch: 0.36, headPitch: -1.34, smile: 0.05, tongue: 0.10, earL: 1.15, earR: 1.15, earTipL: 0.10, earTipR: 0.10, earYawL: -1.1, earYawR: -1.1, squint: 0.25, lookX: 0, lookY: 0.3 };
function player(dog, takes, high) {
  const a = actor(dog, takes), snaps = SNAPS.map(B);
  const over = (s, t, q) => {
    const v = kf(K(q.song), t), sit = kf(K(q.sit), t); let jaw = kf(K(q.jaw), t); if (v > 0) for (const k in high) s[k] = mix(s[k] ?? 0, high[k], v);
    if (q.snaps) for (const c of snaps) { const d = t - c; if (d > -0.30 && d < 0.16) jaw = Math.max(jaw * (d < 0 ? 1 : 0), d < 0 ? 0.95 * ease(clamp((d + 0.30) / 0.16)) * (1 - clamp((d + 0.055) / 0.055) ** 2) : 0); if (d > -0.05 && d < 0.30) s.headPitch += 0.09 * Math.exp(-Math.max(0, d) * 14) * clamp((d + 0.05) / 0.05); }
    if (v > 0 || jaw > 0) { s.jaw = mix(s.jaw, 0, v) + jaw; s.pant *= 1 - v; } if (sit) { s.sit = sit; s.bob *= 1 - sit; } if (v > 0.5) s.headRoll += 0.035 * v * Math.sin(t * 6.1 + dog.seed * 2); /* a wobble in the long note */
    return s;
  };
  return { list: a.list, takeAt: a.takeAt, falls: a.falls, pose: (t, q = a.takeAt(t)) => over(a.pose(t, q), t, q) };
}

export const prana = player({ paws: OLD.prana, scale: SCALE, seed: 0, carry: [-0.05, -0.02], bounce: 1, wiggle: 0.55, pant: 3.2, smile: 0.24, tongue: 0.16, earYaw: 0, earsBack: 0.4 }, [
  // as she ended: smiling into the camera. Then something moves behind them
  { from: 0, to: 8, path: still(-0.205, 2.52, 0.12), turn: [[0, 0.02], [4.6, 0.02], [5.4, -1.12], [8, -1.16]], nod: [[0, 0.04], [5, 0], [5.5, -0.06]], roll: [[0, 0.12], [2, 0]], happy: [[0, 1], [2.6, 1], [3.3, 0]], ear: [[0, 0.20], [2.8, 0.18], [3.3, -0.06]], earOut: [[0, 0.14], [3, 0]], browL: [[0, 0.8], [3, 0.5], [5, 1]], browR: [[0, 0.8], [3, 0.5], [5, 1]], squint: [[0, 0.28], [2.6, 0]],
    blinks: [[1.6], [4.6]], listen: [[3.2, 'R', 0.55, 0.9], [3.9, 'L', 0.5, 0.6]], wag: [[0, 1], [2.6, 0.6], [4, 0]], wagHz: 3.4, shift: [[0, 0.45], [5, -0.4]] },
  { from: 32, to: 38, path: still(-0.25, 2.50, 0.22), turn: [[32, 0.02], [33.6, 0.32], [38, 0.36]], nod: [[32, -0.02], [35, 0.02]], roll: [[32, 0], [34.7, 0], [35.4, 0.40], [38, 0.38]], ear: [[32, -0.08]], browL: [[32, 0.7], [35, 1]], browR: [[32, 0.7], [35, 0.3]], smile: 0.1, blinks: [[33.1], [36.6]], listen: [[36.0, 'R', 0.24, 0.3]], shift: [[32, 0], [35.4, 0.5]] },
  { from: 54, to: 60, path: still(-0.42, 2.62, 0.10), turn: [[54, -0.02], [55.6, -0.02], [56.2, 0.98], [58.6, 1.0], [59.2, 0.04]], nod: [[54, 0]], roll: [[54, 0], [58.4, 0], [59, -0.10]], ear: [[54, 0.42], [54.9, 0.10], [55.6, -0.05]], browL: 0.8, browR: 0.8, squint: [[54, 0.35], [55, 0]], smile: 0.1, blinks: [[54.7], [57.6], [59.1]], listen: [[55.0, 'L', 0.5, 0.5], [57.0, 'R', 0.3, 0.4]], shift: [[54, 0], [57, 0.4]] },
  { from: 60, to: 80, path: (t) => [mix(-0.29, -0.365, ease(clamp((t - B(62.2)) / 0.5))), 2.50, 0.16], gaits: [{ from: B(62), to: B(64), cad: 2.4, lift: 0.045, ...WALKING }],
    turn: [[60, 0.30], [61.8, 0.95], [64.4, 0.80], [65.4, 0.70], [66.2, -0.10], [75.4, -0.10], [75.9, 0.75], [76.6, 0.70], [77.1, -0.10]], nod: [[60, -0.02], [66, 0.02]], roll: [[60, 0], [66.8, 0], [67.3, 0.34], [70.2, 0.33], [70.7, 0], [76.8, 0], [77.4, 0.16]], happy: [[60, 0], [64.6, 0], [65.4, 1], [66.4, 0], [75.8, 0], [76.9, 1]], song: [[71.8, 0], [72.4, 1], [74.3, 1], [74.9, 0]], jaw: [[72.1, 0], [72.5, 0.52], [74.0, 0.48], [74.6, 0]],
    ear: [[60, 0.05], [62, 0.25], [64.5, 0.05], [77, 0.18]], browL: [[60, 0.6], [67.3, 0.2], [70, 0.5], [77, 0.9]], browR: [[60, 0.6], [67.3, 1], [70, 0.5], [77, 0.8]], squint: [[76.6, 0], [77.4, 0.25]], blinks: [[61.4], [65.8], [69.4], [75.6], [78.8]], listen: [[62.5, 'L', 0.3, 0.4], [70.8, 'L', 0.4, 0.6]], wag: [[60, 0], [64.6, 0.2], [65.4, 0.9], [67, 0.3], [76.6, 0.4], [77.2, 1]], wagHz: 3.4, shift: [[60, 0], [63, -0.6], [67, 0.4], [71, 0], [77, 0.4]] },
], SONG);

export const koba = player({ paws: OLD.koba, scale: SCALE, seed: 1, carry: [0.26, -0.27], bounce: 1, sway: 0.45, bend: 0.40, wiggle: 0.6, pant: 3.2, smile: 0.12, tongue: 0.24, earYaw: -0.40, earsBack: 0.5, brush: true }, [
  { from: 0, to: 8, path: still(0.25, 2.46, -0.14), turn: [[0, 0.06], [5.4, 0.06], [6.2, 1.10], [8, 1.14]], nod: [[0, 0]], roll: [[0, -0.13], [2.2, 0]], happy: [[0, 1], [3.4, 1], [4.1, 0]], ear: [[0, 0.20], [3.6, 0.18], [4.1, -0.06]], browL: [[0, 0.5], [5, 1]], browR: [[0, 0.5], [5, 1]], squint: [[0, 0.24], [3.4, 0]], blinks: [[2.4], [5.3]], listen: [[4.2, 'L', 0.55, 0.8], [4.8, 'R', 0.5, 0.5]],
    wag: [[0, 1], [3.6, 0.8], [5, 0.25], [6, 0.1]], wagHz: 3.0, tailUp: [[0, 0.95], [6, 0.5]], tailCurl: [[0, 1.5], [6, 1.0]], tailYaw: 0, shift: [[0, -0.4], [6, 0.4]] },
  // his tail stops in the middle of a wag
  { from: 32, to: 38, path: still(0.22, 2.44, 0.16), turn: [[32, 0.02], [33.4, 0.32], [38, 0.38]], nod: [[32, 0]], roll: [[32, 0], [35.1, 0], [35.8, 0.40], [38, 0.38]], ear: [[32, -0.08]], browL: [[32, 0.6], [35.5, 1]], browR: [[32, 0.6], [35.5, 0.4]], smile: 0.05, blinks: [[33.0], [37.0]], listen: [[36.6, 'L', 0.2, 0.3]], wag: [[32, 0.9], [34.0, 0.9], [34.25, 0]], wagHz: 3.0, tailUp: 0.8, tailCurl: 1.3, tailYaw: [[32, 0], [34.0, 0], [34.3, 0.30]], shift: [[32, 0], [35.8, -0.5]] },
  { from: 54, to: 60, path: still(0.44, 2.60, -0.10), turn: [[54, 0.02], [56.7, 0.02], [57.3, -0.98], [59.0, -1.0], [59.6, 0.0]], nod: [[54, 0], [57.3, 0.05]], roll: [[54, 0]], ear: [[54, 0.45], [55.1, 0.10], [55.8, -0.05]], browL: 0.8, browR: 0.8, squint: [[54, 0.35], [55.2, 0]], smile: 0.05, blinks: [[54.9], [56.6], [58.4]], listen: [[55.2, 'R', 0.5, 0.5]], wag: 0, tailUp: [[54, -0.3], [58, 0.2]], tailCurl: [[54, 0.2], [58, 0.6]], tailYaw: 0, shift: [[54, 0], [57.3, -0.4]] },
  { from: 60, to: 80, path: (t) => [mix(0.29, 0.375, ease(clamp((t - B(62.4)) / 0.5))), 2.48, -0.18], gaits: [{ from: B(62.2), to: B(64.2), cad: 2.4, lift: 0.045, ...WALKING }],
    turn: [[60, -0.25], [62.0, -0.90], [64.6, -0.80], [65.6, -0.65], [66.4, 0.12], [75.6, 0.12], [76.1, -0.70], [76.7, -0.66], [77.2, 0.12]], nod: [[60, 0.04], [66, 0]], roll: [[60, 0], [68.8, 0], [69.3, 0.36], [70.3, 0.35], [70.8, 0], [77, 0], [77.6, -0.15]], happy: [[60, 0], [64.8, 0], [65.6, 1], [66.6, 0], [76.0, 0], [77.0, 1]], song: [[71.2, 0], [71.8, 1], [74.0, 1], [74.7, 0]], jaw: [[71.5, 0], [71.9, 0.52], [73.7, 0.48], [74.3, 0]],
    ear: [[60, 0.05], [62.2, 0.25], [64.8, 0.0], [77, 0.18]], browL: [[60, 0.5], [69.3, 0.2], [71, 0.5], [77, 0.8]], browR: [[60, 0.5], [69.3, 1], [71, 0.5], [77, 0.8]], squint: [[76.8, 0], [77.6, 0.25]], blinks: [[61.0], [65.2], [68.4], [76.4], [79.0]], listen: [[63.0, 'R', 0.3, 0.4], [70.6, 'R', 0.4, 0.6]], wag: [[60, 0.2], [64.8, 0.4], [65.6, 1], [68, 0.4], [76.6, 0.5], [77.2, 1]], wagHz: 3.0, tailUp: [[60, 0.4], [65.6, 0.9]], tailCurl: [[60, 0.8], [65.6, 1.5]], tailYaw: 0, shift: [[60, 0], [63, 0.6], [69.3, -0.5], [72, 0], [77, -0.4]] },
], SONG);

const run = glide(B(98.6), B(110), 0.3, 0.4), squeeze = glide(B(60.2), B(65.0), 0.35, 0.7);
export const nara = player({ paws: PAWS, scale: SCALE, seed: 2, carry: [0.02, -0.06], bounce: 1, wiggle: 0.55, pant: 3.0, smile: 0.16, tongue: 0.16, earYaw: 0, earsBack: 0.35 }, [
  { from: 8, to: 16, path: still(0.02, 0.32, 0), turn: [[8, 0.34], [11.4, 0.34], [13.0, 0.0]], nod: [[8, 0.16], [11.4, 0.14], [13.0, -0.02]], neck: [[8, 0.12], [13, 0]], ear: [[8, 0.12], [12.6, -0.04]], blinks: [[12.2, 1]], shift: [[8, 0.3], [13, -0.2]], smile: 0.12 },
  // half speed: beats 100 to 108 fill beats 16 to 32 of the film
  { from: 100, to: 108, path: (t) => [mix(0.02, 0.10, run(t)[0]), mix(-0.12, 2.35, run(t)[0]), 0.03], speed: (t) => run(t)[1], gaits: [{ from: B(98), to: B(111), cad: CAD, lift: 0.068, land: 0.16, ...TROT }],
    turn: [[100, 0.0], [101.2, 0.0], [102.2, 0.42], [103.4, 0.40], [104.6, -0.36], [105.8, -0.32], [106.9, 0.04]], nod: [[100, -0.02], [103, -0.08], [106.9, -0.02]], roll: [[100, 0], [102.2, -0.10], [104.6, 0.12], [106.9, 0]], happy: [[100, 0.25], [106, 0.45]], ear: [[100, 0.05], [104, 0.12]], browL: 0.4, browR: 0.4, squint: [[100, 0.15], [103, 0.30], [106.4, 0.15]], blinks: [[103.0], [105.4]] },
  // she passes them, stops and looks over her shoulder
  { from: 38, to: 48, path: (t) => { const k = glide(B(36), B(39.8), 0.2, 0.6)(t)[0]; return [mix(0.30, 0.78, k), 2.42, 1.56]; }, speed: (t) => 0.8 * glide(B(36), B(39.8), 0.2, 0.6)(t)[1], gaits: [{ from: B(35), to: B(41), cad: CAD, lift: 0.06, land: 0.15, ...TROT }],
    turn: [[38, -0.12], [40.0, -0.05], [40.8, -1.36], [45.8, -1.30], [46.6, -0.10], [48, -0.1]], nod: [[38, 0], [40.4, 0.06], [40.9, -0.05], [45.8, -0.02], [46.6, -0.14]], roll: [[38, 0], [40.8, 0.16], [43, 0.12], [46.6, 0]], ear: [[38, 0.05], [41.2, -0.02]], happy: [[43.8, 0], [44.4, 0.5], [45.8, 0.3], [46.6, 0]], browL: [[38, 0.3], [44, 0.8]], browR: [[38, 0.3], [44, 0.4]], squint: [[41, 0.20], [44.4, 0.30]], blinks: [], lids: [[42.4, 0], [43.0, 1], [43.35, 1], [44.0, 0]], sway: 0, shift: [[40, 0], [41, 0.5]] },
  { from: 48, to: 54, path: still(0.02, 1.62, 0.62), sit: 1, song: [[47.4, 0], [48.35, 1], [53.3, 1], [53.9, 0]], jaw: [[48.1, 0], [48.6, 1.12], [50.2, 1.0], [50.7, 0.1], [50.75, 0]], snaps: true, turn: [[48, 0]], nod: 0, happy: 0, blinks: [[53.7]] },
  { from: 54, to: 60, path: still(0.02, 1.62, 0.62), sit: 1, song: [[54, 0.2], [54.8, 0], [55.8, 0], [56.4, 1], [60, 1]], jaw: [[56.2, 0], [56.7, 1.0], [59.4, 0.95], [59.8, 0.2]], turn: [[54, -0.5]], blinks: [[55.2]] }, // there she goes again, without a sound: we only hear the two in front
  { from: 60, to: 80, path: (t) => [0.0, mix(1.42, 2.60, squeeze(t)[0]), 0], speed: (t) => 0.75 * squeeze(t)[1], gaits: [{ from: B(59), to: B(65.4), cad: CAD, lift: 0.06, land: 0.15, ...TROT }], sit: [[65.0, 0], [66.1, 1]],
    turn: [[60, 0], [66.2, 0], [66.7, -0.30], [67.2, -0.28], [67.6, 0.30], [68.2, 0.28], [68.6, 0], [80, 0]], nod: [[60, -0.02], [65, 0], [66, -0.05]], roll: [[60, 0], [67.8, 0], [68.3, 0.38], [70.0, 0.36], [70.5, 0], [76.4, 0], [77.0, 0.12]], happy: [[60, 0.5], [64.8, 0.7], [66, 0], [74.8, 0], [75.6, 1], [77.7, 1], [78.1, 0]], song: [[70.3, 0], [71.0, 1], [73.8, 1], [74.5, 0]], jaw: [[70.7, 0], [71.2, 1.12], [73.3, 1.0], [73.8, 0]], snaps: true,
    ear: [[60, 0.10], [66, -0.04], [75.6, 0.12]], browL: [[60, 0.4], [68.3, 1], [71, 0.4]], browR: [[60, 0.4], [68.3, 0.3], [71, 0.4]], squint: [[60, 0.1], [75, 0.1], [76.4, 0.28]], blinks: [[61.8], [66.4], [69.0], [75.2], [79.1, 0.8]], shift: [[66, 0]] },
], HERS);
{ const pose = nara.pose; nara.pose = (t, q = nara.takeAt(t)) => { const s = pose(t, q); if (q.lids) { const v = kf(K(q.lids), t); s.lidL = Math.max(s.lidL, v); s.lidR = Math.max(s.lidR, v); } if (Math.abs(s.headYaw) > 1) s.spineBend = (s.spineBend || 0) + 1.2 * (Math.abs(s.headYaw) - 1) * Math.sign(s.headYaw) * 1.6; return s; }; }
export const DOGS = { prana, koba, nara };

// wind in the long hair, in weights of the hair: a warm gust, never the same twice. w: the dogs' own time
export const wind = (shot, w) => { const n = (k) => Math.sin(w * 2.3 + k) * 0.55 + Math.sin(w * 3.9 + k * 2.3) * 0.30 + Math.sin(w * 6.7 + k * 1.3) * 0.15, k = { glow: 0.95, entrance: 0.80, toss: 0.35 }[shot] ?? 0.10; return [k * (0.85 + 0.45 * n(1)), k * (0.22 + 0.20 * n(4)), k * (-0.30 + 0.35 * n(2))]; };

export const shotAt = (t) => { let i = 0; while (i < SHOTS.length - 1 && t >= CUTS[i + 1] - 1e-6) i++; return i; };
const v3 = (a, b, u) => a.map((x, i) => mix(x, b[i], u)), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// w: the dogs' own time at film time t (it differs in slow motion)
export function camera(t, i, w) {
  const name = SHOTS[i], u = clamp((t - CUTS[i]) / (CUTS[i + 1] - CUTS[i])), so = u * u * (3 - 2 * u); let c;
  if (name === 'together') c = { pos: v3([0.03, 0.51, 4.02], [0.02, 0.50, 4.40], so), at: v3([0.025, 0.425, 2.74], [0.02, 0.40, 2.60], so), fov: 26, blur: 1.0, on: [0.03, 0.44, 2.80] };
  else if (name === 'glow') c = { pos: v3([0.42, 0.20, 2.30], [0.16, 0.26, 1.86], so), at: v3([0.02, 0.37, 0.32], [0.02, 0.37, 0.32], so), fov: 29, blur: 0.9, on: [0.02, 0.41, 0.52] };
  else if (name === 'entrance') { const [x, z] = nara.takeAt(w).path(w), a = mix(-0.55, 0.42, mix(u, so, 0.6)), r = mix(1.55, 1.18, u); c = { pos: [x + Math.sin(a) * r, mix(0.20, 0.36, so), z + 0.12 + Math.cos(a) * r], at: [x, mix(0.33, 0.37, u), z + 0.07], fov: 33, blur: 1, on: [x, 0.42, z + 0.20] }; }
  else if (name === 'stare') c = { pos: v3([0.04, 0.44, 4.18], [0.00, 0.47, 3.86], u), at: v3([0.0, 0.40, 2.62], [0.0, 0.42, 2.66], u), fov: 25, blur: 1, on: [-0.02, 0.44, 2.72] };
  else if (name === 'toss') c = { pos: v3([0.92, 0.40, 4.22], [0.80, 0.42, 3.84], u), at: v3([0.76, 0.36, 2.46], [0.81, 0.39, 2.46], u), fov: 27, blur: 1, on: [0.94, 0.42, 2.56] };
  else if (name === 'arooo') c = { pos: v3([0.06, 0.30, 3.42], [0.05, 0.33, 3.16], u), at: v3([0.05, 0.40, 1.65], [0.06, 0.42, 1.68], u), fov: 28, blur: 0.8, on: [0.12, 0.48, 1.78] };
  else if (name === 'looks') c = { pos: v3([0.0, 0.45, 4.40], [0.0, 0.45, 4.28], u), at: [0.0, 0.40, 2.6], fov: 26, blur: 0.42, on: [-0.05, 0.42, 2.82] };
  else { const k = kf([[B(60), 0], [B(69), 0.55], [B(78), 1]], t); c = { pos: v3([0.10, 0.45, 4.62], [0.02, 0.45, 4.14], k), at: v3([0.0, 0.335, 2.6], [0.0, 0.375, 2.62], k), fov: 26, blur: 0.9, on: [0, 0.42, 2.76] }; }
  const n = (k) => Math.sin(t * 1.7 + k) * 0.5 + Math.sin(t * 2.9 + k * 2.1) * 0.3; c.pos = [c.pos[0] + n(i) * 0.003, c.pos[1] + n(i + 2) * 0.003, c.pos[2]]; c.focus = far(c.pos, c.on); return c;
}
export const fade = (t) => clamp((DURATION - 0.03 - t) / 0.75);
// which dogs are in the picture at that film time, as the page wants to hear it
export const castAt = (t) => { const w = world(CUTS[shotAt(t)] + 0.01); return Object.keys(DOGS).filter((n) => DOGS[n].takeAt(w)).join(); };
