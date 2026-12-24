// Koba's head: the form in form.js, carried over into his proportions by one smooth stretch of space.
// Everything that is modelled on the head (skull, lids, lips, teeth, nose, ears, whiskers, muscles) is written in the coordinates of that form
// and passes through hp() and toEU(), so it all moves together. The numbers were found by laying the outline over eleven photographs
// (measure/koba/solve_shape.py); the same formula, with the same names, stands in measure/koba/warp.py. Change both or neither.
import * as P from './form.js';
import { sstep } from '../../sdf.js';
import W from '../../../measure/koba/warp.json';
export * from './form.js';

const g = (x, c, r) => { const a = (x - c) / r; return a * a > 12 ? 0 : Math.exp(-a * a); };
const s5 = (a, b, x) => { let t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * t * (t * (6 * t - 15) + 10); }; // a still softer step
const sp = (t, w) => (t <= -w ? 0 : t >= w ? t : ((t + w) * (t + w)) / (4 * w)); // max(0, t) with a round corner
const { O, U, V } = P.EAR, SLIM = 0.20, LONG = 0.03, MID = 0.035; // his ears are slimmer and a touch longer
const soft = (x, y, z) => { // x: distance from the middle; returns how far a point moves
  const m = sstep(0.08, 0.62, z); let top = sp(y + 0.42, 0.30); top -= sp(top - 1.08, 0.14); let low = sp(-0.72 - y, 0.10); low -= sp(low - 0.55, 0.15);
  const sx = W.mw * m + W.cheek * g(y, -0.34, 0.50) * g(z, -0.14, 0.40) + W.jowl * g(y, -0.42, 0.36) * g(z, -0.70, 0.32) + W.jaw * g(y, -0.70, 0.30) * g(z, -0.10, 0.36) + W.skull * sstep(-0.30, 0.35, y) * g(z, -0.55, 0.50);
  const dy = W.my * m + W.mh * (y + 0.66) * m * sstep(0.80, 0.50, z) + W.crown * top * sstep(0.45, -0.50, z) + W.fore * sstep(0.10, 0.45, y) * g(z, -0.34, 0.24) + W.dome * sstep(0.10, 0.45, y) * g(z, -0.66, 0.26) + W.bridge * g(z, 0.33, 0.22) * sstep(-0.60, -0.30, y) + W.chin * sstep(-0.86, -0.98, y) * g(z, 0.55, 0.30)
    + W.cy * g(y, -0.74, 0.24) * sstep(0.35, -0.05, z) * sstep(-1.10, -0.45, z) + W.under * low * sstep(0.55, -0.05, z) * sstep(-1.45, -0.85, z);
  const dz = W.mz * m + W.brow * sstep(0.05, 0.35, y) * g(z, -0.02, 0.28) + W.stop * g(y, 0, 0.18) * g(z, 0.12, 0.14) * g(x, 0, 0.22) - W.cz * g(y, -0.76, 0.24) * sstep(0.62, 0.02, z) * sstep(-1.30, -0.45, z) + W.occ * sstep(-0.45, -1.15, z) + W.glab * g(x, 0, 0.24) * g(y, -0.02, 0.22) * g(z, 0.06, 0.20);
  return [x * sx, dy, dz];
};
const EC = P.EYE.c, AT = soft(...EC), ROOT = soft(...O);
const shift = (ax, y, z) => {
  const d = soft(ax, y, z), far = Math.hypot(ax - EC[0], y - EC[1], z - EC[2]), k = s5(0.60, 0.17, far); // the eyeball stays round: everything close to it moves in one piece
  if (k > 0) { d[0] += k * (AT[0] * sstep(0, 0.16, ax) - d[0]); d[1] += k * (AT[1] - d[1]); d[2] += k * (AT[2] - d[2]); }
  const e = W.eye * s5(0.62, 0.22, far); if (e) { d[0] += e * (ax - EC[0]); d[1] += e * (y - EC[1]); d[2] += e * (z - EC[2]); } // his eyes are smaller for his head: eyeball, lids and all
  const a = ax - O[0], b = y - O[1], c = z - O[2], v = a * V[0] + b * V[1] + c * V[2], side = sstep(0.15, 0.40, ax);
  if (v > -0.05 && side > 0) { // the ear moves in one piece with its root, and is drawn together across, the more the further up
    const r = sstep(-0.05, 0.30, v) * side; for (let i = 0; i < 3; i++) d[i] += r * (ROOT[i] - d[i]);
    const q = sstep(0.02, 0.50, v) * side, u = a * U[0] + b * U[1] + c * U[2], du = -(u - MID) * SLIM * q, dv = v * LONG * q; for (let i = 0; i < 3; i++) d[i] += du * U[i] + dv * V[i];
  }
  return d;
};
export const his = ([x, y, z]) => { const d = shift(Math.abs(x), y, z); return [x + (x < 0 ? -d[0] : d[0]), y + d[1], z + d[2]]; }; // place on the form -> place on his head
export const hers = (x, y, z) => { // and back
  const s = x < 0 ? -1 : 1, ax = x * s; let a = ax, b = y, c = z;
  for (let i = 0; i < 40; i++) { const d = shift(a, b, c), na = Math.max(0, ax - d[0]), nb = y - d[1], nc = z - d[2], e = Math.abs(na - a) + Math.abs(nb - b) + Math.abs(nc - c); a = na; b = nb; c = nc; if (e < 1e-6) break; }
  return [s * a, b, c];
};
export const EU = P.EU, HO = P.HO, EYE_SIZE = 1 + W.eye; // the eyeball is made smaller to match in eyes.js
export const hp = (a) => { const q = his(a); return [HO[0] + q[0] * EU, HO[1] + q[1] * EU, HO[2] + q[2] * EU]; };
export const toEU = (x, y, z) => hers((x - HO[0]) / EU, (y - HO[1]) / EU, (z - HO[2]) / EU);
