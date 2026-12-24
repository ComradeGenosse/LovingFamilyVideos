// OWNER OF THIS FILE: carleft. The compact black coupe in the left bay, rear to the street. A plain car of our own with the size, stance and outline of the one in the photographs; no badges, no lettering, no maker's face.
// How it is made: the body is ONE smooth function F(x, y, s) (negative inside), put together from curves that were measured in the photographs: half width of the side, height of bonnet, roof and boot, depth of the rear and the nose, all rounded into each other.
// A net is laid over it, made finer where the surface turns, and cut along exact lines into paint, glass, lamps and dark parts. So everything lies on the same skin and the reflections run through.
// Local axes: x to the right seen from the street, y up, s from the rear bumper towards the nose (z = -s).
import * as THREE from 'three';
import { Kit, at, rounded } from './kit.js';

/* ---------------------------------------------------------------- curves */
// a curve through points [[t, v], …] without overshoot, then softened by a bell of width sig, so that it bends steadily (that is what makes reflections run smoothly)
function curve(P, sig = 0.03, n = 220) {
  const m = P.length, X = P.map((p) => p[0]), Y = P.map((p) => p[1]), h = [], d = []; for (let i = 0; i < m - 1; i++) { h.push(X[i + 1] - X[i]); d.push((Y[i + 1] - Y[i]) / h[i]); }
  const g = X.map((_, i) => (i === 0 ? d[0] : i === m - 1 ? d[m - 2] : d[i - 1] * d[i] <= 0 ? 0 : (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i])));
  const raw = (t) => { if (t <= X[0]) return Y[0] + g[0] * (t - X[0]); if (t >= X[m - 1]) return Y[m - 1] + g[m - 1] * (t - X[m - 1]); let i = 0; while (t > X[i + 1]) i++; const u = (t - X[i]) / h[i], a = 1 - u; return Y[i] * a * a * (1 + 2 * u) + Y[i + 1] * u * u * (3 - 2 * u) + h[i] * (g[i] * u * a * a - g[i + 1] * a * u * u); };
  const a = X[0] - 3 * sig, b = X[m - 1] + 3 * sig, dt = (b - a) / n, T = new Float64Array(n + 3); for (let i = 0; i < n + 3; i++) { const t = a + (i - 1) * dt; if (!sig) { T[i] = raw(t); continue; } let s = 0, w = 0; for (let q = -6; q <= 6; q++) { const e = Math.exp(-q * q / 8); s += e * raw(t + (q / 2) * sig); w += e; } T[i] = s / w; }
  const m0 = (T[2] - T[0]) / (2 * dt), m1 = (T[n + 2] - T[n]) / (2 * dt), v0 = (T[0] + 4 * T[1] + T[2]) / 6, v1 = (T[n] + 4 * T[n + 1] + T[n + 2]) / 6;
  return (t) => { const u = (t - a) / dt; if (u <= 0) return v0 + m0 * (t - a); if (u >= n) return v1 + m1 * (t - b); const i = u | 0, f = u - i, e = 1 - f; return (e * e * e * T[i] + (4 - 6 * f * f + 3 * f * f * f) * T[i + 1] + (4 - 6 * e * e + 3 * e * e * e) * T[i + 2] + f * f * f * T[i + 3]) / 6; };
}
const smax = (a, b, k) => { const h = k - Math.abs(a - b); return h > 0 ? Math.max(a, b) + (h * h * h) / (6 * k * k) : Math.max(a, b); }, smin = (a, b, k) => -smax(-a, -b, k), step = (a, b, t) => { t = (t - a) / (b - a); return t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (t * (6 * t - 15) + 10); };

/* ---------------------------------------------------------------- the shape */
const L = 4.54, WB = 2.74, AX = [0.97, 0.97 + WB], RW = 0.33; // length, wheelbase, the axles, wheel radius
const plan = curve([[0, 0.862], [0.25, 0.888], [0.6, 0.910], [0.97, 0.919], [1.5, 0.905], [2.2, 0.897], [2.9, 0.898], [3.4, 0.905], [3.71, 0.908], [4.05, 0.893], [4.3, 0.862], [4.54, 0.82]], 0.09);
const insetDoor = curve([[0.08, 0.10], [0.16, 0.070], [0.24, 0.034], [0.34, 0.016], [0.46, 0.008], [0.58, 0.001], [0.70, 0.002], [0.80, 0.012], [0.87, 0.027], [0.93, 0.056], [1.0, 0.105], [1.1, 0.19]], 0.018);
const insetHip = curve([[0.08, 0.09], [0.16, 0.060], [0.24, 0.036], [0.34, 0.016], [0.46, 0.006], [0.58, 0], [0.70, 0.000], [0.80, 0.006], [0.87, 0.018], [0.93, 0.040], [1.0, 0.082], [1.1, 0.16]], 0.022);
const spine = curve([[0, 1.028], [0.12, 1.040], [0.35, 1.062], [0.65, 1.085], [1.0, 1.075], [2.0, 1.02], [3.0, 1.0], [3.35, 0.985], [3.6, 0.958], [3.9, 0.906], [4.15, 0.842], [4.35, 0.768], [4.5, 0.68], [4.6, 0.60]], 0.05);
const edge = curve([[0, 0.985], [0.12, 0.990], [0.35, 1.000], [0.65, 1.004], [1.0, 0.992], [1.5, 0.962], [2.2, 0.945], [3.0, 0.932], [3.4, 0.920], [3.7, 0.895], [3.95, 0.845], [4.2, 0.765], [4.4, 0.68], [4.6, 0.58]], 0.06);
const bow = curve([[0, 0], [0.2, 0.004], [0.4, 0.024], [0.55, 0.055], [0.68, 0.105], [0.78, 0.172], [0.86, 0.27], [0.93, 0.42]], 0.03); // the rear seen from above
const lid = curve([[0.12, 0.10], [0.20, 0.062], [0.30, 0.032], [0.37, 0.012], [0.44, 0.002], [0.52, 0], [0.585, 0.004], [0.612, 0.014], [0.628, 0.040], [0.640, 0.092], [0.655, 0.112], [0.70, 0.118], [0.76, 0.112], [0.795, 0.099], [0.86, 0.096], [0.95, 0.100], [1.01, 0.108], [1.1, 0.130]], 0.007); // depth of the rear along the middle: bumper, shelf, boot lid
const wing = curve([[0.12, 0.10], [0.20, 0.055], [0.30, 0.024], [0.38, 0.006], [0.46, 0], [0.56, 0.008], [0.66, 0.026], [0.76, 0.044], [0.86, 0.066], [0.95, 0.092], [1.01, 0.115], [1.1, 0.16]], 0.02); // and beside it, in the wings
const nose = curve([[0, 0], [0.2, 0.006], [0.4, 0.036], [0.55, 0.082], [0.68, 0.155], [0.78, 0.25], [0.86, 0.39], [0.93, 0.60]], 0.03), front = curve([[0.12, 0.10], [0.20, 0.045], [0.30, 0.012], [0.42, 0], [0.55, 0.006], [0.65, 0.030], [0.72, 0.066], [0.80, 0.13]], 0.02);
const roof = curve([[0.30, 0.905], [0.62, 1.068], [0.90, 1.190], [1.20, 1.288], [1.45, 1.339], [1.75, 1.374], [2.10, 1.390], [2.40, 1.381], [2.62, 1.350], [2.85, 1.262], [3.10, 1.135], [3.42, 0.962], [3.70, 0.80]], 0.05), crown = curve([[0.5, 0.20], [1.2, 0.17], [2.1, 0.13], [2.7, 0.17], [3.4, 0.24]], 0.1);
const belt = curve([[0.3, 0.52], [0.62, 0.610], [1.0, 0.700], [1.5, 0.765], [2.2, 0.785], [2.8, 0.768], [3.2, 0.725], [3.6, 0.65]], 0.1), lean = curve([[0.6, 0.42], [1.4, 0.44], [2.4, 0.44], [3.3, 0.44]], 0.1);
const fillet = curve([[0.3, 0.08], [0.7, 0.16], [1.0, 0.17], [1.35, 0.07], [1.7, 0.035], [3.0, 0.035], [3.5, 0.05]], 0.08);
const hypot = Math.sqrt;
function lower(x, y, s) { // everything but the cabin
  const hip = step(1.75, 0.95, s) + step(3.1, 3.8, s) * 0.3, r = s < 2.2 ? AX[0] : AX[1], d = hypot((s - r) * (s - r) + (y - RW) * (y - RW)) - 0.375, w = plan(s) - insetDoor(y) * (1 - hip) - insetHip(y) * hip + 0.010 * Math.exp(-d * d / 0.0022) - 0.012 * step(1.35, 1.8, s) * step(3.25, 2.8, s) * Math.exp(-((y - 0.40) * (y - 0.40)) / 0.010);
  const q = x / 0.80, top = spine(s) - (spine(s) - edge(s)) * q * q * (0.35 + 0.65 * q * q); let f = smax(x - w, y - top, 0.075);
  if (s < 1) { const t = step(0.52, 0.70, x + 0.25 * (y - 0.66)); f = smax(f, bow(x) + lid(y) * (1 - t) + wing(y) * t - s, 0.10); } else if (s > 3.4) f = smax(f, s - (L - nose(x) - front(y)), 0.12);
  return f;
}
const cabin = (x, y, s) => smax((x - belt(s) + lean(s) * (y - 0.93) + 0.22 * (y - 0.93) * (y - 0.93)) * 0.92, (y - roof(s) + crown(s) * x * x) * 0.93, 0.12);
export const F = (x, y, s) => { x = Math.abs(x); const a = lower(x, y, s); return s < 0.2 || s > 3.9 ? a : smin(a, cabin(x, y, s), fillet(s)); };

/* ---------------------------------------------------------------- the net over it */
class Skin {
  constructor() { this.p = []; this.n = []; this.t = []; this.tag = []; }
  normal(x, y, s) { const h = 0.0012, a = F(x + h, y - h, s - h), b = F(x - h, y - h, s + h), c = F(x - h, y + h, s - h), d = F(x + h, y + h, s + h); let nx = a - b - c + d, ny = -a - b + c + d, ns = -a + b - c + d; const l = 1 / Math.hypot(nx, ny, ns); return [nx * l, ny * l, ns * l]; }
  put(x, y, s, mid) { const n = this.normal(x, y, s); if (mid) { n[0] = 0; const l = Math.hypot(n[1], n[2]); n[1] /= l; n[2] /= l; } this.p.push([x, y, s]); this.n.push(n); return this.p.length - 1; }
  settle(q, n) { for (let i = 0; i < 4; i++) { const f = F(q[0], q[1], q[2]); if (Math.abs(f) < 1e-5) break; const g = (F(q[0] + n[0] * 1e-3, q[1] + n[1] * 1e-3, q[2] + n[2] * 1e-3) - f) * 1e3, k = -f / (Math.abs(g) < 0.3 ? 0.3 : g); q[0] += n[0] * k; q[1] += n[1] * k; q[2] += n[2] * k; } return q; }
  base() { // rays from a line inside the car: a fan at the rear, a row along the side, a fan at the nose
    const y0 = 0.55, s0 = 0.80, s1 = 3.72, U = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI / 2; U.push([s0, Math.sin(a), -Math.cos(a)]); } for (let i = 0; i <= 40; i++) U.push([s0 + ((s1 - s0) * i) / 40, 1, 0]); for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI / 2; U.push([s1, Math.cos(a), Math.sin(a)]); }
    const nv = 34, id = []; for (let i = 0; i < U.length; i++) { const [so, dx, ds] = U[i], mid = i === 0 || i === U.length - 1; id.push([]); let r = 0.9; for (let j = 0; j <= nv; j++) { const e = -0.62 + (j / nv) * (Math.PI / 2 + 0.62), c = Math.cos(e), v = Math.sin(e), pole = j === nv; if (pole && (i < 12 || i > 52)) { id[i].push(-1); continue; }
      let a = 0.15, b = 1.35, fa = F(a * c * dx, y0 + a * v, so + a * c * ds); for (let q = 0; q < 7; q++) { const m = (a + b) / 2; if (F(m * c * dx, y0 + m * v, so + m * c * ds) < 0) a = m; else b = m; } r = (a + b) / 2; for (let q = 0; q < 3; q++) { const f = F(r * c * dx, y0 + r * v, so + r * c * ds), g = (F((r + 1e-3) * c * dx, y0 + (r + 1e-3) * v, so + (r + 1e-3) * c * ds) - f) * 1e3; if (Math.abs(g) > 0.2) r -= f / g; }
      id[i].push(this.put(mid || pole ? 0 : r * c * dx, y0 + r * v, so + r * c * ds, mid || pole)); } }
    for (let i = 0; i < 12; i++) id[i][nv] = id[12][nv]; for (let i = 53; i < U.length; i++) id[i][nv] = id[52][nv];
    const tri = (a, b, c) => { if (a !== b && b !== c && a !== c) { this.t.push([a, b, c]); this.tag.push('paint'); } }; for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < nv; j++) { const a = id[i][j], b = id[i + 1][j], c = id[i + 1][j + 1], d = id[i][j + 1]; if ((i + j) % 2) { tri(a, d, b); tri(b, d, c); } else { tri(a, c, b); tri(a, d, c); } } return this;
  }
  refine(lines, passes = 7) {
    const G = this.p.map((q) => lines.map((l) => l.g(q[0], q[1], q[2]))), key = (a, b) => (a < b ? a * 1048576 + b : b * 1048576 + a);
    for (let pass = 0; pass < passes; pass++) {
      const mark = new Map(), seen = new Set(), { p, n } = this, check = (a, b) => { const k = key(a, b); if (seen.has(k)) return; seen.add(k); const A = p[a], B = p[b], l = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); if (l < 0.0045) return; let yes = l > 0.11; if (!yes) { const c = n[a][0] * n[b][0] + n[a][1] * n[b][1] + n[a][2] * n[b][2]; yes = c < 0.9900 || (l > 0.03 && c < 0.9965); } if (!yes && l > 0.016) for (let i = 0; i < lines.length; i++) if (G[a][i] * G[b][i] < 0 && l > lines[i].fine) { yes = true; break; } if (!yes && l > 0.012) yes = Math.abs(F((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2)) > 0.0007; if (yes) mark.set(k, -1); };
      for (const [a, b, c] of this.t) { check(a, b); check(b, c); check(c, a); } if (!mark.size) break;
      const len = (a, b) => (p[a][0] - p[b][0]) ** 2 + (p[a][1] - p[b][1]) ** 2 + (p[a][2] - p[b][2]) ** 2; for (let r = 0; r < 3; r++) for (const [a, b, c] of this.t) { const m = mark.has(key(a, b)) || mark.has(key(b, c)) || mark.has(key(c, a)); if (!m) continue; const x = len(a, b), y = len(b, c), z = len(c, a), k = x >= y && x >= z ? key(a, b) : y >= z ? key(b, c) : key(c, a); if (!mark.has(k)) mark.set(k, -1); }
      const mid = (a, b) => { const k = key(a, b), v = mark.get(k); if (v === undefined) return -1; if (v >= 0) return v; const A = p[a], B = p[b], N = [n[a][0] + n[b][0], n[a][1] + n[b][1], n[a][2] + n[b][2]], l = 1 / Math.hypot(...N), on = A[0] === 0 && B[0] === 0; for (let i = 0; i < 3; i++) N[i] *= l; const q = this.settle([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2], N); if (on) q[0] = 0; const i = this.put(q[0], q[1], q[2], on); G.push(lines.map((l) => l.g(q[0], q[1], q[2]))); mark.set(k, i); return i; };
      const t = [], tag = []; this.t.forEach(([a, b, c], i) => { const g = this.tag[i], add = (...v) => { t.push(v); tag.push(g); }; const x = mid(a, b), y = mid(b, c), z = mid(c, a), m = (x >= 0) + (y >= 0) + (z >= 0); if (!m) return add(a, b, c); if (m === 3) { add(a, x, z); add(x, b, y); add(z, y, c); add(x, y, z); return; }
        if (m === 1) { if (x >= 0) { add(a, x, c); add(x, b, c); } else if (y >= 0) { add(b, y, a); add(y, c, a); } else { add(c, z, b); add(z, a, b); } return; } const two = (a, b, c, x, y) => { add(x, b, y); if (len2(this.p, a, y) < len2(this.p, x, c)) { add(a, x, y); add(a, y, c); } else { add(a, x, c); add(x, y, c); } }; if (x >= 0 && y >= 0) two(a, b, c, x, y); else if (y >= 0) two(b, c, a, y, z); else two(c, a, b, z, x); }); this.t = t; this.tag = tag;
    } return this;
  }
  // cut along g = 0; where(tag) says which pieces it concerns; the pieces with g > 0 become `name`. Returns the border: pairs of points
  cut(g, name, where = () => true) {
    const { p } = this, v = p.map((q) => { const x = g(q[0], q[1], q[2]); return Math.abs(x) < 1e-6 ? 0 : x; }), on = new Map(), t = [], tag = [], border = [], key = (a, b) => (a < b ? a * 1048576 + b : b * 1048576 + a);
    const cross = (a, b) => { const k = key(a, b); if (on.has(k)) return on.get(k); const A = p[a], B = p[b], n = this.n[a].map((x, i) => x + this.n[b][i]), l = 1 / Math.hypot(...n); for (let i = 0; i < 3; i++) n[i] *= l; let lo = 0, hi = 1, fl = v[a], fh = v[b], u = 0.5; for (let i = 0; i < 3; i++) { u = lo + ((hi - lo) * fl) / (fl - fh); const f = g(A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u); if (f * fl > 0) { lo = u; fl = f; } else { hi = u; fh = f; } if (hi - lo < 1e-4 || fl === fh) break; } u = Math.min(0.999, Math.max(0.001, u)); const mid = A[0] === 0 && B[0] === 0, q = this.settle(A.map((x, i) => x + (B[i] - x) * u), n); if (mid) q[0] = 0; const i = this.put(q[0], q[1], q[2], mid); v.push(0); on.set(k, i); return i; };
    this.t.forEach((T, i) => { const w = this.tag[i]; if (!where(w)) { t.push(T); tag.push(w); return; } let [a, b, c] = T; const S = [v[a], v[b], v[c]].map(Math.sign), P = S.filter((x) => x > 0).length, Q = S.filter((x) => x < 0).length, add = (x, y, z, s) => { t.push([x, y, z]); tag.push(s > 0 && name ? name : w); };
      if (!P || !Q) { add(a, b, c, P ? 1 : -1); const z = [a, b, c].filter((x) => v[x] === 0); if (P && z.length === 2) border.push(z); return; }
      if (P + Q === 2) { while (v[a] !== 0) [a, b, c] = [b, c, a]; const m = cross(b, c); add(a, b, m, v[b]); add(a, m, c, v[c]); border.push([a, m]); return; }
      const one = P === 1 ? 1 : -1; while (Math.sign(v[a]) !== one) [a, b, c] = [b, c, a]; const m = cross(a, b), n = cross(a, c); add(a, m, n, v[a]); if (len2(p, m, c) < len2(p, n, b)) { add(m, b, c, v[b]); add(m, c, n, v[b]); } else { add(m, b, n, v[b]); add(n, b, c, v[b]); } border.push([m, n]); });
    this.t = t; this.tag = tag; return { g, border };
  }
}
const len2 = (p, a, b) => (p[a][0] - p[b][0]) ** 2 + (p[a][1] - p[b][1]) ** 2 + (p[a][2] - p[b][2]) ** 2;

/* ---------------------------------------------------------------- lines on the skin (positive inside) */
const box2 = (u, v, r) => { u += r; v += r; const a = Math.max(u, 0), b = Math.max(v, 0); return -(Math.min(Math.max(u, v), 0) + Math.sqrt(a * a + b * b) - r); }; // corner with radius r; u, v: distances over the two edges
const dloTop = curve([[1.02, 1.000], [1.12, 1.075], [1.32, 1.175], [1.60, 1.262], [1.95, 1.305], [2.25, 1.305], [2.50, 1.268], [2.75, 1.165], [2.98, 1.045], [3.14, 0.950]], 0.035), dloLow = curve([[1.0, 0.992], [1.5, 0.972], [2.2, 0.957], [3.2, 0.940]], 0.05);
const sideGlass = (x, y, s) => (s < 0.95 || s > 3.3 || y < 0.9 ? -0.1 : -box2(dloLow(s) - y, (y - dloTop(s)) * 0.85, 0.02) * -1);
const rearSide = curve([[1.0, 0.655], [1.075, 0.632], [1.15, 0.600], [1.25, 0.548], [1.34, 0.490]], 0.02);
const rearGlass = (x, y, s) => { x = Math.abs(x); if (s > 1.62 || s < 0.45) return -0.1; return box2(x - rearSide(y), Math.max(0.640 + 0.22 * x * x - s, s - (1.455 - 0.16 * x * x)), 0.05); };
const screenSide = curve([[0.94, 0.735], [1.05, 0.690], [1.2, 0.622], [1.33, 0.560]], 0.02);
const windscreen = (x, y, s) => { x = Math.abs(x); if (s < 2.45 || s > 3.6) return -0.1; return box2(x - screenSide(y), Math.max(s - (3.36 - 0.42 * x * x), 2.655 - 0.12 * x * x - s), 0.05); };
const arch = (i, r = 0.362) => (x, y, s) => (x < 0.45 || y > 0.9 ? -0.1 : r - Math.hypot(s - AX[i], y - RW));
const hem = curve([[0, 0.200], [0.3, 0.205], [0.55, 0.175], [1.4, 0.165], [3.3, 0.165], [4.1, 0.165], [4.54, 0.180]], 0.05), below = (x, y, s) => hem(s) - y;
const turn = (x, s) => x + 0.9 * Math.max(0, s - 0.06); // way round the rear corner
const lampTop = curve([[0.40, 0.80], [0.52, 0.795], [0.66, 0.822], [0.78, 0.862], [0.90, 0.872], [1.10, 0.866], [1.3, 0.860]], 0.02), lampLow = curve([[0.40, 0.76], [0.50, 0.752], [0.60, 0.716], [0.70, 0.706], [0.95, 0.716], [1.30, 0.735]], 0.02);
const tailLamp = (x, y, s) => { x = Math.abs(x); if (s > 0.6 || y < 0.6 || y > 0.95) return -0.1; const q = turn(x, s); return box2(Math.max(0.485 - q, q - 1.115), Math.max(lampLow(q) - y, y - lampTop(q)), 0.022); };
const darkLow = (x, y, s) => (s < 0.75 ? 0.345 : s > 4.0 ? 0.27 : 0.215) - y;
const headLamp = (x, y, s) => { x = Math.abs(x); if (s < 3.8) return -0.1; const q = x + 0.8 * (L - s); return box2(Math.max(0.52 - x, s < 4.0 ? 1 : 3.98 - s), Math.max(0.615 + 0.10 * (x - 0.5) - y, y - (0.665 + 0.16 * (x - 0.5))), 0.02); };
const mouth = (x, y, s) => { x = Math.abs(x); return s < 4.2 ? -0.1 : box2(x - 0.60, Math.max(0.215 - y, y - 0.335), 0.03); };
const door = (x, y, s) => { if (x < 0.4) return -0.1; return box2(Math.max(1.62 + 0.10 * (y - 0.6) - s, s - (3.10 - 0.05 * (y - 0.6))), 0.24 - y, 0.05); };
const boot = (x, y, s) => { x = Math.abs(x); if (s > 1.0) return -0.1; return y > 0.93 ? box2(x - (0.700 + 0.06 * step(0.62, 0.1, s)), s - (0.625 + 0.22 * x * x), 0.06) : box2(x - (y > 0.71 ? 0.745 : 0.745 - (0.71 - y) * 2.2), 0.643 - y, 0.03); };
const hood = (x, y, s) => { x = Math.abs(x); if (s < 3.1 || y < 0.6) return -0.1; return box2(x - (0.735 - 0.25 * step(3.9, 4.5, s) * 0.3), s - (4.33 - nose(x) * 0.8), 0.06); };
const flap = (x, y, s) => (x < 0.5 ? -0.1 : box2(Math.abs(s - 1.23) - 0.085, Math.abs(y - 0.905) - 0.075, 0.03));

/* ---------------------------------------------------------------- build */
export function build({ M, S }) {
  const c = S.carLeft, sx = c.w / 1.84, sy = c.h / 1.39, sz = (c.rear - c.front) / L, k = new Kit(new THREE.Matrix4().makeTranslation(c.x, 0, c.rear).multiply(new THREE.Matrix4().makeScale(sx, sy, sz)));
  const paint = M.carPaint.clone(), glass = M.carGlass.clone(), chrome = M.chrome.clone(), dark = new THREE.MeshStandardMaterial({ color: '#0b0b0c', roughness: 0.5 }), gap = new THREE.MeshStandardMaterial({ color: '#020202', roughness: 0.9 }), red = new THREE.MeshPhysicalMaterial({ color: '#7a0a0c', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05, emissive: '#3a0304', emissiveIntensity: 0.6 }), clear = new THREE.MeshPhysicalMaterial({ color: '#2a2d30', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04 });
  const list = [[arch(0), 'none', 0.03], [arch(1), 'none', 0.03], [below, 'none', 0.05], [sideGlass, 'glass', 0.03], [rearGlass, 'glass', 0.03], [windscreen, 'glass', 0.03], [tailLamp, 'red', 0.02], [headLamp, 'clear', 0.02], [mouth, 'dark', 0.03], [darkLow, 'dark', 0.05], [boot, '', 0.025], [door, '', 0.03], [hood, '', 0.03], [flap, 'flap', 0.025]].map(([g, name, fine]) => ({ g, name, fine }));
  const sk = new Skin().base().refine(list), edges = list.map((l) => sk.cut(l.g, l.name, (t) => t === 'paint' || (l.name === '' && t === 'paint') || (l.name === 'dark' && t === 'paint')));
  const mats = { paint, glass, red, clear, dark, flap: paint };
  const emit = (name, side) => { const m = mats[name], a = [], b = []; sk.t.forEach((T, i) => { if (sk.tag[i] !== name) return; for (const j of side < 0 ? T : [T[0], T[2], T[1]]) { const q = sk.p[j], n = sk.n[j]; a.push(side * q[0], q[1], -q[2]); b.push(side * n[0], n[1], -n[2]); } }); if (!a.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b), 3)); k.add(m, g); };
  for (const n in mats) for (const side of [1, -1]) emit(n, side);
  // strips along the borders
  const strip = (mat, { g, border }, w, lift, sides = [1, -1]) => { const memo = new Map(), dir = (i) => { if (memo.has(i)) return memo.get(i); const [x, y, s] = sk.p[i], n = sk.n[i], h = 1e-3; let d = [g(x + h, y, s) - g(x - h, y, s), g(x, y + h, s) - g(x, y - h, s), g(x, y, s + h) - g(x, y, s - h)]; const f = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; d = d.map((v, i) => v - f * n[i]); const l = Math.hypot(...d) || 1; d = d.map((v) => v / l); memo.set(i, d); return d; };
    for (const side of sides) { const a = [], b = []; for (const [i, j] of border) { const A = sk.p[i], B = sk.p[j], na = sk.n[i], nb = sk.n[j], da = dir(i), db = dir(j), P = (q, n, d, u) => [side * (q[0] + d[0] * u + n[0] * lift), q[1] + d[1] * u + n[1] * lift, -(q[2] + d[2] * u + n[2] * lift)], v = [P(A, na, da, -w), P(A, na, da, w), P(B, nb, db, w), P(B, nb, db, -w)], N = [na, na, nb, nb].map((n) => [side * n[0], n[1], -n[2]]);
      const e1 = v[1].map((x, q) => x - v[0][q]), e2 = v[2].map((x, q) => x - v[0][q]), cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], up = cr[0] * N[0][0] + cr[1] * N[0][1] + cr[2] * N[0][2] > 0; for (const q of up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { a.push(...v[q]); b.push(...N[q]); } }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a), 3)); G.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b), 3)); k.add(mat, G); } };
  edges.forEach((e, i) => { const n = list[i]; if (n.g === sideGlass || n.g === rearGlass || n.g === windscreen) strip(dark, e, 0.007, 0.0012); else if (n.g === boot || n.g === door || n.g === hood) strip(gap, e, 0.0024, 0.0008); else if (n.g === flap) strip(gap, e, 0.0016, 0.0008, [1]); else if (n.g === tailLamp || n.g === headLamp) strip(gap, e, 0.003, 0.0008); });
  // wheels
  for (const s of AX) for (const d of [1, -1]) wheel(k, M, { dark, chrome }, d * 0.785, s, d);
  k.box(gap, 1.45, 0.02, 4.0, 0, 0.20, -2.27);
  return { group: k.group(), shiny: [paint, glass, chrome, red, clear], mirror: [c.x, 0.9, c.rear + 0.35] };
}
function wheel(k, M, { dark, chrome }, x, s, d) {
  const rim = 0.243, tyre = []; for (const [r, w] of [[rim, -0.095], [rim + 0.03, -0.112], [0.300, -0.114], [0.321, -0.100], [0.330, -0.070], [0.330, 0.070], [0.321, 0.100], [0.300, 0.114], [rim + 0.03, 0.112], [rim, 0.095]]) tyre.push([r, w]);
  const o = { rz: -Math.PI / 2 * d }; k.lathe(M.rubber, tyre, x, RW, -s, { ...o, n: 48 }); k.lathe(dark, [[rim, -0.09], [rim - 0.02, -0.06], [rim - 0.03, 0.06], [rim - 0.004, 0.10], [rim, 0.095]], x, RW, -s, { ...o, n: 40 });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; k.box(dark, 0.022, 0.20, 0.022, x + d * 0.082, RW + Math.cos(a) * 0.135, -s + Math.sin(a) * 0.135, { rx: a }); }
  k.cyl(dark, 0.055, 0.050, 0.05, x + d * 0.075, RW, -s, o); k.cyl(chrome, 0.165, 0.165, 0.018, x + d * 0.01, RW, -s, { ...o, n: 32 }); k.cyl(M.black, 0.36, 0.36, 0.02, x - d * 0.13, RW, -s, { ...o, n: 32 });
}
