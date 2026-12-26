// Nara's long hair: where it grows, how long it is, which way it falls, how it waves, gathers and shines. It lies over a shorter undercoat (coat.js) and is laid over her body
// anew in every frame by native/long.c. Lengths in units of the model: 0.1 is 2.5 inches. Places are given relative to parts of the body, so they stay where they belong when
// her shape changes. What decides the look, read off walk_behind, sit_mexican_rug, window_left, couch_sleep_right and smile_front:
//   flanks       long, straight, combed, hardly any separate locks, one soft wide sheen; only the hem breaks into points
//   back         a band a hand wide from the withers to the rump: crimped waves that stand up a little
//   bib, ruff    long soft pointed locks, slightly wavy;  ears: wisps, pale ones over dark red ones;  forearms: long curved feathers;  behind: fluffy trousers
import * as H from './head.js';
import { G, evalGroup } from './body.js';
import { alongNeck } from './coat.js';
import { clamp, mix, sstep } from '../../sdf.js';
export const UNDER = 0.021;                       // the longest undercoat where long hair covers it
/* size of the locks: 0 = 26 mm, 1 = 17, 2 = 10, 3 = 34 (thousandths of a unit, SIZE in long.c); they are about three times as long */
const LINE = 0.058;                               // from crest to crest of the waves on her back: there neighbouring locks wave together
// len: length · lift: how steeply it leaves the skin · fall: how soon it turns down · over: thickness of the coat, per length of hair · flex: how loosely it swings · dens: how many
// clump: how much it gathers into locks · flow: how far its direction wanders (radians) · wl: wave length · wave: height of the wave, share of its length · pale, dark: share of pale and dark strands
// high: how far locks stand above one another · tip: how much paler toward the end · sheen
const FLANK = { lift: 0.24, fall: 0.40, over: 0.140, flex: 0.9, dens: 1.05, clump: 0.24, flow: 0.070, wl: 0.100, wave: 0.008, pale: 0.10, dark: 0.14, high: 0.020, tip: 0.08, sheen: 0.72, size: 3 };
const HEM = { ...FLANK, clump: 0.60, flow: 0.090, wave: 0.020, pale: 0.20, dark: 0.02, high: 0.026, tip: 0.55, sheen: 0.60, size: 0 };
const BACK = { lift: 0.46, fall: 0.28, over: 0.150, flex: 0.8, dens: 1.10, clump: 0.80, flow: 0.360, wl: LINE, wave: 0.120, pale: 0.14, dark: 0.12, high: 0.028, tip: 0.24, sheen: 0.65, size: 1 };
const BIB = { lift: 0.40, fall: 0.55, over: 0.120, flex: 1.0, dens: 0.80, clump: 0.88, flow: 0.320, wl: 0.125, wave: 0.066, pale: 0.03, dark: 0.02, high: 0.046, tip: 0.18, sheen: 0.55, size: 0 };
const RUFF = { lift: 0.56, fall: 0.44, over: 0.210, flex: 1.0, dens: 1.00, clump: 0.74, flow: 0.200, wl: 0.105, wave: 0.032, pale: 0.12, dark: 0.18, high: 0.036, tip: 0.16, sheen: 0.65, size: 0 };
const FEATHER = { lift: 1.10, fall: 0.22, over: 0.240, flex: 1.0, dens: 2.20, clump: 0.90, flow: 0.320, wl: 0.085, wave: 0.075, pale: 0.50, dark: 0.02, high: 0.050, tip: 0.30, sheen: 0.50, size: 1 };
const TROUSERS = { lift: 0.58, fall: 0.44, over: 0.180, flex: 0.9, dens: 1.10, clump: 0.56, flow: 0.120, wl: 0.100, wave: 0.020, pale: 0.16, dark: 0.01, high: 0.032, tip: 0.34, sheen: 0.40, size: 0 };
const TUFT = { lift: 0.70, fall: 0.40, over: 0.300, flex: 0.9, dens: 1.50, clump: 0.40, flow: 0.030, wl: 0.120, wave: 0.006, pale: 0.05, dark: 0.16, high: 0.034, tip: 0.08, sheen: 0.72, size: 3 };
const WISP = { lift: 0.60, fall: 0.22, over: 0.080, flex: 1.2, dens: 0.85, clump: 0.90, flow: 0.300, wl: 0.110, wave: 0.045, pale: 0.24, dark: 0.30, high: 0.032, tip: 0.32, sheen: 0.70, size: 1 };
const CHEEK = { lift: 0.16, fall: 0.30, over: 0.080, flex: 0.8, dens: 0.80, clump: 0.40, flow: 0.110, wl: 0.080, wave: 0.014, pale: 0.10, dark: 0.16, high: 0.008, tip: 0.12, sheen: 0.50, size: 1 };
const blend = (a, b, t) => { if (t <= 0) return a; if (t >= 1) return b; const o = {}; for (const k in a) o[k] = k === 'size' ? (t > 0.5 ? b : a).size : mix(a[k], b[k], t); return o; };
export function longHair(c) { // c: what coat() knows about this place. Returns the LD numbers of long.c, or nothing where no long hair grows
  const { x, y, z, n, hx, hy, hz, ax, sg, n1, n2, w, comb: lie } = c, S = (...k) => k.reduce((s, i) => s + (w[i] || 0), 0), X = Math.abs(x);
  const o = { len: 0, lift: 0, fall: 0, over: 0, flex: 0, dens: 0, clump: 0, flow: 0, wl: 0, wave: 0, pale: 0, dark: 0, high: 0, tip: 0, sheen: 0 }, comb = [0, 0, 0]; let q0 = 0, size = 0, best = 0;
  const grow = (q, len, dir, p) => { if (q < 0.004 || len < 0.012) return; q0 += q; o.len += q * len; const l = Math.hypot(...dir) || 1; for (let i = 0; i < 3; i++) comb[i] += (q * dir[i]) / l; for (const k in p) if (k !== 'size') o[k] += q * p[k]; if (q > best) { best = q; size = p.size || 0; } };
  const up = n[1], behind = -n[2]; let feather = 0;
  /* trunk */
  const tail = sstep(0.052, 0.016, evalGroup(G.tail, x, y, z)); // the red tuft over the root of the tail
  { const q = S('torso') * (1 - tail), band = sstep(0.092, 0.050, X + 0.014 * n1) * sstep(0.10, 0.60, up), front = sstep(0.12, 0.20, z) * sstep(0.0, 0.5, n[2] + 0.15), low = sstep(0.20, -0.45, up), belly = sstep(-0.55, -0.90, up), rear = sstep(0.30, 0.75, behind) * sstep(-0.28, -0.34, z);
    const out = mix(0.18, 0.95, sstep(0.015, 0.090, X)), top = sstep(0.15, 0.85, up), dir = [sg * mix(0.12, out, top), mix(-1, -0.25, top), mix(-0.36, -1, top)], down = [x * 1.6, -1, 0.02];
    let p = blend(FLANK, HEM, low), len = mix(mix(0.166, 0.110, top), 0.172, low); len = mix(len, 0.085, belly); p = blend(p, BACK, band); len = mix(len, 0.094, band);
    p = blend(p, BIB, front); len = mix(len, mix(0.100, 0.172, sstep(0.17, 0.30, y)), front); p = blend(p, TROUSERS, rear); len = mix(len, 0.135, rear);
    len = mix(len, Math.min(len, Math.max(0.036, 1.05 * (y - 0.155))), sstep(-0.080, 0.030, z) * sstep(0.215, 0.180, z) * sstep(0.045, 0.070, X)); // over the front leg it ends at the elbow, so the feathers of the forearm hang free
    grow(q, len, [0, 1, 2].map((i) => mix(mix(dir[i], down[i], front), [x * 1.2, -1, -0.10][i], rear)), p); }
  /* over the root of the tail one thick red tuft swings to her right and falls, like a comma */
  grow(Math.max(S('tail'), tail * S('torso', 'hpL', 'hpR')), 0.118, [-1, mix(0.30, 0.05, sstep(0.01, -0.03, x)), -0.42], TUFT);
  /* neck: the ruff; at the throat and the chest it is the bib */
  { const q = S('neck'), nape = sstep(0.10, 0.75, up * 0.70 - n[2] * 0.72), throat = sstep(0.05, 0.65, n[2]) * sstep(0.45, -0.1, up), jaw = sstep(-0.85, -0.15, hz) * sstep(-1.80, -1.22, hy), t0 = alongNeck(y, z); // under the jaw it is short, or she would have a beard
    const over = sstep(0.050, 0.085, x) * sstep(0.215, 0.170, z) * sstep(0.60, 0.35, t0), long = mix(mix(mix(0.142, 0.116, nape), 0.172, throat), 0.036, jaw);
    grow(q, mix(long, Math.min(long, Math.max(0.050, 1.1 * (y - 0.330))), over), [x * mix(2.8, mix(1.6, 0.4, jaw), throat), mix(-0.95, -1, throat), mix(-0.42, mix(0.02, -0.55, jaw), throat)], blend(blend(blend(RUFF, { ...RUFF, wave: 0.060, flow: 0.26, tip: 0.32, size: 1 }, nape), BIB, throat), { ...BIB, lift: 0.22, high: 0.008, over: 0.10, clump: 0.6 }, jaw)); }
  /* legs: smooth over the shoulder, feathers behind the forearm, trousers */
  { const arm = S('shL', 'shR'), fore = S('elL', 'elR'), back = sstep(0.05, 0.70, behind), elbow = sstep(0.285, 0.185, y), sideways = sstep(-0.45, 0.35, behind) * sstep(-0.50, 0.10, n[0] * sg + 0.6 * back);
    grow(arm, mix(mix(0.096, 0.115, back), 0.036, elbow), [0.10 * sg, -1, -0.24], { ...FLANK, clump: 0.42, flow: 0.080, dens: 1.0, high: mix(0.022, 0.010, elbow), size: 0 });
    grow(fore * sstep(0.03, 0.30, sideways), mix(0.080, 0.135, sstep(0.070, 0.13, y)) * mix(0.75, 1, back), [0.80 * sg, -0.55, -0.90], FEATHER); feather = fore * sideways;
    const hip = S('hpL', 'hpR'), rear = sstep(0.10, 0.75, behind), knee = S('knL', 'knR'), hock = S('hkL', 'hkR'); grow(hip, mix(0.172, 0.140, rear), [0.10 * sg * (1 - rear), -1, mix(-0.40, -0.18, rear)], blend(blend(FLANK, HEM, sstep(0.22, 0.14, y)), TROUSERS, rear));
    grow(knee, mix(0.046, 0.100, rear), [0, -1, -0.30], { ...TROUSERS, size: 1 }); grow(hock, 0.036 * rear, [0, -1, -0.40], { ...FEATHER, over: 0.10, flex: 0.6, dens: 1, clump: 0.7, high: 0.006, size: 2 }); }
  /* cheeks: the short hair of the face grows longer toward the back and runs into the ruff, without an edge */
  if (w.head) { const back = sstep(-0.56, -1.10, hz + 0.05 * n1) * sstep(0.30, -0.10, hy), low = sstep(-0.90, -1.10, hy) * sstep(-0.30, -0.80, hz), k = Math.max(back, low), t = sstep(0.15, 0.80, k); grow(S('head') * sstep(0.02, 0.22, k), mix(0.022, 0.122, k), [mix(lie[0], 0.36 * sg, t), mix(lie[1], -1, t), mix(lie[2], -0.42, t)], blend(CHEEK, { ...RUFF, size: 1 }, sstep(0.40, 1.0, k))); }
  /* ears, seen as in smile_front and profile_right_backlit: from the front edge and the foot of the ear dark red wisps with single blond ones hang past the cheek and the jaw;
     blond hair sweeps out of the lower half of the cup over the outer edge; behind, long pale locks hang from the outer foot; a small tuft stands at the inner foot */
  let red = 0; if (w.earL || w.earR) {
    const [s, v, h, rim] = H.earCoords(ax, hy, hz), q = S('earL', 'earR'), edge = sstep(-0.075, -0.010, rim), outer = sstep(0.02, 0.12, s), inner = sstep(-0.004, 0.012, h), low = sstep(0.62, 0.26, v + 0.06 * n1), foot = sstep(0.22, 0.02, v);
    const hang = foot * sstep(-0.16, -0.02, s) * Math.max(inner, edge), side = edge * outer * low, cup = inner * sstep(0.36, 0.16, v + 0.05 * n2) * sstep(0.03, 0.12, v) * sstep(0.14, -0.02, s), rear = foot * (1 - inner) * sstep(-0.10, 0.08, s), tuft = sstep(-0.09, -0.16, s) * sstep(0.26, 0.10, v) * edge;
    red = clamp(hang + 0.8 * rear + 0.35 * side); grow(q * sstep(0.08, 0.50, hang), 0.178, [sg * 0.95, -1, 0.16], WISP);
    grow(q * sstep(0.05, 0.45, side) * 0.9, mix(0.100, 0.056, sstep(0.15, 0.60, v)), [sg, -0.42, -0.06], { ...WISP, fall: 0.20, pale: 0.42, dark: 0.20 }); grow(q * sstep(0.1, 0.6, cup) * 0.7, 0.078, [sg, -0.30, -0.10], { ...WISP, lift: 0.34, fall: 0.18, dens: 0.6, pale: 0.75, dark: 0.0 });
    grow(q * sstep(0.05, 0.45, rear), 0.140, [sg * 0.55, -1, -0.40], { ...WISP, lift: 0.46, clump: 0.88, pale: 0.14 + 0.40 * sstep(0.03, 0.14, s), dark: 0.30, dens: 0.75 }); grow(q * sstep(0.3, 0.8, tuft) * 0.3, 0.028, [-0.15 * sg, 1, 0.45], { ...WISP, fall: 0.06, lift: 0.9, pale: 0.25, size: 2 });
  }
  if (q0 < 0.05 || o.len < 0.016) return null; for (const k in o) if (k !== 'len') o[k] /= q0; { const l = Math.hypot(...comb) || 1; for (let i = 0; i < 3; i++) comb[i] /= l; }
  const phase = clamp((0.075 - o.wl) / 0.017) * (0.85 * -z + 0.50 * X + 0.9 * (0.47 - y)) / LINE; /* where the wave stands: on the back neighbours wave together */
  const e = clamp(S('earL', 'earR') * 1.6), T = red > 0 ? c.T.map((t, i) => mix(t, [0.350, 0.128, 0.058][i], red * e)) : c.T, W = feather > 0 ? c.Wc.map((v, i) => v * mix(1, [1, 0.90, 0.72][i], feather)) : c.Wc; /* the hair that hangs from the ears is deep red, the pale strands lie on it */ return [...comb, o.len, o.lift, o.fall, o.over, o.flex, c.region, o.dens, o.clump, size, o.wave, o.wl, c.W * (1 - e), ...T, ...W, o.pale, o.dark, o.high, phase, o.flow, o.tip, o.sheen];
}
