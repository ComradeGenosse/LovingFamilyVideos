// The form Nara's head is made from: Prana's measured head (../../head.js) with the open ear cups made for Koba (../koba/form.js, marked KOBA) and her own eyes, throat and coat (marked NARA).
// head.js in this folder stretches it into her proportions.
// Prana's head, sculpted from measurements.
//
// Twelve photographs were camera-matched (see measure/), which gives true 3D proportions.
// Unit here is the "eye unit": 1 = distance between her two outer eye corners. Origin is
// midway between them, +x = her left, +y = up, +z = toward the nose.
import { smin, smax, ellipsoid, cone, clamp, mix, sstep } from '../../sdf.js';

export const EU = 0.146;                 // metres per eye unit
export const HO = [0, 0.638, 0.466];     // where the origin sits on the standing dog: her neck is as long as in the standing photographs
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
  [0.700, -0.665, [[0, -0.420], [0.095, -0.434], [0.182, -0.515], [0.230, -0.630], [0.240, -0.750], [0.212, -0.868], [0.130, -0.945], [0, -0.968]]],
  [0.600, -0.655, [[0, -0.362], [0.10, -0.378], [0.200, -0.465], [0.262, -0.590], [0.282, -0.715], [0.258, -0.848], [0.176, -0.938], [0, -0.966]]],
  [0.450, -0.635, [[0, -0.288], [0.11, -0.302], [0.218, -0.395], [0.292, -0.530], [0.326, -0.670], [0.314, -0.822], [0.256, -0.928], [0.142, -0.968], [0, -0.982]]],
  [0.300, -0.600, [[0, -0.208], [0.115, -0.225], [0.228, -0.325], [0.312, -0.475], [0.348, -0.630], [0.346, -0.800], [0.292, -0.918], [0.167, -0.974], [0, -0.990]]],
  [0.215, -0.560, [[0, -0.150], [0.115, -0.165], [0.228, -0.265], [0.328, -0.430], [0.366, -0.600], [0.364, -0.782], [0.310, -0.920], [0.185, -0.985], [0, -1.001]]],
  [0.140, -0.500, [[0, -0.035], [0.112, -0.050], [0.212, -0.140], [0.312, -0.330], [0.380, -0.530], [0.386, -0.737], [0.332, -0.908], [0.200, -0.993], [0, -1.011]]],
  [0.080, -0.430, [[0, 0.130], [0.122, 0.118], [0.222, 0.030], [0.305, -0.130], [0.376, -0.330], [0.410, -0.540], [0.402, -0.725], [0.345, -0.892], [0.205, -0.987], [0, -1.005]]],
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
export const coatDepth = (ax, y, z) => { const muz = sstep(0.05, 0.38, z), top = sstep(0.05, 0.45, y), back = sstep(-0.55, -1.0, z), low = sstep(-0.55, -0.95, y) * sstep(0.15, -0.25, z); const eye = Math.exp(-(((ax - 0.40) / 0.20) ** 2 + ((y + 0.01) / 0.17) ** 2 + ((z + 0.02) / 0.22) ** 2)); const under = sstep(-0.70, -0.88, y) * sstep(0.34, 0.10, z) * sstep(-0.62, -0.30, z); return mix(mix(mix(mix(0.052, 0.030, top), 0.012, muz), 0.070, Math.max(back * (1 - 0.6 * top), low * 0.5)), 0.016, eye) * (1 - 0.55 * under); }; // KOBA: 0.070 and 0.5 instead of 0.115 and 0.7: a shorter coat over jaw and throat; under: along the underside of his jaw the hair is shorter still, so the bone runs straight from the chin to below the ear

const g3 = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, q = a * a + b * b + c * c; return q > 7 ? 0 : Math.exp(-q); };
// soft anatomy laid over the main form: positive = fuller, negative = hollow
const relief = (ax, y, z) =>
  0.038 * g3(ax, y, z, 0.285, 0.225, 0.02, 0.16, 0.095, 0.14)      // brow ridge, standing out over the eye
  - 0.012 * g3(ax, y, z, 0.0, 0.32, 0.0, 0.115, 0.26, 0.25)        // soft furrow up the middle of the forehead
  - 0.026 * g3(ax, y, z, 0.200, -0.02, 0.13, 0.070, 0.12, 0.10)    // hollow beside the bridge, in front of the eye
  - 0.009 * g3(ax, y, z, 0.355, -0.250, 0.04, 0.15, 0.060, 0.12)   // soft fold under the eye
  + 0.020 * g3(ax, y, z, 0.490, -0.255, -0.10, 0.18, 0.10, 0.16)   // cheekbone
  + 0.026 * g3(ax, y, z, 0.690, -0.380, -0.44, 0.20, 0.20, 0.22)   // cheek muscle
  + 0.034 * g3(ax, y, z, 0.225, -0.695, 0.49, 0.13, 0.115, 0.17)   // whisker pads
  - 0.014 * g3(ax, y, z, 0.425, -0.470, 0.02, 0.070, 0.17, 0.12)   // fold where the muzzle meets the cheek
  + 0.014 * g3(ax, y, z, 0.320, -0.730, 0.24, 0.12, 0.10, 0.18);   // upper lip

/* ---------------------------------------------------------------- mouth -- */
// The sculpt is modelled with the jaw slightly dropped, so the lips are separate surfaces;
// the rest pose turns the jaw back up by JAW_OPEN and the lips meet.
export const CORNER = [0.396, -0.744, -0.075], TMJ = [0, -0.300, -0.740], JAW_OPEN = 0.060;
// height of the closed lips along the muzzle: low at the front, lifting into a small natural smile
const lipLine = pchip([-0.22, -0.085, 0.00, 0.10, 0.22, 0.36, 0.50, 0.62, 0.76], [-0.690, -0.728, -0.764, -0.801, -0.830, -0.846, -0.850, -0.848, -0.842]);
export const lipY = (z, ax = 0) => lipLine(z) + (z > 0.25 ? sstep(0.25, 0.50, z) * (0.012 * Math.exp(-((ax / 0.045) ** 2)) * sstep(0.50, 0.62, z) + 0.012 * sstep(0.10, 0.26, ax)) : 0); // seen from the front the lips are two soft lobes that part under the nose
export const turnJaw = (y, z, a) => { const dy = y - TMJ[1], dz = z - TMJ[2], c = Math.cos(a), s = Math.sin(a); return [TMJ[1] + dy * c - dz * s, TMJ[2] + dy * s + dz * c]; };
// How much a point of the sculpt follows the jaw. In front of the corner the lips part cleanly; toward the corner both lips
// share the movement, so the mouth opens as a soft curve; behind it the cheek stretches, and the throat fades into the neck.
const share = (z) => sstep(0.17, 0.0, z - CORNER[2]), band = (s, b) => sstep(b, -b, s);
const unturn = (y, z, w, ax) => { const [b, c] = turnJaw(y, z, -JAW_OPEN * w); return b - lipY(c, ax); };
export function jawWeight(ax, y, z) {
  if (y > -0.36 || z < -0.95) return 0; const q = CORNER[2] - z, fade = sstep(-1.50, -1.14, y) * sstep(0.82, 0.20, q);
  if (q <= 0) { const U = share(z), up = unturn(y, z, 0.5 * U, ax), lo = unturn(y, z, 1 - 0.5 * U, ax); return up + lo > 0 ? U * band(Math.max(0, up), 0.10) : (1 - U * (1 - band(Math.min(0, lo), 0.10))) * mix(1, fade, sstep(-1.05, -1.14, y)); }
  const mid = lipY(CORNER[2], ax) - 0.5 * JAW_OPEN * (CORNER[2] - TMJ[2]) + 0.42 * q, bw = 0.10 + 0.55 * q; return band(y - mid, bw) * fade;
}
const chinCap = ellipsoid(0, -0.860, 0.060, 0.44, 0.300, 0.640), /* KOBA: 0.640 instead of 0.690, his chin stands further back under the nose (selfie, looking up, smiling) */ throat = cone([0, -0.930, -0.700], [0, -1.200, -0.960], 0.120, 0.200); // KOBA: the throat starts behind the jaw, below the ear, so the whole length of the jaw stays free (selfie and lookup photographs)
export const slim = pchip([0.0, 0.10, 0.20, 0.30, 0.45, 0.60, 0.70], [0, 0.09, 0.27, 0.42, 0.38, 0.20, 0.10]); // how much narrower the lower jaw is than the upper lips: from behind the canines it is a slender U (smiling photograph)
// the front of the muzzle is blunt: it rises almost straight from the lips and carries the nose (true profile)
const capUp = pchip([0.30, 0.45, 0.60, 0.70, 0.78], [0.62, 0.56, 0.42, 0.31, 0.272]), capLow = pchip([0.30, 0.45, 0.60, 0.80], [0.47, 0.42, 0.365, 0.350]), capX = pchip([0.30, 0.50, 0.75], [0.390, 0.372, 0.325]);
const muzzleCap = (ax, y, z) => { const rx = capX(z), b0 = y + 0.655, ry = b0 > 0 ? capUp(z) : capLow(z), a = ax / rx, b = Math.abs(b0) / ry, c = (z - 0.300) / 0.532, k = Math.cbrt(a * a * a + b * b * b + c * c * c); if (k < 1e-4) return -0.3; const g = Math.hypot((a * a) / rx, (b * b) / ry, (c * c) / 0.532) / (k * k); return (k - 1) / Math.max(g, 0.6); };
const formClosed = (ax, y, z) => { // everything but the openings, mouth shut
  const nar = z > 0.0 && y < -0.70 ? 1 + slim(z) * (z > 0.42 ? mix(sstep(0.012, -0.034, y - lipY(z, ax)), sstep(-0.012, -0.085, y - lipY(z, ax)), sstep(0.42, 0.56, z)) : sstep(0.012, -0.034, y - lipY(z, ax))) : 1; // the lower jaw is narrower than the upper lips
  const round = z < 0.30 && y < -0.50 ? 0.36 * sstep(-0.54, -1.00, y) * sstep(0.30, 0.0, z) * sstep(-1.05, -0.60, z) : 0; // KOBA: behind the mouth his jaw draws in toward the throat, it is not a box (her ruff hides that on Prana)
  let d = LOFT(ax * (nar + round), y, z) + coatDepth(ax, y, z) - relief(ax, y, z); if (z < -0.95) d = smax(d, -1.44 - z, 0.45); // rounded back of the skull
  if (z > 0.08) d = smax(d, muzzleCap(ax, y > -0.655 ? -0.655 + (y + 0.655) * mix(0.20, 1, sstep(0.14, 0.44, z)) : y, Math.max(z, 0.300)), 0.002 + 0.098 * sstep(0.08, 0.50, z)); // blended in slowly, so no edge shows on the side of the muzzle
  if (z > -0.18 && y < -0.60) { // the upper lip hangs a little over the lower one, both with a soft rounded edge
    const s = y - lipY(z, ax), k = sstep(-0.12, 0.05, z); d += k * (0.007 * sstep(0.012, -0.020, s) * sstep(-0.22, -0.05, s) - 0.012 * Math.exp(-(((s - 0.040) / 0.040) ** 2)) - 0.010 * Math.exp(-(((s + 0.045) / 0.026) ** 2)) + 0.008 * Math.exp(-(((s + 0.100) / 0.030) ** 2)));
  }
  if (y < -0.62 && z < 0.45) d = smin(d, throat(ax, y, z), 0.20); // the throat runs down into the neck in one slope
  return d;
};
const formLower = (ax, y, z) => { const d = formClosed(ax, y, z); return z > 0.10 ? smax(d, chinCap(ax, y, z), 0.15) : d; }; // the lower jaw stops short of the upper one and ends in a full, round chin
const outerForm = (ax, y, z) => { const w = jawWeight(ax, y, z); if (w < 1e-4) return formClosed(ax, y, z); const [b, c] = turnJaw(y, z, -JAW_OPEN * w); return w > 0.5 && c > CORNER[2] ? formLower(ax, b, c) : formClosed(ax, b, c); };
const lipGap = (ax, y, z) => { const U = share(z), up = unturn(y, z, 0.5 * U, ax), lo = unturn(y, z, 1 - 0.5 * U, ax); return [up, lo]; }; // height above the upper lip edge, above the lower lip edge
export const lipNearness = (ax, y, z) => { const [up, lo] = lipGap(ax, y, z); return Math.hypot(up < 0 && lo > 0 ? 0 : Math.min(Math.abs(up), Math.abs(lo)), Math.max(0, CORNER[2] - z)); }; // 0 between the lips
export function mouthField(ax, y, z) { // negative in the gap between the lips and in the mouth itself
  if (z < -0.70 || y > -0.44 || y < -1.10) return 9; const [up, lo] = lipGap(ax, y, z), g = Math.max(up, -lo) + 0.004, [b, c] = turnJaw(y, z, -JAW_OPEN), k = sstep(0.030, -0.075, up), dd = k <= 0 ? formClosed(ax, y, z) : k >= 1 ? formLower(ax, b, c) : mix(formClosed(ax, y, z), formLower(ax, b, c), k);
  const e = CORNER[2] - z - 1.35 * clamp(-dd - 0.006, 0, 0.09), gap = e > -0.02 ? Math.hypot(Math.max(0, g + 0.012), Math.max(0, e + 0.012)) - 0.012 : g; // the slit runs further back the deeper it goes, so the corner of the mouth is a thin fold
  const w = 0.072, roof = up - 0.135 + 1.5 * ax * ax, floor = -lo - 0.120 + 0.9 * ax * ax;
  return smin(gap, smax(smax(smax(dd + w, roof, 0.06), floor, 0.06), -0.52 - z, 0.10), 0.030); // the lips round over on the inside
}
// moves a point of the closed mouth inward until it lies at least m below the skin (keeps gums and teeth behind the lips)
export function tuck(lower, x, y, z, m) { const f = lower ? formLower : formClosed; let ax = Math.abs(x); for (let k = 0; k < 6; k++) { const d = f(ax, y, z); if (d < -m) break; const e = 0.004, gx = f(ax + e, y, z) - f(Math.abs(ax - e), y, z), gz = f(ax, y, z + e) - f(ax, y, z - e), l = Math.hypot(gx, gz) || 1; ax = Math.max(0, ax - (gx / l) * (d + m) * 0.8); z -= (gz / l) * (d + m) * 0.8; } return [x < 0 ? -ax : ax, z]; }

/* ----------------------------------------------------------------- eyes -- */
export const EYE = { c: [0.330, -0.008, -0.140], r: 0.150, iris: 0.1040, /* NARA: brown to the edge at 0.085, then the black ring */ yaw: 0.600, pitch: 0.0, roll: 0.0 }; // set back behind the bridge and the brow, as in the true profile
const [e1, e2, e3] = (() => { // outward, up, forward
  const { yaw: a, pitch: p, roll: r } = EYE, f = [Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)], o = [Math.cos(a), 0, -Math.sin(a)], u = [f[1] * o[2] - f[2] * o[1], f[2] * o[0] - f[0] * o[2], f[0] * o[1] - f[1] * o[0]], cr = Math.cos(r), sr = Math.sin(r); return [o.map((v, i) => v * cr + u[i] * sr), u.map((v, i) => v * cr - o[i] * sr), f];
})();
export const EYE_AXES = [e1, e2, e3];
export const eyeLocal = (ax, y, z) => { const a = ax - EYE.c[0], b = y - EYE.c[1], c = z - EYE.c[2]; return [a * e1[0] + b * e1[1] + c * e1[2], a * e2[0] + b * e2[1] + c * e2[2], a * e3[0] + b * e3[1] + c * e3[2]]; };
// the opening between the lids, wide awake: the mean of nine views traced on close photographs. A round oval, fullest above the inner half, drawn out into a small point at the inner corner
export const LID_LINE = [[0.105, 0.0], [0.096, 0.0317], [0.0798, 0.057], [0.0591, 0.0739], [0.0393, 0.0855], [0.0186, 0.0928], [-0.003, 0.0969], [-0.0255, 0.0978], [-0.048, 0.094], [-0.0705, 0.0839], [-0.0903, 0.0688], [-0.1047, 0.0469], [-0.1146, 0.0202], [-0.1218, -0.0087], [-0.1272, -0.0367], [-0.129, -0.0549], [-0.1218, -0.0648], [-0.102, -0.0666], [-0.0768, -0.0671], [-0.0507, -0.0719], [-0.0255, -0.0748], [-0.0003, -0.0738], [0.0231, -0.0694], [0.0456, -0.0605], [0.0663, -0.0487], [0.0852, -0.0312], [0.0987, -0.0133]]; /* NARA: a quarter longer than Prana's: an almond, traced on eight photographs as she normally holds it (measure/nara/lids.py). Written here wide awake: at rest the lids stand a fifth of their way down (LID_REST in pose.js), and then it is the traced shape */
export const lidMargin = (ex, ey) => mix(mix(0.0094, 0.0068, sstep(-0.055, 0.045, ey)), 0.0110, sstep(-0.104, -0.123, ex) * sstep(0.01, -0.02, ey)); // a thin edge: moist and paler below, dark above
export const openingField = outlineField(LID_LINE, -0.34, 0.34, -0.30, 0.30, 130);
const [lidTop, lidLow] = (() => { const L = LID_LINE, m = L.reduce((b, p, i) => (p[0] < L[b][0] ? i : b), 0), up = L.slice(0, m + 1).reverse(), lo = [...L.slice(m), L[0]], f = (P) => { const X = [], Y = []; for (const [x, y] of P) if (!X.length || x > X[X.length - 1] + 1e-4) { X.push(x); Y.push(y); } return pchip(X, Y); }; return [f(up), f(lo)]; })();
export const LID = { top: lidTop, low: lidLow, meet: (ex) => mix(lidLow(ex), lidTop(ex), 0.17) }; // closed lids meet low, as in the sleeping photo

// folds and hollows around the eye, traced on the photographs (eye-local coordinates): the pouch below it, the crease
// running back from the outer corner, the knot of the brow over the inner corner, and the fine creases of the lids
const eyeFolds = (() => {
  const N = 96, R = 0.46, T = new Float32Array((N + 1) * (N + 1)), line = (pts) => { const P = smoothLoop(pts, 12, false); return (x, y) => { let d = 9, at = 0; for (let i = 0; i < P.length - 1; i++) { const ax = P[i][0], ay = P[i][1], bx = P[i + 1][0] - ax, by = P[i + 1][1] - ay, h = clamp(((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by + 1e-9)), q = Math.hypot(x - ax - bx * h, y - ay - by * h); if (q < d) { d = q; at = (i + h) / (P.length - 1); } } return [d, at]; }; };
  const pouch = line([[-0.225, -0.120], [-0.175, -0.205], [-0.085, -0.272], [0.020, -0.292], [0.115, -0.245], [0.170, -0.160], [0.196, -0.080]]), crease = line([[0.118, -0.018], [0.165, -0.034], [0.225, -0.028], [0.300, 0.008], [0.380, 0.040]]), knot = line([[-0.158, 0.122], [-0.112, 0.150], [-0.062, 0.166]]), ends = (t, a, b) => sstep(0, a, t) * sstep(1, 1 - b, t), G = (d, s) => Math.exp(-((d / s) ** 2));
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = -R + (2 * R * i) / N, y = -R + (2 * R * j) / N, op = openingField(x, y), [p, pt] = pouch(x, y), [c, ct] = crease(x, y), [k, kt] = knot(x, y), under = sstep(-0.02, -0.08, y), over = sstep(-0.01, 0.05, y);
    let v = -0.0050 * G(p, 0.034) * ends(pt, 0.30, 0.16) + 0.0035 * G(Math.max(0, p - 0.050), 0.045) * (y > -0.27 && op > 0.02 && op < 0.17 ? 1 : 0.35) * under; // pouch: a groove with fuller skin on both sides
    v += -0.0070 * G(c, 0.018) * ends(ct, 0.04, 0.55) + 0.0030 * G(c - 0.036, 0.022) * ends(ct, 0.1, 0.5); v += -0.0130 * G(k, 0.021) * ends(kt, 0.25, 0.30) + 0.0060 * G(k - 0.045, 0.026) * ends(kt, 0.2, 0.2);
    v += -0.0050 * G(op - 0.040, 0.0095) * over * sstep(0.13, 0.06, Math.abs(x + 0.005)) - 0.0034 * G(op - 0.040, 0.010) * under - 0.0026 * G(op - 0.070, 0.012) * under * sstep(-0.12, 0.02, x);
    T[i + j * (N + 1)] = v * sstep(R, R - 0.07, Math.max(Math.abs(x), Math.abs(y)));
  }
  return (x, y) => { const u = (x + R) / (2 * R) * N, v = (y + R) / (2 * R) * N; if (u < 0 || v < 0 || u >= N || v >= N) return 0; const i = u | 0, j = v | 0, a = u - i, b = v - j, o = i + j * (N + 1); return mix(mix(T[o], T[o + 1], a), mix(T[o + N + 1], T[o + N + 2], a), b); };
})();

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
// cartilage on the inner face, placed from the photographs (s: across, + = outer edge; v: up): positive = ridge, negative = groove
const earRelief = (s, v, rim) => {
  const G = (d, w) => Math.exp(-((d / w) ** 2)), up = sstep(-0.02, 0.12, v), low = sstep(-0.02, 0.07, v) * sstep(0.34, 0.17, v), mid = sstep(0.20, 0.32, v) * sstep(0.80, 0.64, v), sp = 0.232 + 0.46 * (v - 0.05), gv = 0.252 - 0.327 * (v - 0.46);
  return up * (0.015 * G(s + 0.215 + 0.10 * v, 0.062) * sstep(0.80, 0.35, v)                                   // thick front edge
    + 0.013 * G(s - 0.125 + 0.12 * v, 0.036) * sstep(0.56, 0.32, v) - 0.010 * G(s + 0.030, 0.085) * sstep(0.55, 0.25, v)  // ridge beside the hollow
    + mid * (-0.011 * G(s - gv, 0.034) + 0.008 * G(s - gv - 0.060, 0.036) + 0.005 * G(s - gv + 0.060, 0.036))  // long groove in the outer third, slanting outward as it comes down (ten pictures)
    + low * (-0.014 * G(s - sp, 0.026) + 0.022 * G(s - sp - 0.062, 0.036) + 0.008 * G(s - sp + 0.050, 0.032))             // pocket fold on the outer edge
    + 0.0040 * Math.sin((v * 0.9 + 0.35 * s) * 58) * G(s + 0.02, 0.10) * sstep(0.40, 0.18, v))                            // fine folds running into the ear
    ; };
const earField = (ax, y, z) => { if (y < -0.10 || ax < 0.02) return 9; const [s, v, h, rim] = earCoords(ax, y, z), rl = earRelief(s, v, rim), th = mix(0.034, 0.0118, sstep(0.0, 0.80, v)) * mix(1, 0.74, sstep(-0.10, -0.01, rim)); return smax(Math.abs(h - rl * 0.5) - Math.max(0.0068, th + rl * 0.5), rim, 0.022) * 0.82; };
const earRoot = ellipsoid(0.725, 0.180, -0.940, 0.130, 0.260, 0.215);            // the ear grows out of a broad muscular base (KOBA: flatter, his short coat would show it as a knob)
const earFlare = cone([0.650, 0.640, -1.015], [0.690, 0.190, -1.060], 0.035, 0.115); // and behind it a cone of muscle and loose skin runs down into the neck
export const flareNear = (ax, y, z) => earFlare(ax, y, z);
const rootField = (ax, y, z) => smin(earRoot(ax, y, z), earFlare(ax, y, z), 0.16);
const concha = (ax, y, z) => { const [s, v, h] = earCoords(ax, y, z), a = (s - 0.03) / 0.30, b = (v - 0.10) / 0.31, c = (h - 0.165) / 0.150; return (Math.hypot(a, b, c) - 1) * 0.14; }; /* KOBA: wider and deeper, his ears open right down to the head */ export const earPit = concha; // hollow running down toward the ear canal

/* ----------------------------------------------------------------- nose -- */
export const NOSE = [0, -0.612, 0.800];
export const noseFull = (() => { // a wedge: the top carries on from the bridge and slopes down to a low, almost flat front (true profile); two soft lobes with a notch between them
  const A = ellipsoid(0, -0.592, 0.770, 0.150, 0.112, 0.156), B = ellipsoid(0, -0.670, 0.764, 0.122, 0.080, 0.140), Wg = ellipsoid(0.101, -0.612, 0.766, 0.074, 0.084, 0.118), T = ellipsoid(0.066, -0.538, 0.764, 0.082, 0.068, 0.120);
  return (ax, y, z) => { let d = smin(A(ax, y, z), B(ax, y, z), 0.07); d = smin(d, Wg(ax, y, z), 0.045); d = smin(d, T(ax, y, z), 0.05); d = smax(d, (z - 0.915 + 1.015 * (y + 0.621) - 0.009 * Math.exp(-(((ax - 0.072) / 0.040) ** 2)) - 0.010 * Math.exp(-((ax / 0.050) ** 2)) + 0.30 * Math.max(0, ax - 0.10)) / 1.425, 0.045); return smax(d, z - 0.930 + 0.55 * Math.max(0, ax - 0.06), 0.050); };
})();
// where the pebbled leather begins on top, across from her right to her left (photo from above); behind it the same form goes on under dark, thinly haired skin
export const NOSE_BACK = pchip([-0.176, -0.142, -0.088, -0.044, 0.017, 0.080, 0.142, 0.176], [0.772, 0.798, 0.817, 0.824, 0.826, 0.822, 0.800, 0.768]);
const noseFront = (x, y) => { let z = 1.02; for (let k = 0; k < 60; k++) { const d = noseFull(x, y, z); if (d < 0.0004) break; z -= Math.max(0.0008, d * 0.7); if (z < 0.6) break; } return z; };
export const noseField = (() => { // nostrils: a round opening that curls out and back as a slit under the wing, and the centre groove
  const on = (x, y, dz) => [x, y, noseFront(x, y) + dz], hole = ellipsoid(0.095, -0.630, noseFront(0.095, -0.630) - 0.012, 0.0215, 0.0225, 0.075), path = [on(0.097, -0.640, -0.008), on(0.118, -0.658, -0.006), on(0.140, -0.660, -0.004), on(0.157, -0.644, -0.002), on(0.166, -0.622, 0.002)], r = [0.0150, 0.0120, 0.0095, 0.0070, 0.0045], seg = path.slice(1).map((p, i) => cone(path[i], p, r[i], r[i + 1])), groove = [[-0.618, 0.0028], [-0.650, 0.0036], [-0.690, 0.0046], [-0.725, 0.0060], [-0.752, 0.0078]].map(([y, q]) => [on(0, y, 0.0020), q]), gr = groove.slice(1).map(([p, q], i) => cone(groove[i][0], p, groove[i][1], q)); // a fine line that starts between the nostrils and deepens toward the lip
  return (ax, y, z, sx = ax, rag = 0) => { let c = hole(ax, y, z); for (const f of seg) c = smin(c, f(ax, y, z), 0.016); let v = 9; for (const f of gr) v = Math.min(v, f(ax, y, z)); return smax(smax(smax(noseFull(ax, y, z), -c, 0.020), -v, 0.012), Math.min(NOSE_BACK(sx) - 0.006 + rag - z, y + 0.560 + 0.4 * Math.max(0, 0.80 - z)), 0.012); };
})();
export const philtrum = cone([0, -0.740, 0.842], [0, -0.836, 0.818], 0.0050, 0.0024);

/* ---------------------------------------------------------- assembled -- */
export const headForm = outerForm;
export const skullForm = (ax, y, z) => { const d = outerForm(ax, y, z); return y > -0.45 && z < 0 ? smin(d, rootField(ax, y, z), 0.22) : d; };
export const earSheet = earField;
export function headField(x, y, z) {
  const ax = Math.abs(x); let d = outerForm(ax, y, z);
  if (y > -0.45 && z < 0.0 && ax > 0.05) { d = smin(d, rootField(ax, y, z), 0.22); { const [, v, h] = earCoords(ax, y, z); d = smin(d, smax(earField(ax, y, z), -0.12 - y, 0.05), mix(0.055, 0.150, sstep(0.42, 0.02, v) * sstep(0.02, -0.03, h))); } /* outside, the foot of the ear melts into the head */ { const pit = concha(ax, y, z); if (pit < 0.20) d -= 0.026 * Math.exp(-(((pit - 0.028) / 0.032) ** 2)) * sstep(0.10, 0.22, earCoords(ax, y, z)[2]); d = smax(d, -pit, 0.030); } /* KOBA: with a raised rim in front of the opening (no long fur hides it) */ }
  if (z > -0.42 && y > -0.46 && y < 0.46 && ax > 0.02 && ax < 0.90) { // lids: skin draped over the eyeball, then opened
    const [ex, ey, ez] = eyeLocal(ax, y, z), ball = Math.hypot(ex, ey, ez) - EYE.r; if (ez > -0.22) d -= eyeFolds(ex, ey) * sstep(-0.22, -0.05, ez);
    if (ball < 0.30) { const op = openingField(ex, ey), upper = sstep(-0.02, 0.05, ey); d = smin(d, ball - 0.011 - 0.017 * sstep(0.0, 0.075, op) - 0.004 * upper + 0.5 * eyeFolds(ex, ey), 0.070); d = smax(d, -Math.max(op - lidMargin(ex, ey) * sstep(-0.004, 0.008, ball), 0.054 - ez, ball - 0.075), 0.005); d = smax(d, -(ball + 0.004), 0.004); }
  }
  if (z > -0.72 && y < -0.42) { d = smax(d, -mouthField(ax, y, z), 0.032); if (z > 0.6) d = smax(d, -philtrum(ax, y, z), 0.008); }
  if (z > 0.56 && y > -0.66 && y < -0.36 && ax < 0.26) d = smin(d, smax(smax(noseFull(ax, y, z) + 0.001, z - NOSE_BACK(x) - 0.004, 0.010), -0.565 - y, 0.030), 0.020);
  return d;
}
// eyelids: how far (radians, around the eye's own axis) each point of skin turns to shut the eye; + = upper lid, - = lower lid
const LX = [LID_LINE.reduce((m, p) => Math.min(m, p[0]), 9), LID_LINE.reduce((m, p) => Math.max(m, p[0]), -9)];
const lidRing = (() => { // points spaced evenly around the opening, each with the turn it needs to reach the line where the closed lids meet
  const P = smoothLoop(LID_LINE, 14, true), n = P.length, L = [0]; for (let i = 0; i < n; i++) { const q = P[(i + 1) % n]; L.push(L[i] + Math.hypot(q[0] - P[i][0], q[1] - P[i][1])); }
  const K = 260, len = L[n], X = new Float32Array(K), Y = new Float32Array(K), T = new Float32Array(K), R = EYE.r + 0.012; let j = 0;
  for (let i = 0; i < K; i++) { const l = (i / K) * len; while (L[j + 1] < l) j++; const t = (l - L[j]) / (L[j + 1] - L[j] || 1), a = P[j % n], b = P[(j + 1) % n], x = mix(a[0], b[0], t), y = mix(a[1], b[1], t), el = (h) => Math.atan2(h, Math.sqrt(Math.max(0.0022, R * R - x * x - h * h))); X[i] = x; Y[i] = y; T[i] = el(y) - el(LID.meet(clamp(x, LX[0], LX[1]))); }
  return { K, step: len / K, X, Y, T };
})();
export function lidAngle(ax, y, z) {
  if (z < -0.30 || Math.abs(y) > 0.36 || ax > 0.72 || ax < 0.05) return 0; const [ex, ey, ez] = eyeLocal(ax, y, z); if (ez < -0.03 || Math.hypot(ex, ey, ez) > 0.32) return 0; const op = Math.max(0, openingField(ex, ey)); if (op > 0.17) return 0;
  const { K, step, X, Y, T } = lidRing; let at = 0, best = 9; for (let i = 0; i < K; i++) { const d = (X[i] - ex) ** 2 + (Y[i] - ey) ** 2; if (d < best) { best = d; at = i; } }
  const n = Math.max(1, Math.round((0.006 + 1.05 * op) / step)); let v = 0, w = 0; for (let k = -n; k <= n; k++) { const q = 1 - Math.abs(k) / (n + 1); v += T[(at + k + K * 2) % K] * q; w += q; } // away from the edge neighbouring skin moves together, so it folds softly
  return (v / w) * sstep(0.17, 0.0, op);
}
export const eyeBall = (ax, y, z) => { const [ex, ey, ez] = eyeLocal(ax, y, z); return [ex, ey, ez, Math.hypot(ex, ey, ez) - EYE.r]; };
