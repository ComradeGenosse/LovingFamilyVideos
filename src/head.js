// Prana's head, sculpted from measurements.
//
// Twelve photographs were camera-matched (see measure/), which gives true 3D proportions.
// Unit here is the "eye unit": 1 = distance between her two outer eye corners. Origin is
// midway between them, +x = her left, +y = up, +z = toward the nose.
import { smin, smax, ellipsoid, cone, clamp, mix, sstep } from './sdf.js';

export const EU = 0.146;                 // metres per eye unit
export const HO = [0, 0.600, 0.408];     // where the origin sits on the standing dog
export const hp = (a) => [HO[0] + a[0] * EU, HO[1] + a[1] * EU, HO[2] + a[2] * EU];
export const toEU = (x, y, z) => [(x - HO[0]) / EU, (y - HO[1]) / EU, (z - HO[2]) / EU];

/* ------------------------------------------------ small curve helpers -- */
export function pchip(X, Y) { // monotone cubic through points: no overshoot
  const n = X.length, h = [], d = [], m = new Array(n); for (let i = 0; i < n - 1; i++) { h[i] = X[i + 1] - X[i]; d[i] = (Y[i + 1] - Y[i]) / h[i]; }
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
  return (x) => { if (x <= X[0]) return Y[0]; if (x >= X[n - 1]) return Y[n - 1]; let i = 0; while (x > X[i + 1]) i++; const t = (x - X[i]) / h[i], a = 1 - t; return Y[i] * a * a * (1 + 2 * t) + Y[i + 1] * t * t * (3 - 2 * t) + h[i] * (m[i] * t * a * a - m[i + 1] * t * t * a); };
}
function smoothLoop(pts, per, closed) { // centripetal Catmull-Rom polyline
  const out = [], n = pts.length, g = (i) => pts[closed ? (i + n) % n : clamp(i, 0, n - 1)], end = closed ? n : n - 1;
  for (let i = 0; i < end; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2), k = (a, b) => Math.max(1e-5, Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1]))), t1 = k(p0, p1), t2 = t1 + k(p1, p2), t3 = t2 + k(p2, p3);
    for (let j = 0; j < per; j++) { const t = t1 + ((t2 - t1) * j) / per, L = (a, b, ta, tb) => [0, 1].map((c) => (a[c] * (tb - t) + b[c] * (t - ta)) / (tb - ta || 1e-6)); const A1 = L(p0, p1, 0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3), B1 = L(A1, A2, 0, t2), B2 = L(A2, A3, t1, t3); out.push(L(B1, B2, t1, t2)); }
  }
  if (!closed) out.push(g(n - 1)); return out;
}
// signed distance to a closed 2D outline, tabulated (negative inside)
function outlineField(pts, x0, x1, y0, y1, n) {
  const P = smoothLoop(pts, 14, true), T = new Float32Array((n + 1) * (n + 1)), dx = (x1 - x0) / n, dy = (y1 - y0) / n;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = x0 + i * dx, y = y0 + j * dy; let d = 9, s = 1; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const ex = P[b][0] - P[a][0], ey = P[b][1] - P[a][1], wx = x - P[a][0], wy = y - P[a][1], h = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey + 1e-12)); d = Math.min(d, Math.hypot(wx - ex * h, wy - ey * h)); if (P[a][1] > y !== P[b][1] > y && x < (ex * wy) / ey + P[a][0]) s = -s; } T[i + j * (n + 1)] = s * d; }
  return (x, y) => { const u = clamp((x - x0) / dx, 0, n - 0.001), v = clamp((y - y0) / dy, 0, n - 0.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = i + j * (n + 1), q = Math.hypot(x - (x0 + u * dx), y - (y0 + v * dy)); return mix(mix(T[o], T[o + 1], a), mix(T[o + n + 1], T[o + n + 2], a), b) + q; };
}

/* ------------------------------------------------------- the main form -- */
// Cross-sections from nose to nape: [z, height of the centre line, outline from crown to chin as (half width, height)].
// Heights of the crown/bridge come from the sleeping profile; widths from the front photos.
const SECTIONS = [
  [0.700, -0.655, [[0, -0.440], [0.09, -0.455], [0.168, -0.530], [0.212, -0.630], [0.214, -0.740], [0.172, -0.840], [0.098, -0.905], [0, -0.925]]],
  [0.600, -0.650, [[0, -0.362], [0.10, -0.378], [0.200, -0.465], [0.262, -0.590], [0.280, -0.710], [0.246, -0.840], [0.158, -0.945], [0, -0.985]]],
  [0.450, -0.635, [[0, -0.288], [0.11, -0.302], [0.218, -0.395], [0.292, -0.530], [0.326, -0.670], [0.308, -0.802], [0.240, -0.935], [0.125, -1.010], [0, -1.028]]],
  [0.300, -0.600, [[0, -0.208], [0.115, -0.225], [0.228, -0.325], [0.312, -0.475], [0.348, -0.630], [0.340, -0.780], [0.280, -0.932], [0.155, -1.022], [0, -1.042]]],
  [0.215, -0.560, [[0, -0.150], [0.115, -0.165], [0.228, -0.265], [0.328, -0.430], [0.366, -0.600], [0.360, -0.765], [0.300, -0.928], [0.175, -1.018], [0, -1.042]]],
  [0.140, -0.500, [[0, -0.035], [0.112, -0.050], [0.212, -0.140], [0.312, -0.330], [0.380, -0.530], [0.384, -0.720], [0.325, -0.910], [0.190, -1.018], [0, -1.045]]],
  [0.080, -0.430, [[0, 0.130], [0.122, 0.118], [0.222, 0.030], [0.305, -0.130], [0.376, -0.330], [0.410, -0.540], [0.402, -0.725], [0.342, -0.895], [0.200, -1.003], [0, -1.025]]],
  [-0.010, -0.350, [[0, 0.300], [0.142, 0.296], [0.275, 0.232], [0.370, 0.115], [0.425, -0.050], [0.456, -0.250], [0.466, -0.450], [0.440, -0.670], [0.372, -0.870], [0.225, -1.010], [0, -1.035]]],
  [-0.140, -0.280, [[0, 0.448], [0.165, 0.450], [0.338, 0.396], [0.475, 0.268], [0.550, 0.090], [0.580, -0.110], [0.590, -0.310], [0.572, -0.510], [0.512, -0.720], [0.420, -0.895], [0.255, -1.025], [0, -1.055]]],
  [-0.320, -0.240, [[0, 0.568], [0.175, 0.573], [0.392, 0.528], [0.570, 0.405], [0.676, 0.215], [0.724, -0.005], [0.738, -0.225], [0.708, -0.450], [0.632, -0.675], [0.500, -0.885], [0.292, -1.035], [0, -1.080]]],
  [-0.520, -0.210, [[0, 0.660], [0.185, 0.666], [0.412, 0.624], [0.610, 0.505], [0.750, 0.305], [0.808, 0.080], [0.806, -0.155], [0.756, -0.390], [0.664, -0.625], [0.528, -0.855], [0.330, -1.040], [0, -1.110]]],
  [-0.750, -0.200, [[0, 0.715], [0.185, 0.718], [0.425, 0.672], [0.645, 0.545], [0.800, 0.335], [0.850, 0.100], [0.830, -0.140], [0.762, -0.380], [0.664, -0.625], [0.540, -0.875], [0.355, -1.075], [0, -1.180]]],
  [-1.000, -0.260, [[0, 0.665], [0.185, 0.662], [0.425, 0.602], [0.645, 0.462], [0.780, 0.250], [0.816, 0.020], [0.792, -0.225], [0.728, -0.475], [0.645, -0.725], [0.540, -0.970], [0.360, -1.155], [0, -1.270]]],
  [-1.250, -0.380, [[0, 0.430], [0.190, 0.420], [0.420, 0.330], [0.600, 0.170], [0.695, -0.050], [0.710, -0.310], [0.690, -0.570], [0.635, -0.820], [0.530, -1.050], [0.345, -1.220], [0, -1.320]]],
  [-1.480, -0.480, [[0, -0.050], [0.180, -0.080], [0.330, -0.200], [0.430, -0.400], [0.450, -0.600], [0.400, -0.820], [0.260, -1.000], [0, -1.080]]],
];
export let loftPoint, loftAngle; // unrolled head: angle around the centre line (0 = crown, + = her left) and distance forward
const LOFT = (() => {
  const NT = 80, S = SECTIONS.slice().reverse(), Z0 = -1.60, Z1 = 0.80, NZ = 280, DZ = (Z1 - Z0) / NZ, zs = S.map((s) => s[0]);
  const radii = ([, c, pts]) => { const m = [[-pts[1][0], pts[1][1]], ...pts, [-pts[pts.length - 2][0], pts[pts.length - 2][1]]], P = smoothLoop(m, 40, false).filter((p) => p[0] >= -0.03), A = P.map((p) => Math.PI / 2 - Math.atan2(p[1] - c, Math.max(p[0], 0))), Q = P.map((p) => Math.hypot(p[0], p[1] - c)); const o = []; let k = 0; for (let i = 0; i <= NT; i++) { const a = (i / NT) * Math.PI; while (k < A.length - 2 && A[k + 1] < a) k++; const t = clamp((a - A[k]) / (A[k + 1] - A[k] || 1e-6)); o.push(mix(Q[k], Q[k + 1], t)); } return o; };
  const rad = S.map(radii), cz = pchip(zs, S.map((s) => s[1])), W = NT + 1; let R = new Float32Array((NZ + 1) * W), Cn = new Float32Array(NZ + 1);
  for (let i = 0; i <= NT; i++) { const f = pchip(zs, rad.map((r) => r[i])); for (let j = 0; j <= NZ; j++) R[j * W + i] = f(Z0 + j * DZ); }
  for (let j = 0; j <= NZ; j++) Cn[j] = cz(Z0 + j * DZ);
  // soften the joins between sections
  const blurZ = (A, w, sg) => { const o = new Float32Array(A.length), n = Math.ceil(sg * 3); for (let j = 0; j <= NZ; j++) for (let i = 0; i < w; i++) { let s = 0, t = 0; for (let k = -n; k <= n; k++) { const q = Math.exp((-k * k) / (2 * sg * sg)), jj = clamp(j + k, 0, NZ); s += q * A[jj * w + i]; t += q; } o[j * w + i] = s / t; } return o; };
  const blurT = (A, sg) => { const o = new Float32Array(A.length), n = Math.ceil(sg * 3); for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NT; i++) { let s = 0, t = 0; for (let k = -n; k <= n; k++) { const q = Math.exp((-k * k) / (2 * sg * sg)); let ii = i + k; ii = ii < 0 ? -ii : ii > NT ? 2 * NT - ii : ii; s += q * A[j * W + ii]; t += q; } o[j * W + i] = s / t; } return o; };
  R = blurT(blurZ(R, W, 3.2), 1.6); Cn = blurZ(Cn, 1, 3.2);
  const K = new Float32Array(R.length), dT = Math.PI / NT;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NT; i++) { const a = Math.max(0, j - 1), b = Math.min(NZ, j + 1), r = R[j * W + i], rt = (R[j * W + Math.min(NT, i + 1)] - R[j * W + Math.max(0, i - 1)]) / (dT * (Math.min(NT, i + 1) - Math.max(0, i - 1))), rz = (R[b * W + i] - R[a * W + i]) / ((b - a) * DZ), c1 = (Cn[b] - Cn[a]) / ((b - a) * DZ), th = i * dT, gz = -c1 * Math.cos(th) - rz + (rt * c1 * Math.sin(th)) / r * -1; K[j * W + i] = 1 / Math.sqrt(1 + (rt / r) ** 2 + gz * gz); }
  loftPoint = (th, z) => { const t = clamp((z - Z0) / DZ, 0, NZ - 0.001), j = t | 0, f = t - j, h = clamp(Math.abs(th) / dT, 0, NT - 0.001), i = h | 0, g = h - i, o = j * W + i, r = mix(mix(R[o], R[o + 1], g), mix(R[o + W], R[o + W + 1], g), f); return [r * Math.sin(th), mix(Cn[j], Cn[j + 1], f) + r * Math.cos(th), z]; };
  loftAngle = (x, y, z) => { const t = clamp((z - Z0) / DZ, 0, NZ - 0.001), j = t | 0; return Math.atan2(x, y - mix(Cn[j], Cn[j + 1], t - j)); };
  return (ax, y, z) => { const t = clamp((z - Z0) / DZ, 0, NZ - 0.001), j = t | 0, f = t - j, c = mix(Cn[j], Cn[j + 1], f), dy = y - c, rho = Math.hypot(ax, dy), h = clamp((Math.PI / 2 - Math.atan2(dy, ax)) / dT, 0, NT - 0.001), i = h | 0, g = h - i, o = j * W + i, q = (A) => mix(mix(A[o], A[o + 1], g), mix(A[o + W], A[o + W + 1], g), f); return (rho - q(R)) * q(K); };
})();

/* thickness of the coat, so skin + fur together land on the measured outline */
export const coatDepth = (ax, y, z) => { const muz = sstep(0.05, 0.38, z), top = sstep(0.05, 0.45, y), back = sstep(-0.55, -1.0, z), low = sstep(-0.55, -0.95, y) * sstep(0.15, -0.25, z); const eye = Math.exp(-(((ax - 0.40) / 0.20) ** 2 + ((y + 0.01) / 0.17) ** 2 + ((z + 0.02) / 0.22) ** 2)); return mix(mix(mix(mix(0.052, 0.030, top), 0.012, muz), 0.115, Math.max(back * (1 - 0.6 * top), low * 0.7)), 0.016, eye); };

const g3 = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, q = a * a + b * b + c * c; return q > 7 ? 0 : Math.exp(-q); };
// soft anatomy laid over the main form: positive = fuller, negative = hollow
const relief = (ax, y, z) =>
  0.026 * g3(ax, y, z, 0.300, 0.205, 0.00, 0.16, 0.085, 0.14)      // brow ridge
  - 0.012 * g3(ax, y, z, 0.0, 0.32, 0.0, 0.115, 0.26, 0.25)        // soft furrow up the middle of the forehead
  - 0.026 * g3(ax, y, z, 0.200, -0.02, 0.13, 0.070, 0.12, 0.10)    // hollow beside the bridge, in front of the eye
  - 0.020 * g3(ax, y, z, 0.355, -0.250, 0.04, 0.15, 0.045, 0.12)   // soft fold under the eye
  + 0.020 * g3(ax, y, z, 0.490, -0.255, -0.10, 0.18, 0.10, 0.16)   // cheekbone
  + 0.026 * g3(ax, y, z, 0.690, -0.380, -0.44, 0.20, 0.20, 0.22)   // cheek muscle
  + 0.034 * g3(ax, y, z, 0.225, -0.695, 0.49, 0.13, 0.115, 0.17)   // whisker pads
  - 0.014 * g3(ax, y, z, 0.425, -0.470, 0.02, 0.070, 0.17, 0.12)   // fold where the muzzle meets the cheek
  + 0.014 * g3(ax, y, z, 0.320, -0.730, 0.24, 0.12, 0.10, 0.18);   // upper lip

/* ---------------------------------------------------------------- mouth -- */
// The sculpt is modelled with the jaw slightly dropped, so the lips are separate surfaces;
// the rest pose turns the jaw back up by JAW_OPEN and the lips meet.
export const CORNER = [0.396, -0.722, -0.085], TMJ = [0, -0.300, -0.740], JAW_OPEN = 0.060;
// height of the closed lips along the muzzle: low at the front, lifting into a small natural smile
const lipLine = pchip([-0.22, -0.085, 0.00, 0.10, 0.22, 0.36, 0.50, 0.62, 0.76], [-0.676, -0.712, -0.752, -0.794, -0.832, -0.858, -0.864, -0.860, -0.854]);
export const lipY = (z, ax = 0) => lipLine(z) + 0.011 * Math.exp(-((ax / 0.04) ** 2)) * sstep(0.52, 0.64, z);
export const turnJaw = (y, z, a) => { const dy = y - TMJ[1], dz = z - TMJ[2], c = Math.cos(a), s = Math.sin(a); return [TMJ[1] + dy * c - dz * s, TMJ[2] + dy * s + dz * c]; };
// how much a point of the sculpt follows the jaw: split cleanly at the lips, one stretching skin behind the corner
export function jawWeight(ax, y, z) {
  if (y > -0.40 || z < -0.75) return 0; const q = Math.max(0, CORNER[2] - z), mid = lipY(z, ax) - 0.5 * JAW_OPEN * (z - TMJ[2]), bw = 0.004 + 0.90 * q;
  return sstep(bw, -bw, y - mid + 0.22 * q) * sstep(0.52, 0.02, q);
}
const chinCap = ellipsoid(0, -0.815, 0.060, 0.46, 0.300, 0.610);
const formClosed = (ax, y, z) => { // everything but the openings, mouth shut
  const nar = z > -0.05 && y < -0.70 ? 1 + 0.24 * sstep(0.004, -0.045, y - lipY(z, ax)) * sstep(-0.05, 0.38, z) : 1; // the lower jaw is narrower than the upper lips that hang over it
  let d = LOFT(ax * nar, y, z) + coatDepth(ax, y, z) - relief(ax, y, z); if (z < -0.95) d = smax(d, -1.44 - z, 0.45); // rounded back of the skull
  if (z > 0.35) { const cap = ellipsoid(0, -0.655, 0.300, 0.62, 0.62, 0.450)(ax, y, z); d = smax(d, cap, 0.10); }
  if (z > -0.18 && y < -0.60) { // the upper lip hangs a little over the lower one
    const s = y - lipY(z, ax), k = sstep(-0.12, 0.05, z); d += k * (0.030 * sstep(0.012, -0.024, s) * sstep(-0.24, -0.03, s) - 0.012 * Math.exp(-(((s - 0.045) / 0.045) ** 2)));
  }
  return d;
};
const formLower = (ax, y, z) => { const d = formClosed(ax, y, z); return z > 0.12 ? smax(d, chinCap(ax, y, z), 0.09) : d; }; // the lower jaw stops short of the upper one and ends in a round chin
const outerForm = (ax, y, z) => { const w = jawWeight(ax, y, z); if (!w) return formClosed(ax, y, z); const [b, c] = turnJaw(y, z, -JAW_OPEN * w); return w > 0.5 ? formLower(ax, b, c) : formClosed(ax, b, c); };
export const lipNearness = (ax, y, z) => { const [b, c] = turnJaw(y, z, -JAW_OPEN), up = y - lipY(z, ax), lo = b - lipY(c, ax); return up < 0 && lo > 0 ? 0 : Math.min(Math.abs(up), Math.abs(lo)); }; // 0 between the lips
export function mouthField(ax, y, z) { // negative in the gap between the lips and in the mouth itself
  if (z < -0.55 || y > -0.50 || y < -1.10) return 9; const [b, c] = turnJaw(y, z, -JAW_OPEN), up = y - lipY(z, ax), lo = b - lipY(c, ax), g = Math.max(up, -lo) + 0.004, e = CORNER[2] - z, gap = e > -0.02 ? Math.hypot(Math.max(0, g + 0.012), Math.max(0, e + 0.012)) - 0.012 : g;
  const dd = up > -0.02 ? formClosed(ax, y, z) : formLower(ax, b, c), w = 0.080, roof = up - 0.125 + 1.6 * ax * ax, floor = -lo - 0.115 + 0.8 * ax * ax;
  return Math.min(gap, smax(smax(smax(dd + w, roof, 0.06), floor, 0.06), -0.40 - z, 0.08));
}

/* ----------------------------------------------------------------- eyes -- */
export const EYE = { c: [0.331, -0.003, -0.068], r: 0.140, iris: 0.103, yaw: 0.600, pitch: 0.0, roll: 0.0 };
const [e1, e2, e3] = (() => { // outward, up, forward
  const { yaw: a, pitch: p, roll: r } = EYE, f = [Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)], o = [Math.cos(a), 0, -Math.sin(a)], u = [f[1] * o[2] - f[2] * o[1], f[2] * o[0] - f[0] * o[2], f[0] * o[1] - f[1] * o[0]], cr = Math.cos(r), sr = Math.sin(r); return [o.map((v, i) => v * cr + u[i] * sr), u.map((v, i) => v * cr - o[i] * sr), f];
})();
export const EYE_AXES = [e1, e2, e3];
export const eyeLocal = (ax, y, z) => { const a = ax - EYE.c[0], b = y - EYE.c[1], c = z - EYE.c[2]; return [a * e1[0] + b * e1[1] + c * e1[2], a * e2[0] + b * e2[1] + c * e2[2], a * e3[0] + b * e3[1] + c * e3[2]]; };
// the opening between the lids, traced from the photos: nearly round, with small corners
export const LID_LINE = [[0.128, -0.036], [0.110, 0.012], [0.082, 0.054], [0.042, 0.083], [-0.006, 0.094], [-0.054, 0.088], [-0.092, 0.062], [-0.113, 0.021], [-0.121, -0.016], [-0.137, -0.052], [-0.113, -0.066], [-0.085, -0.080], [-0.046, -0.094], [0.000, -0.099], [0.046, -0.092], [0.084, -0.074], [0.111, -0.054]];
export const openingField = outlineField(LID_LINE, -0.34, 0.34, -0.30, 0.30, 130);
const lidTop = pchip([-0.137, -0.121, -0.113, -0.092, -0.054, -0.006, 0.042, 0.082, 0.110, 0.128], [-0.052, -0.016, 0.021, 0.062, 0.088, 0.094, 0.083, 0.054, 0.012, -0.036]), lidLow = pchip([-0.137, -0.113, -0.085, -0.046, 0.000, 0.046, 0.084, 0.111, 0.128], [-0.052, -0.066, -0.080, -0.094, -0.099, -0.092, -0.074, -0.054, -0.036]);
export const LID = { top: lidTop, low: lidLow, meet: (ex) => mix(lidLow(ex), lidTop(ex), 0.22) }; // closed lids meet low, as in the sleeping photo

/* ----------------------------------------------------------------- ears -- */
// A thin curved sheet. Every height has its own bend and twist, so the inside is a real hollow
// cup: deep and turned outward at the broad base, opening flat and forward toward the tip.
export const EAR = (() => {
  const nrm = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const O = [0.605, 0.420, -0.790], V = nrm([0.325, 0.945, 0.0]); let W = [-0.11, 0, 1]; const k = dot(W, V); W = nrm(W.map((q, i) => q - k * V[i])); const U = [V[1] * W[2] - V[2] * W[1], V[2] * W[0] - V[0] * W[2], V[0] * W[1] - V[1] * W[0]];
  const vs = [-0.30, -0.10, 0.05, 0.25, 0.50, 0.75, 0.95, 1.10];
  return { O, U, V, W, len: 1.07, R: pchip(vs, [0.35, 0.380, 0.405, 0.430, 0.455, 0.465, 0.460, 0.470]), u0: pchip(vs, [0.02, 0.025, 0.030, 0.035, 0.040, 0.040, 0.038, 0.036]), wd: pchip(vs, [-0.310, -0.305, -0.295, -0.270, -0.220, -0.145, -0.085, -0.060]), tw: pchip(vs, [0.42, 0.40, 0.36, 0.27, 0.14, 0.05, 0.0, 0.0]) };
})();
const earArc = (() => { // outline in unrolled (across, up) coordinates, from front-view half widths
  const v = [-0.36, -0.22, -0.10, 0.02, 0.16, 0.30, 0.45, 0.60, 0.74, 0.86, 0.95, 1.01, 1.045], inn = [0.10, 0.220, 0.330, 0.395, 0.412, 0.392, 0.355, 0.312, 0.264, 0.210, 0.156, 0.102, 0.050], out = [0.12, 0.260, 0.360, 0.405, 0.420, 0.420, 0.405, 0.378, 0.336, 0.280, 0.214, 0.146, 0.074];
  const un = (q, vv) => { const R = EAR.R(vv); return R * Math.asin(Math.min(0.985, q / R)); }; const p = []; v.forEach((a, i) => p.push([-un(inn[i], a), a])); p.push([0, 1.060]); for (let i = v.length - 1; i >= 0; i--) p.push([un(out[i], v[i]), v[i]]); p.push([0, -0.40]); return p;
})();
const earOutline = outlineField(earArc, -0.85, 0.85, -0.55, 1.25, 150);
export function earCoords(ax, y, z) { // -> [across (arc length, + = outer edge), up, height above the sheet (+ = inside of the cup), distance to the rim]
  const { O, U, V, W } = EAR, a = ax - O[0], b = y - O[1], c = z - O[2], u = a * U[0] + b * U[1] + c * U[2], v = a * V[0] + b * V[1] + c * V[2], w = a * W[0] + b * W[1] + c * W[2], R = EAR.R(v), t = EAR.tw(v), ct = Math.cos(t), st = Math.sin(t), u1 = u - EAR.u0(v), uu = u1 * ct - w * st, ww = u1 * st + w * ct - EAR.wd(v) - R, rho = Math.hypot(uu, ww), s = R * Math.atan2(uu, -ww);
  return [s, v, R - rho, earOutline(s, v)];
}
const earRelief = (s, v, rim) => { // cartilage folds on the inner face
  const up = sstep(-0.02, 0.16, v), edge = EAR.R(v) * Math.asin(Math.min(0.98, 0.42 / EAR.R(v)));
  return up * (0.024 * Math.exp(-(((s + 0.13 + 0.14 * v) / 0.046) ** 2)) * sstep(0.78, 0.28, v) + 0.020 * Math.exp(-(((s - 0.070 - 0.10 * v) / 0.040) ** 2)) * sstep(0.66, 0.20, v) + 0.012 * Math.exp(-(((s - 0.205 - 0.04 * v) / 0.036) ** 2)) * sstep(0.60, 0.30, v))
    + (s > 0 ? sstep(0.44, 0.20, v) * sstep(0.02, 0.10, v) * (0.036 * Math.exp(-(((s - edge + 0.125) / 0.030) ** 2)) - 0.026 * Math.exp(-(((s - edge + 0.070) / 0.026) ** 2))) : 0) // the little pocket on the outer edge
    + 0.0035 * Math.exp(-(((rim + 0.022) / 0.020) ** 2)) * sstep(0.1, 0.3, v); // barely rolled rim
};
const earField = (ax, y, z) => { if (y < -0.10 || ax < 0.02) return 9; const [s, v, h, rim] = earCoords(ax, y, z), rl = earRelief(s, v, rim), th = mix(0.034, 0.0118, sstep(0.0, 0.80, v)) * mix(1, 0.74, sstep(-0.10, -0.01, rim)); return smax(Math.abs(h - rl * 0.5) - th - Math.max(0, rl) * 0.5, rim, 0.022) * 0.82; };
const earRoot = ellipsoid(0.770, 0.170, -0.930, 0.150, 0.260, 0.225);            // the ear grows out of a broad muscular base
const concha = (ax, y, z) => { const [s, v, h] = earCoords(ax, y, z), a = (s - 0.03) / 0.27, b = (v - 0.13) / 0.27, c = (h - 0.17) / 0.135; return (Math.hypot(a, b, c) - 1) * 0.13; }; // hollow running down toward the ear canal

/* ----------------------------------------------------------------- nose -- */
export const NOSE = [0, -0.612, 0.800];
export const noseFull = (() => {
  const A = ellipsoid(0, -0.578, 0.758, 0.156, 0.102, 0.140), B = ellipsoid(0, -0.672, 0.742, 0.106, 0.092, 0.118), Wg = ellipsoid(0.106, -0.606, 0.760, 0.076, 0.086, 0.108), T = ellipsoid(0.070, -0.536, 0.764, 0.082, 0.066, 0.112);
  return (ax, y, z) => { let d = smin(A(ax, y, z), B(ax, y, z), 0.07); d = smin(d, Wg(ax, y, z), 0.045); d = smin(d, T(ax, y, z), 0.05); return smax(d, (z - 0.905) - 0.42 * Math.min(0, y + 0.655) * -1 + 0.50 * Math.max(0, y + 0.60) ** 1.3, 0.06); };
})();
export const noseField = (() => { // comma-shaped nostrils with a slit curling back, and the centre groove
  const hole = ellipsoid(0.103, -0.626, 0.860, 0.035, 0.031, 0.085), s1 = cone([0.114, -0.640, 0.868], [0.160, -0.668, 0.826], 0.0215, 0.0165), s2 = cone([0.160, -0.668, 0.826], [0.192, -0.648, 0.765], 0.0165, 0.0075), gr = cone([0, -0.585, 0.915], [0, -0.785, 0.830], 0.0050, 0.0085);
  return (ax, y, z) => smax(smax(noseFull(ax, y, z), -smin(smin(hole(ax, y, z), s1(ax, y, z), 0.018), s2(ax, y, z), 0.012), 0.018), -gr(ax, y, z), 0.014);
})();
export const philtrum = cone([0, -0.750, 0.775], [0, -0.850, 0.690], 0.0075, 0.0060);

/* ---------------------------------------------------------- assembled -- */
export const headForm = outerForm;
export const skullForm = (ax, y, z) => { const d = outerForm(ax, y, z); return y > -0.45 && z < 0 ? smin(d, earRoot(ax, y, z), 0.24) : d; };
export const earSheet = earField;
export function headField(x, y, z) {
  const ax = Math.abs(x); let d = outerForm(ax, y, z);
  if (y > -0.45 && z < 0.0 && ax > 0.05) { d = smin(d, earRoot(ax, y, z), 0.24); d = smin(d, smax(earField(ax, y, z), -0.12 - y, 0.05), 0.055); d = smax(d, -concha(ax, y, z), 0.045); }
  if (z > -0.34 && y > -0.36 && y < 0.36 && ax > 0.05 && ax < 0.75) { // lids: skin draped over the eyeball, then opened
    const [ex, ey, ez] = eyeLocal(ax, y, z), ball = Math.hypot(ex, ey, ez) - EYE.r;
    if (ball < 0.30) { const op = openingField(ex, ey), upper = sstep(-0.02, 0.05, ey), crease = 0.0045 * Math.exp(-(((op - 0.040) / 0.014) ** 2)) * upper * sstep(0.15, 0.08, Math.abs(ex)); d = smin(d, ball - 0.011 - 0.017 * sstep(0.0, 0.075, op) - 0.005 * upper, 0.070) + crease; d = smax(d, -Math.max(op - 0.55 * clamp(ball, 0, 0.03), 0.054 - ez, ball - 0.075), 0.006); d = smax(d, -(ball + 0.004), 0.004); }
  }
  if (z > -0.55 && y < -0.5) { d = smax(d, -mouthField(ax, y, z), 0.034); if (z > 0.6) d = smax(d, -philtrum(ax, y, z), 0.008); }
  return d;
}
// eyelids: how far (radians, around the eye's own axis) each point of skin turns to shut the eye; + = upper lid, - = lower lid
export function lidAngle(ax, y, z) {
  if (z < -0.30 || Math.abs(y) > 0.36 || ax > 0.72 || ax < 0.05) return 0; const [ex, ey, ez] = eyeLocal(ax, y, z); if (ez < -0.03 || Math.hypot(ex, ey, ez) > 0.30) return 0; const op = openingField(ex, ey); if (op > 0.15) return 0;
  const X = clamp(ex, -0.136, 0.127), R = EYE.r + 0.012, el = (h) => Math.atan2(h, Math.sqrt(Math.max(0.0022, R * R - X * X - h * h))), w = sstep(0.15, 0.0, Math.max(op, 0)), m = el(LID.meet(X));
  return ey > LID.meet(X) ? (el(lidTop(X)) - m) * w : -(m - el(lidLow(X))) * w;
}
export const eyeBall = (ax, y, z) => { const [ex, ey, ez] = eyeLocal(ax, y, z); return [ex, ey, ez, Math.hypot(ex, ey, ez) - EYE.r]; };
