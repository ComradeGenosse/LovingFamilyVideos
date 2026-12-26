// Nara's facial muscles: Prana's (../../face.js), and for the open mouth her own smile. With the mouth shut nothing differs but the tuck of the jaw: in all her side photographs
// (in_arms_34, couch_sleep_right, sit_mexican_rug) the lower lip and the chin show below the upper lip.
// The open smile is laid over smile_front (lip edges traced there, lens solved): one line from high in the cheek down to the front of a narrow lower jaw, a V with a round end. In place of Prana's
// grin, which lifts the corner within a hand's breadth and creases the cheek behind it, the whole cheek goes along here, so no fold and no hole can form.
import { muscles as hers, CONTROLS } from 'base:face.js';
import * as H from './head.js';
import { clamp, mix, sstep } from '../../sdf.js';
export * from 'base:face.js';
const K = H.CORNER, V = (k, v) => (Math.abs(k) < 1e-4 ? null : v.map((q) => q * k)), low = (y, z, x) => { const [b, c] = H.turnJaw(y, z, -H.JAW_OPEN); return b - H.lipY(c, Math.abs(x)); };
const about = (x, y, z, rx, up, down, front, rear) => { const a = (x - K[0]) / rx, b = y - K[1], c = z - K[2], q = a * a + (b / (b > 0 ? up : down)) ** 2 + (c / (c > 0 ? front : rear)) ** 2; return q > 6 ? 0 : (Math.exp(-q) - 0.0025) * sstep(-0.12, -0.36, y) * sstep(-1.00, -0.62, z); };
const sided = {
  /* the corner of the mouth goes up and out; cheek and lips follow, less and less with the distance */
  wide: (x, y, z, j, n) => (n === 'nose' ? null : V(about(x, y, z, 0.46, 0.46, 0.34, mix(0.25, 0.37, j), 0.42), [0.098, 0.252, 0.020])),
  /* and straight back, as soon as she opens her mouth (profile_right_backlit) */
  draw: (x, y, z, j, n) => (n === 'nose' ? null : V(about(x, y, z, 0.46, 0.34, 0.34, 0.38, 0.44), [0.012, 0, -0.150])),
  /* the sides of the upper lip are drawn taut: up and in, so they no longer hang over the lower lip */
  taut: (x, y, z, j, n) => { if (j > 0.6 || n === 'nose' || z < -0.12 || z > 0.70) return null; const s = y - H.lipY(z, x); return V((1 - j) * Math.exp(-((s / (s > 0 ? 0.21 : 0.10)) ** 2)) * sstep(0.04, 0.24, z) * sstep(0.70, 0.42, z) * sstep(0.08, 0.24, x), [-0.036, 0.030, -0.006]); },
  /* beside the canines her left lips lie closer to the jaw than her right ones (macro_34, macro_front): both lips move in together */
  lean: (x, y, z, j, n) => { if (n === 'nose' || z < -0.16 || z > 0.70) return null; const s = y - H.lipY(z, x); return V(Math.exp(-((s / (s > 0 ? 0.25 : 0.22)) ** 2)) * sstep(-0.14, 0.12, z) * sstep(0.66, 0.38, z) * sstep(0.06, 0.24, x), [-0.060, 0.004, 0]); },
};
for (const k in sided) for (const [s, S] of [['L', 1], ['R', -1]]) CONTROLS[k + s] = (x, y, z, j, n) => { const u = S * x; if (u < -0.12) return null; const v = sided[k](Math.abs(x), y, z, j, n); if (!v) return null; const m = u < 0.10 ? sstep(-0.12, 0.10, u) : 1; return [S * v[0] * m, v[1] * m, v[2] * m]; };
/* gums and teeth of the lower jaw are rigid: they become as narrow as the jaw round them, or they would come through it */
CONTROLS.teethSlim = (x, y, z, j, n) => (n === 'gumLow' || n === 'teethLow' ? [-0.36 * x * sstep(-0.10, 0.26, z), 0, 0] : null); CONTROLS.teethSlim.hard = true;
export function muscles(s) {
  const L = hers({ ...s, lop: s.lop === undefined || s.lop === 0.16 ? 0.04 : s.lop }), jaw = clamp(s.jaw, 0, 1.2), grin = clamp(s.smile, 0, 1.2), open = sstep(0.02, 0.30, jaw); L.slim = L.teethSlim = 0.98 * open; L.rollL *= 0.40; L.rollR *= 0.40; L.lipLow *= 2.0; L.chinIn *= 0.50; L.gumIn *= 0.70;
  L.leanL = 1 - 0.4 * open; L.leanR = 0.15 * (1 - open); const up = open * grin * mix(grin, 1, 0.35); for (const k of ['L', 'R']) { L['smile' + k] *= 1 - 0.80 * open; L['grin' + k] = 0; L['wide' + k] = up; L['draw' + k] = open * mix(0.55, 1, grin); L['taut' + k] = open * mix(0.35, 1, grin); }
  return L;
}
