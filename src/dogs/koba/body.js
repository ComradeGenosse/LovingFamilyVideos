// Koba from the neck down: Prana's build, with his long tail. The differences are marked KOBA.
import { smin, smax, sstep, ellipsoid, cone, surfaceNets, trim, relax } from '../../sdf.js';
import { EU, HO, hp, toEU, headField, lipNearness } from './head.js';
import { BODY } from './config.js';

const two = (cx, cy, cz, rx, ry, rz, k) => [[ellipsoid(cx, cy, cz, rx, ry, rz), k], [ellipsoid(-cx, cy, cz, rx, ry, rz), k]];
export const evalGroup = (g, x, y, z) => { let d = 9; for (const [f, k] of g) d = smin(d, f(x, y, z), k); return d; };

// everything below is modelled with the approved back; a longer one is stretched between the ribs and the hips only
const Z0 = -0.010, Z1 = -0.200, LO = BODY.longer;
export const stretched = (z) => (!LO || z >= Z0 ? z : z <= Z1 ? z - LO : Z0 + ((z - Z0) * (Z1 - LO - Z0)) / (Z1 - Z0)); // modelled place -> place on the finished dog
export const modelled = (z) => (!LO || z >= Z0 ? z : z <= Z1 - LO ? z + LO : Z0 + ((z - Z0) * (Z1 - Z0)) / (Z1 - LO - Z0)); // and back

const HIND = { x: 0.092, a: [0.27, -0.275], b: [0.165, -0.232], c: [0.082, -0.325], paw: -0.29 }, back = ([y, z]) => [y, stretched(z)];
export const LEG = { front: { x: 0.088, a: [0.255, 0.165], b: [0.15, 0.135], c: [0.058, 0.172], paw: 0.20 }, hind: { x: HIND.x, a: back(HIND.a), b: back(HIND.b), c: back(HIND.c), paw: stretched(HIND.paw) } };

/* KOBA: his tail, as he carries it when he stands at ease: a gentle sickle, thick with fur. Length from the video from above. [x, y, z, half thickness], in the coordinates of modelled() */
export const TAIL = [[0, 0.368, -0.366, 0.0400], [0, 0.373, -0.432, 0.0410], [0, 0.387, -0.496, 0.0420], [0, 0.414, -0.556, 0.0405], [0, 0.455, -0.602, 0.0350], [0, 0.500, -0.630, 0.0235]];
const TL = TAIL.map(() => 0); for (let i = 1; i < TAIL.length; i++) TL[i] = TL[i - 1] + Math.hypot(TAIL[i][1] - TAIL[i - 1][1], TAIL[i][2] - TAIL[i - 1][2]);
export function tailAt(y, z) { let best = 9, t = 0, dir = [0, 0, -1]; for (let i = 1; i < TAIL.length; i++) { const a = TAIL[i - 1], b = TAIL[i], ey = b[1] - a[1], ez = b[2] - a[2], l = ey * ey + ez * ez, h = Math.min(1, Math.max(0, ((y - a[1]) * ey + (z - a[2]) * ez) / l)), d = Math.hypot(y - a[1] - ey * h, z - a[2] - ez * h); if (d < best) { best = d; t = (TL[i - 1] + Math.sqrt(l) * h) / TL[TL.length - 1]; dir = [0, ey / Math.sqrt(l), ez / Math.sqrt(l)]; } } return [t, dir]; } // how far along the tail (0 root, 1 tip) and which way it runs there

export const G = {
  // long, low and sturdy: one deep barrel from the shoulders to the rump
  torso: [
    [ellipsoid(0, 0.314, 0.100, 0.130, 0.150, 0.165), 0.05], [ellipsoid(0, 0.306, -0.030, 0.134, 0.150, 0.20), 0.08],
    [ellipsoid(0, 0.322, -0.170, 0.114, 0.119, 0.16), 0.08], [ellipsoid(0, 0.327, -0.285, 0.127, 0.123, 0.120), 0.08], // KOBA: slimmer in the waist, the belly rises toward the hind legs (0.311 0.127 0.139 and 0.322 0.137 0.134)
    ...two(0.070, 0.366, 0.100, 0.070, 0.092, 0.098, 0.09),       // shoulder blades, carrying the line of the neck into the back
    [ellipsoid(0, 0.338, 0.186, 0.100, 0.118, 0.086), 0.09], [ellipsoid(0, 0.292, 0.205, 0.046, 0.082, 0.062), 0.08],      // forechest: narrow, with the keel of the breastbone in front
  ],
  // short thick neck, as wide as the skull, set low between the shoulders. KOBA: nothing under his chin, the jaw is free as far back as below the ear
  neck: [
    [cone([0, 0.396, 0.112], [0, HO[1] - 0.058, HO[2] - 0.166], 0.118, 0.094), 0.08], ...two(0.034, HO[1] - 0.092, HO[2] - 0.192, 0.077, 0.078, 0.068, 0.06), [ellipsoid(0, 0.410, 0.220, 0.097, 0.094, 0.082), 0.10],
  ],
  tail: TAIL.slice(1).map((b, i) => [cone(TAIL[i].slice(0, 3), b.slice(0, 3), TAIL[i][3], b[3]), 0.030]), // KOBA: a full tail
};
export const LEGS = {};
for (const [s, S] of [['L', 1], ['R', -1]]) {
  const fx = S * LEG.front.x, hx = S * HIND.x, P = (x, a) => [x, a[0], a[1]];
  LEGS['sh' + s] = [[ellipsoid(S * 0.082, 0.256, 0.146, 0.052, 0.088, 0.070), 0.05], [cone(P(fx, LEG.front.a), P(fx, LEG.front.b), 0.050, 0.038), 0.04]];
  LEGS['el' + s] = [[cone(P(fx, LEG.front.b), P(fx, LEG.front.c), 0.0365, 0.0255), 0.03], [ellipsoid(fx, 0.152, 0.112, 0.022, 0.026, 0.020), 0.03]]; // with the point of the elbow behind
  LEGS['wr' + s] = [[cone([fx, 0.056, 0.172], [fx, 0.030, 0.190], 0.0245, 0.0235), 0.02], [ellipsoid(fx, 0.0265, 0.200, 0.0300, 0.0260, 0.0400), 0.02]];
  LEGS['hp' + s] = [[ellipsoid(S * 0.084, 0.224, -0.274, 0.064, 0.116, 0.100), 0.05]];
  LEGS['kn' + s] = [[cone(P(hx, HIND.b), P(hx, HIND.c), 0.046, 0.0215), 0.04]];
  LEGS['hk' + s] = [[cone(P(hx, HIND.c), [hx, 0.030, -0.312], 0.0225, 0.0225), 0.02], [ellipsoid(hx, 0.0255, -0.291, 0.0280, 0.0250, 0.0400), 0.02]];
  for (const i of [-1.5, -0.5, 0.5, 1.5]) { // toes
    const zz = 0.010 * (1.5 - Math.abs(i));
    LEGS['wr' + s].push([ellipsoid(fx + i * 0.0152, 0.0200, 0.229 + 0.8 * zz, 0.0102, 0.0185, 0.0170), 0.0055]);
    LEGS['hk' + s].push([ellipsoid(hx + i * 0.0144, 0.0195, -0.262 + 0.8 * zz, 0.0098, 0.0175, 0.0165), 0.0055]);
  }
}
export const headM = (x, y, z) => headField(...toEU(x, y, z)) * EU;
// the muscles and folds that show through a short coat: the groove behind the shoulder blade, the hollow in front of the thigh, the last ribs
const line = (y, z, y0, z0, y1, z1, w) => { const a = y1 - y0, b = z1 - z0, t = Math.min(1, Math.max(0, ((y - y0) * a + (z - z0) * b) / (a * a + b * b))), q = Math.hypot(y - y0 - a * t, z - z0 - b * t) / w; return Math.exp(-q * q); };
const folds = (ax, y, z) => { if (ax < 0.03 || y < 0.12 || y > 0.50) return 0; const k = 0.55 * sstep(0.03, 0.075, ax); /* KOBA: 0.55, a short coat hides less */ return k * (-0.0052 * line(y, z, 0.425, 0.040, 0.235, 0.062, 0.022) + 0.0050 * line(y, z, 0.415, 0.090, 0.270, 0.110, 0.028) - 0.0045 * line(y, z, 0.350, -0.185, 0.190, -0.196, 0.026) + 0.0040 * line(y, z, 0.330, -0.140, 0.230, -0.120, 0.030)); };
export function trunkSdf(x, y, z) { // everything but the head
  let d = 9; z = modelled(z);
  if (y < 0.62) d = smin(evalGroup(G.torso, x, y, z), evalGroup(G.tail, x, y, z), 0.04);
  if (y < 0.44) for (const s of ['L', 'R']) {
    const S = s === 'L' ? 1 : -1; if (S * x < -0.03) continue;
    d = smin(d, smin(smin(evalGroup(LEGS['sh' + s], x, y, z), evalGroup(LEGS['el' + s], x, y, z), 0.03), evalGroup(LEGS['wr' + s], x, y, z), 0.025), 0.055);
    d = smin(d, smin(smin(evalGroup(LEGS['hp' + s], x, y, z), evalGroup(LEGS['kn' + s], x, y, z), 0.04), evalGroup(LEGS['hk' + s], x, y, z), 0.025), 0.062);
  }
  return smin(d, evalGroup(G.neck, x, y, z), 0.11) - folds(Math.abs(x), y, z);
}
export function bodySdf(x, y, z) {
  if (z > HO[2] + 0.022) return headM(x, y, z);
  const d = trunkSdf(x, y, z); return y < 0.33 || z < 0.06 ? d : smin(d, headM(x, y, z), 0.046 - 0.042 * sstep(HO[2] - 0.138, HO[2] - 0.008, z)); // the chin stays free, the skull melts into the neck
}

/* ------------------------------------------------------------- meshing -- */
// Different parts need different detail: about 6 mm on the back, 1 mm around the eyes.
const collarSide = (y, z) => (y - 0.452) * 0.738 + (z - 0.212) * 0.674; // the coarse/fine seam lies under the collar
const toE = (x, y, z) => { const q = toEU(x, y, z); q[0] = Math.abs(q[0]); return q; };
const boxes = { // in eye units, grown by e
  eye: (x, y, z, e) => Math.abs(x - 0.365) < 0.285 + e && Math.abs(y + 0.055) < 0.275 + e && z > -0.27 - e && z < 0.33 + e,
  ear: (x, y, z, e) => y > -0.06 - e && x > 0.26 - e && z < -0.30 + e && z > -1.38 - e,
  muzzle: (x, y, z, e) => y < -0.50 + e && y > -1.07 - e && z > -0.40 - e && !(Math.abs(x - 0.365) < 0.285 && y > -0.33 && z < 0.33),
};
// KOBA: the boxes are drawn on the form; on his own head they end up elsewhere, so each part is searched for wherever its box lands
const span = (a, b) => { const lo = [9, 9, 9], hi = [-9, -9, -9], N = 14; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) for (let k = 0; k <= N; k++) { const p = hp([a[0] + ((b[0] - a[0]) * i) / N, a[1] + ((b[1] - a[1]) * j) / N, a[2] + ((b[2] - a[2]) * k) / N]); for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], p[c] - 0.004); hi[c] = Math.max(hi[c], p[c] + 0.004); } } return { min: lo, max: hi }; };
const side = (S, a, b) => (S > 0 ? [a, b] : [-b, -a]);
export const PARTS = [
  { name: 'body', min: [-0.21, -0.01, -0.665 - LO], max: [0.21, 0.68, 0.42], h: 0.0060, eps: 0.003, own: (x, y, z, e) => collarSide(y, z) < e * 0.004 },
  { name: 'skull', min: [-0.21, 0.31, 0.02], max: [0.21, 0.80, 0.62], h: 0.0026, eps: 0.0018, own: (x, y, z, e) => { if (collarSide(y, z) < -e * 0.004) return false; const p = toE(x, y, z); return !boxes.eye(...p, -0.015 * e) && !boxes.ear(...p, -0.022 * e) && !boxes.muzzle(...p, -0.015 * e); } },
  { name: 'muzzle', ...span([-0.90, -1.27, -0.50], [0.90, -0.46, 1.00]), h: 0.0017, eps: 0.0009, own: (x, y, z, e) => { const p = toE(x, y, z); return boxes.muzzle(...p, 0.012 * e) && lipNearness(...p) > 0.055 - 0.014 * e; } },
  { name: 'lips', ...span([-0.62, -1.27, -0.50], [0.62, -0.56, 1.00]), h: 0.00098, eps: 0.0006, own: (x, y, z, e) => { const p = toE(x, y, z); return boxes.muzzle(...p, 0.012 * e) && p[0] < 0.58 && lipNearness(...p) < 0.055 + 0.008 * e; } },
  ...[1, -1].flatMap((S) => { const [a0, a1] = side(S, 0.22, 1.42), [b0, b1] = side(S, 0.05, 0.69), n = S > 0 ? 'L' : 'R'; return [
    { name: 'ear' + n, ...span([a0, -0.12, -1.42], [a1, 1.62, -0.24]), h: 0.00185, eps: 0.0010, own: (x, y, z, e) => S * x > 0 && boxes.ear(...toE(x, y, z), 0.012 * e) },
    { name: 'eye' + n, ...span([b0, -0.37, -0.31], [b1, 0.27, 0.40]), h: 0.00115, eps: 0.0007, own: (x, y, z, e) => S * x > 0 && boxes.eye(...toE(x, y, z), 0.012 * e) }]; }),
];
export function sculptPart({ min, max, h, eps, own }, q = 1) { const m = trim(surfaceNets(bodySdf, min, max, h / q, eps), (x, y, z) => own(x, y, z, 1)); return relax(m, bodySdf, 3, eps, h / q); }
