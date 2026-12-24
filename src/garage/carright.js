// OWNER OF THIS FILE: carright. The car in the right bay: a long, low black four-door fastback, nose to the street.
// Outline, proportions and stance are measured in the owner's photographs. Everything that would be a maker's own styling (badge, nose panel, lamp graphics, window trim, wheel pattern, plate) is left out, plain parts of our own stand in.
//
// The curves were fitted to 426 outline points and 306 points on edges in eleven photographs (matching points, cameras and curves solved together): the outline agrees within 3 to 8 mm (rms) from the front, through the aisle and from the corner.
//
// How the body is made: ONE smooth function body(X, y, s) is negative inside the car and positive outside. X = distance from the middle, y = height, s = distance behind the foremost point of the nose, all in metres.
// It is put together from curves that run through measured points and rounded into each other, so the skin has no seams and its normals are exact: that is what keeps the reflections in black paint calm.
// Rays from a line inside the car find the skin; glass, lamps, wheel openings and air intake are then cut out of it along curves drawn in side, front or top view.
import * as THREE from 'three';
import { Kit, at, rounded } from './kit.js'; import { rng } from '../sdf.js';

/* ------------------------------------------------------------------ curves and blends */
// natural cubic spline through [t, value] points: no jump in curvature; goes on straight beyond its ends
export function curve(P) {
  const n = P.length, x = P.map((p) => p[0]), a = P.map((p) => p[1]), h = [], m = [0], z = [0], b = [], c = new Array(n).fill(0), d = [];
  for (let i = 0; i < n - 1; i++) h[i] = x[i + 1] - x[i];
  for (let i = 1; i < n - 1; i++) { const l = 2 * (x[i + 1] - x[i - 1]) - h[i - 1] * m[i - 1]; m[i] = h[i] / l; z[i] = (3 * ((a[i + 1] - a[i]) / h[i] - (a[i] - a[i - 1]) / h[i - 1]) - h[i - 1] * z[i - 1]) / l; }
  for (let j = n - 2; j >= 0; j--) { c[j] = z[j] - m[j] * c[j + 1]; b[j] = (a[j + 1] - a[j]) / h[j] - (h[j] * (c[j + 1] + 2 * c[j])) / 3; d[j] = (c[j + 1] - c[j]) / (3 * h[j]); }
  const e = h[n - 2], end = b[n - 2] + e * (2 * c[n - 2] + 3 * d[n - 2] * e);
  return (t) => { if (t <= x[0]) return a[0] + b[0] * (t - x[0]); if (t >= x[n - 1]) return a[n - 1] + end * (t - x[n - 1]); let i = 0; while (t > x[i + 1]) i++; const u = t - x[i]; return a[i] + u * (b[i] + u * (c[i] + u * d[i])); };
}
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), mix = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * t * (t * (6 * t - 15) + 10); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * h * k) / 6; }, smax = (a, b, k) => -smin(-a, -b, k); // rounded union and intersection, smooth to the second derivative

/* ------------------------------------------------------------------ the measured curves */
export const LEN = 4.98, WID = 1.96, HIG = 1.436; // the size the curves are drawn in; build() stretches it to spec.js
export const AX = { front: 0.93, rear: 3.89 }; // wheel centres, measured from the nose
export const D = {
  // half width of the flanks at four heights: 0.22, 0.46, 0.70, 0.94
  w0: [[0, 0.926], [0.4, 0.963], [0.93, 0.964], [1.4, 0.925], [2, 0.908], [3, 0.907], [3.5, 0.928], [3.9, 0.96], [4.4, 0.945], [5, 0.844]],
  w1: [[0, 0.946], [0.4, 0.985], [0.93, 0.951], [1.4, 0.958], [2, 0.951], [3, 0.959], [3.5, 0.97], [3.9, 0.984], [4.4, 0.969], [5, 0.866]],
  w2: [[0, 0.9], [0.4, 0.957], [0.93, 0.972], [1.4, 0.925], [2, 0.922], [3, 0.948], [3.5, 0.979], [3.9, 0.982], [4.4, 0.919], [5, 0.772]],
  w3: [[0, 0.809], [0.4, 0.913], [0.93, 0.966], [1.4, 0.953], [2, 0.937], [3, 0.905], [3.5, 0.914], [3.9, 0.926], [4.4, 0.917], [5, 0.817]],
  // height of bonnet, shoulders and tail deck in the middle, and how much lower the skin is 0.45, 0.72 and 0.90 out
  t0: [[0, 0.721], [0.1, 0.771], [0.25, 0.821], [0.5, 0.881], [0.8, 0.92], [1.1, 0.934], [1.4, 0.957], [1.8, 0.966], [2.5, 0.968], [3.5, 0.984], [4.2, 1.029], [4.6, 1.054], [4.85, 1.069], [5, 1.065]],
  t1: [[0, -0.02], [0.25, -0.016], [0.6, -0.01], [1, -0.01], [1.5, -0.011], [2.5, -0.01], [3.5, -0.01], [4.4, -0.01], [5, -0.011]],
  t2: [[0, -0.053], [0.25, -0.043], [0.6, -0.044], [1, -0.043], [1.5, -0.043], [2.5, -0.026], [3.5, -0.015], [4.4, -0.038], [5, -0.054]],
  t3: [[0, -0.116], [0.25, -0.094], [0.6, -0.056], [1, -0.054], [1.5, -0.038], [2.5, -0.009], [3.5, -0.002], [4.4, -0.038], [5, -0.089]],
  // how softly flank and top, cabin and roof, cabin and body, nose, tail and flank run into each other
  kt: [[0, 0.155], [0.5, 0.27], [1.5, 0.305], [3, 0.273], [4, 0.235], [4.6, 0.181], [5, 0.155]],
  kr: [[1.4, 0.131], [2.4, 0.147], [3.5, 0.177], [5, 0.242]],
  ku: [0.012, 0.0498, 3.1, 4.1],
  kf: [0.7668, 0.9274],
  // front and rear face in the middle: how far behind the foremost / before the rearmost point, by height; and how they draw back to the sides
  f: [[0.12, 0.008], [0.2, -0.004], [0.3, -0.006], [0.45, 0.002], [0.58, 0.03], [0.7, 0.083], [0.8, 0.148]],
  fb: [0.288, 0.0404, -0.1442],
  r: [[0.2, 0.034], [0.35, -0.001], [0.5, -0.004], [0.6, 0.007], [0.75, 0.047], [0.9, 0.092], [1, 0.116], [1.1, 0.136]],
  rb: [0.0684, 0.0175, 0.0279],
  // lower edge
  low: [[0, 0.195], [0.3, 0.169], [0.9, 0.16], [1.5, 0.147], [3.4, 0.195], [4, 0.23], [4.6, 0.291], [5, 0.331]],
  // cabin: line of windscreen, roof and rear window in the middle; how much it falls off to the sides; half width at height 0.98; how it leans in
  c: [[0.5, 0.08], [0.9, 0.647], [1.15, 0.903], [1.42, 1.057], [1.7, 1.182], [2, 1.293], [2.25, 1.362], [2.5, 1.402], [2.8, 1.431], [3.1, 1.434], [3.5, 1.408], [3.9, 1.335], [4.3, 1.224], [4.6, 1.115], [4.85, 1.015], [5, 0.921], [5.2, 0.687], [5.5, 0.082]],
  cr: [[1.4, 0.189], [2, 0.145], [2.4, 0.071], [3, 0.082], [3.5, 0.114], [4, 0.175], [4.5, 0.235], [5, 0.262]],
  g: [[1.2, 0.728], [1.6, 0.803], [2, 0.828], [2.5, 0.828], [3, 0.829], [3.5, 0.793], [4, 0.737], [4.5, 0.648], [5, 0.538]],
  lean: [0.2751, 0.2549],
};
/* ------------------------------------------------------------------ the body as one function */
export function shape(D) {
  const C = Object.fromEntries(['w0', 'w1', 'w2', 'w3', 't0', 't1', 't2', 't3', 'f', 'r', 'low', 'c', 'cr', 'g', 'kt', 'kr'].map((k) => [k, curve(D[k])])), { fb, rb, lean, ku, kf } = D;
  const Q = [0, 0.45, 0.72, 0.90].map((v) => v * v);
  const flank = (y, s) => { const t = (y - 0.22) / 0.24, a = t - 1, b = t - 2, c = t - 3; return (-C.w0(s) * a * b * c) / 6 + (C.w1(s) * t * b * c) / 2 - (C.w2(s) * t * a * c) / 2 + (C.w3(s) * t * a * b) / 6; };
  const L1 = (Q[1] - Q[0]) * (Q[1] - Q[2]) * (Q[1] - Q[3]), L2 = (Q[2] - Q[0]) * (Q[2] - Q[1]) * (Q[2] - Q[3]), L3 = (Q[3] - Q[0]) * (Q[3] - Q[1]) * (Q[3] - Q[2]);
  const top = (X, s) => { const a = X * X, b = a - Q[1], c = a - Q[2], d = a - Q[3]; return C.t0(s) + a * ((C.t1(s) * c * d) / L1 + (C.t2(s) * b * d) / L2 + (C.t3(s) * b * c) / L3); };
  const bow = (X, k) => { const q = X * X; return [q * (k[0] + q * (k[1] + q * q * k[2])), Math.hypot(1, X * (2 * k[0] + q * (4 * k[1] + 8 * q * q * k[2])))]; };
  const tub = (X, y, s) => { // everything below the windows, with bonnet and tail
    const f = bow(X, fb), r = bow(X, rb); let d = X - flank(y, s);
    d = smax(d, (C.f(y) + f[0] - s) / f[1], kf[0]); d = smax(d, (s - LEN + C.r(y) + r[0]) / r[1], kf[1]);
    d = smax(d, (y - top(Math.min(X, 1.0), s)) * 0.96, Math.max(0.02, C.kt(clamp(s, 0, 5)))); return smax(d, C.low(s) - y, 0.05); };
  const cabin = (X, y, s) => { const t = y - 0.98, u = Math.min(0, t + 0.05); return smax(smax((X - C.g(s) + lean[0] * t + lean[1] * t * t - 8 * u * u * u) * 0.89, (y - C.c(s) + C.cr(s) * X * X) * 0.9, Math.max(0.02, C.kr(clamp(s, 1.4, 5)))), s - LEN + 0.12, 0.1); };
  const body = (X, y, s) => smin(tub(X, y, s), cabin(X, y, s), ku[0] + (ku[1] - ku[0]) * sst(ku[2], ku[3], s));
  return { body, tub, cabin, flank, top, C };
}

/* ------------------------------------------------------------------ skin: rays, cuts, ribbons */
const EYE = 0.50, SA = 0.95, SB = 3.95; // the line inside the car the rays start from: height, first and last place
function cast(f, o, d, a = 0.12, b = 2.6) { // where the ray leaves the body (Illinois method)
  const at = (r) => f(Math.max(0, o[0] + d[0] * r), o[1] + d[1] * r, o[2] + d[2] * r); let fa = at(a), fb = at(b), side = 0; if (fa > 0) return a; if (fb < 0) return b;
  for (let i = 0; i < 40 && b - a > 1e-6; i++) { const c = (a * fb - b * fa) / (fb - fa), fc = at(c); if (Math.abs(fc) < 1e-7) return c; if (fc > 0) { b = c; fb = fc; if (side === 1) fa *= 0.5; side = 1; } else { a = c; fa = fc; if (side === -1) fb *= 0.5; side = -1; } } return (a * fb - b * fa) / (fb - fa);
}
const H = 0.0015, len = (v) => Math.hypot(v[0], v[1], v[2]), add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function normal(f, X, y, s) { const x = Math.abs(X), n = [f(x + H, y, s) - (x > H ? f(x - H, y, s) : f(H - x, y, s)), f(x, y + H, s) - f(x, y - H, s), f(x, y, s + H) - f(x, y, s - H)], l = len(n); if (x < 1e-6) n[0] = 0; return [n[0] / l, n[1] / l, n[2] / l]; }
function settle(f, p) { for (let i = 0; i < 3; i++) { const n = normal(f, ...p), a = add(p, n, H), b = add(p, n, -H), g = (f(a[0], a[1], a[2]) - f(Math.abs(b[0]), b[1], b[2])) / (2 * H), d = f(...p) / g; p = add(p, n, -d); p[0] = Math.max(0, p[0]); } return p; } // back onto the skin
export function skin(F) { // half the car as one net: columns round the plan outline, rows from the lower edge up to the middle line; one row follows the line where the windows meet the doors
  const f = F.body, low = F.C.low, cols = [], NF = 36, NS = 74, NR = 26, P = [], N = [], T = [], rows = 62;
  for (let i = 0; i < NF; i++) cols.push([SA, (i / NF) * 90]); for (let i = 0; i < NS; i++) cols.push([mix(SA, SB, i / NS), 90]); for (let i = 0; i <= NR; i++) cols.push([SB, 90 + (i / NR) * 90]);
  const belt = (s) => { let a = 0.30, b = 0.80; for (let i = 0; i < 16; i++) { const t = (a + b) / 2, q = cast(f, [0, EYE, s], [Math.cos(t), Math.sin(t), 0]), v = [q * Math.cos(t), EYE + q * Math.sin(t), s]; if (F.cabin(...v) > F.tub(...v)) a = t; else b = t; } return (a + b) / 2; }, b0 = belt(1.58), b1 = belt(SB);
  for (const [so, deg] of cols) {
    const p = (deg * Math.PI) / 180, sn = deg === 180 ? 0 : Math.sin(p), cs = Math.cos(p); let r = 0.95, lo = 0; for (let k = 0; k < 4; k++) { lo = Math.atan2(low(so - cs * r) + 0.004 - EYE, r); const q = cast(f, [0, EYE, so], [Math.cos(lo) * sn, Math.sin(lo), -Math.cos(lo) * cs]); r = q * Math.cos(lo); }
    const w = deg < 90 || so < 1.58 ? b0 : deg > 90 ? b1 : belt(so), L = [[0, lo], [20, w - 0.17], [27, w - 0.03], [29, w - 0.007], [30, w], [31, w + 0.007], [33, w + 0.035], [47, 0.94], [52, 1.09], [rows, Math.PI / 2]];
    for (let j = 0, i = 0; j <= rows; j++) { while (j > L[i + 1][0]) i++; const t = mix(L[i][1], L[i + 1][1], (j - L[i][0]) / (L[i + 1][0] - L[i][0])), d = [j === rows ? 0 : Math.cos(t) * sn, Math.sin(t), j === rows ? 0 : -Math.cos(t) * cs], q = cast(f, [0, EYE, so], d), v = [d[0] * q, EYE + d[1] * q, so + d[2] * q]; P.push(v); N.push(normal(f, ...v)); }
  }
  for (let i = 0; i < cols.length - 1; i++) for (let j = 0; j < rows; j++) { const a = i * (rows + 1) + j, b = a + rows + 1; if (j === rows - 1) { T.push([a, b, a + 1]); if (Math.abs(P[a + 1][2] - P[b + 1][2]) > 1e-6) T.push([b, b + 1, a + 1]); } else T.push([a, b, b + 1], [a, b + 1, a + 1]); }
  return { P, N, T, f, rows, cols: cols.length };
}
export function cut(m, g) { // splits a net along the line g = 0: [where g < 0, where g > 0]; both halves keep sharing the points
  const { P, N, f } = m, G = new Map(), val = (i) => { let v = G.get(i); if (v === undefined) { v = g(...P[i]); if (Math.abs(v) < 1e-7) v = 1e-7; G.set(i, v); } return v; }, E = new Map(), A = [], B = [];
  const edge = (a, b) => { const key = a < b ? a * 1e6 + b : b * 1e6 + a; if (E.has(key)) return E.get(key); let ga = val(a), gb = val(b), ta = 0, tb = 1, t = ga / (ga - gb), q; for (let k = 0; k < 4; k++) { q = settle(f, P[a].map((v, i) => mix(v, P[b][i], t))); const gq = g(...q); if (Math.abs(gq) < 1e-5) break; if (gq > 0 === gb > 0) { tb = t; gb = gq; } else { ta = t; ga = gq; } t = ta + ((tb - ta) * ga) / (ga - gb); } P.push(q); N.push(normal(f, ...q)); G.set(P.length - 1, 0); E.set(key, P.length - 1); return P.length - 1; };
  for (const t of m.T) { const v = t.map(val), n = v.filter((x) => x < 0).length; if (n === 3) A.push(t); else if (n === 0) B.push(t); else { const k = v.findIndex((x) => (n === 1 ? x < 0 : x > 0)), a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3], p = edge(a, b), q = edge(a, c); (n === 1 ? A : B).push([a, p, q]); (n === 1 ? B : A).push([p, b, c], [p, c, q]); } }
  return [{ ...m, T: A }, { ...m, T: B }];
}
// a closed outline with rounded corners, points [u, v, radius]; gives its distance function (negative inside) and the drawn points
export function outline(pts, seg = 6) {
  const Q = [], n = pts.length; for (let i = 0; i < n; i++) { const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], r = p[2] || 0; if (!r) { Q.push([p[0], p[1]]); continue; } const u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), t = Math.min(r, lu * 0.48, lv * 0.48); for (let k = 0; k <= seg; k++) { const w = k / seg, A = (1 - w) ** 2 * (t / lu), B = w * w * (t / lv); Q.push([p[0] + u[0] * A + v[0] * B, p[1] + u[1] * A + v[1] * B]); } }
  const lo = [0, 1].map((k) => Math.min(...Q.map((q) => q[k])) - 0.12), hi = [0, 1].map((k) => Math.max(...Q.map((q) => q[k])) + 0.12);
  const d = (x, y) => { if (x < lo[0] || y < lo[1] || x > hi[0] || y > hi[1]) return 0.12; let m = 1e9, inside = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const [x1, y1] = Q[j], [x2, y2] = Q[i], ex = x2 - x1, ey = y2 - y1, w = clamp(((x - x1) * ex + (y - y1) * ey) / (ex * ex + ey * ey || 1)), dx = x - x1 - ex * w, dy = y - y1 - ey * w; m = Math.min(m, dx * dx + dy * dy); if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside; } return inside ? -Math.sqrt(m) : Math.sqrt(m); };
  return { d, Q };
}
const along = (fn, a, b, n) => Array.from({ length: n + 1 }, (_, i) => fn(mix(a, b, i / n)));

/* ------------------------------------------------------------------ edges measured on the skin */
const E = {
  cowl: curve([[0, 1.25], [0.25, 1.264], [0.5, 1.329], [0.65, 1.395], [0.757, 1.472]]), header: curve([[0, 2.173], [0.3, 2.191], [0.55, 2.236], [0.672, 2.285]]), roof: curve([[0, 2.357], [0.3, 2.373], [0.53, 2.396]]), hatch: curve([[0, 3.793], [0.3, 3.791], [0.5, 3.774], [0.6, 3.75]]),
  winTop: curve([[1.62, 0.965], [1.75, 1.054], [2.2, 1.259], [2.7, 1.356], [3.2, 1.335], [3.6, 1.27], [3.84, 1.195]]), winLow: curve([[1.56, 0.93], [2.3, 0.969], [3.0, 1.013], [3.5, 1.056], [3.84, 1.105]]),
  bonnet: curve([[0.42, 0.744], [0.7, 0.782], [1.0, 0.806], [1.3, 0.818], [1.47, 0.795]]), boot: curve([[3.76, 0.655], [3.95, 0.672], [4.2, 0.66], [4.6, 0.686], [4.76, 0.684]]),
};
/* ------------------------------------------------------------------ the car */
export function build({ M, S }) {
  const c = S.carRight, F = shape(D), f = F.body, L = c.front - c.rear, base = new THREE.Matrix4().makeTranslation(c.x, 0, (c.front + c.rear) / 2).multiply(new THREE.Matrix4().makeRotationY(c.yaw || 0)).multiply(new THREE.Matrix4().makeScale(c.w / WID, c.h / HIG, L / LEN)), k = new Kit(base), at0 = (p, q = 1) => [q * p[0], p[1], LEN / 2 - p[2]], R = rng(23);
  const paint = M.carPaint.clone(), glass = M.carGlass.clone(), screen = M.carGlass.clone(), lens = M.carGlass.clone(), satin = M.chrome.clone(), rubber = M.rubber, soft = M.tint;
  paint.specularIntensity = 0.45; Object.assign(screen, { transparent: true, opacity: 0.66 }); Object.assign(lens, { transparent: true, opacity: 0.30 }); lens.color.set('#9aa6b0'); satin.color.set('#a6aaae'); satin.roughness = 0.3; screen.userData.noShadow = lens.userData.noShadow = true;
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o }), trim = mat('#070708', { roughness: 0.42 }), silver = mat('#c3c7ca', { roughness: 0.38, metalness: 0.22 }), gap = mat('#030303', { roughness: 1 }), lining = mat('#1a1b1d', { roughness: 1, side: THREE.BackSide }), housing = mat('#87919a', { roughness: 0.42, metalness: 0.2, emissive: '#20262c' }), pale = mat('#f1f5f7', { roughness: 0.4, emissive: '#5a646c' }), red = mat('#3a0508', { roughness: 0.12, emissive: '#120102' }), plush = mat('#ea7f1e', { roughness: 1, emissive: '#6a2d06' });
  // triangles of the right half (car's own coordinates), laid out for both sides
  const lay = (m, V, N, T, lift = 0, sides = [1, -1]) => { const n = T.length * 9 * sides.length, pos = new Float32Array(n), nor = new Float32Array(n); let o = 0; for (const q of sides) for (const t of T) { const [a, b, d] = t, e = add(V[b], V[a], -1), g = add(V[d], V[a], -1), x = cross(e, g), nn = N[a], w = x[0] * nn[0] + x[1] * nn[1] + x[2] * nn[2], I = (w < 0) === (q > 0) ? t : [a, d, b]; for (const i of I) { const p = V[i], r = N[i]; pos[o] = q * (p[0] + r[0] * lift); pos[o + 1] = p[1] + r[1] * lift; pos[o + 2] = LEN / 2 - p[2] - r[2] * lift; nor[o] = q * r[0]; nor[o + 1] = r[1]; nor[o + 2] = -r[2]; o += 3; } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); k.add(m, g); };
  const net = (m, a, lift = 0) => a.T.length && lay(m, a.P, a.N, a.T, lift);
  const onSide = (s, y) => [cast(f, [0, y, s], [1, 0, 0], 0.1, 1.4), y, s], onTop = (X, s) => [X, EYE + cast(f, [X, EYE, s], [0, 1, 0], 0.05, 1.3), s], onNose = (X, y) => [X, y, 1.2 - cast(f, [X, y, 1.2], [0, 0, -1], 0.05, 1.6)], onTail = (X, y) => [X, y, 3.8 + cast(f, [X, y, 3.8], [0, 0, 1], 0.05, 1.6)];
  const ribbon = (m, P, w, lift = 0.0012) => { const V = [], N = [], T = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], n = normal(f, ...p), x = cross(add(b, a, -1), n), l = len(x); for (const e of [-0.5, 0.5]) { const q = settle(f, add(p, x, (e * w) / l).map((v, j) => (j ? v : Math.max(0, v)))), r = normal(f, ...q); V.push(add(q, r, lift)); N.push(r); } if (i) T.push([2 * i - 2, 2 * i, 2 * i + 1], [2 * i - 2, 2 * i + 1, 2 * i - 1]); }); lay(m, V, N, T); }; // a strip that lies on the skin
  const bowl = (m, a, depth, dir) => { const id = new Map(), V = [], N = [], T = a.T.map((t) => t.map((i) => { if (!id.has(i)) { id.set(i, V.length); V.push(add(a.P[i], dir, depth(a.P[i]))); N.push([0, 0, 0]); } return id.get(i); })); for (const [i, j, l] of T) { let x = cross(add(V[j], V[i], -1), add(V[l], V[i], -1)); if (x[0] * dir[0] + x[1] * dir[1] + x[2] * dir[2] > 0) x = x.map((v) => -v); for (const q of [i, j, l]) N[q] = add(N[q], x); } N.forEach((n, i) => { const l = len(n) || 1; N[i] = n.map((v) => v / l); }); lay(m, V, N, T); }; // a hollow set into the skin
  const tube = (m, P, r, o = {}) => { for (const q of [1, -1]) k.tube(m, P.map((p) => at0(p, q)), r, o); };

  let m = skin(F), a, b; const net0 = m;
  { const V = [], N = [], T = [], n = net0.rows + 1; for (let i = 0; i < net0.cols; i++) { const p = net0.P[i * n], w = [AX.front, AX.rear].some((s) => Math.abs(p[2] - s) < 0.42) ? Math.min(p[0], 0.62) : p[0]; V.push([w, p[1], p[2]], [0, p[1], p[2]]); N.push([0, -1, 0], [0, -1, 0]); if (i) T.push([2 * i - 2, 2 * i, 2 * i + 1], [2 * i - 2, 2 * i + 1, 2 * i - 1]); } lay(gap, V, N, T); } // underside
  const RA = 0.383, YA = 0.36; for (const s0 of [AX.front, AX.rear]) { // wheel openings with a lip and a dark housing
    [, m] = cut(m, (X, y, s) => (X > 0.5 ? Math.hypot(s - s0, y - YA) - RA : 0.2)); const V = [], N = [], T = [], Vl = [], Nl = [], Tl = []; const ring = along((t) => t, -0.56, Math.PI + 0.56, 40);
    ring.forEach((t, i) => { const e = [Math.cos(t), Math.sin(t)], p = onSide(s0 + RA * e[0], YA + RA * e[1]), n = [0, -e[1], -e[0]]; for (const [x, r] of [[p[0], RA], [p[0] - 0.014, RA - 0.004]]) { Vl.push([x, YA + r * e[1], s0 + r * e[0]]); Nl.push(x === p[0] ? [0.75, n[1] * 0.66, n[2] * 0.66] : n); } for (const x of [p[0] - 0.014, 0.55]) { V.push([x, YA + (RA - 0.004) * e[1], s0 + (RA - 0.004) * e[0]]); N.push(n); } V.push([0.55, YA, s0]); N.push([1, 0, 0]); if (i) { const q = 3 * i; T.push([q - 3, q, q + 1], [q - 3, q + 1, q - 2]); T.push([q - 2, q + 1, q + 2]); Tl.push([2 * i - 2, 2 * i, 2 * i + 1], [2 * i - 2, 2 * i + 1, 2 * i - 1]); } }); lay(gap, V, N, T); lay(paint, Vl, Nl, Tl);
  }
  /* glass */
  const side = outline([...along((s) => [s, E.winLow(s)], 1.60, 3.80, 26), [3.915, 1.125, 0.09], ...along((s) => [s, E.winTop(s)], 3.80, 1.66, 28)]), clear = outline([...along((X) => [X, E.cowl(X) + 0.055], -0.12, 0.66, 14), [0.722, 1.485, 0.12], [0.705, 1.68], [0.683, 1.87], [0.655, 2.05], [0.632, 2.165, 0.05], ...along((X) => [X, E.header(X) - 0.075], 0.58, -0.12, 10)]);
  const canopy = outline([...along((X) => [X, E.cowl(X)], -0.12, 0.757, 18), [0.745, 1.60], [0.731, 1.80], [0.706, 2.0], [0.688, 2.15], [0.672, 2.285], [0.652, 2.39, 0.02], [0.548, 2.40], [0.552, 2.7], [0.556, 3.1], [0.552, 3.5], [0.545, 3.742, 0.03], [-0.12, 3.76]]), rear = outline([[-0.12, 3.832], [0.50, 3.812], [0.585, 3.83, 0.05], [0.592, 4.0], [0.572, 4.24], [0.535, 4.42], [0.462, 4.55, 0.1], [0.36, 4.602], [0.2, 4.642], [-0.12, 4.652]]);
  const cabin = []; [a, m] = cut(m, (X, y, s) => (X > 0.4 ? side.d(s, y) : 0.12)); cabin.push(a); for (const q of [[[2.685, 0.94], [2.765, 0.94], [2.895, 1.40], [2.815, 1.40]], [[3.605, 1.02], [3.628, 1.02], [3.470, 1.34], [3.447, 1.34]]]) { const o = outline(q); [b, a] = cut(a, (X, y, s) => o.d(s, y)); net(trim, b, 0.001); } net(glass, a); [a, m] = cut(m, (X, y, s) => (y > 0.88 ? canopy.d(X, s) : 0.12)); [b, a] = cut(a, (X, y, s) => clear.d(X, s)); net(screen, b); net(glass, a); cabin.push(a); [a, m] = cut(m, (X, y, s) => (y > 0.88 ? rear.d(X, s) : 0.12)); net(glass, a); cabin.push(a);
  cabin.push({ ...m, T: m.T.filter((t) => t.every((i) => m.P[i][1] > 0.93 && m.P[i][2] > 1.3 && m.P[i][2] < 4.6)) }); for (const q of cabin) net(lining, q, -0.012);
  /* head lamps: a plain slim leaf of our own, a pale hollow behind a clear cover, two small lenses and one thin light bar */
  const leaf = outline([[0.458, 0.648, 0.015], [0.60, 0.624, 0.2], [0.79, 0.630, 0.12], [0.882, 0.682, 0.10], [0.893, 0.790, 0.03], [0.80, 0.768, 0.2], [0.62, 0.712, 0.2]]), inL = [-0.24, -0.06, 0.968];
  [a, m] = cut(m, (X, y, s) => (s < 0.95 && X > 0.3 ? leaf.d(X, y) : 0.12)); [b, a] = cut(a, (X, y) => leaf.d(X, y) + 0.009); net(trim, a); net(lens, b, 0.0004); { let [q, r] = cut(b, (X, y) => leaf.d(X, y) + 0.017); const deep = (p) => 0.05 * clamp((-leaf.d(p[0], p[1]) - 0.009) / 0.012); bowl(housing, r, deep, inL); [q, r] = cut(q, (X, y) => leaf.d(X, y) + 0.030); bowl(housing, r, deep, inL); bowl(housing, q, deep, inL); }
  const inLamp = (X, y, z) => add(onNose(X, y), inL, z); tube(pale, along((t) => inLamp(mix(0.55, 0.855, t), 0.651 + 0.040 * t + 0.050 * t * t, 0.022), 0, 1, 8), 0.0055, { n: 6 }); for (const [X, y] of [[0.70, 0.694], [0.79, 0.720]]) for (const q of [1, -1]) { const p = at0(inLamp(X, y, 0.040), q); k.ball(glass, 0.021, ...p, { n: 14 }); k.add(satin, new THREE.TorusGeometry(0.023, 0.0035, 6, 20), at(p[0], p[1], p[2] + 0.006, { ry: q * 0.25 })); }
  /* lower air intake: a plain dark opening with three thin bars */
  const air = outline([[-0.12, 0.222], [0.50, 0.222, 0.02], [0.60, 0.262, 0.03], [0.545, 0.305, 0.03], [-0.12, 0.305]]); [a, m] = cut(m, (X, y, s) => (s < 0.6 ? air.d(X, y) : 0.12)); [b, a] = cut(a, (X, y) => air.d(X, y) + 0.012); const hole = (p) => 0.06 * clamp(-air.d(p[0], p[1]) / 0.012); bowl(gap, a, hole, [0, 0, 1]); bowl(gap, b, hole, [0, 0, 1]); for (const y of [0.243, 0.263, 0.283]) tube(trim, along((X) => add(onNose(X, y), [0, 0, 1], 0.012), 0, 0.555, 10), 0.0035, { n: 5 });
  const slot = outline([[0.630, 0.338, 0.03], [0.79, 0.352, 0.1], [0.868, 0.398, 0.02], [0.855, 0.428, 0.02], [0.77, 0.402, 0.1], [0.640, 0.376, 0.02]]); [a, m] = cut(m, (X, y, s) => (s < 0.8 && X > 0.3 ? slot.d(X, y) : 0.12)); [b, a] = cut(a, (X, y) => slot.d(X, y) + 0.008); for (const q of [a, b]) bowl(gap, q, (p) => 0.045 * clamp(-slot.d(p[0], p[1]) / 0.008), inL);
  /* tail lamps: plain dark red glass round the corners */
  const tail = outline([[0.44, 0.828, 0.02], [0.72, 0.795, 0.1], [0.868, 0.772, 0.03], [0.888, 0.812, 0.03], [0.80, 0.895, 0.08], [0.62, 0.915, 0.1], [0.44, 0.895, 0.02]]); [a, m] = cut(m, (X, y, s) => (s > 4.1 ? tail.d(X, y) : 0.12)); net(red, a, 0.001);
  net(paint, m);
  /* joints and trim: thin strips on the skin */
  const seam = (P, w = 0.0048) => ribbon(gap, P, w), G = 26;
  seam(along((s) => onTop(E.bonnet(s), s), 0.42, 1.47, 40)); { const y = curve([[0, 0.638], [0.2, 0.638], [0.36, 0.640], [0.468, 0.648]]); seam(along((X) => onNose(X, y(X)), 0, 0.468, 20)); }
  const line = (P, n = G) => { const s = curve(P.map((p) => [p[1], p[0]])); return along((y) => onSide(s(y), y), P[0][1], P[P.length - 1][1], n); };
  seam(line([[1.635, 0.265], [1.60, 0.4], [1.585, 0.6], [1.59, 0.8], [1.615, 0.92]])); seam(line([[2.695, 0.262], [2.668, 0.4], [2.66, 0.6], [2.668, 0.8], [2.70, 0.965]])); seam(line([[3.335, 0.265], [3.345, 0.42], [3.47, 0.62], [3.62, 0.78], [3.69, 0.9], [3.70, 0.98], [3.64, 1.07]])); seam(along((s) => onSide(s, 0.262), 1.635, 3.335, 40)); seam(along((s) => onSide(s, 0.777 - 0.9 * Math.max(0, s - 0.64) ** 1.6), 0.60, 0.80, 8));
  seam(along((X) => onTop(X, E.header(X)), 0, 0.672, 18), 0.006); seam(along((X) => onTop(X, E.roof(X)), 0, 0.548, 14), 0.005); seam(along((X) => onTop(X, E.hatch(X)), 0, 0.655, 18), 0.006); seam(along((s) => onTop(E.boot(s), s), 3.75, 4.76, 30)); { const x = curve([[0.647, 0.60], [0.70, 0.655], [0.80, 0.672], [0.93, 0.684]]); seam(along((y) => onTail(x(y), y), 0.647, 0.93, 12)); seam(along((X) => onTail(X, 0.662 - 0.015 * (X / 0.6) ** 2), 0, 0.60, 16)); }
  ribbon(trim, [...side.Q, side.Q[0]].map(([s, y]) => onSide(s, y)), 0.015, 0.0016); ribbon(trim, along((X) => onTop(X, E.cowl(X) - 0.018), 0, 0.752, 24), 0.038, 0.002);
  for (const [s, y, r] of [[2.35, 0.858, 0.017], [3.41, 0.920, 0.013]]) for (const [mm, e, w, l] of [[gap, 0.005, 0.040, 0.0009], [satin, 0, 0.030, 0.0022]]) ribbon(mm, along((t) => onSide(s + mix(-e, 0.22 + e, t), y + r * t), 0, 1, 8), w, l); // flush door handles
  for (const y of [0.372, 0.396]) ribbon(trim, along((X) => onTail(X, y), 0, 0.62, 22), 0.026, 0.002);
  /* mirrors, folded as in the photographs; wipers */
  const pod = (m, shape, p, o = {}, n = 20, e = 0.62) => { const h = Math.round(n * 0.7), g = new THREE.SphereGeometry(1, n, h), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, ...shape(...[a.getX(i), a.getY(i), a.getZ(i)].map((x) => Math.sign(x) * Math.abs(x) ** e))); g.computeVertexNormals(); const N = g.attributes.normal; for (let j = 0; j <= h; j++) { const u = j * (n + 1), v = u + n, w = [0, 1, 2].map((q) => N.getComponent(u, q) + N.getComponent(v, q)), l = len(w) || 1; N.setXYZ(u, ...w.map((x) => x / l)); N.setXYZ(v, ...w.map((x) => x / l)); } k.add(m, g, at(...p, o), o.colour); }; // a soft body: a ball pressed into shape
  for (const q of [1, -1]) { pod(paint, (x, y, z) => { const o = q * x, n = 0.90 + 0.10 * -z, t = y > 0 ? 0.078 * (1 - 0.30 * Math.max(0, o) ** 2) : 0.034; return [x * 0.080 * n, y * t * n - 0.010 * o, z * 0.118]; }, at0([0.912, 0.999, 1.845], q), { ry: q * 0.08 }, 28, 0.74); k.box(paint, 0.128, 0.040, 0.095, ...at0([0.864, 0.961, 1.825], q), { round: 0.016, rz: q * 0.05 }); }
  for (const [x0, x1] of [[-0.70, -0.20], [-0.06, 0.52]]) { const P = along((X) => { const p = onTop(Math.abs(X), E.cowl(Math.abs(X)) + 0.036), n = normal(f, ...p); return [X, p[1] + 0.012 * n[1], p[2] + 0.012 * n[2]]; }, x0, x1, 10); k.tube(trim, P.map((p) => at0(p)), 0.0055, { n: 5 }); k.box(trim, 0.09, 0.012, 0.022, ...at0(add(P[2], [0, 0.004, -0.016])), { round: 0.005, rx: 0.4 }); }
  /* wheels: twelve plain slim spokes */
  const r = c.wheel / 2 / (c.h / HIG), spoke = new THREE.BufferGeometry(); { const pr = [[0.040, 0.080, 0.0125, 0.019], [0.13, 0.090, 0.0085, 0.013], [0.246, 0.104, 0.0105, 0.015]], V = []; for (let i = 0; i < 2; i++) { const [A, B] = [pr[i], pr[i + 1]], s = ([R0, h, w, wb], e) => [[R0, h, -w * e], [R0, h - 0.030, -wb * e]], [a0, a1] = s(A, 1), [b0, b1] = s(B, 1), [c0, c1] = s(A, -1), [d0, d1] = s(B, -1); for (const Q of [[a0, b0, d0, c0], [a1, b1, b0, a0], [c0, d0, d1, c1]]) V.push(...Q[0], ...Q[2], ...Q[1], ...Q[0], ...Q[3], ...Q[2]); } spoke.setAttribute('position', new THREE.Float32BufferAttribute(V.flat(), 3)); spoke.computeVertexNormals(); }
  for (const s0 of [AX.front, AX.rear]) for (const q of [1, -1]) { const w = new Kit(), p = at0([0.823, r, s0], q); w.lathe(rubber, [[0.246, -0.10], [0.268, -0.118], [0.30, -0.1225], [r - 0.015, -0.115], [r - 0.002, -0.095], [r, -0.06], [r, 0.06], [r - 0.002, 0.095], [r - 0.015, 0.115], [0.30, 0.1225], [0.277, 0.119], [0.264, 0.108], [0.262, 0.088]], 0, 0, 0, { n: 48 }); w.lathe(silver, [[0.234, -0.10], [0.234, 0.03], [0.240, 0.085], [0.245, 0.104], [0.252, 0.115], [0.2585, 0.112], [0.2590, 0.088]].reverse(), 0, 0, 0, { n: 48 }); for (let i = 0; i < 12; i++) w.add(silver, spoke, new THREE.Matrix4().makeRotationY((i * Math.PI) / 6)); w.lathe(silver, [[0.056, 0.05], [0.056, 0.080], [0.050, 0.087], [0.030, 0.089], [0.0005, 0.090]], 0, 0, 0, { n: 24 }); w.cyl(silver, 0.158, 0.158, 0.02, 0, 0.018, 0, { n: 36 }); w.cyl(gap, 0.233, 0.233, 0.01, 0, -0.03, 0, { n: 32 }); w.box(trim, 0.07, 0.05, 0.17, 0.125, 0.025, 0, { round: 0.012 });
    const spin = new THREE.Matrix4().makeRotationY(0.13 + 0.21 * (s0 > 2)); for (const [mm, list] of w.parts) for (const g of list) { g.applyMatrix4(spin); if (mm === silver && g.index) g.toNonIndexed(); k.add(mm, g, at(...p, { rz: (-q * Math.PI) / 2 })); } }
  /* inside: seats, dash, steering wheel, mirror, and the soft orange ball on its string */
  const box = (w, h, d, p, o) => k.box(soft, w, h, d, ...at0(p), o), dk = '#17181a', md = '#28292c', lt = '#3f4145'; box(1.40, 0.10, 0.46, [0, 0.905, 1.74], { round: 0.045, colour: dk }); box(1.36, 0.34, 0.12, [0, 0.76, 1.95], { round: 0.05, colour: dk }); box(1.30, 0.04, 2.3, [0, 0.55, 3.0], { colour: '#101113' }); box(0.24, 0.20, 0.9, [0, 0.68, 2.45], { round: 0.04, colour: dk });
  for (const X of [-0.37, 0.37]) { pod(soft, (x, y, z) => [x * 0.25, y * 0.08, z * 0.26], at0([X, 0.66, 2.42]), { colour: md }, 14); pod(soft, (x, y, z) => [x * 0.245 * (1 - 0.13 * y), y * 0.32, z * 0.075 - 0.02 * x * x], at0([X, 0.88, 2.73]), { rx: -0.20, colour: md }); pod(soft, (x, y, z) => [x * 0.125 * (1 + 0.12 * y), y * 0.20, z * 0.03], at0([X, 0.93, 2.665]), { rx: -0.20, colour: lt }, 14); pod(soft, (x, y, z) => [x * 0.135 * (1 - 0.12 * y), y * 0.115, z * 0.055], at0([X, 1.165, 2.80]), { rx: -0.16, colour: md }, 16, 0.75); } box(1.24, 0.55, 0.16, [0, 0.86, 3.62], { round: 0.07, rx: -0.3, colour: dk });
  { const p = at0([0.385, 0.895, 2.06]); k.add(trim, new THREE.TorusGeometry(0.18, 0.0145, 8, 40), at(...p, { rx: -0.42 })); k.ball(trim, 0.055, ...p, { n: 14 }); for (const t of [0, 2.4, -2.4]) k.rod(trim, p, [p[0] + 0.17 * Math.cos(t + Math.PI / 2 + (t ? 0 : Math.PI)), p[1] + 0.17 * Math.sin(t + Math.PI / 2 + (t ? 0 : Math.PI)) * 0.91, p[2] - 0.17 * Math.sin(t + Math.PI / 2 + (t ? 0 : Math.PI)) * 0.41], 0.012); }
  k.box(soft, 0.245, 0.066, 0.03, ...at0([-0.004, 1.236, 2.05]), { round: 0.012, colour: '#4a4d51' }); k.rod(trim, at0([-0.004, 1.26, 2.06]), at0([-0.004, 1.32, 2.10]), 0.010); const B = [0.004, 1.052, 2.05], br = 0.040; k.rod(gap, at0([0.004, 1.21, 2.045]), at0([B[0], B[1] + br, B[2]]), 0.0016, { n: 5 }); k.ball(plush, br * 0.93, ...at0(B), { n: 18 });
  for (let i = 0; i < 420; i++) { const y = 1 - (2 * (i + 0.5)) / 420, t = i * 2.39996, h = Math.sqrt(1 - y * y), d = new THREE.Vector3(h * Math.cos(t) + 0.35 * (R() - 0.5), y + 0.35 * (R() - 0.5), h * Math.sin(t) + 0.35 * (R() - 0.5)).normalize(), p = at0(B); k.rod(plush, [p[0] + d.x * br * 0.85, p[1] + d.y * br * 0.85, p[2] + d.z * br * 0.85], [p[0] + d.x * br * (1.08 + 0.12 * R()), p[1] + d.y * br * (1.08 + 0.12 * R()), p[2] + d.z * br * (1.08 + 0.12 * R())], 0.0034, { r1: 0.0008, n: 3, open: true }); } // fuzz
  return { group: k.group(), shiny: [paint, glass, screen, lens, satin, silver], mirror: [c.x, 0.9, c.front + 0.35] };
}
