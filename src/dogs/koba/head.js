// Koba's head: Prana's measured head, carried over into his proportions by one smooth stretch of space.
// Everything that is modelled on the head (skull, lids, lips, teeth, nose, ears, whiskers, muscles) is written in Prana's
// coordinates and passes through hp() and toEU(), so it all moves together. The numbers were found by laying the outline
// over nine photographs (measure/koba/solve_shape.py); the same formula stands in measure/koba/warp.py.
import * as P from '../../head.js';
import { sstep } from '../../sdf.js';
import W from '../../../measure/koba/warp.json';
export * from '../../head.js';

const g = (x, c, r) => { const a = (x - c) / r; return a * a > 9 ? 0 : Math.exp(-a * a); };
const { O, U, V } = P.EAR, SLIM = 0.20, LONG = 0.03, MID = 0.035; // his ears are slimmer and a touch longer
const soft = (x, y, z) => { // x: distance from the middle; returns how far a point moves
  const m = sstep(0.08, 0.62, z), up = sstep(-0.05, 0.35, y), sx = W.mw * m + W.cheek * g(y, -0.28, 0.55) * g(z, -0.30, 0.50) + W.jaw * g(y, -0.70, 0.30) * g(z, -0.10, 0.36) + W.skull * up * g(z, -0.55, 0.50);
  const dy = W.my * m + W.mh * (y + 0.66) * m * sstep(0.80, 0.50, z) + W.crown * sstep(0.10, 0.60, y) * g(z, -0.60, 0.60) + W.bridge * g(z, 0.33, 0.22) * sstep(-0.60, -0.30, y) + W.chin * sstep(-0.70, -1.0, y) * g(z, 0.10, 0.45);
  return [x * sx, dy, W.mz * m + W.brow * sstep(0.05, 0.35, y) * g(z, -0.02, 0.28) + W.stop * g(y, 0, 0.18) * g(z, 0.12, 0.14) * g(x, 0, 0.22)];
};
const EC = P.EYE.c, AT = soft(...EC);
const shift = (ax, y, z) => {
  const d = soft(ax, y, z), k = sstep(0.52, 0.27, Math.hypot(ax - EC[0], y - EC[1], z - EC[2])); // the eyeball stays round: everything close to it moves in one piece
  if (k > 0) { d[0] += k * (AT[0] * sstep(0, 0.16, ax) - d[0]); d[1] += k * (AT[1] - d[1]); d[2] += k * (AT[2] - d[2]); }
  const a = ax - O[0], b = y - O[1], c = z - O[2], v = a * V[0] + b * V[1] + c * V[2], q = sstep(0.02, 0.50, v) * sstep(0.15, 0.40, ax); if (q > 0) { const u = a * U[0] + b * U[1] + c * U[2], du = -(u - MID) * SLIM * q, dv = v * LONG * q; for (let i = 0; i < 3; i++) d[i] += du * U[i] + dv * V[i]; }
  return d;
};
export const his = ([x, y, z]) => { const d = shift(Math.abs(x), y, z); return [x + (x < 0 ? -d[0] : d[0]), y + d[1], z + d[2]]; }; // Prana's place -> his
export const hers = (x, y, z) => { const s = x < 0 ? -1 : 1, ax = x * s; let a = ax, b = y, c = z; for (let i = 0; i < 9; i++) { const d = shift(a, b, c); a = Math.max(0, ax - d[0]); b = y - d[1]; c = z - d[2]; } return [s * a, b, c]; }; // and back
export const EU = P.EU, HO = P.HO;
export const hp = (a) => { const q = his(a); return [HO[0] + q[0] * EU, HO[1] + q[1] * EU, HO[2] + q[2] * EU]; };
export const toEU = (x, y, z) => hers((x - HO[0]) / EU, (y - HO[1]) / EU, (z - HO[2]) / EU);
