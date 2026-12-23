// Prana's facial muscles. Each control moves the skin around it by a small offset (in eye units); expressions are
// mixes of several controls, so the whole face takes part. x > 0 is her left. p = resting place on the head.
import * as H from './head.js';
import { clamp, mix, sstep } from './sdf.js';
import { modelled } from './body.js';

const g = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, q = a * a + b * b + c * c; return q > 6 ? 0 : Math.exp(-q) - 0.0025; };
const K = H.CORNER, V = (k, v) => (k <= 0 ? null : v.map((q) => q * k)), sum = (...L) => { let o = null; for (const v of L) if (v) o = o ? [o[0] + v[0], o[1] + v[1], o[2] + v[2]] : v.slice(); return o; };
const notNose = (n) => n !== 'nose';

const sided = {
  // corner of the mouth pulled back and up along the cheek; the lips follow, the cheek bunches up behind
  smile: (x, y, z, j, n) => {
    if (z < -0.95 || y > 0.05 || !notNose(n)) return null; const f = clamp((z - K[2]) / 0.62), lip = g(x, y, z, K[0], K[1], K[2], 0.30, 0.19, 0.27), along = Math.exp(-(((y - H.lipY(z, x)) / 0.13) ** 2)) * sstep(0.55, -0.02, z) * sstep(-0.30, -0.06, z) * sstep(0.08, 0.26, x);
    const w = Math.max(lip, 0.80 * along * (1 - f)), back = sstep(-0.95, -0.50, z);
    return sum(V(w * back, [0.080, 0.095, -0.165]), V(g(x, y, z, 0.565, -0.560, -0.300, 0.16, 0.15, 0.13) * back, [0.046, 0.026, -0.012]), folds(x, y, z));
  },
  // an open-mouthed grin lifts the corners high into the cheeks, almost level with the top of her nose (measured on the photograph)
  grin: (x, y, z, j, n) => {
    if (z < -0.95 || y > 0.10 || !notNose(n)) return null; const f = clamp((z - K[2]) / 0.62), up = y > K[1], lip = g(x, y, z, K[0] + 0.03, K[1] + 0.02, K[2] - 0.02, 0.30, up ? 0.37 : 0.23, 0.28), along = Math.exp(-(((y - H.lipY(z, x)) / (up ? 0.20 : 0.15)) ** 2)) * sstep(0.46, -0.02, z) * sstep(-0.30, -0.06, z) * sstep(0.08, 0.26, x);
    return V(Math.max(lip, 0.72 * along * (1 - f)) * sstep(-0.95, -0.50, z), [0.056, 0.165, 0.035]);
  },
  // along the sides of the mouth the lips stay close together, so it opens in front and not like a flap
  zip: (x, y, z, j, n) => {
    const d = z - K[2]; if (d < -0.03 || d > 0.52 || x < 0.05 || !notNose(n)) return null; const f = sstep(-0.02, 0.24, d) * sstep(0.52, 0.32, d) * sstep(0.05, 0.16, x), lo = lowS(y, z, x), up = y - H.lipY(z, x), a = j * Math.exp(-((lo / (lo > 0 ? 0.10 : 0.17)) ** 2)), b = (1 - j) * Math.exp(-((up / (up > 0 ? 0.13 : 0.10)) ** 2));
    return sum(V(f * a, [0.044 * sstep(0.40, 0.20, d), 0.072, 0.004]), V(f * b, [0.004, -0.006, 0])); // like a web between the jaws: only in front of the canines does the lower lip hang free (smiling photograph)
  },
  // the lower lip rolls outward and shows its dark, moist edge as a band from the chin up to the corner
  roll: (x, y, z, j, n) => {
    const d = z - K[2]; if (d < -0.10 || z > 0.80 || !notNose(n)) return null; const lo = lowS(y, z, x); if (lo > 0.10 || lo < -0.26) return null;
    const skin = sstep(-0.060, -0.010, H.headForm(x, y, z)), k = sstep(-0.09, 0.05, d) * sstep(0.02, 0.45, j) * skin, front = sstep(0.26, 0.46, z); return V(k * Math.exp(-((lo / (lo > 0 ? 0.05 : mix(0.105, 0.150, front))) ** 2)), [0.016 * sstep(0.02, 0.20, x), mix(-0.050, -0.050, front) - 0.012 * front * Math.exp(-((x / 0.075) ** 2)), mix(0, -0.004, front)]);
  },
  lipUp: (x, y, z, j, n) => { if (z < -0.2 || j > 0.5 || !notNose(n)) return null; const s = y - H.lipY(z, x); return V(Math.exp(-(((s - 0.02) / 0.13) ** 2)) * sstep(-0.10, 0.14, z) * sstep(0.74, 0.52, z) * sstep(0.02, 0.14, x), [0.012, 0.055, -0.006]); },
  cheek: (x, y, z) => V(g(x, y, z, 0.470, -0.285, -0.090, 0.24, 0.17, 0.24), [0.016, 0.050, 0.012]),
  browIn: (x, y, z) => V(g(x, y, z, 0.225, 0.190, 0.010, 0.135, 0.115, 0.16), [-0.010, 0.050, 0.004]),
  browOut: (x, y, z) => V(g(x, y, z, 0.440, 0.200, -0.110, 0.17, 0.12, 0.18), [0.004, 0.040, 0.000]),
  under: (x, y, z) => V(g(x, y, z, 0.345, -0.185, 0.000, 0.17, 0.070, 0.16), [0.002, 0.030, 0.010]), // skin under the eye pushed up
  pad: (x, y, z, j, n) => (j > 0.5 || !notNose(n) ? null : V(g(x, y, z, 0.240, -0.700, 0.480, 0.13, 0.13, 0.19), [0.026, 0.004, 0.016])),
  puff: (x, y, z) => V(g(x, y, z, 0.480, -0.700, -0.060, 0.20, 0.17, 0.22), [0.040, 0.004, 0.004]),
  nostril: (x, y, z, j, n) => (n === 'nose' || z > 0.6 ? V(g(x, y, z, 0.130, -0.628, 0.800, 0.060, 0.060, 0.10), [0.012, 0.004, 0.000]) : null),
};
function folds(x, y, z) { // the little creases that appear behind the corner when she grins
  const a = x - K[0], b = y - K[1] - 0.02, c = z - K[2], back = -c * 0.86 + b * 0.30, side = c * 0.30 + b * 0.92, r = Math.hypot(back, side * 0.62), dir = sstep(0.0, 0.10, back) * sstep(0.30, 0.16, Math.abs(side)); if (dir <= 0 || Math.abs(a) > 0.34) return null;
  const q = (m, s) => Math.exp(-(((r - m) / s) ** 2)), tilt = 0.6 + 0.4 * sstep(-0.12, 0.12, side), h = dir * (-0.0135 * tilt * q(0.098 - 0.05 * side, 0.021) + 0.0085 * q(0.140, 0.028) - 0.0060 * (1.3 - tilt) * q(0.196 + 0.10 * side, 0.024)); return Math.abs(h) < 1e-4 ? null : [h * 0.80, h * -0.05, h * 0.55];
}
const both = {
  lipLow: (x, y, z, j, n) => { if (j < 0.4) return null; const lo = lowS(y, z, x) + 0.01; return V(j * Math.exp(-((lo / (lo > 0 ? 0.085 : 0.26)) ** 2)) * sstep(0.12, 0.38, z) * sstep(0.32, 0.08, Math.abs(x) - 0.06), [0, -0.062, 0.004]); }, // the front of the lower lip drops together with the chin and shows gum and small teeth
  slim: (x, y, z, j, n) => (j < 0.05 || y > -0.55 || !notNose(n) ? null : V(j * sstep(-0.10, 0.26, z) * sstep(-1.30, -1.05, y), [-0.36 * x, 0, 0])), // the lower jaw is narrow in front
  chinIn: (x, y, z, j, n) => { if (j < 0.05 || z < -0.45 || !notNose(n)) return null; const lo = lowS(y, z, x); return V(j * sstep(-0.012, -0.080, lo) * sstep(-0.45, 0.05, z), [-0.10 * x, mix(0.046, -0.004, sstep(0.28, 0.58, z)), mix(-0.018, 0.058, sstep(0.30, 0.60, z))]); }, // with the mouth shut the lower jaw tucks up behind the upper lips; only in front a finger's width of the chin shows under them
  lipShut: (x, y, z, j, n) => { if (z < 0.10 || !notNose(n)) return null; const a = Math.abs(x), S = x < 0 ? -1 : 1, beside = sstep(0.09, 0.20, a) * sstep(0.10, 0.28, z); // and the lower lip follows the arch of the upper one, so the closed mouth is one soft line, also from below; at the sides the lips lean on each other
    if (j < 0.05) return sum(V(Math.exp(-(((y - H.lipY(z, a)) / 0.075) ** 2)) * beside, [-0.034 * S, -0.006, 0]), V(Math.exp(-(((y - H.lipY(z, a)) / 0.090) ** 2)) * sstep(0.44, 0.62, z) * Math.exp(-(((a - 0.205) / 0.080) ** 2)), [0, 0.008, 0]), V(Math.exp(-(((y - H.lipY(z, a)) / 0.100) ** 2)) * Math.exp(-(((a - 0.262) / 0.075) ** 2)) * sstep(0.22, 0.36, z) * sstep(0.60, 0.46, z), [-0.030 * S, 0.014, 0])); /* seen from the front the upper lips end almost level; beside the chin they hang down over the lower lip and close the mouth */ const lo = lowS(y, z, x), k = j * Math.exp(-((lo / 0.075) ** 2)); return [(0.010 * S * beside + 0.022 * S * sstep(0.13, 0.20, a) * sstep(0.42, 0.50, z) * sstep(0.68, 0.56, z) + 0.22 * x * H.slim(z)) * j * Math.exp(-((lo / (lo > 0 ? 0.20 : 0.115)) ** 2)), k * sstep(0.18, 0.46, z) * (0.056 + 0.018 * Math.exp(-((x / 0.15) ** 2)) + 0.040 * Math.exp(-(((a - 0.235) / 0.075) ** 2)) * sstep(0.64, 0.52, z)), 0]; },
  muzzle: (x, y, z, j) => { const k = (1 - j) * sstep(0.02, 0.45, z) * sstep(-1.05, -0.72, y); return V(k, [0, 0.030, -0.004]); },
  throat: (x, y, z, j) => V(g(x, y, z, 0, -1.060, -0.300, 0.34, 0.16, 0.42), [0, -0.050, 0.010]),
  scrunch: (x, y, z, j, n) => { if (!notNose(n) || z < 0.05 || z > 0.6 || y < -0.62) return null; const k = g(x, y, z, 0, -0.33, 0.30, 0.22, 0.20, 0.24); return V(k, [0, 0.010 * Math.cos(z * 46), 0.006 * Math.cos(z * 46)]); },
};
both.lipRound = (x, y, z, j, n) => { if (j > 0.5 || z < 0.50 || y > -0.68 || !notNose(n) || /^(teeth|gum)/.test(n)) return null; const s = y - H.lipY(z, Math.abs(x)); return V(Math.exp(-((Math.max(0, s + 0.01) / 0.085) ** 2)) * sstep(0.52, 0.76, z) * sstep(0.30, 0.16, Math.abs(x)), [0, 0.006, -0.044]); }; // in front the edge of the upper lip curves back toward the teeth (true profile)
both.ribs = (x, y, z) => { const X = x * H.EU, Y = H.HO[1] + y * H.EU, Zz = modelled(H.HO[2] + z * H.EU); if (Zz > 0.24 || Zz < -0.36 || Y > 0.52 || Y < 0.12) return null; const k = Math.exp(-(((Zz + 0.045) / 0.135) ** 2)) * sstep(0.50, 0.40, Y) * sstep(0.14, 0.22, Y); return V(k, [(X / 0.13) * 0.055, -0.030 * sstep(0.34, 0.20, Y) + 0.012 * sstep(0.34, 0.46, Y), 0]); };
both.bib = (x, y, z) => { const Y = H.HO[1] + y * H.EU, Zz = H.HO[2] + z * H.EU; return V(Math.exp(-(((Zz - 0.20) / 0.10) ** 2) - ((Y - 0.34) / 0.11) ** 2), [0, 0.016, 0.034]); };
// with the mouth nearly shut the lower jaw tucks up; the gum in front goes along, so it stays inside the chin
both.gumIn = (x, y, z, j, n) => (n === 'gumLow' || n === 'teethLow' ? [-0.12 * x, 0.030, -0.030] : null); both.gumIn.hard = true;
const lowS = (y, z, x) => { const [b, c] = H.turnJaw(y, z, -H.JAW_OPEN); return b - H.lipY(c, Math.abs(x)); };
export const CONTROLS = {};
for (const k in sided) for (const [s, S] of [['L', 1], ['R', -1]]) CONTROLS[k + s] = (x, y, z, j, n) => { const u = S * x; if (u < -0.12) return null; const v = sided[k](Math.abs(x), y, z, j, n), w = sstep(-0.12, 0.10, u) ; if (!v) return null; const m = u < 0.10 ? w : 1; return [S * v[0] * m, v[1] * m, v[2] * m]; };
for (const k in both) CONTROLS[k] = both[k];

/* ------------------------------------------------------- expressions -- */
// Turns a few acting values (0 … 1) into all the muscles that take part.
export function muscles(s) {
  const jaw = clamp(s.jaw, 0, 1.2), grin = clamp(s.smile, 0, 1.2), L = {}, open = sstep(0.02, 0.35, jaw);
  // at rest: her own quiet, lopsided smile, a touch stronger on her right as in the cushion photograph
  const lop = s.lop === undefined ? 0.16 : s.lop, gL = grin * (1 - 0.9 * lop), gR = grin * (1 + 0.5 * lop); // her right side always smiles a little more
  L.smileL = 0.36 + 0.62 * gL + 0.08 * open; L.smileR = 0.52 + 0.52 * gR + 0.08 * open;
  L.lipUpL = 0.04 + 0.30 * grin * open + 0.10 * open; L.lipUpR = 0.10 + 0.28 * grin * open + 0.10 * open; L.lipLow = 0.12 * open + 0.16 * grin * open; L.grinL = 0.94 * gL * open; L.grinR = 0.94 * gR * open; L.zipL = L.zipR = clamp(jaw / 0.27, 0, 1.9); L.slim = 0.42 * open; L.chinIn = L.lipShut = 1 - sstep(0.0, 0.16, jaw); L.gumIn = 1 - sstep(0.03, 0.17, jaw); L.rollL = (0.24 + 0.62 * gL) * open; L.rollR = (0.30 + 0.66 * gR) * open;
  const ck = 0.55 * grin + 0.55 * s.squint; L.cheekL = 0.10 + ck + 0.20 * s.lidL; L.cheekR = 0.12 + ck + 0.20 * s.lidR; L.underL = 0.35 * grin + 0.7 * s.squint + 0.35 * s.lidL; L.underR = 0.35 * grin + 0.7 * s.squint + 0.35 * s.lidR;
  L.lipRound = 1; L.browInL = s.browL - 0.22 * s.lidL - 0.25 * s.frown; L.browInR = s.browR - 0.22 * s.lidR - 0.25 * s.frown; L.browOutL = 0.10 + 0.65 * s.browL - 0.15 * s.lidL; L.browOutR = 0.10 + 0.65 * s.browR - 0.15 * s.lidR;
  L.padL = L.padR = 0.35 * s.puff + 0.12 * grin; L.puffL = L.puffR = s.puff; L.nostrilL = L.nostrilR = s.sniff + 0.25 * open; L.muzzle = 0.25 * open + 0.5 * s.sniff; L.throat = 0.55 * open + 0.35 * s.pant; L.ribs = s.breath; L.bib = 0.7 * s.breath; L.scrunch = 0.5 * s.sniff + 0.15 * grin * open;
  return L;
}
