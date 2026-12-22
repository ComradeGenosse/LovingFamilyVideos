// What grows where: colour, markings, fur length, how flat it lies and which way it is combed.
import * as H from './head.js';
import { EU } from './head.js';
import { G, LEGS, evalGroup } from './body.js';
import { white, pale } from './markings.js';
import { flow, tint, eyeTint } from './detail.js';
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
  if (y > 0.34 && z > 0.08) { const [hx, hy, hz] = H.toEU(x, y, z), ax = Math.abs(hx); d.head = H.skullForm(ax, hy, hz) * EU; if (hy > -0.12 && hz < 0) d[hx > 0 ? 'earL' : 'earR'] = H.earSheet(ax, hy, hz) * EU; }
  return d;
}
export function soften(d, tau) { let m = 9, s = 0; const w = {}; for (const k in d) m = Math.min(m, d[k]); for (const k in d) { const v = Math.exp(-(d[k] - m) / tau); if (v > 0.004) { w[k] = v; s += v; } } for (const k in w) w[k] /= s; return w; }

/* ------------------------------------------------------------- the face -- */
const WHISKER = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) WHISKER.push([0.610 - c * 0.072 - r * 0.010, -0.615 - r * 0.058 - c * 0.012]); // rows of whisker roots: [z, y]
export const whiskerRoots = WHISKER;
function face(hx, hy, hz, n1, n2, E) { // E: place relative to the nearer eye
  const ax = Math.abs(hx), th = H.loftAngle(hx, hy, hz), j1 = 0.030 * n1 + 0.022 * n2;
  let t = lerp3(C.red, C.redLight, clamp(0.34 + 0.20 * n1));
  t = lerp3(t, C.redDeep, 0.26 * sstep(0.25, 0.60, hy) * sstep(-0.35, -0.8, hz));                       // richer over the crown
  t = lerp3(t, C.redDeep, 0.10 * bump((ax - 0.78) / 0.13, (hy - 0.06) / 0.20) * sstep(-0.48, -0.70, hz) + 0.08 * bump((ax - 0.62) / 0.16, (hy - 0.26) / 0.16)); // and at the temples, below the ears
  t = lerp3(t, C.cream, 0.32 * sstep(-0.10, -0.65, hy) * sstep(0.25, -0.15, hz));                        // paler cheeks
  { // paler areas, measured on the photographs; toward the temples both sides are averaged and the borders kept soft, because room light had drawn edges there
    const P = (a, b) => 0.5 * (pale(a, b) + pale(-a, b)), wide = (2 * P(th, hz) + P(th + 0.20, hz) + P(th - 0.20, hz) + P(th, hz + 0.12) + P(th, hz - 0.12) + P(th + 0.32, hz - 0.10) + P(th - 0.32, hz - 0.10) + P(th + 0.32, hz + 0.10) + P(th - 0.32, hz + 0.10)) / 10; t = lerp3(t, C.cream, 0.50 * mix(pale(th, hz), wide, mix(0.35, 1, sstep(0.34, 0.56, ax) * sstep(0.02, -0.28, hz)))); }
  // fine differences measured on the photographs: over the head, and close to each eye
  const near = E ? sstep(0.350, 0.225, Math.max(Math.abs(E.ex), Math.abs(E.ey))) * sstep(-0.10, 0.02, E.ez) : 0, side = sstep(0.55, 0.72, ax) * sstep(-0.25, -0.50, hz), q = tint(th, hz).map((v) => Math.max(mix(-1, -0.10, side), Math.min(v, mix(0.10, 0.30, sstep(-0.40, -0.10, hz))))), m = (q[0] + q[1] + q[2]) / 3, k = 0.75 * sstep(-1.05, -0.80, hz) * (1 - near); let d = q.map((v) => (m * 0.90 + (v - m) * 0.55) * k);
  if (near > 0) { const e = eyeTint(hx > 0 ? 'L' : 'R', E.ex, E.ey); if (e) { const l = (e[0] + e[1] + e[2]) / 3; d = d.map((v, i) => v + near * clamp(l * mix(mix(0.86, 0.50, sstep(-0.12, -0.20, E.ey)), 0.62, sstep(0.10, 0.15, E.ey)) + (e[i] - l) * 0.45, -1.7, 0.22)); } }
  t = t.map((v, i) => v * Math.exp(d[i]));
  t = lerp3(t, C.smoke, 0.55 * Math.max(blob(hx, hy, hz, [-0.80, 0.0, -0.60], 0.022), blob(hx, hy, hz, [-0.70, -0.55, -0.45], 0.020), blob(hx, hy, hz, [0.79, -0.04, -0.56], 0.022))); // little cheek moles
  const jr = 1 + 1.6 * sstep(-0.35, -0.75, hz); const low = 1 - 0.040 * sstep(1.45, 1.90, Math.abs(th)) * sstep(0.10, -0.10, hz) * sstep(-1.0, -0.8, hz); let W = white(th * low + j1 * 0.6 * jr, hz + j1 * 0.5 * jr);
  const s = hy - H.lipY(hz, ax); if (hz > -0.05) W = Math.max(W, sstep(-0.045, -0.085, s + j1 * 0.5) * sstep(-0.02, 0.10, hz)); // white chin
  let w = C.white; const front = sstep(0.40, 0.62, hz);
  w = lerp3(w, C.ticking, 0.10 * (0.5 + 0.5 * n2) * sstep(0.12, 0.35, hz));
  w = lerp3(w, C.skin, 0.50 * bump(hx / 0.115, (hz - 0.665) / 0.085) * sstep(-0.50, -0.38, hy) + 0.16 * front * sstep(-0.62, -0.45, hy)); // pink skin showing through just above the nose
  w = lerp3(w, C.skin, 0.07 * sstep(0.1, 0.3, hz) * sstep(-0.55, -0.80, hy));
  if (hz > 0.20) for (const [z, y] of WHISKER) { const q = Math.hypot(hz - z, hy - y); if (q < 0.03) w = lerp3(w, C.smoke, 0.45 * sstep(0.017, 0.004, q)); }
  w = lerp3(w, C.smoke, 0.05 * sstep(-0.86, -0.96, hy) * sstep(0.2, 0.4, hz));                             // greyish chin
  return { t, w, W, th, near };
}
// growth direction on the head, in head units
const growth = (th, hz) => { const [a, b] = flow(th, hz), e = 0.012, p = H.loftPoint(th + e, hz), q = H.loftPoint(th - e, hz), f = H.loftPoint(th, hz + e), g = H.loftPoint(th, hz - e); let T = p.map((v, i) => v - q[i]), Z = f.map((v, i) => v - g[i]); let l = Math.hypot(...T) || 1; T = T.map((v) => v / l); const d = T[0] * Z[0] + T[1] * Z[1] + T[2] * Z[2]; Z = Z.map((v, i) => v - d * T[i]); l = Math.hypot(...Z) || 1; return [0, 1, 2].map((i) => T[i] * a + (Z[i] / l) * b); };

/* ------------------------------------------------------------ whole dog -- */
const earGrad = (ax, y, z) => { const e = 0.004, a = H.earCoords(ax + e, y, z), b = H.earCoords(ax - e, y, z), c = H.earCoords(ax, y + e, z), d = H.earCoords(ax, y - e, z), f = H.earCoords(ax, y, z + e), g = H.earCoords(ax, y, z - e), G3 = (i) => { const v = [a[i] - b[i], c[i] - d[i], f[i] - g[i]], l = Math.hypot(...v) || 1; return v.map((q) => q / l); }; return { s: G3(0), v: G3(1), rim: G3(3) }; };
export const NECK = { A: [0, 0.400, 0.110], B: [0, 0.556, 0.262] };
export const alongNeck = (y, z) => ((y - 0.400) * 0.156 + (z - 0.110) * 0.152) / (0.156 ** 2 + 0.152 ** 2);

// returns tan and white hair colours, the share of white hairs, fur length/density/lift and the comb direction
export function coat(x, y, z, n) {
  const w = soften(groups(x, y, z), 0.009), S = (...k) => k.reduce((s, i) => s + (w[i] || 0), 0), n1 = nz(x, y, z, 26), n2 = nz(x + 5, y, z, 74), j = 0.011 * n1 + 0.006 * n2, sg = x >= 0 ? 1 : -1;
  const [hx, hy, hz] = H.toEU(x, y, z), ax = Math.abs(hx), head = S('head'), ear = S('earL', 'earR'), neck = S('neck'), torso = S('torso'), tail = S('tail');
  const front = S('shL', 'shR', 'elL', 'elR'), paw = S('wrL', 'wrR'), thigh = S('hpL', 'hpR'), shin = S('knL', 'knR'), foot = S('hkL', 'hkR');
  const T = [0, 0, 0], Wc = [0, 0, 0], comb = [0, 0, 0]; let W = 0, len = 0, dens = 0, lift = 0, bare = 0, skin = null, hollow = 0, lit = 0, wispy = 0, wet = 0, shade = 0, thin = 0, jowlLift = 0;
  const put = (q, t, wc, ww, l, dn, lf, c) => { if (q <= 0) return; for (let i = 0; i < 3; i++) { T[i] += q * t[i]; Wc[i] += q * wc[i]; } W += q * ww; len += q * l; dens += q * dn; lift += q * lf; const m = Math.hypot(...c) || 1; for (let i = 0; i < 3; i++) comb[i] += (q * c[i]) / m; };

  /* body: red-tan back, light band behind the shoulder, cream trousers, white underneath */
  const saddle = sstep(0.35, 0.45, y + j) * sstep(-0.26, -0.05, z) * sstep(0.20, 0.08, z);
  let body = lerp3(C.red, C.redDeep, clamp(0.10 + 0.34 * saddle + 0.20 * n1 + 0.10 * n2)); body = lerp3(body, C.redLight, 0.14 + 0.50 * sstep(0.36, 0.24, y + j));
  body = lerp3(body, C.cream, 0.50 * Math.exp(-(((z - (0.020 - (0.45 - y) * 0.20) + j) / 0.026) ** 2)) * sstep(0.27, 0.36, y)); body = lerp3(body, C.cream, 0.70 * sstep(-0.30, -0.40, z + j) * sstep(0.40, 0.27, y));
  // her left shoulder is white right down the leg; on the right the tan comes forward over the shoulder
  const side = sstep(-0.075, 0.075, x), edge = mix(0.165 - 0.05 * sstep(0.40, 0.47, y), 0.045 + 0.03 * sstep(0.38, 0.46, y), side), wBody = Math.max(sstep(0.212, 0.188, y + j * 1.3), sstep(edge - 0.012, edge + 0.016, z + j * 1.5 + 0.05 * Math.max(0, 0.05 - Math.abs(x))));
  put(torso, body, C.white, wBody, mix(0.027, 0.040, Math.max(sstep(0.16, 0.24, z), sstep(-0.31, -0.40, z))) + 0.010 * sstep(0.24, 0.18, y), 1, mix(0.62, 0.85, sstep(0.10, 0.22, z)), z > 0.12 ? [x * 1.2, -1, -0.30] : [0, -0.45, -1]);
  put(tail, lerp3(C.red, C.cream, sstep(0.375, 0.345, y + j)), C.white, 0, 0.038, 1.2, 0.7, [0, -0.6, -1]);
  /* neck: a full white collar that starts right behind the cheeks and runs onto the shoulders */
  { const back = sstep(0.05, 0.75, n[1] * 0.70 - n[2] * 0.72), e2 = mix(edge, 0.115, back); put(neck, lerp3(C.red, C.redDeep, 0.2), C.white, sstep(e2 - 0.012, e2 + 0.016, z + j * 1.5), mix(0.041, 0.035, back), 2.7, 0.85, [x * 1.5, -0.85, -0.42]); }
  /* legs */
  { const wf = Math.max(sstep(0.245, 0.215, y + j * 1.2), wBody), sl = [0, -1, -0.12]; put(front, body, C.white, wf, mix(0.009, 0.026, sstep(0.10, 0.25, y)), 1.2, 0.5, sl); put(paw, body, C.white, 1, 0.0062, 2.2, 0.35, [0, -0.35, 0.8]);
    put(thigh, lerp3(body, C.cream, 0.40 * sstep(0.22, 0.12, y + j)), C.white, 0, mix(0.022, 0.040, sstep(-0.27, -0.36, z)), 1, 0.62, [0, -0.9, -0.5]); put(shin, lerp3(C.redLight, C.cream, 0.3), C.white, sstep(0.128, 0.098, y + j), 0.014, 1.2, 0.45, [0, -1, -0.12]); put(foot, C.redLight, C.white, 1, 0.0062, 2.2, 0.35, [0, -0.35, 0.8]); }

  /* head */
  if (head > 0) {
    const [ex, ey, ez] = H.eyeLocal(ax, hy, hz), nearEye = ez > -0.10 && Math.hypot(ex, ey) < 0.52, f = face(hx, hy, hz, n1, n2, nearEye ? { ex, ey, ez } : null), muz = sstep(0.02, 0.34, hz), rear = sstep(-0.18, -0.62, hz) * sstep(0.35, -0.10, hy), ruff = Math.max(sstep(-0.90, -1.12, hz), sstep(-1.00, -1.14, hy) * sstep(0.0, -0.3, hz));
    let l = mix(mix(0.0108, 0.0142, rear), 0.0046, muz); l = mix(l, 0.032, ruff * f.W); { const base = sstep(0.58, 0.80, ax) * sstep(-0.12, 0.16, hy) * sstep(-0.56, -0.80, hz); l = mix(l, 0.0185, base); f.t = lerp3(f.t, lerp3(C.redDeep, C.red, 0.70), 0.50 * base); } // longer, richer orange hair below the ear
    // wispy pale tufts over each eye, and the longer hair at the front of the ear base
    const browT = bump((ax - 0.36 - 0.25 * (hy - 0.20)) / 0.13, (hy - 0.215) / 0.075) * sstep(-0.35, -0.12, hz), earT = bump((ax - 0.60) / 0.11, (hy - 0.40) / 0.12) * sstep(-0.42, -0.56, hz) * sstep(-0.95, -0.78, hz); l += 0.0040 * browT + 0.0100 * earT;
    { const jowl = Math.exp(-(((f.W - 0.45) / 0.42) ** 2)) * sstep(-0.42, -0.62, hy) * sstep(0.02, -0.20, hz) + 0.8 * sstep(-0.62, -0.90, hz) * sstep(-0.30, -0.60, hy); l += 0.0125 * clamp(jowl); jowlLift = 0.20 * clamp(jowl); }
    let q = growth(f.th, hz), op = 9;
    if (nearEye) { op = H.openingField(ex, ey); const e = 0.006, gx = H.openingField(ex + e, ey) - op, gy = H.openingField(ex, ey + e) - op, gl = Math.hypot(gx, gy) || 1, k = 1.15 * sstep(0.080, 0.015, op), A = H.EYE_AXES; for (let i = 0; i < 3; i++) q[i] += ((k * (gx * A[0][i] + gy * A[1][i])) / gl) * (i === 0 ? sg : 1); l = mix(0.0034, l, sstep(0.015, 0.17, op)); } // hair parts around the eye
    const s = hy - H.lipY(hz, ax), lipNear = hz > H.CORNER[2] - 0.05 && hz < 0.76 ? sstep(0.10, 0.02, Math.abs(s + (s < 0 ? 0.5 * H.JAW_OPEN * (hz - H.TMJ[2]) : 0))) : 0; if (lipNear) { const skirt = 0.95 * sstep(0.08, 0.28, hz) * sstep(0.13, 0.23, ax); if (s > 0) { q[1] += mix(0.30, -1.0, skirt) * lipNear; l = mix(l, mix(0.0030, 0.0052, skirt), lipNear); } else { q[1] -= 0.9 * lipNear; l = mix(l, 0.0036, lipNear * Math.max(muz, 0.6)); } } else if (s < 0 && hz > 0.05) l = mix(l, 0.0085, sstep(-0.05, -0.14, s) * sstep(0.05, 0.25, hz)); // softer, longer hair on the chin
    // the corners of her mouth stay in sight: a short dark line with only the finest hair beside it (their place checked on two photographs)
    const cz = hz - H.CORNER[2], atCorner = hy < -0.50 && cz > -0.08 && cz < 0.30 ? sstep(-0.050, 0.0, cz) * sstep(0.27, 0.12, cz) : 0, lipGapNear = atCorner ? H.lipNearness(ax, hy, hz) : 9, corner = atCorner * sstep(0.036, 0.014, lipGapNear + 0.006 * n2); if (atCorner) l = mix(l, 0.0023, atCorner * sstep(0.150, 0.045, lipGapNear));
    put(head, lerp3(f.t, C.cream, 0.30 * browT + 0.06 * earT), f.w, f.W, l, mix(6.4, 8.0, muz) * mix(1, 0.32, ruff) * (1 - 0.35 * earT), mix(mix(0.25, 0.30, rear), 0.24, muz) * mix(1, 1.9, ruff) + 0.16 * browT + 0.22 * earT + jowlLift, q); wispy = Math.max(wispy, head * Math.max(browT, earT));

    /* bare skin: lid margins, lips, inside of the mouth, under the nose leather */
    if (nearEye) lit = Math.max(lit, 0.8 * sstep(0.22, 0.06, op) * sstep(-0.05, 0.05, ez));
    if (nearEye && op < 0.11) { // dark, thinly haired skin around the lids, fading into the fur
      const inner = sstep(-0.03, -0.12, ex), edge = H.lidMargin(ex, ey) + 0.0030, rim = edge + mix(0.022, 0.044, inner) - 0.008 * sstep(-0.02, 0.06, ey), dark = 0.56 * sstep(rim + 0.026, edge + 0.004, op + 0.012 * n2);
      for (let i = 0; i < 3; i++) { T[i] = mix(T[i], C.lidSkin[i] * 0.55 * head + T[i] * (1 - head), dark * head); Wc[i] = mix(Wc[i], T[i], dark); } W *= 1 - dark; dens *= mix(1, 0.50, sstep(rim, edge, op)); shade = Math.max(shade, sstep(rim + 0.030, edge + 0.010, op)); if (op < rim) skin = lerp3(C.lidSkin.map((v) => v * 0.85), lerp3(T, Wc, W), sstep(edge + 0.005, rim, op)); if (op < edge) { bare = 1; skin = lerp3(C.lip, C.lidSkin, sstep(edge * 0.5, edge, op)); }
    }
    if (hy < -0.44 && hz > -0.72) {
      const m = H.mouthField(ax, hy, hz), form = H.headForm(ax, hy, hz), inside = m < 0.014 && form < -0.020;
      if (inside) { bare = 1; wet = 1; const back = sstep(0.05, -0.45, hz), deep = sstep(-0.028, -0.075, form + 0.012 * n2); skin = lerp3([0.0300, 0.0160, 0.0185], lerp3([0.100, 0.026, 0.037], [0.030, 0.014, 0.019], sstep(0.10, 0.55, n1 + 0.4 * n2)), deep).map((v) => v * mix(1, 0.20, back)); } // black at the lips, mauve-pink further in, dark at the back
      else if (hz > H.CORNER[2] - 0.05) { // pigmented lips: a thin dark edge above, a broader one below, with short dark hairs mixed into the fur beside it
        const up = s > -0.01, fr = sstep(0.30, 0.56, hz) * sstep(0.34, 0.17, ax), near = sstep(0.10, 0.0, Math.abs(hz - H.CORNER[2])), side = sstep(0.13, 0.24, ax) * (1 - near), wd = (up ? 0.0070 + 0.009 * near : mix(0.011, 0.016, fr)) * (1 - 0.45 * side), g = m + 0.0065 * n2 + 0.0040 * n1, lp = sstep(wd + 0.004, wd - 0.004, g), haze = sstep(wd + (up ? mix(0.026, 0.060, fr) : mix(0.028, 0.056, fr)), wd, g + 0.016 * n2);
        for (let i = 0; i < 3; i++) { T[i] = mix(T[i], C.lip[i] + 0.012, 0.34 * haze * head); Wc[i] = mix(Wc[i], C.smoke[i] * 0.55, (up ? 0.42 * fr + 0.16 : 0.24) * haze * head); }
        dens *= 1 - 0.30 * haze * (1 - 0.6 * side); shade = Math.max(shade, 0.5 * haze * fr); if (haze > 0.05) skin = lerp3(skin || lerp3(T, Wc, W), lerp3(C.lip, C.smoke, 0.10 + 0.08 * n2), haze); if (lp > 0.5) { bare = 1; wet = 1; skin = lerp3([0.0150, 0.0100, 0.0110], [0.064, 0.032, 0.035], clamp(0.30 + 0.45 * n2 + 0.25 * n1)); } }
    }
    if (corner > 0.01) { for (let i = 0; i < 3; i++) { T[i] = mix(T[i], C.lip[i] + 0.010, 0.75 * corner); Wc[i] = mix(Wc[i], C.lip[i] + 0.012, 0.75 * corner); } W = mix(W, 0, 0.6 * corner); dens *= 1 - 0.90 * corner; shade = Math.max(shade, 0.6 * corner); skin = lerp3(skin || lerp3(T, Wc, W), [0.016, 0.011, 0.012], corner); }
    if (hz > 0.45 && hy > -0.70) { const e = H.noseFull(ax, hy, hz), pk = (cx, w, up) => sstep(up + 0.034, up - 0.050, e + 0.018 * n2 + 0.010 * n1 + (Math.abs(hx - cx) / w) * up) * sstep(-0.62, -0.50, hy), h = Math.max(0.85 * pk(0.046, 0.090, 0.112), 0.75 * pk(-0.052, 0.072, 0.062), 0.7 * sstep(0.034, 0.0, e + 0.014 * n2)); // the leather's upper border: two grey points, the larger on her left, pink skin around them
      if (h > 0.01) { for (let i = 0; i < 3; i++) Wc[i] = mix(Wc[i], lerp3(C.smoke, C.noseBlack, 0.55)[i], 0.86 * h * head); dens *= 1 - 0.45 * h; shade = Math.max(shade, 0.6 * h); len *= 1 - 0.35 * h; skin = lerp3(skin || lerp3(T, Wc, W), [0.050, 0.046, 0.050], 0.9 * h); }
      if (e < 0.016) { const k = sstep(0.012, 0.002, e + 0.003 * n2); for (let i = 0; i < 3; i++) Wc[i] = mix(Wc[i], C.noseBlack[i], 0.8 * k); if (e < -0.004) { bare = 1; skin = C.noseBlack; } } }
  }
  /* ears: short dense coat outside, thin hair over pinkish-brown skin inside, soft tufts from the front edge at the base */
  if (ear > 0.01) {
    const [s, v, h, rim] = H.earCoords(ax, hy, hz), g = earGrad(ax, hy, hz), inner = sstep(-0.002, 0.010, h) * sstep(0.004, -0.030, rim), m = (a) => [a[0] * sg, a[1], a[2]], jj = 0.020 * n1 + 0.012 * n2, edgeK = sstep(-0.085, -0.006, rim);
    const sL = -0.205 + 0.42 * Math.max(0, v - 0.24), sR = 0.140 - 0.10 * Math.max(0, v - 0.20), skinA = sstep(-0.01, 0.10, v) * sstep(sL - 0.050, sL + 0.085, s + 1.6 * jj) * sstep(sR + 0.080, sR - 0.060, s + 1.6 * jj) * sstep(0.68, 0.34, v + 1.6 * jj) * inner; // triangle of bare mauve skin
    const sweep = sstep(sL + 0.050, sL - 0.050, s + jj) * sstep(0.84, 0.42, v) * inner, baseT = sstep(0.17, 0.02, v) * inner, fringe = sstep(-0.040, -0.004, rim) * sstep(0.05, 0.25, v); // long hair sweeping in from the front edge; tufts at the base; pale fringe on the rim
    const out = lerp3(lerp3(C.red, C.redDeep, clamp(0.30 + 0.20 * n1)), C.redLight, 0.40 * edgeK), blade = lerp3(C.red, C.redLight, clamp(0.42 + 0.22 * n1)), hair = lerp3(lerp3(blade, C.cream, 0.07 * sweep + 0.34 * baseT + 0.16 * sstep(0.45, 0.15, v) * sstep(0.0, 0.2, s)), C.redDeep, 0.10 * sweep);
    const t = lerp3(lerp3(lerp3(out, hair, inner), C.cream, 0.26 * fringe), C.earSkin, 0.42 * skinA), flow = [0, 1, 2].map((i) => g.v[i] * mix(1, mix(0.85, 0.70, sweep), inner) + g.s[i] * mix(0.9 * s, mix(0.9 * s + 0.10, 0.95, sweep), inner) + g.rim[i] * 0.80 * fringe);
    const cross = sstep(sL - 0.13, sL - 0.02, s) * sstep(sL + 0.10, sL + 0.02, s) * sstep(0.70, 0.40, v) * inner, lIn = 0.0095 * cross + mix(mix(0.0050, 0.0190, clamp(sweep * sstep(0.62, 0.25, v) + 0.9 * baseT)), 0.0125, 0.9 * skinA * (1 - baseT)), l = mix(mix(0.0060, lIn, inner), 0.0056, 0.8 * fringe);
    put(ear, t, C.white, 0, l, mix(8.0, mix(mix(7.0, 4.2, clamp(sweep + baseT)), 0.75, skinA * (1 - 0.6 * baseT)), inner), mix(0.30, mix(0.18, 0.55, clamp(sweep + baseT)) + 0.10 * skinA + 0.12 * cross, inner) + 0.12 * fringe, m(flow));
    const deep = sstep(0.62, 0.02, v) * inner * sstep(0.36, 0.06, Math.abs(s + 0.02)); hollow = Math.max(hollow, ear * deep * 0.35); lit = Math.max(lit, 0.6 * inner * clamp(sweep + baseT)); wispy = Math.max(wispy, 0.55 * ear * clamp(sweep + baseT + fringe));
    if (inner > 0.4 && ear > 0.4) { const vein = sstep(0.62, 0.95, 1 - Math.abs(nz(x + 0.05 * n1, y, z, 62))) * 0.35 * skinA; skin = lerp3(hair.map((q) => q * 0.80), lerp3(lerp3(C.earSkin.map((q) => q * 1.22), [0.46, 0.24, 0.23], 0.30 * sstep(0.42, 0.05, v) + 0.08 * n2), [0.42, 0.16, 0.18], 0.7 * vein), skinA).map((q) => q * mix(1, 0.86, deep)); }
    thin = Math.max(thin, ear * sstep(0.06, 0.42, v));
  }
  const tn = 1 + (0.06 * nz(x, y + 9, z, 170) + 0.05 * n2) * (1 - 0.75 * ear); for (let i = 0; i < 3; i++) { T[i] *= tn; Wc[i] *= 1 + 0.04 * n2; }
  if (hollow) for (let i = 0; i < 3; i++) T[i] *= mix(1, i === 0 ? 0.90 : 0.85, hollow); // the cup falls into warm shade
  // how the hair behaves: locks, waves, stray hairs, dark guard hairs, looseness
  const root = head * (1 - ear) * bump((ax - 0.82) / 0.20, (hy - 0.02) / 0.26) * sstep(-0.34, -0.56, hz) * sstep(-1.05, -0.85, hz); // where the coat climbs onto the ear it lies flat, and light reaches down to the skin
  lift *= 1 - 0.36 * root; lit = Math.max(lit, 0.85 * root);
  const long = sstep(0.012, 0.030, len), ruffy = clamp(neck + 0.5 * torso + tail), leg = clamp(front + paw + thigh + shin + foot);
  const region = ear > 0.5 ? 7 : neck > 0.45 || (head > 0.45 && len > 0.018) ? (x > 0 ? 1 : 2) : head > 0.45 ? 0 : z > 0.13 ? 3 : z < -0.22 ? 5 : y < 0.27 ? 6 : 4;
  return { tan: T, white: Wc, W: clamp(W), len, dens: bare ? 0 : dens, lift, comb, skin, lit, thin, calm: ear, soft: clamp(neck + 0.6 * torso),
    wet, clump: mix(0.22, mix(0.54, 0.52, clamp(W)), sstep(0.012, 0.027, len)) * (1 - 0.55 * ear) + 0.25 * wispy, curl: 0.030 * ruffy + 0.018 * leg, occ: mix(0.18, 0.38, sstep(0.010, 0.026, len)) * (1 - 0.62 * ear) * (1 - 0.30 * clamp(W)) * (1 - 0.45 * root), fly: (0.012 - 0.004 * long + 0.05 * wispy) * (1 - 0.7 * ear), dark: (0.035 + 0.02 * head + 0.09 * torso) * (1 - W) + 0.55 * shade, gloss: mix(0.55, 0.42, clamp(W)) * (1 - 0.55 * ear), reg: region, flex: mix(0.25, 1, long), wide: 1, mixw: 0.70 };
}

/* ------------------------------------------------------- skin weights -- */
export function weights(x, y, z, NAMES) {
  const w = soften(groups(x, y, z), 0.013), o = {}, add = (b, v) => { if (v > 0) o[b] = (o[b] || 0) + v; }, [hx, hy, hz] = H.toEU(x, y, z), ax = Math.abs(hx);
  for (const k in w) {
    if (k === 'torso') { const a = sstep(-0.02, -0.24, z), c = sstep(-0.10, 0.12, z) * (1 - a); add('hips', w[k] * a); add('chest', w[k] * c); add('spine', w[k] * (1 - a - c)); }
    else if (k === 'neck') { const t = alongNeck(y, z), h = sstep(0.55, 1.10, t), c = sstep(0.42, -0.10, t); add('head', w[k] * h); add('chest', w[k] * c); add('neck', w[k] * (1 - h - c)); }
    else if (k === 'earL' || k === 'earR') { const s = k.slice(3), v = H.earCoords(ax, hy, hz)[1], t = sstep(0.30, 0.78, v), b = sstep(-0.06, 0.20, v); add('head', w[k] * (1 - b)); add('earTip' + s, w[k] * b * t); add('ear' + s, w[k] * b * (1 - t)); }
    else add(k, w[k]);
  }
  const top = Object.entries(o).filter((e) => e[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4); let s = 0; for (const t of top) s += t[1]; return top.map(([b, v]) => [NAMES.indexOf(b), v / s]);
}
