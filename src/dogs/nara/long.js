// Nara's long hair: where it grows, how long it is, which way it falls, how it waves and in which colour. It lies over a shorter undercoat (coat.js) and is laid over her
// body anew in every frame by native/fur.c ("long hair"). Lengths in units of the model: 0.1 is 2.5 inches. Places are given relative to parts of the body, so they stay
// where they belong when her shape changes.
import * as H from './head.js';
import { clamp, mix, sstep } from '../../sdf.js';
export const UNDER = 0.021;                       // the longest undercoat where long hair covers it
const WAVES = 1;                                  // how strongly it waves, everywhere
/* size of the locks: 0 = 26 mm, 1 = 17, 2 = 10, 3 = 36 (thousandths of a unit, SIZE in fur.c) */
export function longHair(c) { // c: what coat() knows about this place. Returns the 24 numbers of LD in fur.c, or nothing where no long hair grows
  const { x, y, z, n, hx, hy, hz, ax, sg, n1, n2, w } = c, S = (...k) => k.reduce((s, i) => s + (w[i] || 0), 0);
  const o = { len: 0, lift: 0, fall: 0, over: 0, flex: 0, dens: 0, clump: 0, wave: 0, wl: 0, pale: 0, dark: 0, high: 0 }, comb = [0, 0, 0]; let q0 = 0, size = 0, best = 0;
  const grow = (q, len, dir, p) => { if (q < 0.004 || len < 0.012) return; q0 += q; o.len += q * len; const l = Math.hypot(...dir) || 1; for (let i = 0; i < 3; i++) comb[i] += (q * dir[i]) / l; for (const k in p) if (k !== 'size') o[k] += q * p[k]; if (q > best) { best = q; size = p.size || 0; } };
  const up = n[1], behind = -n[2], side = Math.abs(n[0]);
  /* back and flanks: parted along the spine, falling down the sides like a skirt */
  { const q = S('torso'), top = sstep(0.35, 0.92, up), front = sstep(0.10, 0.19, z) * sstep(-0.25, 0.35, n[2] + 0.25), under = sstep(-0.45, -0.85, up), rump = sstep(-0.24, -0.36, z);
    const part = clamp(x / 0.030, -1, 1), dir = [mix(0.10 * x, 0.62 * part, top), mix(-1, -0.42, top), mix(mix(-0.34, -0.95, top), -0.05, front)];
    const len = mix(mix(mix(0.168, 0.150, top), 0.125, under), 0.165, front) * mix(1, 1.05, rump * (1 - top)) * mix(1, 0.82, sstep(0.30, 0.20, y) * (1 - front));
    grow(q, len, dir, { lift: mix(mix(0.30, 0.20, top), 0.40, front), fall: mix(mix(0.42, 0.34, top), 0.55, front), over: mix(0.17, 0.13, top), flex: 0.9, dens: mix(0.80, 1.0, top), clump: mix(0.80, 0.70, top), wave: WAVES * mix(mix(0.050, 0.110, top), 0.060, front), wl: mix(mix(0.095, 0.052, top), 0.085, front), pale: mix(0.20, 0.10, top) + 0.18 * sstep(0.30, 0.18, y), dark: mix(0.10, 0.26, top), high: mix(0.020, 0.016, top), size: front > 0.5 ? 3 : 0 }); }
  grow(S('tail'), 0.110, [x * 2, -0.45, -1], { lift: 0.35, fall: 0.40, over: 0.16, flex: 1, dens: 1.1, clump: 0.75, wave: 0.07 * WAVES, wl: 0.07, pale: 0.25, dark: 0.12, high: 0.022 });
  /* neck: the ruff; at the throat and chest it is the bib */
  { const q = S('neck') + 0.0, nape = sstep(0.10, 0.75, up * 0.70 - n[2] * 0.72), throat = sstep(0.15, 0.75, n[2]) * sstep(0.35, -0.2, up), chin = sstep(-0.35, 0.05, hz) * sstep(-1.9, -1.2, hy);
    grow(q, mix(mix(0.128, 0.105, nape), 0.160, throat) * (1 - 0.40 * chin), [x * mix(3.0, 1.2, throat), mix(-0.95, -1, throat), mix(-0.34, 0.02, throat)], { lift: mix(0.42, 0.24, nape), fall: 0.50, over: 0.18, flex: 1, dens: 0.95, clump: 0.80, wave: 0.060 * WAVES, wl: 0.080, pale: 0.16, dark: 0.10, high: 0.024, size: throat > 0.5 ? 3 : 0 }); }
  /* legs: long on the shoulder, feathers behind the forearm, trousers */
  { const arm = S('shL', 'shR'), fore = S('elL', 'elR'), back = sstep(0.05, 0.70, behind); grow(arm, mix(0.100, 0.140, back), [0, -1, -0.34], { lift: 0.26, fall: 0.45, over: 0.15, flex: 0.8, dens: 0.8, clump: 0.80, wave: 0.045 * WAVES, wl: 0.09, pale: 0.16, dark: 0.10, high: 0.016 });
    grow(fore, 0.150 * back, [0, -0.8, -0.9], { lift: 0.60, fall: 0.30, over: 0.08, flex: 1, dens: 1.2, clump: 0.84, wave: 0.055 * WAVES, wl: 0.085, pale: 0.35, dark: 0.02, high: 0.014, size: 1 });
    const hip = S('hpL', 'hpR'), rear = sstep(0.10, 0.75, behind), knee = S('knL', 'knR'), hock = S('hkL', 'hkR'); grow(hip, mix(0.135, 0.155, rear), [0, -1, mix(-0.42, -0.20, rear)], { lift: mix(0.28, 0.40, rear), fall: 0.48, over: 0.16, flex: 0.9, dens: 0.9, clump: 0.82, wave: 0.050 * WAVES, wl: 0.095, pale: mix(0.22, 0.45, rear), dark: 0.08, high: 0.020 });
    grow(knee, mix(0.050, 0.100, rear), [0, -1, -0.30], { lift: 0.36, fall: 0.45, over: 0.12, flex: 0.8, dens: 0.9, clump: 0.80, wave: 0.040 * WAVES, wl: 0.08, pale: 0.40, dark: 0.04, high: 0.012, size: 1 }); grow(hock, 0.034 * rear, [0, -1, -0.40], { lift: 0.40, fall: 0.40, over: 0.10, flex: 0.6, dens: 1, clump: 0.7, wave: 0.03, wl: 0.06, pale: 0.3, dark: 0, high: 0.006, size: 2 }); }
  /* cheeks: from the back of the jaw the hair runs into the ruff */
  if (w.head) { const back = sstep(-0.52, -0.92, hz + 0.04 * n1) * sstep(0.30, -0.10, hy), low = sstep(-0.84, -1.02, hy) * sstep(0.10, -0.35, hz), k = Math.max(back, low); grow(S('head') * sstep(0.02, 0.30, k), mix(0.030, 0.125, k), [0.36 * sg, -1, -0.42], { lift: 0.30, fall: 0.46, over: 0.16, flex: 1, dens: 0.95, clump: 0.80, wave: 0.055 * WAVES, wl: 0.075, pale: 0.28, dark: 0.10, high: 0.018, size: 1 }); }
  /* ears: wisps from the lower outer edge, from the foot of the ear and from the front edge fall past the cheek like sideburns */
  if (w.earL || w.earR) {
    const [s, v, h, rim] = H.earCoords(ax, hy, hz), edge = sstep(-0.075, -0.012, rim), outer = sstep(0.0, 0.10, s), fr = sstep(-0.04, -0.14, s), low = sstep(0.62, 0.30, v + 0.05 * n1), foot = sstep(0.26, 0.04, v), q = S('earL', 'earR'), inner = sstep(-0.002, 0.010, h);
    const rear = sstep(-0.10, 0.06, s), crown = sstep(0.60, 0.74, ax + 0.35 * Math.max(0, 0.45 - hy)), k = crown * clamp(Math.max(edge * outer * low, 0.95 * foot * rear, 0.30 * edge * fr * sstep(0.30, 0.10, v), 0.5 * inner * sstep(0.34, 0.12, v) * sstep(-0.16, 0.0, s)));
    grow(q * sstep(0.05, 0.35, k), mix(0.060, 0.205, k) * mix(0.75, 1, Math.max(foot * rear, sstep(0.60, 0.25, v))), [sg * 0.60, -1, 0.08], { lift: mix(0.55, 0.42, foot), fall: 0.30, over: 0.14, flex: 1.2, dens: 1.5, clump: 0.86, wave: 0.060 * WAVES, wl: 0.085, pale: mix(0.35, 0.60, inner), dark: 0.12, high: 0.020, size: 1 });
  }
  if (q0 < 0.05 || o.len < 0.016) return null; for (const k in o) if (k !== 'len') o[k] /= q0; { const l = Math.hypot(...comb) || 1; for (let i = 0; i < 3; i++) comb[i] /= l; }
  const T = c.T, W = c.Wc; return [...comb, o.len, o.lift, o.fall, o.over, o.flex, c.region, o.dens, o.clump, size, o.wave, o.wl, c.W, ...T, ...W, o.pale, o.dark, o.high];
}
