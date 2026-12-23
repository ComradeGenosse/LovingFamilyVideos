// What grows where: colour, markings, fur length, how flat it lies and which way it is combed.
import * as H from './head.js';
import { EU } from './head.js';
import { G, LEGS, evalGroup, modelled } from './body.js';
import { white, pale } from './markings.js';
import { flow, tint, eyeTint } from './detail.js';
import { photoTone } from './photo.js';
import { earTone } from './ears.js';
import { COAT } from './config.js';
import { clamp, mix, sstep, noise3 } from './sdf.js';

const lin = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
export const C = Object.fromEntries(Object.entries(COAT).map(([k, v]) => [k, lin(v)]));
export const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const nz = (x, y, z, f) => noise3(x * f, y * f, z * f);
const bump = (a, b) => Math.exp(-(a * a + b * b)), blob = (x, y, z, c, r) => Math.exp(-(((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) / (r * r)));

/* ------------------------------------------------- which part is this? -- */
export function groups(x, y, z) {
  const d = { neck: evalGroup(G.neck, x, y, z) };
  if (y < 0.62) { d.torso = evalGroup(G.torso, x, y, z); d.tail = evalGroup(G.tail, x, y, z); }
  if (y < 0.44) for (const k in LEGS) d[k] = evalGroup(LEGS[k], x, y, z);
  if (y > 0.36 && z > 0.12) { const [hx, hy, hz] = H.toEU(x, y, z), ax = Math.abs(hx); d.head = H.skullForm(ax, hy, hz) * EU; if (hy > -0.12 && hz < 0) d[hx > 0 ? 'earL' : 'earR'] = H.earSheet(ax, hy, hz) * EU; }
  return d;
}
export function soften(d, tau) { let m = 9, s = 0; const w = {}; for (const k in d) m = Math.min(m, d[k]); for (const k in d) { const v = Math.exp(-(d[k] - m) / tau); if (v > 0.004) { w[k] = v; s += v; } } for (const k in w) w[k] /= s; return w; }

/* ------------------------------------------------------------- the face -- */
const WHISKER = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) WHISKER.push([0.610 - c * 0.072 - r * 0.010, -0.615 - r * 0.058 - c * 0.012]); // rows of whisker roots: [z, y]
export const whiskerRoots = WHISKER;
const PHOTO = 1; // how strongly the colour differences measured on the photographs are used
const NEAR = [[0, 0, 1]]; for (const [r, k, w] of [[0.050, 6, 0.8], [0.105, 9, 0.55]]) for (let i = 0; i < k; i++) { const a = ((i + 0.5 * (k & 1)) / k) * 2 * Math.PI; NEAR.push([(r * Math.cos(a)) / 0.70, r * Math.sin(a), w]); } // places round a point of the head: the photographs hold patches of light and sharpening that are not in her coat, so only what a finger's width of coat has in common is kept
const calmTone = (f, th, hz) => { const o = [0, 0, 0]; let s = 0; for (const [u, v, w] of NEAR) { const q = f(th + u, hz + v); s += w; for (let i = 0; i < 3; i++) o[i] += q[i] * w; } return o.map((v) => v / s); };
const SPECKS = [[0.440, -0.605, 0.014, -1, 1], [0.462, -0.590, 0.008, -1, 0.7], [0.431, -0.630, 0.009, -1, 0.7], [0.402, -0.615, 0.008, -1, 0.6], [0.540, -0.441, 0.012, -1, 0.6], [0.590, -0.402, 0.022, -1, 0.35], [0.509, -0.575, 0.012, -1, 0.35], [0.569, -0.574, 0.010, -1, 0.35], [0.481, -0.624, 0.009, -1, 0.5], [0.527, -0.634, 0.008, -1, 0.5], [0.561, -0.635, 0.010, -1, 0.45], [0.511, -0.694, 0.010, -1, 0.35], [0.448, -0.565, 0.008, -1, 0.45], [0.400, -0.554, 0.007, -1, 0.4], [0.655, -0.560, 0.011, -1, 0.4], [0.690, -0.610, 0.010, -1, 0.4], [0.655, -0.640, 0.010, -1, 0.4], [0.660, -0.575, 0.010, 1, 0.45], [0.625, -0.610, 0.009, 1, 0.45], [0.690, -0.640, 0.010, 1, 0.45], [0.640, -0.655, 0.009, 1, 0.45]]; // [forward, up, size, side, strength]
// the bare pink patch: a teardrop that widens toward the leather, a little to her right
const noseFlush = (hx, hy, hz, n1, n2) => { const wide = mix(0.034, 0.086, sstep(0.36, 0.64, hz)), e = (Math.abs(hx + 0.016) + 0.014 * n2 + 0.010 * n1) / wide; return sstep(1.45, 0.45, e) * (0.45 * sstep(0.26, 0.50, hz + 0.03 * n1) + 0.55 * sstep(0.46, 0.66, hz + 0.02 * n1)) * sstep(-0.60, -0.50, hy); };
// where the tan of her cheeks ends below and behind: angle round the head for each distance, traced on the true profile and on the grass photograph (both sides agree)
const CHEEK = H.pchip([-1.30, -1.15, -1.10, -1.045, -0.98, -0.87, -0.76, -0.60, -0.45, -0.32, -0.14, 0.0], [1.02, 1.25, 1.47, 1.71, 1.90, 2.07, 2.17, 2.24, 2.36, 2.45, 2.54, 2.57]);
// where the white of her muzzle ends: distance forward for each angle round the head. Her right side reaches much further back than her left (five photographs agree to a few millimetres)
const MUZ_L = H.pchip([0.20, 0.30, 0.42, 0.56, 0.76, 1.10, 1.40, 1.64, 1.87, 2.05, 2.25, 2.60], [0.285, 0.370, 0.402, 0.462, 0.530, 0.558, 0.572, 0.566, 0.566, 0.552, 0.560, 0.560]);
const MUZ_R = H.pchip([0.37, 0.64, 0.86, 1.20, 1.55, 1.78, 1.98, 2.17, 2.40, 2.70], [0.182, 0.178, 0.172, 0.142, 0.121, 0.115, 0.110, 0.100, 0.085, 0.080]);
function face(hx, hy, hz, n1, n2, E) { // E: place relative to the nearer eye
  const ax = Math.abs(hx), th = H.loftAngle(hx, hy, hz), j1 = 0.030 * n1 + 0.022 * n2;
  let t = lerp3(C.red, C.redLight, clamp(0.36 + 0.13 * n1));
  t = lerp3(t, C.redDeep, 0.26 * sstep(0.25, 0.60, hy) * sstep(-0.35, -0.8, hz));                       // richer over the crown
  t = lerp3(t, C.redDeep, 0.10 * bump((ax - 0.78) / 0.13, (hy - 0.06) / 0.20) * sstep(-0.48, -0.70, hz) + 0.08 * bump((ax - 0.62) / 0.16, (hy - 0.26) / 0.16)); // and at the temples, below the ears
  t = lerp3(t, C.cream, 0.18 * sstep(-0.10, -0.65, hy) * sstep(0.25, -0.15, hz) + (hx < 0 ? 0.30 : 0.18) * bump((ax - 0.56) / 0.20, (hy + 0.42 + 0.05 * n1) / 0.24) * sstep(0.12, -0.10, hz) * sstep(-0.85, -0.55, hz)); // paler cheeks, most of all the right one
  { // paler areas, measured on the photographs; toward the temples both sides are averaged and the borders kept soft, because room light had drawn edges there
    const P = (a, b) => 0.5 * (pale(a, b) + pale(-a, b)), wide = (2 * P(th, hz) + P(th + 0.20, hz) + P(th - 0.20, hz) + P(th, hz + 0.12) + P(th, hz - 0.12) + P(th + 0.32, hz - 0.10) + P(th - 0.32, hz - 0.10) + P(th + 0.32, hz + 0.10) + P(th - 0.32, hz + 0.10)) / 10; t = lerp3(t, C.cream, 0.50 * mix(pale(th, hz), wide, mix(0.35, 1, sstep(0.34, 0.56, ax) * sstep(0.02, -0.28, hz)))); }
  // fine differences measured on the photographs: over the head, and close to each eye
  const near = E ? sstep(0.350, 0.225, Math.max(Math.abs(E.ex), Math.abs(E.ey))) * sstep(-0.10, 0.02, E.ez) : 0, side = sstep(0.55, 0.72, ax) * sstep(-0.25, -0.50, hz), q = calmTone(tint, th, hz).map((v) => Math.max(mix(-1, -0.10, side), Math.min(v, mix(0.10, 0.30, sstep(-0.40, -0.10, hz))))), m = (q[0] + q[1] + q[2]) / 3, k = 0.30 * sstep(-1.05, -0.80, hz) * (1 - near); let d = q.map((v) => (m * 0.90 + (v - m) * 0.55) * k);
  if (near > 0) { const e = eyeTint(hx > 0 ? 'L' : 'R', E.ex, E.ey); if (e) { const l = (e[0] + e[1] + e[2]) / 3; d = d.map((v, i) => { const q = 0.60 * l * mix(mix(0.80, 0.50, sstep(-0.12, -0.20, E.ey)), 0.62, sstep(0.10, 0.15, E.ey)) + (e[i] - l) * 0.36; return v + near * (q < 0 ? mix(0.10, 0.30, sstep(-0.09, 0.01, E.ey)) * Math.tanh(q / 0.45) : Math.min(q, 0.22)); }); } }
  t = t.map((v, i) => v * Math.exp(d[i]));
  { const r = E ? Math.hypot(E.ex + 0.05, E.ey - 0.03) : 9, warm = Math.max(0.85 * sstep(0.34, 0.12, r), 0.7 * bump((ax - 0.27) / 0.10, (hy + 0.30) / 0.24) * sstep(0.02, 0.12, hz)); t = [t[0] * (1 - 0.02 * warm), t[1] * (1 - 0.085 * warm), t[2] * (1 - 0.20 * warm)]; } // a warmer orange round the eyes and down beside the muzzle
  const orangeK = clamp(Math.max(sstep(-0.26, -0.60, hz) * sstep(0.12, 0.42, hy), sstep(-0.66, -0.90, hz + 0.08 * n1))); // sandy face, deep orange from the crown and the ears back (measured against her white fur)
  t = lerp3(lerp3(t, C.sand, 0.12 * (1 - orangeK)), lerp3(C.orange, C.redDeep, clamp(0.14 + 0.16 * n1 + 0.40 * bump(hx / 0.30, (hz + 0.86) / 0.30))), 0.90 * orangeK);
  { const pale = 0.20 * sstep(0.34, 0.62, ax) * sstep(0.12, -0.18, hz) * (1 - 0.75 * orangeK) * sstep(0.42, 0.16, hy); t = [t[0] * (1 + pale), t[1] * mix(0.975, 1, orangeK) * (1 + 1.04 * pale), t[2] * mix(0.86, 1, orangeK) * (1 + 1.08 * pale)]; } // a golden tan, not beige, sandier on the cheeks
  t = lerp3(t, C.smoke, 0.55 * Math.max(blob(hx, hy, hz, [-0.80, 0.0, -0.60], 0.022), blob(hx, hy, hz, [-0.70, -0.55, -0.45], 0.020), blob(hx, hy, hz, [0.79, -0.04, -0.56], 0.022))); // little cheek moles
  const jr = 1 + 1.6 * sstep(-0.35, -0.75, hz); const low = 1 - 0.040 * sstep(1.45, 1.90, Math.abs(th)) * sstep(0.10, -0.10, hz) * sstep(-1.0, -0.8, hz); const beside = th < 0 ? 0.17 * Math.exp(-(((hz - 0.095) / 0.070) ** 2)) * sstep(0.0, -0.18, th) * sstep(-1.15, -0.75, th) : 0; let W = white(th * low + beside + j1 * 0.6 * jr, hz + j1 * 0.5 * jr);
  { const k = sstep(-0.28, -0.52, hz); W = mix(W, sstep(0.26, 0.74, W), k); } // behind the cheeks tan meets white over a finger's width, not in a broad mixture
  { const a = Math.abs(th), k = sstep(0.05, -0.10, hz) * sstep(1.15, 1.40, a); if (k > 0) W = mix(W, sstep(-0.034, 0.034, a - CHEEK(hz) + 0.7 * j1), k); }
  { const a = Math.abs(th), k = sstep(0.22, 0.42, a) * sstep(3.0, 2.8, a) * sstep(-0.46, -0.30, hz); if (k > 0) W = mix(W, sstep(-0.043, 0.043, hz - (th > 0 ? MUZ_L : MUZ_R)(a) + 0.026 * n1 + 0.018 * n2), k); }
  const s = hy - H.lipY(hz, ax); if (hz > -0.05) W = Math.max(W, sstep(-0.045, -0.085, s + j1 * 0.5) * sstep(-0.02, 0.10, hz)); // white chin
  { // the blaze runs on as a thin white line between her ears and opens into the white collar at the nape, a little to her right
    const at = -0.015 - 0.17 * sstep(-0.72, -1.20, hz), half = 0.023 + 0.46 * sstep(-0.98, -1.25, hz) ** 1.7; W = Math.max(W, sstep(-0.14, -0.30, hz) * sstep(half + 0.026, half - 0.012, Math.abs(th - at + 0.010 * n1 + 0.010 * n2))); }
  W *= 1 - sstep(0.055, 0.010, H.flareNear(ax, hy, hz)) * sstep(-0.02, 0.10, hy); // the foot of the ear is orange all round
  let w = C.white; const front = sstep(0.40, 0.62, hz);
  w = lerp3(w, C.ticking, 0.10 * (0.5 + 0.5 * n2) * sstep(0.12, 0.35, hz));
  w = lerp3(w, C.pink, clamp(0.34 * noseFlush(hx, hy, hz, n1, n2) + 0.06 * front * sstep(-0.62, -0.45, hy))); // her pink patch above the leather
  { const q = sstep(0.17 + 0.05 * n1, 0.05, ax - 0.30 * Math.max(0, -0.74 - hy)) * sstep(-0.70, -0.76, hy + 0.012 * n2) * sstep(0.50, 0.60, hz) * (hy > H.lipY(hz, ax) ? 1 : 0); w = lerp3(w, C.smoke, 0.74 * q); }                // short greyish hair between nose and lip
  w = lerp3(w, C.skin, 0.07 * sstep(0.1, 0.3, hz) * sstep(-0.55, -0.80, hy) + 0.18 * bump((hz - 0.645) / 0.085, (hy + 0.605) / 0.070) * sstep(0.10, 0.18, ax) + (hx < 0 ? 0.36 : 0.10) * bump((hz - 0.515) / 0.085, (hy + 0.600) / 0.065) * (0.8 + 0.4 * n1) * sstep(0.10, 0.18, ax)); // skin showing through on the whisker pads
  if (hz > 0.20) for (const [z, y] of WHISKER) { const q = Math.hypot(hz - z, hy - y); if (q < 0.03) w = lerp3(w, C.noseBlack, (0.08 + 0.26 * (0.5 + 0.5 * nz(z * 9, y * 9, hx > 0 ? 3 : 7, 1))) * sstep(0.013, 0.003, q + 0.004 * n2)); }
  if (hz > 0.37 && hz < 0.74 && ax > 0.08) for (const [z, y, r, g, k] of SPECKS) { const q = Math.hypot(hz - z, hy - y) + 0.003 * n2; if (q < 0.03 && g * hx > 0) w = lerp3(w, lerp3(C.smoke, C.noseBlack, 0.55 * k), 0.85 * k * sstep(r, r * 0.35, q)); } // dark specks on the sides of the muzzle
  { const c = sstep(0.10, 0.40, hz) * sstep(-0.86, -0.90, hy + 0.01 * n1); w = lerp3(lerp3(w, C.skin, 0.34 * c * sstep(-1.02, -0.92, hy)), C.smoke, 0.15 * c); }        // greyish chin, the skin showing through under the lip
  { const p = calmTone(photoTone, th, hz);
    for (let i = 0; i < 3; i++) p[i] *= 0.42; const g = (p[0] + p[1] + p[2]) / 3, k = 1 - 0.85 * sstep(0.62, 0.72, hz) * sstep(0.26, 0.20, ax); t = t.map((v, i) => v * [0.935, 0.945, 0.915][i] * Math.exp(PHOTO * k * p[i])); w = w.map((v, i) => v * Math.exp(Math.min(0.02, PHOTO * k * (0.55 * g + 0.15 * (p[i] - g)))));
    { const rg = t[0] / t[1], bg = clamp(0.80 - 0.66 * (rg - 1.25), 0.36, 0.80); t[2] = mix(t[2], t[1] * bg, 0.70); } } // paler tan is sandy, never yellow: how blue follows red in her coat, from the photographs // light and dark in her coat as the photographs show it
  return { t, w, W, th, near };
}
// growth direction on the head, in head units
const growth = (th, hz) => { const [a, b] = flow(th, hz), e = 0.012, p = H.loftPoint(th + e, hz), q = H.loftPoint(th - e, hz), f = H.loftPoint(th, hz + e), g = H.loftPoint(th, hz - e); let T = p.map((v, i) => v - q[i]), Z = f.map((v, i) => v - g[i]); let l = Math.hypot(...T) || 1; T = T.map((v) => v / l); const d = T[0] * Z[0] + T[1] * Z[1] + T[2] * Z[2]; Z = Z.map((v, i) => v - d * T[i]); l = Math.hypot(...Z) || 1; return [0, 1, 2].map((i) => T[i] * a + (Z[i] / l) * b); };

/* ------------------------------------------------------------ whole dog -- */
const calmEar = (s, v) => { const o = [0, 0, 0]; let n = 0; for (const [a, b, w] of NEAR) { const q = earTone(s + a * 0.42, v + b * 0.60); n += w; for (let i = 0; i < 3; i++) o[i] += q[i] * w; } return o.map((q) => q / n); };
const earGrad = (ax, y, z) => { const e = 0.004, a = H.earCoords(ax + e, y, z), b = H.earCoords(ax - e, y, z), c = H.earCoords(ax, y + e, z), d = H.earCoords(ax, y - e, z), f = H.earCoords(ax, y, z + e), g = H.earCoords(ax, y, z - e), G3 = (i) => { const v = [a[i] - b[i], c[i] - d[i], f[i] - g[i]], l = Math.hypot(...v) || 1; return v.map((q) => q / l); }; return { s: G3(0), v: G3(1), rim: G3(3) }; };
export const NECK = { A: [0, 0.400, 0.110], B: [0, H.HO[1] - 0.044, H.HO[2] - 0.146] };
export const alongNeck = (y, z) => { const b = NECK.B[1] - NECK.A[1], c = NECK.B[2] - NECK.A[2]; return ((y - NECK.A[1]) * b + (z - NECK.A[2]) * c) / (b * b + c * c); };

// where the white collar ends on her back and shoulders: distance forward for each height, traced on both standing photographs (her right, her left)
const EDGE_R = H.pchip([0.36, 0.446, 0.481, 0.511, 0.521, 0.529, 0.538], [0.305, 0.280, 0.190, 0.143, 0.102, 0.078, 0.069]), EDGE_L = H.pchip([0.20, 0.25, 0.30, 0.35, 0.40, 0.443, 0.470, 0.504, 0.531], [0.120, 0.135, 0.150, 0.165, 0.165, 0.143, 0.072, 0.042, 0.054]);
// returns tan and white hair colours, the share of white hairs, fur length/density/lift and the comb direction
export function coat(x, y, z, n) {
  z = modelled(z);
  const w = soften(groups(x, y, z), 0.009), S = (...k) => k.reduce((s, i) => s + (w[i] || 0), 0), n1 = nz(x, y, z, 26), n2 = nz(x + 5, y, z, 74), j = 0.011 * n1 + 0.006 * n2, sg = x >= 0 ? 1 : -1;
  const [hx, hy, hz] = H.toEU(x, y, z), ax = Math.abs(hx), head = S('head'), ear = S('earL', 'earR'), neck = S('neck'), torso = S('torso'), tail = S('tail');
  const front = S('shL', 'shR', 'elL', 'elR'), paw = S('wrL', 'wrR'), thigh = S('hpL', 'hpR'), shin = S('knL', 'knR'), foot = S('hkL', 'hkR');
  const T = [0, 0, 0], Wc = [0, 0, 0], comb = [0, 0, 0]; let W = 0, len = 0, dens = 0, lift = 0, bare = 0, skin = null, hollow = 0, lit = 0, wispy = 0, woolly = 0, wet = 0, shade = 0, thin = 0, jowlLift = 0;
  const put = (q, t, wc, ww, l, dn, lf, c) => { if (q <= 0) return; for (let i = 0; i < 3; i++) { T[i] += q * t[i]; Wc[i] += q * wc[i]; } W += q * ww; len += q * l; dens += q * dn; lift += q * lf; const m = Math.hypot(...c) || 1; for (let i = 0; i < 3; i++) comb[i] += (q * c[i]) / m; };

  /* body: red-tan back, light band behind the shoulder, cream trousers, white underneath */
  const jb = 0.006 * n1 + 0.003 * n2, top = sstep(0.350, 0.440, y + jb), withers = Math.exp(-(((z - 0.045) / 0.050) ** 2)) * sstep(0.395, 0.480, y + jb), spine = top * sstep(-0.36, -0.20, z) * sstep(0.12, 0.04, z), low = sstep(0.345, 0.235, y + jb), rear = sstep(-0.315, -0.395, z + jb);
  let body = lerp3(C.orange, C.redLight, clamp(0.22 + 0.62 * low + 0.10 * n1)); body = lerp3(body, C.redDeep, clamp(0.86 * withers * (1 + 0.5 * n1) + 0.32 * spine * (1 + 0.9 * n1) + 0.10 * nz(x, y * 1.6 + 0.3 * z, z * 0.45, 95)));
  { const s = Math.exp(-(((z - (0.052 - 0.10 * (0.455 - y)) + 0.8 * jb) / 0.026) ** 2)) * sstep(0.24, 0.31, y) * sstep(0.462, 0.425, y); body = lerp3(body, lerp3(C.redLight, C.cream, 0.42), 0.68 * s); } // the pale line behind the shoulder
  body = body.map((v, i) => v * [1.06, 1.06, 0.87][i]); body = lerp3(body, C.cream, clamp(0.16 * low + 0.55 * sstep(0.275, 0.190, y + jb) + 0.85 * rear * sstep(0.42, 0.35, y))); // more golden than the face, both measured against her white
  // on her left the white collar reaches back to the middle of the shoulder; on the right the tan comes forward over it
  const side = sstep(-0.050, 0.050, x), edge = mix(EDGE_R(y), EDGE_L(y), side), wBody = Math.max(sstep(0.176, 0.150, y + j * 1.3) * sstep(-0.02, 0.08, z), sstep(edge - 0.012, edge + 0.016, z + j * 1.5), sstep(-0.070, -0.046, x + j * 1.6) * sstep(0.165, 0.200, z + j)); // the bib comes down her front, a little to her left
  put(torso, body, C.white, wBody, mix(0.0195, 0.036, Math.max(sstep(0.16, 0.24, z) * mix(0.15, 1, wBody), sstep(-0.33, -0.41, z))) + 0.030 * sstep(0.240, 0.165, y) * sstep(0.10, 0.02, z), 1.45 * (1 + 0.40 * wBody * sstep(0.10, 0.20, z)), mix(mix(0.32, 0.60, Math.max(sstep(0.10, 0.22, z), 0.7 * sstep(-0.33, -0.41, z))), 0.95, sstep(0.215, 0.165, y) * sstep(0.10, 0.03, z)), z > 0.12 ? [x * 1.2, -1, -0.30] : [0, -0.45 - 1.6 * sstep(0.24, 0.17, y), -1]);
  put(tail, lerp3(lerp3(C.redLight, C.cream, 0.35), lerp3(C.cream, C.white, 0.55), sstep(0.400, 0.360, y + j)), C.white, 0, 0.046, 1.6, 0.30, [x * 2, -1, -0.30]);
  /* neck: a full white collar that starts right behind the cheeks and runs onto the shoulders */
  const back = sstep(0.05, 0.75, n[1] * 0.70 - n[2] * 0.72);
  let onCheek = 0; if (neck > 0 && hz > -1.40 && hz < 0.15) { const a = Math.abs(H.loftAngle(hx, hy, hz)); onCheek = sstep(0.036, -0.036, a - CHEEK(hz) + 0.021 * n1 + 0.015 * n2) * sstep(-1.38, -1.28, hz + 0.03 * n1) * sstep(-1.16, -1.04, hy + 0.04 * n1) * sstep(0.18, 0.32, ax) * sstep(0.34, 0.20, hz) * sstep(0.80, 1.10, a); } // the tan of the cheeks lies over the front of the ruff
  { const e2 = edge, wNeck = Math.max(sstep(e2 - 0.012, e2 + 0.016, z + j * 1.5), sstep(-0.070, -0.046, x + j * 1.6) * sstep(0.165, 0.200, z + j)); put(neck, onCheek > 0 ? lerp3(lerp3(C.red, C.redDeep, 0.2), face(hx, hy, hz, n1, n2, null).t, onCheek) : lerp3(C.red, C.redDeep, 0.2), C.white, wNeck * (1 - onCheek), mix(mix(mix(0.038, 0.024, sstep(0.45, 1.0, alongNeck(y, z))), 0.026, back) * mix(0.58, 1, wNeck), 0.0125, onCheek), mix(mix(4.7, 4.9, back), 6.2, onCheek), mix(mix(0.78, 0.25, back), 0.27, onCheek), [x * 3.2, -0.85, -0.36]); }
  /* legs */
  { const wf = Math.max(sstep(mix(0.185, 0.235, side), mix(0.155, 0.205, side), y + j * 1.2), wBody), sl = [0, -1, -0.12]; put(front, body, C.white, wf, mix(0.0095, 0.026, sstep(0.10, 0.25, y)), 2.1, 0.42, sl); put(paw, body, C.white, 1, 0.0068, 3.0, 0.32, [0, -0.35, 0.8]);
    put(thigh, lerp3(lerp3(body, C.redLight, 0.14), lerp3(C.cream, C.white, 0.30 * sstep(-0.33, -0.39, z)), clamp(0.05 + 0.34 * sstep(0.24, 0.12, y + j) + 1.0 * sstep(-0.262, -0.345, z + jb + 0.06 * (y - 0.20)) * sstep(0.37, 0.29, y))), C.white, 0, mix(0.0175, 0.054, sstep(-0.28, -0.355, z)), 1.5, mix(0.34, 0.66, sstep(-0.28, -0.36, z)), [0, -0.9 - 0.7 * sstep(-0.30, -0.36, z), -0.6]); put(shin, lerp3(C.redLight, C.cream, mix(0.35, 0.85, sstep(-0.285, -0.325, z))), C.white, sstep(0.096, 0.070, y + j), mix(0.0060, mix(0.0170, 0.0250, sstep(-0.27, -0.33, z)), sstep(0.078, 0.150, y)), 1.5, mix(0.34, 0.50, sstep(-0.27, -0.33, z)), [0, -1, -0.30]); put(foot, lerp3(C.redLight, C.cream, 0.3), C.white, sstep(0.096, 0.070, y + j), 0.0068, 3.0, 0.30, [0, -0.35, 0.8]); }

  /* head */
  if (head > 0) {
    const [ex, ey, ez] = H.eyeLocal(ax, hy, hz), nearEye = ez > -0.10 && Math.hypot(ex, ey) < 0.52, f = face(hx, hy, hz, n1, n2, nearEye ? { ex, ey, ez } : null), muz = sstep(0.02, 0.34, hz), rear = sstep(-0.18, -0.62, hz) * sstep(0.35, -0.10, hy), ruff = Math.max(sstep(-0.90, -1.12, hz), sstep(-1.00, -1.14, hy) * sstep(0.0, -0.3, hz));
    const crown = sstep(0.05, 0.40, hy) * sstep(0.16, 0.02, hz); let l = mix(mix(0.0108, 0.0142, rear), 0.0046, muz) * (1 + 0.14 * crown); l = mix(l, 0.024, ruff * f.W); { const base = sstep(0.58, 0.80, ax) * sstep(-0.12, 0.16, hy) * sstep(-0.56, -0.80, hz); l = mix(l, 0.0185, base); f.t = lerp3(f.t, lerp3(C.redDeep, C.red, 0.70), 0.50 * base); } // longer, richer orange hair below the ear
    // wispy pale tufts over each eye, and the longer hair at the front of the ear base
    const browT = bump((ax - 0.33 - 0.25 * (hy - 0.20)) / 0.13, (hy - 0.255) / 0.080) * sstep(-0.35, -0.12, hz), earT = bump((ax - 0.60) / 0.11, (hy - 0.40) / 0.12) * sstep(-0.42, -0.56, hz) * sstep(-0.95, -0.78, hz); l += 0.0078 * browT + 0.0100 * earT;
    { const jowl = Math.exp(-(((f.W - 0.45) / 0.42) ** 2)) * sstep(-0.42, -0.62, hy) * sstep(0.02, -0.20, hz) + 0.8 * sstep(-0.62, -0.90, hz) * sstep(-0.30, -0.60, hy); l += 0.0024 * clamp(jowl); jowlLift = 0.03 * clamp(jowl); }
    let q = growth(f.th, hz), op = 9, flat = 1;
    if (nearEye) { op = H.openingField(ex, ey); const e = 0.006, gx = H.openingField(ex + e, ey) - op, gy = H.openingField(ex, ey + e) - op, gl = Math.hypot(gx, gy) || 1, k = 1.15 * sstep(0.080, 0.015, op) + 1.6 * sstep(-0.02, -0.11, ex) * sstep(0.110, 0.030, op), A = H.EYE_AXES; for (let i = 0; i < 3; i++) q[i] += ((k * (gx * A[0][i] + gy * A[1][i])) / gl) * (i === 0 ? sg : 1); l = mix(0.0024, l, sstep(0.012, 0.15, op)); flat = mix(0.45, 1, sstep(0.02, 0.17, op)); } // hair parts around the eye and lies close there
    const s = hy - H.lipY(hz, ax), lipNear = hz > H.CORNER[2] - 0.05 && hz < 0.76 ? sstep(0.10, 0.02, Math.abs(s + (s < 0 ? 0.5 * H.JAW_OPEN * (hz - H.TMJ[2]) : 0))) : 0; if (lipNear) { const skirt = 0.95 * sstep(0.08, 0.28, hz) * sstep(0.13, 0.23, ax); if (s > 0) { q[1] += mix(-0.55, -1.0, skirt) * lipNear; l = mix(l, mix(0.0040, mix(0.0052, 0.0076, sstep(0.15, 0.24, ax) * sstep(0.02, 0.20, hz)), skirt), lipNear); } else { q[1] -= 0.9 * lipNear; l = mix(l, mix(0.0036, 0.0074, sstep(0.24, 0.44, hz)), lipNear * Math.max(muz, 0.6)); } } else if (s < 0 && hz > 0.05) { const c = sstep(-0.05, -0.15, s) * sstep(0.05, 0.25, hz); l = mix(l, 0.0165, c); jowlLift = Math.max(jowlLift, 0.16 * c); } // longer, loose hair on the chin, which runs on into the throat
    // the corners of her mouth stay in sight: a short dark line with only the finest hair beside it (their place checked on two photographs)
    const cz = hz - H.CORNER[2], atCorner = hy < -0.50 && cz > -0.08 && cz < 0.30 ? sstep(-0.050, 0.0, cz) * sstep(0.27, 0.12, cz) : 0, lipGapNear = atCorner ? H.lipNearness(ax, hy, hz) : 9, corner = atCorner * sstep(0.046, 0.002, lipGapNear + 0.010 * n2) * mix(0.35, 1, sstep(-0.050, 0.07, cz)); if (atCorner) l = mix(l, 0.0034, atCorner * sstep(0.150, 0.045, lipGapNear));
    put(head, lerp3(f.t, C.cream, 0.30 * browT + 0.06 * earT), f.w, f.W, l, mix(6.4, 8.0, muz) * mix(1, 0.32, ruff) * (1 - 0.35 * earT), mix(mix(0.25, 0.30, rear) + 0.10 * crown, 0.24, muz) * mix(1, 1.9, ruff) * flat + 0.32 * browT + 0.22 * earT + jowlLift, q); wispy = Math.max(wispy, head * Math.max(browT, earT));

    /* bare skin: lid margins, lips, inside of the mouth, under the nose leather */
    if (nearEye) lit = Math.max(lit, 0.8 * sstep(0.22, 0.06, op) * sstep(-0.05, 0.05, ez));
    if (nearEye && op < 0.13) { // dark, thinly haired skin around the lids, fading into the fur
      const inner = sstep(-0.05, -0.13, ex) * sstep(0.07, 0.0, ey), edge = H.lidMargin(ex, ey) + 0.0030, rim = edge + mix(mix(0.025, 0.0085, sstep(-0.05, 0.05, ey)), 0.038, Math.max(inner, sstep(0.045, 0.088, ex) * sstep(0.065, 0.0, ey))), ta = clamp((-(ex + 0.135) * 0.74 - (ey + 0.060) * 0.67) / 0.075), trough = Math.exp(-((Math.hypot(ex + 0.135 + 0.0555 * ta, ey + 0.060 + 0.0503 * ta) / mix(0.013, 0.006, ta)) ** 2)) * (1 - 0.6 * ta), dark = Math.max(0.88 * sstep(rim + 0.016, edge + 0.006, op + 0.012 * n2 + 0.006 * n1), 0.66 * trough); // thinly haired, brownish skin all round the eye; a thin dark line runs on from the inner corner toward the nose
      for (let i = 0; i < 3; i++) { T[i] = mix(T[i], [0.098, 0.053, 0.040][i], dark * head); Wc[i] = mix(Wc[i], T[i], dark); } W *= 1 - dark; dens *= mix(1, 0.46, sstep(rim, edge, op)); shade = Math.max(shade, 0.62 * sstep(rim + 0.016, edge + 0.004, op)); if (op < rim) skin = lerp3(lerp3([0.172, 0.102, 0.086], [0.085, 0.055, 0.047], sstep(-0.05, 0.03, ey)), lerp3(T, Wc, W), sstep(mix(edge, rim, 0.45), rim, op)); if (op < edge) { bare = 1; skin = lerp3(C.lip, C.lidSkin, sstep(edge * 0.5, edge, op)); }
    }
    if (hy < -0.44 && hz > -0.72) {
      const m = H.mouthField(ax, hy, hz), form = H.headForm(ax, hy, hz), inside = m < 0.014 && form < -0.020;
      if (inside) { bare = 1; wet = 1; const back = sstep(0.05, -0.45, hz), deep = sstep(-0.028, -0.075, form + 0.012 * n2); const ridge = 0.5 + 0.5 * Math.sin(hz * 74 + 3.0 * n1 + 5 * form), low = sstep(0.0, -0.03, hy - H.lipY(hz, ax)) * sstep(0.05, 0.30, hz), flesh = lerp3([0.088, 0.039, 0.042], [0.048, 0.024, 0.026], sstep(0.0, 0.6, n1 + 0.5 * n2)); skin = lerp3(lerp3([0.0230, 0.0150, 0.0155], [0.050, 0.028, 0.030], 0.55 * ridge * (1 - low)), lerp3(lerp3([0.085, 0.036, 0.039], [0.030, 0.017, 0.018], sstep(0.10, 0.55, n1 + 0.4 * n2)), flesh, low), Math.max(deep, low * sstep(-0.020, -0.034, form + 0.008 * n2))).map((v) => v * mix(1, 0.20, back)); } // black at the lips, mauve-pink further in, dark at the back
      else if (hz > H.CORNER[2] - 0.05) { // pigmented lips: a thin dark edge above, a broader one below, with short dark hairs mixed into the fur beside it
        const up = s > -0.01, fr = sstep(0.30, 0.56, hz) * sstep(0.34, 0.17, ax), near = sstep(0.10, 0.0, Math.abs(hz - H.CORNER[2])), side = sstep(0.13, 0.24, ax) * (1 - near), wd = (up ? 0.0060 : mix(0.0095, 0.0300, fr)) * (1 - 0.45 * side) * (1 - 0.35 * near), g = m + 0.0065 * n2 + 0.0040 * n1, lp = sstep(wd + 0.004, wd - 0.004, g), haze = sstep(wd + (up ? mix(0.020, 0.040, fr) : mix(0.022, 0.026, fr)), wd, g + 0.018 * n2);
        for (let i = 0; i < 3; i++) { T[i] = mix(T[i], C.lip[i] + 0.012, 0.34 * haze * head); Wc[i] = mix(Wc[i], up ? mix(C.smoke[i] * 0.50, C.lip[i] + 0.012, 0.75 * haze * haze) : mix(C.smoke[i] * 0.70, C.lip[i] + 0.02, Math.sqrt(haze)), up ? (0.80 * fr * Math.sqrt(haze) + 0.12) * haze * head : Math.min(0.92, mix(0.62, 1.0, fr) * haze) * head); }
        { const under = sstep(0.19 + 0.05 * n1, 0.07, ax) * sstep(-0.70, -0.77, hy + 0.012 * n2) * sstep(0.50, 0.60, hz), beside = sstep(0.075, 0.0, g - wd) * fr, k = head * clamp(up ? Math.max(0.36 * under * (0.55 + 0.45 * sstep(0.10, 0.02, m)), 0.80 * beside * beside) : 0.55 * sstep(0.034, 0.0, g - wd) * mix(0.35, 1, fr)); if (k > 0) { for (let i = 0; i < 3; i++) T[i] = mix(T[i], [0.040, 0.032, 0.033][i], clamp(6 * k)); W *= 1 - k; } }
        dens *= 1 - 0.30 * haze * (1 - 0.6 * side); shade = Math.max(shade, 0.5 * haze * fr); if (haze > 0.05) skin = lerp3(skin || lerp3(T, Wc, W), lerp3(C.lip, C.smoke, 0.10 + 0.08 * n2), haze); if (lp > 0.5) { bare = 1; wet = 1; skin = lerp3([0.0160, 0.0120, 0.0130], [0.048, 0.031, 0.033], clamp(0.30 + 0.45 * n2 + 0.25 * n1)); } }
    }
    if (corner > 0.01) { for (let i = 0; i < 3; i++) { T[i] = mix(T[i], [0.085, 0.048, 0.036][i], 0.72 * corner); Wc[i] = mix(Wc[i], [0.110, 0.074, 0.064][i], 0.72 * corner); } W = mix(W, 0, 0.6 * corner); dens *= 1 - 0.38 * corner; shade = Math.max(shade, 0.35 * corner); skin = lerp3(skin || lerp3(T, Wc, W), [0.040, 0.024, 0.023], corner); }
    if (hz > 0.40 && hy > -0.62) { const pf = noseFlush(hx, hy, hz, n1, n2); dens *= 1 - 0.28 * pf; if (pf > 0.05) skin = lerp3(skin || lerp3(T, Wc, W), C.pink, 0.60 * pf); }
    if (hz > 0.45 && hy > -0.70) { // her leather runs out above in ragged grey patches: a broad one on her left, a small one on her right, with the pink skin reaching down between them (four photographs)
      const e = H.noseFull(ax, hy, hz), n3 = nz(x + 9, y, z, 190), n4 = nz(x, y + 3, z, 420), reach = 0.012 + 0.066 * sstep(0.010, 0.045, hx) * sstep(0.175, 0.115, hx) + 0.036 * sstep(-0.030, -0.058, hx) * sstep(-0.150, -0.085, hx), h = sstep(0.0130, -0.0130, e - reach + 0.020 * n3 + 0.012 * n4) * sstep(-0.66, -0.58, hy);
      if (h > 0.01) { const grey = [0.200, 0.165, 0.163].map((v) => v * (1 + 0.22 * n4)); for (let i = 0; i < 3; i++) { Wc[i] = mix(Wc[i], mix(C.white[i], C.smoke[i], 0.60), 0.70 * h * head); T[i] = mix(T[i], [0.105, 0.084, 0.086][i], clamp(3 * h)); } W *= 1 - 0.52 * h; dens *= 1 - 0.50 * h; len *= 1 - 0.30 * h; skin = lerp3(skin || lerp3(T, Wc, W), grey, 0.95 * h); }
      if (e < 0.016) { const k = sstep(0.012, 0.002, e + 0.003 * n2); for (let i = 0; i < 3; i++) Wc[i] = mix(Wc[i], C.noseBlack[i], 0.8 * k); if (e < -0.004) { bare = 1; skin = C.noseBlack; } } }
  }
  /* ears: short dense coat outside, thin hair over pinkish-brown skin inside, soft tufts from the front edge at the base */
  if (ear > 0.01) {
    const [s, v, h, rim] = H.earCoords(ax, hy, hz), g = earGrad(ax, hy, hz), inner = sstep(-0.002, 0.010, h) * sstep(0.004, -0.030, rim), m = (a) => [a[0] * sg, a[1], a[2]], jj = 0.020 * n1 + 0.012 * n2, edgeK = sstep(-0.095, -0.006, rim);
    const sL = -0.225 + 0.36 * Math.max(0, v - 0.24), sR = 0.185 - 0.12 * Math.max(0, v - 0.20), hw = mix(0.150, 0.045, sstep(0.14, 0.56, v)), skinA = sstep(-0.02, 0.07, v) * sstep(hw + 0.045, hw - 0.055, Math.abs(s + 0.030 + 1.4 * jj)) * sstep(0.66, 0.40, v + 1.6 * jj) * inner; // bare mauve skin in the lower middle, narrowing toward the tip
    const sweep = sstep(sL + 0.050, sL - 0.050, s + jj) * sstep(0.84, 0.42, v) * inner, baseT = sstep(0.17, 0.02, v) * inner, fringe = sstep(-0.040, -0.004, rim) * sstep(0.05, 0.25, v); // long hair sweeping in from the front edge; tufts at the base; pale fringe on the rim
    const tuft = inner * sstep(0.50, 0.20, v + 0.14 * n1 + 0.5 * Math.max(0, s - 0.04)) * sstep(-0.10, 0.03, v) * sstep(0.33, 0.20, Math.abs(s + 0.02)), lockT = sstep(-0.35, 0.55, Math.sin((s + 0.30 * v) * 58 + 2.4 * n1)), crev = inner * bump((s - 0.050) / 0.042, (v - 0.150 - 0.6 * (s - 0.05)) / 0.085); // cream wool in separate locks fills the lower part of the cup, around the dark way in to the ear canal
    const skirt = sstep(0.150, -0.050, v + 0.05 * n1) * Math.max(0.75 * inner, 0.8 * sstep(-0.070, -0.010, rim) * sstep(-0.012, 0.004, h)); // plush orange hair at the foot of the ear falls over its edge and into the cheek
    const out = lerp3(lerp3(C.earOut, C.redDeep, clamp(0.16 + 0.18 * n1)), C.redLight, 0.18 * edgeK), tone = ((t) => { const r = Math.max(-0.26, t[0]); return [r, r + clamp(t[1] - t[0], -0.21, mix(-0.09, 0.02, skinA)), r + clamp(t[2] - t[0], -0.52, mix(-0.16, 0.30, skinA))]; })(calmEar(s, v)), blade = [0.640, 0.402, 0.242].map((q, i) => q * Math.exp(tone[i] + 0.05 * n1 + 0.04 * n2)), hair = lerp3(lerp3(lerp3(blade, C.cream, 0.08 * sweep + 0.06 * baseT), C.cream, 0.34 * tuft * sstep(-0.75, 0.10, n2 + 0.6 * n1)), C.redDeep, 0.40 * crev); // colours as measured in ten pictures of her ears
    const t = lerp3(lerp3(lerp3(lerp3(out, hair, inner), C.cream, 0.22 * fringe), C.earSkin, 0.16 * skinA), lerp3(C.earOut, C.redLight, 0.15 + 0.2 * n1), 0.85 * skirt), flow = [0, 1, 2].map((i) => mix(g.v[i] * mix(1, mix(0.85, 0.70, sweep), inner) + g.s[i] * mix(0.9 * s, mix(0.9 * s + 0.10, 0.95, sweep), inner) + g.rim[i] * 0.80 * fringe, -1.00 * g.v[i] + 0.10 * g.rim[i] + 0.25 * Math.sin(v * 24) * g.s[i], skirt));
    const cross = sstep(sL - 0.13, sL - 0.02, s) * sstep(sL + 0.10, sL + 0.02, s) * sstep(0.70, 0.40, v) * inner, lIn = 0.0095 * cross + mix(mix(0.0058, 0.0130, clamp(0.7 * sweep * sstep(0.62, 0.25, v) + 0.9 * baseT)), 0.0070, 0.9 * skinA * (1 - baseT)), l = mix(mix(mix(mix(0.0060, lIn, inner), 0.0190, 0.60 * tuft * (1 - 0.6 * crev)), 0.0036 + 0.0008 * n2, 0.85 * fringe), 0.0145, skirt);
    put(ear, t, C.white, 0, l, mix(mix(8.0, mix(mix(mix(8.0, 5.0, clamp(sweep + baseT)), 1.9, skinA * (1 - 0.6 * baseT)), mix(3.0, 6.4, lockT), 0.60 * tuft), inner), 6.0, skirt), mix(mix(0.30, mix(0.24, 0.55, clamp(sweep + baseT)) + 0.10 * skinA + 0.12 * cross + 0.34 * tuft, inner) - 0.13 * fringe, 0.30, skirt), m(flow)); woolly = Math.max(woolly, ear * tuft * (1 - skirt));
    const deep = sstep(0.62, 0.02, v) * inner * sstep(0.36, 0.06, Math.abs(s + 0.02)); hollow = Math.max(hollow, ear * deep * 0.35 * (1 - tuft) * (1 - skirt)); lit = Math.max(lit, 0.6 * inner * clamp(sweep + baseT), 1.5 * ear * tuft, 0.6 * ear * skirt); wispy = Math.max(wispy, 0.55 * ear * clamp(sweep + baseT + fringe), ear * tuft); shade = Math.max(shade, 0.7 * ear * crev);
    if (inner > 0.4 && ear > 0.4) { const vein = sstep(0.62, 0.95, 1 - Math.abs(nz(x + 0.05 * n1, y, z, 62))) * 0.35 * skinA; skin = lerp3(lerp3(lerp3(hair.map((q) => q * 0.80), [0.56, 0.270, 0.170], 0.55), [0.32, 0.150, 0.135], 0.80 * tuft), lerp3(lerp3([0.58, 0.345, 0.310], [0.46, 0.255, 0.235], 0.35 * sstep(0.42, 0.05, v) + 0.10 * n2), [0.40, 0.19, 0.19], 0.6 * vein), skinA * (1 - 0.6 * tuft)).map((q) => q * mix(1, 0.86, deep) * (1 - 0.80 * crev)); }
    thin = Math.max(thin, ear * sstep(0.06, 0.42, v));
  }
  // below and behind the ear the orange runs on in one rounded lobe before the white collar starts
  { const q = Math.hypot((ax - 0.76) / 0.36, (hy + 0.10) / 0.27, (hz + 1.00) / 0.26) + 0.05 * n1 + 0.04 * n2, lobe = (1 - ear) * sstep(1.12, 0.88, q); if (lobe > 0) { const o = lerp3(C.orange, C.redLight, 0.18 + 0.15 * n1); for (let i = 0; i < 3; i++) T[i] = mix(T[i], o[i], 0.7 * lobe); W *= 1 - lobe; len = mix(len, Math.min(len, 0.0165), lobe); lift = mix(lift, Math.min(lift, 0.36), lobe); } }
  if (hz < -0.90 && hy > -0.60 && head + neck > 0.4) W = mix(W, sstep(0.34, 0.66, W), sstep(-0.90, -1.02, hz)); // behind the ears the tan stops at a clean edge
  const tn = 1 + (0.06 * nz(x, y + 9, z, 170) + 0.05 * n2) * (1 - 0.75 * ear) * (1 - 0.65 * head); for (let i = 0; i < 3; i++) { T[i] *= tn; Wc[i] *= 1 + 0.04 * n2; }
  if (hollow) for (let i = 0; i < 3; i++) T[i] *= mix(1, i === 0 ? 0.90 : 0.85, hollow); // the cup falls into warm shade
  // how the hair behaves: locks, waves, stray hairs, dark guard hairs, looseness
  const root = head * (1 - ear) * bump((ax - 0.82) / 0.20, (hy - 0.02) / 0.26) * sstep(-0.34, -0.56, hz) * sstep(-1.05, -0.85, hz); // where the coat climbs onto the ear it lies flat, and light reaches down to the skin
  lift *= 1 - 0.36 * root; lit = Math.max(lit, 0.85 * root);
  const hd = head + neck * onCheek, nk = neck * (1 - onCheek); // the tan at the back of the cheek is cheek, wherever it grows
  const long = sstep(0.012, 0.030, len), ruffy = clamp(nk + 0.5 * torso + tail), leg = clamp(front + paw + thigh + shin + foot);
  const region = ear > 0.5 ? 7 : nk > 0.45 || (hd > 0.45 && len > 0.018) ? (x > 0 ? 1 : 2) : hd > 0.45 ? 0 : z > 0.13 ? 3 : z < -0.22 ? 5 : y < 0.27 ? 6 : 4;
  return { tan: T, white: Wc, W: clamp(W), len, dens: bare ? 0 : dens, lift, comb, skin, lit, thin, calm: Math.max(ear * (1 - 0.8 * woolly), 0.62 * torso + nk * mix(0.34, 0.55, back) + 0.55 * thigh + 0.3 * front + 0.62 * hd * (1 - ear) * (1 - 0.6 * wispy)), soft: clamp(nk + 0.6 * torso),
    wet, clump: mix(0.22, mix(0.54, 0.52, clamp(W)), sstep(0.012, 0.027, len)) * (1 - 0.55 * ear) * (1 - 0.48 * clamp(torso + thigh) - nk * mix(0.18, 0.40, back) + 0.95 * hd * (1 - ear) * (1 - 0.40 * clamp(W))) + 0.25 * wispy, curl: 0.036 * ruffy + 0.018 * leg + 0.10 * woolly, occ: mix(mix(0.18, 0.34, hd * (1 - ear)), 0.38, sstep(0.010, 0.026, len)) * (1 - 0.62 * ear) * (1 - 0.46 * clamp(W)) * (1 - 0.45 * root), fly: (0.012 - 0.004 * long + 0.05 * wispy) * (1 - 0.7 * ear), dark: (mix(0.030, 0.010, hd * (1 - ear)) + (0.03 + 0.07 * top) * torso) * (1 - W) + 0.55 * shade, band: clamp(0.56 * hd * (1 - ear) + 0.12 * ear + torso * mix(0.14, 0.62, sstep(0.375, 0.455, y + 0.010 * n1)) + 0.16 * thigh + 0.20 * nk + 0.14 * front), gloss: mix(0.48, 0.26, clamp(W)) * (1 - 0.55 * ear) * (1 - 0.35 * hd), reg: region, flex: mix(0.25, 1, long), wide: 1, mixw: mix(0.70, 1, hd * (1 - ear)) };
}

/* ------------------------------------------------------- skin weights -- */
export function weights(x, y, z, NAMES) {
  z = modelled(z);
  const w = soften(groups(x, y, z), 0.013), o = {}, add = (b, v) => { if (v > 0) o[b] = (o[b] || 0) + v; }, [hx, hy, hz] = H.toEU(x, y, z), ax = Math.abs(hx);
  for (const k in w) {
    if (k === 'torso') { const a = sstep(-0.02, -0.24, z), c = sstep(-0.10, 0.12, z) * (1 - a); add('hips', w[k] * a); add('chest', w[k] * c); add('spine', w[k] * (1 - a - c)); }
    else if (k === 'neck') { const t = alongNeck(y, z), h = sstep(0.55, 1.10, t), c = sstep(0.42, -0.10, t); add('head', w[k] * h); add('chest', w[k] * c); add('neck', w[k] * (1 - h - c)); }
    else if (k === 'earL' || k === 'earR') { const s = k.slice(3), v = H.earCoords(ax, hy, hz)[1], t = sstep(0.30, 0.78, v), b = sstep(-0.06, 0.20, v); add('head', w[k] * (1 - b)); add('earTip' + s, w[k] * b * t); add('ear' + s, w[k] * b * (1 - t)); }
    else add(k, w[k]);
  }
  const top = Object.entries(o).filter((e) => e[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4); let s = 0; for (const t of top) s += t[1]; return top.map(([b, v]) => [NAMES.indexOf(b), v / s]);
}
