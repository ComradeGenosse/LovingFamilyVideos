// What grows where: colour, markings, fur length, how flat it lies and which way it is combed.
import * as H from './head.js';
import { EU } from './head.js';
import { G, LEGS, evalGroup } from './body.js';
import { white, pale, tone } from './markings.js';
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
function face(hx, hy, hz, n1, n2) {
  const ax = Math.abs(hx), th = H.loftAngle(hx, hy, hz), j1 = 0.030 * n1 + 0.022 * n2;
  let t = lerp3(C.red, C.redLight, clamp(0.34 + 0.22 * n1));
  t = lerp3(t, C.redDeep, 0.26 * sstep(0.25, 0.60, hy) * sstep(-0.35, -0.8, hz));                       // richer over the crown
  t = lerp3(t, C.redDeep, 0.34 * bump((ax - 0.74) / 0.15, (hy - 0.12) / 0.20) * sstep(-0.35, -0.6, hz) + 0.20 * bump((ax - 0.62) / 0.16, (hy - 0.26) / 0.16)); // and at the temples, below the ears
  t = lerp3(t, C.cream, 0.34 * sstep(-0.15, -0.75, hy) * sstep(0.25, -0.15, hz));                        // paler cheeks
  t = lerp3(t, C.cream, 0.70 * pale(th, hz));
  t = lerp3(t, C.cream, 0.30 * bump((ax - 0.345) / 0.120, (hy - 0.200 + (ax - 0.34) * 0.25) / 0.070) * sstep(-0.3, -0.1, hz));   // light eyebrow marks
  t = lerp3(t, C.redDeep, 0.34 * bump((ax - 0.185) / 0.060, (hy - 0.040) / 0.110) * sstep(-0.05, 0.05, hz));                    // shaded inner brow
  t = lerp3(t, C.redDeep, 0.42 * bump((ax - 0.330) / 0.150, (hy + 0.245 + 0.35 * (ax - 0.33)) / 0.045) * sstep(-0.1, 0.02, hz));                     // soft shadow under the eye
  t = lerp3(t, C.redDeep, 0.34 * bump((ax - 0.285 - 0.3 * (hy - 0.225)) / 0.055, (hy - 0.230) / 0.070) * sstep(-0.25, -0.05, hz));    // the small dark mark over each inner brow
  t = lerp3(t, C.redDeep, 0.34 * bump((ax - 0.600) / 0.100, (hy + 0.045 + 0.45 * (ax - 0.60)) / 0.026));                                   // line running back from the outer corner
  const k = 1 + 0.75 * tone(th, hz); t = t.map((v) => v * k);
  t = lerp3(t, C.smoke, 0.55 * Math.max(blob(hx, hy, hz, [-0.80, 0.0, -0.60], 0.022), blob(hx, hy, hz, [-0.70, -0.55, -0.45], 0.020), blob(hx, hy, hz, [0.79, -0.04, -0.56], 0.022))); // little cheek moles
  const jr = 1 + 1.6 * sstep(-0.35, -0.75, hz); let W = white(th + j1 * 0.6 * jr, hz + j1 * 0.5 * jr);
  const s = hy - H.lipY(hz, ax); if (hz > -0.05) W = Math.max(W, sstep(-0.045, -0.085, s + j1 * 0.5) * sstep(-0.02, 0.10, hz)); // white chin
  let w = C.white; const front = sstep(0.40, 0.62, hz);
  w = lerp3(w, C.ticking, 0.10 * (0.5 + 0.5 * n2) * sstep(0.12, 0.35, hz));
  w = lerp3(w, C.skin, 0.50 * bump(hx / 0.115, (hz - 0.665) / 0.085) * sstep(-0.50, -0.38, hy) + 0.16 * front * sstep(-0.62, -0.45, hy)); // pink skin showing through just above the nose
  w = lerp3(w, C.skin, 0.13 * sstep(0.1, 0.3, hz) * sstep(-0.55, -0.80, hy));
  if (hz > 0.20) for (const [z, y] of WHISKER) { const q = Math.hypot(hz - z, hy - y); if (q < 0.03) w = lerp3(w, C.smoke, 0.50 * sstep(0.017, 0.005, q)); }
  w = lerp3(w, C.smoke, 0.12 * sstep(-0.86, -0.96, hy) * sstep(0.2, 0.4, hz));                             // greyish chin
  return { t, w, W };
}

/* ------------------------------------------------------------ whole dog -- */
const earGrad = (ax, y, z) => { const e = 0.004, a = H.earCoords(ax + e, y, z), b = H.earCoords(ax - e, y, z), c = H.earCoords(ax, y + e, z), d = H.earCoords(ax, y - e, z), f = H.earCoords(ax, y, z + e), g = H.earCoords(ax, y, z - e), G3 = (i) => { const v = [a[i] - b[i], c[i] - d[i], f[i] - g[i]], l = Math.hypot(...v) || 1; return v.map((q) => q / l); }; return { s: G3(0), v: G3(1), rim: G3(3) }; };
export const NECK = { A: [0, 0.400, 0.110], B: [0, 0.556, 0.262] };
export const alongNeck = (y, z) => ((y - 0.400) * 0.156 + (z - 0.110) * 0.152) / (0.156 ** 2 + 0.152 ** 2);

// returns tan and white hair colours, the share of white hairs, fur length/density/lift and the comb direction
export function coat(x, y, z, n) {
  const w = soften(groups(x, y, z), 0.009), S = (...k) => k.reduce((s, i) => s + (w[i] || 0), 0), n1 = nz(x, y, z, 26), n2 = nz(x + 5, y, z, 74), j = 0.011 * n1 + 0.006 * n2, sg = x >= 0 ? 1 : -1;
  const [hx, hy, hz] = H.toEU(x, y, z), ax = Math.abs(hx), head = S('head'), ear = S('earL', 'earR'), neck = S('neck'), torso = S('torso'), tail = S('tail');
  const front = S('shL', 'shR', 'elL', 'elR'), paw = S('wrL', 'wrR'), thigh = S('hpL', 'hpR'), shin = S('knL', 'knR'), foot = S('hkL', 'hkR');
  const T = [0, 0, 0], Wc = [0, 0, 0], comb = [0, 0, 0]; let W = 0, len = 0, dens = 0, lift = 0, bare = 0, skin = null, hollow = 0, lit = 0;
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
  { const back = sstep(0.05, 0.75, n[1] * 0.70 - n[2] * 0.72), e2 = mix(edge, 0.115, back); put(neck, lerp3(C.red, C.redDeep, 0.2), C.white, sstep(e2 - 0.012, e2 + 0.016, z + j * 1.5), mix(0.041, 0.035, back), 1.9, 0.85, [x * 1.5, -0.85, -0.42]); }
  /* legs */
  { const wf = Math.max(sstep(0.245, 0.215, y + j * 1.2), wBody), sl = [0, -1, -0.12]; put(front, body, C.white, wf, mix(0.009, 0.026, sstep(0.10, 0.25, y)), 1.2, 0.5, sl); put(paw, body, C.white, 1, 0.0062, 2.2, 0.35, [0, -0.35, 0.8]);
    put(thigh, lerp3(body, C.cream, 0.40 * sstep(0.22, 0.12, y + j)), C.white, 0, mix(0.022, 0.040, sstep(-0.27, -0.36, z)), 1, 0.62, [0, -0.9, -0.5]); put(shin, lerp3(C.redLight, C.cream, 0.3), C.white, sstep(0.128, 0.098, y + j), 0.014, 1.2, 0.45, [0, -1, -0.12]); put(foot, C.redLight, C.white, 1, 0.0062, 2.2, 0.35, [0, -0.35, 0.8]); }

  /* head */
  if (head > 0) {
    const f = face(hx, hy, hz, n1, n2), muz = sstep(0.02, 0.34, hz), rear = sstep(-0.18, -0.62, hz) * sstep(0.35, -0.10, hy), ruff = Math.max(sstep(-0.90, -1.12, hz), sstep(-0.90, -1.02, hy) * sstep(0.0, -0.3, hz));
    let l = mix(mix(0.0085, 0.0125, rear), 0.0040, muz); l = mix(l, 0.032, ruff * f.W); l = mix(l, 0.0125, sstep(0.50, 0.75, ax) * sstep(0.10, 0.40, hy) * sstep(-0.4, -0.6, hz));
    let q = [hx * 0.80, hy + 0.60, hz - 1.02]; const ql = Math.hypot(...q); q = q.map((v) => v / ql); q[1] -= 0.55 * sstep(0.10, -0.35, hy) * sstep(0.25, -0.15, hz); if (ruff > 0) q = [q[0] * (1 - ruff) + hx * 0.25 * ruff, q[1] * (1 - ruff) - 0.9 * ruff, q[2] * (1 - ruff) - 0.35 * ruff];
    const [ex, ey, ez] = H.eyeLocal(ax, hy, hz), nearEye = ez > -0.05 && Math.hypot(ex, ey) < 0.33; let op = 9;
    if (nearEye) { op = H.openingField(ex, ey); const e = 0.006, gx = H.openingField(ex + e, ey) - op, gy = H.openingField(ex, ey + e) - op, gl = Math.hypot(gx, gy) || 1, k = 1.5 * sstep(0.115, 0.02, op), A = H.EYE_AXES; for (let i = 0; i < 3; i++) q[i] += ((k * (gx * A[0][i] + gy * A[1][i])) / gl) * (i === 0 ? sg : 1); l = mix(0.0034, l, sstep(0.02, 0.20, op)); } // hair parts around the eye
    const s = hy - H.lipY(hz, ax), lipNear = hz > H.CORNER[2] - 0.05 && hz < 0.76 ? sstep(0.10, 0.02, Math.abs(s + (s < 0 ? 0.5 * H.JAW_OPEN * (hz - H.TMJ[2]) : 0))) : 0; if (lipNear) { const skirt = 0.95 * sstep(0.08, 0.28, hz) * sstep(0.13, 0.23, ax); if (s > 0) { q[1] += mix(0.30, -1.6, skirt) * lipNear; l = mix(l, mix(0.0030, 0.0092, skirt), lipNear); } else { q[1] -= 0.9 * lipNear; l = mix(l, 0.0036, lipNear * Math.max(muz, 0.6)); } } else if (s < 0 && hz > 0.05) l = mix(l, 0.0085, sstep(-0.05, -0.14, s) * sstep(0.05, 0.25, hz)); // softer, longer hair on the chin
    put(head, f.t, f.w, f.W, l, mix(6.4, 8.0, muz) * mix(1, 0.32, ruff), mix(mix(0.30, 0.40, rear), 0.24, muz) * mix(1, 1.9, ruff), q);

    /* bare skin: lid margins, lips, inside of the mouth, under the nose leather */
    if (nearEye) lit = Math.max(lit, 1.2 * sstep(0.20, 0.05, op) * sstep(0.02, -0.05, ey)); // light fur right under the eye
    if (nearEye && op < 0.10) { const inner = sstep(-0.02, -0.13, ex), wide = 0.0085 + 0.009 * inner + 0.004 * sstep(0, -0.08, ey), dark = 0.62 * sstep(0.034 + 0.080 * inner, wide, op + 0.012 * n2) * mix(0.62, 1, inner); for (let i = 0; i < 3; i++) { T[i] = mix(T[i], C.lidSkin[i] * 0.55 * head + T[i] * (1 - head), dark * head); Wc[i] = mix(Wc[i], T[i], dark); } W *= 1 - dark; if (op < wide) { bare = 1; skin = lerp3(C.lip, C.lidSkin, sstep(0.0015, 0.0115, op)); } }
    if (hy < -0.5 && hz > -0.5) {
      const m = H.mouthField(ax, hy, hz), inside = m < 0.014 && H.headForm(ax, hy, hz) < -0.020; if (inside) { bare = 1; skin = lerp3(C.mouth, C.lip, sstep(-0.075, -0.030, H.headForm(ax, hy, hz))); skin = lerp3(C.lip, skin, sstep(-0.05, 0.16, hz) * sstep(0.60, 0.42, hz) * sstep(-0.045, -0.085, H.headForm(ax, hy, hz))).map((v) => v * mix(0.30, 1, sstep(-0.30, 0.35, hz))); }
      else if (hz > H.CORNER[2] - 0.04) { const fr = sstep(0.40, 0.60, hz) * sstep(0.24, 0.14, ax), wd = s > -0.01 ? mix(-0.0010, 0.002, fr) : mix(0.0050, 0.007, fr), lp = sstep(wd + 0.018, wd * 0.4, m + 0.004 * n2) * mix(0.85, 1, fr); if (lp > 0) { for (let i = 0; i < 3; i++) { T[i] = mix(T[i], C.lip[i], 0.12 * lp); Wc[i] = mix(Wc[i], C.smoke[i], 0.22 * lp); } dens *= 1 - sstep(0.15, 0.75, lp); skin = lerp3(lerp3(T, Wc, W), lerp3(C.lip, C.smoke, 0.10 + 0.10 * n2), sstep(0.05, 0.85, lp)); if (lp > 0.80) bare = 1; } }
    }
    if (hz > 0.55) { const e = H.noseFull(ax, hy, hz); if (e < 0.10) { const h = 0.42 * sstep(0.085, 0.0, e + 0.05 * n2 + 0.03 * n1) * sstep(-0.56, -0.46, hy); for (let i = 0; i < 3; i++) Wc[i] = mix(Wc[i], C.smoke[i], h * head); } // greyish skin fading in above the leather
      if (e < 0.020) { const k = sstep(0.014, 0.002, e + 0.003 * n2); for (let i = 0; i < 3; i++) Wc[i] = mix(Wc[i], C.noseBlack[i], 0.8 * k); if (e < 0.0) { bare = 1; skin = C.noseBlack; } } if (H.philtrum(ax, hy, hz) < 0.008) { bare = 1; skin = C.lip; } }
  }
  /* ears: short dense coat outside, thin hair over pinkish-brown skin inside, soft tufts from the front edge at the base */
  if (ear > 0.01) {
    const [s, v, h, rim] = H.earCoords(ax, hy, hz), g = earGrad(ax, hy, hz), inner = sstep(-0.002, 0.010, h) * sstep(0.004, -0.030, rim), m = (a) => [a[0] * sg, a[1], a[2]];
    const out = lerp3(lerp3(C.red, C.redDeep, clamp(0.30 + 0.20 * n1)), C.redLight, 0.45 * sstep(-0.05, -0.005, rim));
    const cup = sstep(0.66, 0.16, v) * sstep(0.31, 0.12, Math.abs(s + 0.02)), tuft = sstep(0.86, 0.18, v) * sstep(0.06, -0.34, s) + 0.50 * sstep(0.30, 0.02, v), blade = lerp3(C.red, C.redLight, clamp(0.25 + 0.15 * n1)); // bare low in the cup
    const deep = sstep(0.60, 0.02, v) * sstep(0.42, 0.10, Math.abs(s + 0.03)) * inner, inn = lerp3(lerp3(blade, C.earSkin, 0.75 * cup), lerp3(C.redLight, C.cream, 0.25), clamp(0.75 * tuft)), t = lerp3(out, inn, inner), edgeK = sstep(-0.110, -0.004, rim);
    const flow = [0, 1, 2].map((i) => g.v[i] * mix(1, 0.55, inner) + g.s[i] * mix(0.9 * s, mix(1.1 * s, 0.9, clamp(tuft)), inner) + g.rim[i] * 0.55 * edgeK);
    put(ear, t, C.white, 0, mix(mix(0.0055, 0.0042, edgeK), mix(mix(0.0034, 0.0024, cup), 0.0225, clamp(tuft) ** 1.7), inner), mix(8.0, mix(mix(9.0, 1.8, cup), 3.0, clamp(tuft)), inner), mix(0.30, mix(0.16, 0.62, clamp(tuft)), inner), m(flow));
    hollow = Math.max(hollow, ear * deep * 0.6); lit = Math.max(lit, inner * clamp(tuft));
    if (inner > 0.5 && ear > 0.5) skin = lerp3(lerp3(blade, C.redDeep, 0.10), lerp3(C.earSkin, C.redDeep, 0.30 * sstep(0.35, 0.05, v)), clamp(0.10 + 0.90 * cup)).map((q) => q * mix(1, 0.92, deep));
  }
  const tn = 1 + (0.06 * nz(x, y + 9, z, 170) + 0.05 * n2) * (1 - 0.75 * ear); for (let i = 0; i < 3; i++) { T[i] *= tn; Wc[i] *= 1 + 0.04 * n2; }
  if (hollow) for (let i = 0; i < 3; i++) T[i] *= mix(1, i === 0 ? 0.90 : 0.85, hollow); // the cup falls into warm shade
  return { tan: T, white: Wc, W: clamp(W), len, dens: bare ? 0 : dens, lift, comb, skin, lit, calm: ear, soft: clamp(neck + 0.6 * torso) };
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
  if (y > 0.40 && hz > -0.75) { // the face controls borrow influence from the head
    const f = { jaw: H.jawWeight(ax, hy, hz) }; for (const [s, S] of [['L', 1], ['R', -1]]) { f['cheek' + s] = 0.92 * sstep(1, 0.05, Math.hypot((hx - S * H.CORNER[0]) * 0.75, hy - H.CORNER[1], (hz - H.CORNER[2]) * 0.62) / 0.30); f['brow' + s] = 0.85 * sstep(1, 0.1, Math.hypot(hx - S * 0.30, hy - 0.215, hz - 0.0) / 0.17); }
    f.jaw *= 1 - Math.min(1, f.cheekL + f.cheekR); let u = 0; for (const b in f) u += f[b]; if (u > 1) for (const b in f) f[b] /= u; u = Math.min(1, u);
    const h = o.head || 0, nk = o.neck || 0; for (const b in f) add(b, h * f[b]); o.head = h * (1 - u); if (nk) { add('jaw', nk * f.jaw * 0.8); o.neck = nk * (1 - f.jaw * 0.8); }
  }
  const top = Object.entries(o).filter((e) => e[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4); let s = 0; for (const t of top) s += t[1]; return top.map(([b, v]) => [NAMES.indexOf(b), v / s]);
}
