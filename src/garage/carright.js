// OWNER OF THIS FILE: carright. The car in the right bay: a long, low black four-door fastback, nose to the street.
// Outline, proportions and stance are measured in the owner's photographs. Everything that would be a maker's own styling (badge, nose panel, lamp graphics, window trim, wheel pattern, plate) is left out, plain parts of our own stand in.
//
// How the body is made: ONE smooth function body(X, y, s) is negative inside the car and positive outside. X = distance from the middle, y = height, s = distance behind the foremost point of the nose, all in metres.
// It is put together from curves that run through measured points and rounded into each other, so the skin has no seams and its normals are exact: that is what keeps the reflections in black paint calm.
// Rays from a line inside the car find the skin; glass, lamps, wheel openings and air intake are then cut out of it along curves drawn in side, front or top view.
import * as THREE from 'three';
import { Kit, at } from './kit.js';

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
export const LEN = 4.98, WID = 1.96, HIG = 1.44; // the size the curves are drawn in; build() stretches it to spec.js
export const AX = { front: 0.93, rear: 3.89 }; // wheel centres, measured from the nose
export const D = {
  // half width of the flanks at four heights: 0.22, 0.46, 0.70, 0.94
  w0: [[0, 0.86], [0.4, 0.90], [0.93, 0.925], [1.4, 0.90], [2.0, 0.89], [3.0, 0.895], [3.5, 0.91], [3.9, 0.93], [4.4, 0.90], [5.0, 0.80]],
  w1: [[0, 0.88], [0.4, 0.935], [0.93, 0.965], [1.4, 0.945], [2.0, 0.935], [3.0, 0.94], [3.5, 0.96], [3.9, 0.975], [4.4, 0.955], [5.0, 0.86]],
  w2: [[0, 0.86], [0.4, 0.93], [0.93, 0.965], [1.4, 0.95], [2.0, 0.94], [3.0, 0.945], [3.5, 0.965], [3.9, 0.98], [4.4, 0.96], [5.0, 0.86]],
  w3: [[0, 0.78], [0.4, 0.87], [0.93, 0.915], [1.4, 0.905], [2.0, 0.895], [3.0, 0.90], [3.5, 0.92], [3.9, 0.935], [4.4, 0.91], [5.0, 0.78]],
  // height of bonnet, shoulders and tail deck: in the middle, 0.45 out, 0.72 out, 0.90 out
  t0: [[0, 0.665], [0.1, 0.715], [0.25, 0.765], [0.5, 0.83], [0.8, 0.885], [1.1, 0.93], [1.4, 0.96], [1.8, 0.97], [2.5, 0.97], [3.5, 0.98], [4.2, 1.02], [4.6, 1.045], [4.85, 1.055], [5.0, 1.05]],
  t1: [[0, 0.65], [0.1, 0.70], [0.25, 0.75], [0.5, 0.815], [0.8, 0.87], [1.1, 0.915], [1.4, 0.95], [1.8, 0.965], [2.5, 0.97], [3.5, 0.98], [4.2, 1.01], [4.6, 1.035], [4.85, 1.045], [5.0, 1.04]],
  t2: [[0, 0.62], [0.1, 0.665], [0.25, 0.715], [0.5, 0.79], [0.8, 0.86], [1.1, 0.905], [1.4, 0.935], [1.8, 0.955], [2.5, 0.965], [3.5, 0.98], [4.2, 1.0], [4.6, 1.01], [4.85, 1.01], [5.0, 1.0]],
  t3: [[0, 0.56], [0.1, 0.61], [0.25, 0.68], [0.5, 0.78], [0.8, 0.86], [1.1, 0.90], [1.4, 0.92], [1.8, 0.94], [2.5, 0.95], [3.5, 0.965], [4.2, 0.97], [4.6, 0.965], [4.85, 0.95], [5.0, 0.94]],
  // front and rear face in the middle: how far behind the foremost / before the rearmost point, by height; and how they draw back to the sides
  f: [[0.12, 0.07], [0.2, 0.04], [0.3, 0.015], [0.45, 0.0], [0.58, 0.008], [0.7, 0.045], [0.8, 0.10]], fb: [0.10, 0.05, 0.16],
  r: [[0.2, 0.12], [0.35, 0.05], [0.5, 0.01], [0.6, 0.0], [0.75, 0.02], [0.9, 0.055], [1.0, 0.075], [1.1, 0.09]], rb: [0.10, 0.03, 0.14],
  low: [[0, 0.17], [0.3, 0.18], [0.9, 0.195], [1.5, 0.185], [3.4, 0.19], [4.0, 0.21], [4.6, 0.25], [5.0, 0.28]], // lower edge
  // cabin: line of windscreen, roof and rear window in the middle; how much it falls off to the sides; half width at height 0.98; how it leans in
  c: [[0.5, 0.0], [0.9, 0.55], [1.15, 0.80], [1.42, 0.965], [1.7, 1.12], [2.0, 1.27], [2.25, 1.365], [2.5, 1.42], [2.8, 1.44], [3.1, 1.43], [3.5, 1.385], [3.9, 1.305], [4.3, 1.20], [4.6, 1.11], [4.85, 1.02], [5.0, 0.93], [5.2, 0.70], [5.5, 0.1]],
  cr: [[1.4, 0.30], [2.0, 0.22], [2.4, 0.11], [3.0, 0.09], [3.5, 0.13], [4.0, 0.20], [4.5, 0.26], [5.0, 0.28]],
  g: [[1.2, 0.72], [1.6, 0.80], [2.0, 0.83], [2.5, 0.845], [3.0, 0.84], [3.5, 0.815], [4.0, 0.76], [4.5, 0.69], [5.0, 0.62]],
  lean: [0.40, 0.25],
};
/* ------------------------------------------------------------------ the body as one function */
export function shape(D) {
  const C = Object.fromEntries(['w0', 'w1', 'w2', 'w3', 't0', 't1', 't2', 't3', 'f', 'r', 'low', 'c', 'cr', 'g'].map((k) => [k, curve(D[k])])), { fb, rb, lean } = D;
  const Q = [0, 0.45, 0.72, 0.90].map((v) => v * v);
  const flank = (y, s) => { const t = (y - 0.22) / 0.24, a = t - 1, b = t - 2, c = t - 3; return (-C.w0(s) * a * b * c) / 6 + (C.w1(s) * t * b * c) / 2 - (C.w2(s) * t * a * c) / 2 + (C.w3(s) * t * a * b) / 6; };
  const top = (X, s) => { const q = X * X, a = q - Q[0], b = q - Q[1], c = q - Q[2], d = q - Q[3]; return (C.t0(s) * b * c * d) / ((Q[0] - Q[1]) * (Q[0] - Q[2]) * (Q[0] - Q[3])) + (C.t1(s) * a * c * d) / ((Q[1] - Q[0]) * (Q[1] - Q[2]) * (Q[1] - Q[3])) + (C.t2(s) * a * b * d) / ((Q[2] - Q[0]) * (Q[2] - Q[1]) * (Q[2] - Q[3])) + (C.t3(s) * a * b * c) / ((Q[3] - Q[0]) * (Q[3] - Q[1]) * (Q[3] - Q[2])); };
  const bow = (X, k) => { const q = X * X; return [q * (k[0] + q * (k[1] + q * q * k[2])), Math.hypot(1, X * (2 * k[0] + q * (4 * k[1] + 8 * q * q * k[2])))]; };
  const tub = (X, y, s) => { // everything below the windows, with bonnet and tail
    const f = bow(X, fb), r = bow(X, rb); let d = X - flank(y, s);
    d = smax(d, (C.f(y) + f[0] - s) / f[1], 0.55); d = smax(d, (s - LEN + C.r(y) + r[0]) / r[1], 0.5);
    d = smax(d, (y - top(Math.min(X, 1.0), s)) * 0.96, mix(0.12, 0.26, sst(0.05, 0.6, s)) - 0.10 * sst(4.2, 4.8, s)); return smax(d, C.low(s) - y, 0.05); };
  const cabin = (X, y, s) => { const t = y - 0.98, u = Math.min(0, t + 0.05); return smax(smax((X - C.g(s) + lean[0] * t + lean[1] * t * t - 8 * u * u * u) * 0.89, (y - C.c(s) + C.cr(s) * X * X) * 0.9, 0.22), s - LEN + 0.12, 0.1); };
  const body = (X, y, s) => smin(tub(X, y, s), cabin(X, y, s), mix(0.015, 0.22, sst(3.1, 4.1, s)));
  return { body, tub, cabin, flank, top, C };
}

/* ------------------------------------------------------------------ skin: rays, cuts, ribbons */
const EYE = 0.50, SA = 0.95, SB = 3.95; // the line inside the car the rays start from: height, first and last place
function cast(f, o, d, a = 0.12, b = 2.6) { // where the ray leaves the body (Illinois method)
  const at = (r) => f(Math.max(0, o[0] + d[0] * r), o[1] + d[1] * r, o[2] + d[2] * r); let fa = at(a), fb = at(b), side = 0; if (fa > 0) return a; if (fb < 0) return b;
  for (let i = 0; i < 40 && b - a > 1e-6; i++) { const c = (a * fb - b * fa) / (fb - fa), fc = at(c); if (Math.abs(fc) < 1e-7) return c; if (fc > 0) { b = c; fb = fc; if (side === 1) fa *= 0.5; side = 1; } else { a = c; fa = fc; if (side === -1) fb *= 0.5; side = -1; } } return (a * fb - b * fa) / (fb - fa);
}
const H = 0.0015;
function normal(f, X, y, s) { const x = Math.abs(X), n = [f(x + H, y, s) - (x > H ? f(x - H, y, s) : f(H - x, y, s)), f(x, y + H, s) - f(x, y - H, s), f(x, y, s + H) - f(x, y, s - H)], l = Math.hypot(...n); if (x < 1e-6) n[0] = 0; return [n[0] / l, n[1] / l, n[2] / l]; }
function settle(f, p) { for (let i = 0; i < 3; i++) { const n = normal(f, ...p), g = (f(p[0] + n[0] * H, p[1] + n[1] * H, p[2] + n[2] * H) - f(p[0] - n[0] * H, p[1] - n[1] * H, p[2] - n[2] * H)) / (2 * H), d = f(...p) / g; p = [Math.max(0, p[0] - n[0] * d), p[1] - n[1] * d, p[2] - n[2] * d]; } return p; } // back onto the skin
export function skin(f, low) { // half the car as one net: columns round the plan outline, rows from the lower edge up to the middle line
  const cols = [], NF = 34, NS = 66, NR = 30, P = [], N = [], T = [], rows = 60;
  for (let i = 0; i < NF; i++) cols.push([SA, (i / NF) * 90]); for (let i = 0; i < NS; i++) cols.push([mix(SA, SB, i / NS), 90]); for (let i = 0; i <= NR; i++) cols.push([SB, 90 + (i / NR) * 90]);
  for (const [so, deg] of cols) {
    const p = (deg * Math.PI) / 180, sn = deg === 180 ? 0 : Math.sin(p), cs = Math.cos(p); let r = 0.95, lo = 0; for (let k = 0; k < 4; k++) { lo = Math.atan2(low(so - cs * r) + 0.004 - EYE, r); const q = cast(f, [0, EYE, so], [Math.cos(lo) * sn, Math.sin(lo), -Math.cos(lo) * cs]); r = q * Math.cos(lo); }
    const L = [[0, lo], [22, 0.36], [32, 0.54], [46, 0.93], [51, 1.08], [rows, Math.PI / 2]], e = curve(L);
    for (let j = 0; j <= rows; j++) { const t = j === rows ? Math.PI / 2 : e(j), d = [j === rows ? 0 : Math.cos(t) * sn, Math.sin(t), j === rows ? 0 : -Math.cos(t) * cs], q = cast(f, [0, EYE, so], d), v = [d[0] * q, EYE + d[1] * q, so + d[2] * q]; P.push(v); N.push(normal(f, ...v)); }
  }
  for (let i = 0; i < cols.length - 1; i++) for (let j = 0; j < rows; j++) { const a = i * (rows + 1) + j, b = a + rows + 1; if (j === rows - 1) { T.push([a, b, a + 1]); if (Math.abs(P[a + 1][2] - P[b + 1][2]) > 1e-6) T.push([b, b + 1, a + 1]); } else T.push([a, b, b + 1], [a, b + 1, a + 1]); }
  return { P, N, T, f };
}
export function cut(m, g) { // splits a net along the line g = 0: [where g < 0, where g > 0]; both halves keep sharing the points
  const { P, N, f } = m, G = new Map(), val = (i) => { let v = G.get(i); if (v === undefined) { v = g(...P[i], ...N[i]); if (Math.abs(v) < 1e-7) v = 1e-7; G.set(i, v); } return v; }, E = new Map(), A = [], B = [];
  const edge = (a, b) => { const key = a < b ? a * 1e6 + b : b * 1e6 + a; if (E.has(key)) return E.get(key); let ga = val(a), gb = val(b), ta = 0, tb = 1, t = ga / (ga - gb), q; for (let k = 0; k < 4; k++) { q = settle(f, P[a].map((v, i) => mix(v, P[b][i], t))); const gq = g(...q, ...N[a]); if (Math.abs(gq) < 1e-5) break; if (gq > 0 === gb > 0) { tb = t; gb = gq; } else { ta = t; ga = gq; } t = ta + ((tb - ta) * ga) / (ga - gb); } P.push(q); N.push(normal(f, ...q)); G.set(P.length - 1, 0); E.set(key, P.length - 1); return P.length - 1; };
  for (const t of m.T) { const v = t.map(val), n = v.filter((x) => x < 0).length; if (n === 3) A.push(t); else if (n === 0) B.push(t); else { let k = v.findIndex((x) => (n === 1 ? x < 0 : x > 0)); const [a, b, c] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]], p = edge(a, b), q = edge(a, c); (n === 1 ? A : B).push([a, p, q]); (n === 1 ? B : A).push([p, b, c], [p, c, q]); } }
  return [{ P, N, T: A, f }, { P, N, T: B, f }];
}
// a closed outline with rounded corners, points [u, v, radius]; returns its distance function (negative inside) and the drawn points
export function outline(pts, seg = 7) {
  const Q = [], n = pts.length; for (let i = 0; i < n; i++) { const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], r = p[2] || 0; if (!r) { Q.push([p[0], p[1]]); continue; } const u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), t = Math.min(r, lu * 0.48, lv * 0.48), A = [p[0] + (u[0] / lu) * t, p[1] + (u[1] / lu) * t], B = [p[0] + (v[0] / lv) * t, p[1] + (v[1] / lv) * t]; for (let k = 0; k <= seg; k++) { const w = k / seg; Q.push([(1 - w) ** 2 * A[0] + 2 * w * (1 - w) * p[0] + w * w * B[0], (1 - w) ** 2 * A[1] + 2 * w * (1 - w) * p[1] + w * w * B[1]]); } }
  const d = (x, y) => { let m = 1e9, inside = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const [x1, y1] = Q[j], [x2, y2] = Q[i], ex = x2 - x1, ey = y2 - y1, w = clamp(((x - x1) * ex + (y - y1) * ey) / (ex * ex + ey * ey || 1)), dx = x - x1 - ex * w, dy = y - y1 - ey * w; m = Math.min(m, dx * dx + dy * dy); if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside; } return inside ? -Math.sqrt(m) : Math.sqrt(m); };
  return { d, Q };
}

/* ------------------------------------------------------------------ the car */
export function build({ M, S }) {
  const c = S.carRight, k = new Kit(), F = shape(D), f = F.body, kx = c.w / WID, ky = c.h / HIG, kz = (c.front - c.rear) / LEN, put = (p, m = 1) => [c.x + m * p[0] * kx, p[1] * ky, c.front - p[2] * kz];
  const paint = M.carPaint.clone(), glass = M.carGlass.clone(), clearGlass = M.carGlass.clone(), chrome = M.chrome.clone(), dark = M.black, rubber = M.rubber; paint.side = THREE.DoubleSide; clearGlass.transparent = true; clearGlass.opacity = 0.82;
  const silver = new THREE.MeshStandardMaterial({ color: '#a9adb1', roughness: 0.28, metalness: 0.85 }), pale = new THREE.MeshStandardMaterial({ color: '#c9d2da', roughness: 0.25, metalness: 0.2 });
  // a net of the half car, both sides of it, in the garage's place
  const lay = (mat, m, lift = 0) => { const pos = [], nor = []; for (const side of [1, -1]) for (const t of m.T) { const q = t.map((i) => { const p = m.P[i], n = m.N[i]; return [put([p[0] + n[0] * lift, p[1] + n[1] * lift, p[2] + n[2] * lift], side), [(side * n[0]) / kx, n[1] / ky, -n[2] / kz]]; }), [A, B, C] = q.map((v) => v[0]), e = B.map((v, i) => v - A[i]), g = C.map((v, i) => v - A[i]), w = (e[1] * g[2] - e[2] * g[1]) * q[0][1][0] + (e[2] * g[0] - e[0] * g[2]) * q[0][1][1] + (e[0] * g[1] - e[1] * g[0]) * q[0][1][2]; if (w < 0) q.reverse(); for (const [p, n] of q) { const l = Math.hypot(...n); pos.push(...p); nor.push(n[0] / l, n[1] / l, n[2] / l); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); k.add(mat, g); };
  let m = skin(f, F.C.low), a;
  const R = 0.382, arch = (s0) => (X, y, s) => (X > 0.5 ? Math.hypot(s - s0, y - 0.355) - R : 1);
  for (const s0 of [AX.front, AX.rear]) [, m] = cut(m, arch(s0));
  const side = outline([[1.66, 0.985], [3.62, 1.04, 0.10], [3.74, 1.12, 0.12], [3.45, 1.27, 0.5], [2.75, 1.375, 0.7], [2.2, 1.285, 0.3]]).d;
  [a, m] = cut(m, (X, y, s) => (s > 1.4 && s < 4 && X > 0.45 ? side(s, y) : 1)); lay(glass, a, 0.001);
  const screen = outline([[-0.1, 1.40], [0.45, 1.47, 0.2], [0.75, 1.66, 0.06], [0.565, 2.22, 0.06], [-0.1, 2.16]]).d; [a, m] = cut(m, (X, y, s) => (y > 0.9 ? screen(X, s) : 1)); lay(clearGlass, a, 0.001);
  const back = outline([[-0.1, 3.05], [0.50, 3.1, 0.08], [0.60, 3.9, 0.3], [0.42, 4.35, 0.25], [-0.1, 4.47]]).d; [a, m] = cut(m, (X, y, s) => (y > 0.9 ? back(X, s) : 1)); lay(glass, a, 0.001);
  const lamp = outline([[0.50, 0.66, 0.02], [0.74, 0.665, 0.05], [0.90, 0.75, 0.05], [0.895, 0.83, 0.05], [0.72, 0.775, 0.1]]).d; [a, m] = cut(m, (X, y, s) => (s < 0.75 && X > 0.4 ? lamp(X, y) : 1)); lay(pale, a);
  const air = outline([[-0.1, 0.215], [0.50, 0.215, 0.03], [0.47, 0.30, 0.03], [-0.1, 0.30]]).d; [a, m] = cut(m, (X, y, s) => (s < 0.5 ? air(X, y) : 1)); lay(dark, a);
  lay(paint, m);
  for (const s0 of [AX.front, AX.rear]) for (const q of [1, -1]) { // wheels and their housings
    const r = c.wheel / 2, [x, , z] = put([0.845, 0, s0], q), o = { rz: (-q * Math.PI) / 2 }, w = 0.245; k.cyl(dark, 0.40, 0.40, 0.30, c.x + q * 0.74, r, z, { ...o, n: 40 });
    k.lathe(rubber, [[0.24, -w / 2 + 0.012], [0.30, -w / 2], [r - 0.02, -w / 2 + 0.012], [r, -w / 2 + 0.04], [r, w / 2 - 0.04], [r - 0.02, w / 2 - 0.012], [0.30, w / 2], [0.24, w / 2 - 0.012]], x, r, z, { ...o, n: 40 }); k.cyl(dark, 0.245, 0.245, 0.10, x, r, z, { ...o, n: 32 });
    for (let i = 0; i < 10; i++) k.box(silver, 0.032, 0.24, 0.022, x + q * (w / 2 - 0.02), r + Math.cos((i * Math.PI) / 5) * 0.13, z + Math.sin((i * Math.PI) / 5) * 0.13, { rx: (i * Math.PI) / 5, order: 'XYZ' }); k.cyl(silver, 0.05, 0.05, 0.03, x + q * (w / 2 - 0.015), r, z, { ...o, n: 20 });
    k.add(silver, new THREE.TorusGeometry(0.247, 0.010, 8, 40), at(x + q * (w / 2 - 0.012), r, z, { ry: Math.PI / 2 }));
  }
  for (const q of [1, -1]) { const p = put([1.0, 1.03, 1.74], q); k.box(paint, 0.20, 0.13, 0.10, ...p, { round: 0.045, ry: q * 0.15 }); k.box(dark, 0.12, 0.03, 0.05, ...put([0.88, 0.985, 1.72], q)); }
  return { group: k.group(), shiny: [paint, glass, clearGlass, chrome, silver], mirror: [c.x, 0.9, c.front + 0.35] };
}
