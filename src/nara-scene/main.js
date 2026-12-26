// Draws "Nara Comes Out" on the stage for three dogs (src/trio/main.js: set, lamps, lens, fur). This file only hands it one moment after the other.
import '../trio/main.js';
import { blend } from '../ambient.js';
import * as TL from './timeline.js'; import { WIDTH, HEIGHT, FPS, SHOTS, CUTS, world } from './config.js'; import { SCALE } from '../scene/config.js';
const Q = new URLSearchParams(location.search), scale = +(Q.get('scale') || 1), draft = +(Q.get('draft') || 1), LATER = 0.25 / FPS, PAIR = { like: 'pair' };
const LOOK = {
  together: { ...PAIR, aim: [0.02, 0.36, 2.66], from: [0.8, 2.0, 2.2], wide: 0.50 },
  // light from behind: the lamp of the garage steps up behind her
  glow: { like: 'meet', key: 0.05, aim: [0.02, 0.32, 0.32], from: [-1.6, 1.9, 2.2], wide: 0.5, hemi: 0.05, exp: 1.0, bloom: 0.42, through: 2.0, back: { aim: 'nara', from: [0.16, 0.92, -1.0], power: 30, wide: 0.8 } },
  entrance: { like: 'meet', key: 9, aim: 'nara', from: [-1.5, 1.9, 2.1], wide: 0.5, hemi: 0.44, exp: 1.08, bloom: 0.32, through: 1.5, back: { aim: 'nara', from: [0.12, 0.98, -1.1], power: 26, wide: 0.75 } },
  stare: { ...PAIR, aim: [0, 0.37, 2.55], from: [1.0, 2.0, 2.1], wide: 0.50 },
  toss: { ...PAIR, key: 14, aim: [0.80, 0.36, 2.44], from: [-0.7, 2.0, 2.2], wide: 0.50, through: 0.9 },
  snaps: { ...PAIR, key: 15, aim: [0.05, 0.38, 1.64], from: [1.0, 2.0, 2.1], wide: 0.50, through: 0.8 },
  looks: { ...PAIR, aim: [0, 0.38, 2.4], wide: 0.62 },
  trio: { ...PAIR, key: 16.5, aim: [0, 0.36, 2.5], wide: 0.62, through: 0.7 },
};
const looks = {}, lookOf = (i) => (looks[i] ||= (({ like, ...o }) => ({ ...trio.LOOK[like], ...o }))(LOOK[SHOTS[i]])), have = () => trio.cast.map((c) => c.name);
const swing = {}, lagOf = (n, q, w) => { const c = trio.who(n), k = n + q.n; return (swing[k] ||= c.follow(c.dog, (s) => TL.DOGS[n].pose(q.t0 + s, q), q.t1 - q.t0 + 0.05))(w - q.t0); };
const inShot = (n, i) => { const w = world(CUTS[i] + 0.01), q = TL.DOGS[n].takeAt(w); return q && w < q.t1 ? q : null; };
// one density of fur for each dog and shot, worked out from the moment it is nearest
const near = {}, stride = (n, i, q) => (near[n + i] ??= (() => { let m = 1; for (let k = 0; k <= 40; k++) { const t = Math.min(CUTS[i + 1] - 1e-3, CUTS[i] + (k / 40) * (CUTS[i + 1] - CUTS[i])), c = TL.camera(t, i, world(t)), [x, z, a] = q.path(world(t)), d = Math.hypot(c.pos[0] - x - 0.2 * SCALE * Math.sin(a), c.pos[1] - 0.45 * SCALE, c.pos[2] - z - 0.2 * SCALE * Math.cos(a)); m = Math.max(m, HEIGHT / 2 / Math.tan((c.fov * Math.PI) / 360) / d); } return Math.min(14, Math.max(1, Math.round(2850 / m))); })());
// light from the set, looked at twice a second and blended
const dome = (n, i, t, names) => { const u = (t - CUTS[i]) / 0.5, k = Math.floor(u), at = (j) => { const w = world(Math.min(CUTS[i + 1] - 1e-3, CUTS[i] + j * 0.5)), P = Object.fromEntries(names.map((m) => { const [x, z, yaw] = TL.DOGS[m].takeAt(w).path(w); return [m, { x, z, yaw }]; })); return trio.sets.evening.around(P[n], lookOf(i), [1, 1], P); }; return blend(at(k), at(k + 1), u - k); };
// the light in "glow" comes up slowly: first only the edge of her hair, then her. dim: how much of the light from around reaches her
const up = (t, i) => { const u = SHOTS[i] === 'glow' ? Math.max(0, Math.min(1, (t - CUTS[i]) / (CUTS[i + 1] - CUTS[i]) * 1.15 - 0.1)) : 1; return u * u * (3 - 2 * u); }, lit = (i, t) => { const u = up(t, i), L = lookOf(i); return u < 1 || SHOTS[i] === 'glow' ? { ...L, exp: L.exp * (0.42 + 0.58 * u) } : L; }, dim = (D, i, t) => { if (SHOTS[i] !== 'glow') return D; const k = 0.10 + 0.70 * up(t, i); return D.map((d) => ({ d: d.d, c: d.c.map((v) => v * k) })); };
export function renderAt(t) {
  const i = TL.shotAt(t), w = world(t), w1 = world(Math.min(t + LATER, CUTS[i + 1] - 1e-4)), names = have().filter((n) => inShot(n, i)), c = TL.camera(t, i, w);
  if (!trio.sets.evening) trio.draw({ set: 'evening', w: 64, h: 36, scale: 1, draft: 14, time: 0, dogs: {}, camera: c, look: trio.LOOK.pair, door: [1, 1] }); // puts up the set
  const dogs = {}; for (const n of names) { const q = TL.DOGS[n].takeAt(w); const lag = lagOf(n, q, w); dogs[n] = { state: TL.DOGS[n].pose(w, q), later: TL.DOGS[n].pose(w1, q), lag, gust: n === 'nara' ? TL.wind(SHOTS[i], w) : null, stride: stride(n, i, q), dome: dim(dome(n, i, t, names), i, t) }; }
  trio.draw({ set: 'evening', w: WIDTH, h: HEIGHT, scale, draft, time: w, dogs, camera: c, later: TL.camera(Math.min(t + LATER, CUTS[i + 1] - 1e-4), i, w1), look: lit(i, t), door: [1, 1], fade: TL.fade(t), seed: (Math.round(t * FPS) * 17.13) % 97 });
}
window.renderFrame = (f, q = 0.96) => { renderAt(f / FPS); return trio.renderer.domElement.toDataURL('image/jpeg', q); };
