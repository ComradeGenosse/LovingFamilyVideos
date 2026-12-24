// Koba's facial muscles: Prana's (../../face.js), except round the shut mouth.
// Hers tuck the lower jaw a centimetre up behind the upper lips and hold a quiet, lopsided smile. On him that hid the jaw that had been
// measured on the photographs: his lips simply lie on each other, the chin stays below them in full depth, and the corners rest where they were sculpted.
import * as H from './head.js';
import { CONTROLS as HERS, muscles as hers } from 'base:face.js';
import { lowered } from './body.js';
import { clamp, mix, sstep } from '../../sdf.js';

const V = (k, v) => (k <= 1e-5 ? null : v.map((q) => q * k));
const lowS = (y, z, x) => { const [b, c] = H.turnJaw(y, z, -H.JAW_OPEN); return b - H.lipY(c, Math.abs(x)); }; // height above the edge of the lower lip, mouth shut
export const CONTROLS = { ...HERS };
for (const k of ['ribs', 'bib']) CONTROLS[k] = (x, y, z, ...q) => HERS[k](x, (lowered(H.HO[1] + y * H.EU) - H.HO[1]) / H.EU, z, ...q); // breathing: the same places on a taller dog
// the lower jaw is a slender U when he pants; shut, its lips spread until they lie flush under the upper ones
CONTROLS.lipShut = (x, y, z, j, n) => {
  if (z < -0.40 || n === 'nose' || /^(teeth|gum)/.test(n)) return null; const a = Math.abs(x);
  if (j < 0.05) { const up = y - H.lipY(z, a), beside = sstep(0.0, 0.14, a) * sstep(0.36, 0.24, a); if (up > 0.24) return null; // the upper lips hang down on both sides of the chin and close over the lower one; in the middle, under the nose, they part (front photographs)
    const k = Math.exp(-((up / 0.070) ** 2)) * sstep(-0.05, 0.12, z) * sstep(0.78, 0.66, z), tip = Math.exp(-((up / 0.055) ** 2)) * sstep(0.66, 0.77, z); // tip: in front the edge of the lip rounds back toward the mouth (profile)
    return V(1, [-0.016 * Math.sign(x) * beside * sstep(0.25, 0.50, z) * k, (-0.012 * sstep(0.10, 0.20, a) - 0.020 * beside * sstep(0.28, 0.50, z)) * k , -0.014 * tip]); }
  const lo = lowS(y, z, x), below = j * sstep(-0.05, -0.12, lo) * (0.021 * sstep(0.24, 0.40, z) * sstep(0.72, 0.56, z) - 0.034 * Math.exp(-(((z + 0.06) / 0.12) ** 2)) - 0.014 * Math.exp(-(((z - 0.15) / 0.10) ** 2))), on = j * sstep(-0.02, 0.10, z), /* below: the underside of his jaw runs straight from the chin to the throat (measured on the selfie and looking up) */ wide = H.his([a, y, z])[0] / Math.max(1e-3, a), edge = Math.exp(-((lo / 0.075) ** 2)), front = sstep(0.34, 0.54, z), mid = sstep(0.110, 0.040, a) * sstep(0.46, 0.60, z), lip = sstep(-0.17, -0.05, lo); // mid: under the nose the lower lip comes forward and meets the upper one edge to edge; to the sides it goes in behind it // wide: how much narrower he is here than the form
  const q = V(on, [mix(0.12, mix(0.78, 0.10, front), sstep(-0.012, -0.070, lo)) * Math.exp(-((Math.min(0, lo + 0.07) / 0.13) ** 2)) * x * H.slim(z) * wide, (0.050 * (1 - 0.10 * mid) + 0.024 * sstep(0.03, 0.10, a) * sstep(0.21, 0.14, a)) * edge * front, 0.014 * edge * front]) || [0, 0, 0]; return [q[0], q[1] + below, q[2] + j * (0.050 * sstep(0.22, 0.12, a) * sstep(0.42, 0.62, z) * lip - 0.016 * sstep(0.46, 0.74, z) * (1 - lip))];
};
// open, his jaw also slides back a little on its joint
CONTROLS.jawBack = (x, y, z, j, n) => (j < 0.05 || n === 'nose' ? null : V(j * sstep(-0.15, 0.40, z), [0, 0, -0.075])); CONTROLS.jawBack.hard = true;
export function muscles(s) {
  const L = hers({ ...s, lop: 0 }), grin = clamp(s.smile, 0, 1.2), open = sstep(0.02, 0.35, clamp(s.jaw, 0, 1.2)); L.smileL = L.smileR = 0.72 * grin + 0.08 * open + 0.75 * grin * open; /* open and happy, the corners go far back (smiling photograph) */ L.lipUpL = L.lipUpR = 0.28 * grin * open + 0.10 * open; L.chinIn *= 0; L.gumIn *= 0.4; L.jawBack = open; return L;
}
