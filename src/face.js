// Prana's facial muscles. Each control moves the skin around it by a small offset (in eye units); expressions are
// mixes of several controls, so the whole face takes part. x > 0 is her left. p = resting place on the head.
import * as H from './head.js';
import { clamp, mix, sstep } from './sdf.js';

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
  lipLow: (x, y, z, j, n) => (j < 0.4 ? null : V(j * Math.exp(-(((lowS(y, z, x) + 0.01) / 0.075) ** 2)) * sstep(0.02, 0.22, z) * sstep(0.30, 0.10, Math.abs(x) - 0.10), [0, -0.034, 0.012])),
  muzzle: (x, y, z, j) => { const k = (1 - j) * sstep(0.02, 0.45, z) * sstep(-1.05, -0.72, y); return V(k, [0, 0.030, -0.004]); },
  throat: (x, y, z, j) => V(g(x, y, z, 0, -1.060, -0.300, 0.34, 0.16, 0.42), [0, -0.050, 0.010]),
  scrunch: (x, y, z, j, n) => { if (!notNose(n) || z < 0.05 || z > 0.6 || y < -0.62) return null; const k = g(x, y, z, 0, -0.33, 0.30, 0.22, 0.20, 0.24); return V(k, [0, 0.010 * Math.cos(z * 46), 0.006 * Math.cos(z * 46)]); },
};
both.ribs = (x, y, z) => { const X = x * H.EU, Y = H.HO[1] + y * H.EU, Zz = H.HO[2] + z * H.EU; if (Zz > 0.24 || Zz < -0.36 || Y > 0.52 || Y < 0.12) return null; const k = Math.exp(-(((Zz + 0.045) / 0.135) ** 2)) * sstep(0.50, 0.40, Y) * sstep(0.14, 0.22, Y); return V(k, [(X / 0.13) * 0.055, -0.030 * sstep(0.34, 0.20, Y) + 0.012 * sstep(0.34, 0.46, Y), 0]); };
both.bib = (x, y, z) => { const Y = H.HO[1] + y * H.EU, Zz = H.HO[2] + z * H.EU; return V(Math.exp(-(((Zz - 0.20) / 0.10) ** 2) - ((Y - 0.34) / 0.11) ** 2), [0, 0.016, 0.034]); };
const lowS = (y, z, x) => { const [b, c] = H.turnJaw(y, z, -H.JAW_OPEN); return b - H.lipY(c, Math.abs(x)); };
export const CONTROLS = {};
for (const k in sided) for (const [s, S] of [['L', 1], ['R', -1]]) CONTROLS[k + s] = (x, y, z, j, n) => { const u = S * x; if (u < -0.12) return null; const v = sided[k](Math.abs(x), y, z, j, n), w = sstep(-0.12, 0.10, u) ; if (!v) return null; const m = u < 0.10 ? w : 1; return [S * v[0] * m, v[1] * m, v[2] * m]; };
for (const k in both) CONTROLS[k] = both[k];

/* ------------------------------------------------------- expressions -- */
// Turns a few acting values (0 … 1) into all the muscles that take part.
export function muscles(s) {
  const jaw = clamp(s.jaw, 0, 1.2), grin = clamp(s.smile, 0, 1.2), L = {}, open = sstep(0.02, 0.35, jaw);
  // at rest: her own quiet, lopsided smile, a touch stronger on her right as in the cushion photograph
  L.smileL = 0.36 + 0.62 * grin + 0.08 * open; L.smileR = 0.52 + 0.52 * grin + 0.08 * open;
  L.lipUpL = 0.04 + 0.30 * grin * open + 0.10 * open; L.lipUpR = 0.10 + 0.28 * grin * open + 0.10 * open; L.lipLow = 0.55 * open + 0.25 * grin * open;
  const ck = 0.55 * grin + 0.55 * s.squint; L.cheekL = 0.10 + ck + 0.20 * s.lidL; L.cheekR = 0.12 + ck + 0.20 * s.lidR; L.underL = 0.35 * grin + 0.7 * s.squint + 0.35 * s.lidL; L.underR = 0.35 * grin + 0.7 * s.squint + 0.35 * s.lidR;
  L.browInL = s.browL - 0.22 * s.lidL - 0.25 * s.frown; L.browInR = s.browR - 0.22 * s.lidR - 0.25 * s.frown; L.browOutL = 0.10 + 0.65 * s.browL - 0.15 * s.lidL; L.browOutR = 0.10 + 0.65 * s.browR - 0.15 * s.lidR;
  L.padL = L.padR = 0.35 * s.puff + 0.12 * grin; L.puffL = L.puffR = s.puff; L.nostrilL = L.nostrilR = s.sniff + 0.25 * open; L.muzzle = 0.25 * open + 0.5 * s.sniff; L.throat = 0.55 * open + 0.35 * s.pant; L.ribs = s.breath; L.bib = 0.7 * s.breath; L.scrunch = 0.5 * s.sniff + 0.15 * grin * open;
  return L;
}
