// Nara from the neck down. Started as a copy of Prana's (../../body.js); places that differ are marked NARA.
// Prana from the neck down (metres, facing +Z, paws on y = 0), joined to the measured head.
import { smin, smax, sstep, ellipsoid, cone, surfaceNets, trim, relax } from '../../sdf.js';
import { EU, HO, headField, lipNearness } from './head.js';
import { BODY } from './config.js';

const two = (cx, cy, cz, rx, ry, rz, k) => [[ellipsoid(cx, cy, cz, rx, ry, rz), k], [ellipsoid(-cx, cy, cz, rx, ry, rz), k]];
export const evalGroup = (g, x, y, z) => { let d = 9; for (const [f, k] of g) d = smin(d, f(x, y, z), k); return d; };

// everything below is modelled with the approved back; a longer one is stretched between the ribs and the hips only
const Z0 = -0.010, Z1 = -0.200, LO = BODY.longer;
export const stretched = (z) => (!LO || z >= Z0 ? z : z <= Z1 ? z - LO : Z0 + ((z - Z0) * (Z1 - LO - Z0)) / (Z1 - Z0)); // modelled place -> place on the finished dog
export const modelled = (z) => (!LO || z >= Z0 ? z : z <= Z1 - LO ? z + LO : Z0 + ((z - Z0) * (Z1 - Z0)) / (Z1 - LO - Z0)); // and back

// NARA: about Prana's size, but slim under all that hair: the coat (0.10 to 0.17 long, long.js) makes the outline. Front legs closer together, the chest between them narrow
const HIND = { x: 0.086, a: [0.300, -0.278], b: [0.176, -0.218], c: [0.082, -0.325], paw: -0.29 }, back = ([y, z]) => [y, stretched(z)];
export const LEG = { front: { x: 0.080, a: [0.255, 0.165], b: [0.150, 0.118], /* the joint lies at the back of the elbow, so a standing leg has some length in reserve */ c: [0.058, 0.172], paw: 0.20 }, hind: { x: HIND.x, a: back(HIND.a), b: back(HIND.b), c: back(HIND.c), paw: stretched(HIND.paw) } };
export const TOE = { front: { step: 0.0146, z: 0.228 }, hind: { step: 0.0140, z: -0.262 }, bend: [0.026, -0.300] }; // NARA: where the hind foot bends when she sits or lies down (behind the toes)

export const G = {
  // long and low. NARA: a slim barrel, the belly tucked up a little toward the hind legs
  torso: [
    [ellipsoid(0, 0.320, 0.100, 0.110, 0.144, 0.165), 0.05], [ellipsoid(0, 0.317, -0.030, 0.117, 0.139, 0.20), 0.08],
    [ellipsoid(0, 0.326, -0.170, 0.119, 0.125, 0.17), 0.08] /* seen from above her back runs straight to the haunches, without a waist (walk_behind) */, [ellipsoid(0, 0.327, -0.282, 0.117, 0.126, 0.116), 0.08],
    ...two(0.060, 0.368, 0.100, 0.062, 0.088, 0.096, 0.09),       // shoulder blades, carrying the line of the neck into the back
    [ellipsoid(0, 0.338, 0.182, 0.088, 0.114, 0.082), 0.09], [ellipsoid(0, 0.292, 0.200, 0.044, 0.080, 0.060), 0.08],      // forechest: narrow, with the keel of the breastbone in front
  ],
  // NARA: a slimmer neck, the ruff is hair
  neck: [
    [cone([0, 0.400, 0.112], [0, HO[1] - 0.058, HO[2] - 0.166], 0.112, 0.096), 0.08], ...two(0.034, HO[1] - 0.092, HO[2] - 0.192, 0.078, 0.078, 0.068, 0.06), [ellipsoid(0, 0.424, 0.226, 0.092, 0.094, 0.082), 0.10],
    [ellipsoid(0, HO[1] - 0.146, HO[2] - 0.092, 0.050, 0.066, 0.084), 0.09],
  ],
  tail: [[ellipsoid(0, 0.372, -0.378, 0.020, 0.026, 0.020), 0.045]], // NARA: nothing of a tail to be seen, only the tuft of hair that curls over the place (walk_behind)
};
export const LEGS = {};
for (const [s, S] of [['L', 1], ['R', -1]]) {
  const fx = S * LEG.front.x, hx = S * HIND.x, P = (x, a) => [x, a[0], a[1]], elbow = [0.15, 0.135];
  LEGS['sh' + s] = [[ellipsoid(S * 0.071, 0.258, 0.146, 0.047, 0.086, 0.069), 0.05], [cone(P(fx, LEG.front.a), P(fx, elbow), 0.045, 0.0365), 0.04]];
  LEGS['el' + s] = [[cone(P(fx, elbow), P(fx, LEG.front.c), 0.0350, 0.0250), 0.03], [ellipsoid(fx, 0.152, 0.112, 0.022, 0.026, 0.020), 0.03]]; // with the point of the elbow behind
  LEGS['wr' + s] = [[cone([fx, 0.056, 0.172], [fx, 0.030, 0.190], 0.0240, 0.0230), 0.02], [ellipsoid(fx, 0.0258, 0.200, 0.0290, 0.0253, 0.0392), 0.02]];
  LEGS['hp' + s] = [[ellipsoid(S * 0.070, 0.228, -0.270, 0.054, 0.112, 0.098), 0.05] /* NARA: seen from above the haunches do not stand out, she tapers toward the rump */];
  LEGS['kn' + s] = [[cone([hx, 0.165, -0.232], P(hx, HIND.c), 0.044, 0.0215), 0.04]];
  LEGS['hk' + s] = [[cone(P(hx, HIND.c), [hx, 0.030, -0.312], 0.0225, 0.0225), 0.02], [ellipsoid(hx, 0.0250, -0.291, 0.0272, 0.0245, 0.0392), 0.02]];
  for (const i of [-1.5, -0.5, 0.5, 1.5]) { // toes
    const zz = 0.010 * (1.5 - Math.abs(i));
    LEGS['wr' + s].push([ellipsoid(fx + i * TOE.front.step, 0.0190, TOE.front.z + 0.8 * zz, 0.0099, 0.0178, 0.0168), 0.0055]);
    LEGS['hk' + s].push([ellipsoid(hx + i * TOE.hind.step, 0.0186, TOE.hind.z + 0.8 * zz, 0.0095, 0.0170, 0.0163), 0.0055]);
  }
}
export const headM = (x, y, z) => headField((x - HO[0]) / EU, (y - HO[1]) / EU, (z - HO[2]) / EU) * EU;
// the muscles and folds that show through a short coat: the groove behind the shoulder blade, the hollow in front of the thigh, the last ribs
const line = (y, z, y0, z0, y1, z1, w) => { const a = y1 - y0, b = z1 - z0, t = Math.min(1, Math.max(0, ((y - y0) * a + (z - z0) * b) / (a * a + b * b))), q = Math.hypot(y - y0 - a * t, z - z0 - b * t) / w; return Math.exp(-q * q); };
const folds = (ax, y, z) => { if (ax < 0.03 || y < 0.12 || y > 0.50) return 0; const k = sstep(0.03, 0.075, ax); return k * (-0.0052 * line(y, z, 0.425, 0.040, 0.235, 0.062, 0.022) + 0.0050 * line(y, z, 0.415, 0.090, 0.270, 0.110, 0.028) - 0.0045 * line(y, z, 0.350, -0.185, 0.190, -0.196, 0.026) + 0.0040 * line(y, z, 0.330, -0.140, 0.230, -0.120, 0.030)); };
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
const toE = (x, y, z) => [Math.abs(x) / EU, (y - HO[1]) / EU, (z - HO[2]) / EU];
const boxes = { // in eye units, grown by e
  eye: (x, y, z, e) => Math.abs(x - 0.365) < 0.285 + e && Math.abs(y + 0.055) < 0.275 + e && z > -0.27 - e && z < 0.33 + e,
  ear: (x, y, z, e) => y > -0.06 - e && x > 0.26 - e && z < -0.30 + e && z > -1.38 - e,
  muzzle: (x, y, z, e) => y < -0.50 + e && y > -1.07 - e && z > -0.40 - e && !(Math.abs(x - 0.365) < 0.285 && y > -0.33 && z < 0.33),
};
const m2e = (b) => b.map((v, i) => (i === 0 ? v * EU : HO[i] + v * EU)), side = (S, a, b) => (S > 0 ? [a, b] : [-b, -a]);
export const PARTS = [
  { name: 'body', min: [-0.21, -0.01, -0.50 - LO], max: [0.21, 0.68, 0.42], h: 0.0060, eps: 0.003, own: (x, y, z, e) => collarSide(y, z) < e * 0.004 },
  { name: 'skull', min: [-0.21, 0.31, 0.02], max: [0.21, 0.80, 0.62], h: 0.0026, eps: 0.0018, own: (x, y, z, e) => { if (collarSide(y, z) < -e * 0.004) return false; const p = toE(x, y, z); return !boxes.eye(...p, -0.015 * e) && !boxes.ear(...p, -0.022 * e) && !boxes.muzzle(...p, -0.015 * e); } },
  { name: 'muzzle', min: m2e([-0.90, -1.13, -0.45]), max: m2e([0.90, -0.46, 0.91]), h: 0.0017, eps: 0.0009, own: (x, y, z, e) => { const p = toE(x, y, z); return boxes.muzzle(...p, 0.012 * e) && lipNearness(...p) > 0.055 - 0.014 * e; } },
  { name: 'lips', min: m2e([-0.62, -1.13, -0.45]), max: m2e([0.62, -0.56, 0.91]), h: 0.00098, eps: 0.0006, own: (x, y, z, e) => { const p = toE(x, y, z); return boxes.muzzle(...p, 0.012 * e) && p[0] < 0.58 && lipNearness(...p) < 0.055 + 0.008 * e; } },
  ...[1, -1].flatMap((S) => { const [a0, a1] = side(S, 0.22, 1.42), [b0, b1] = side(S, 0.05, 0.69), n = S > 0 ? 'L' : 'R'; return [
    { name: 'ear' + n, min: m2e([a0, -0.12, -1.42]), max: m2e([a1, 1.62, -0.24]), h: 0.00185, eps: 0.0010, own: (x, y, z, e) => S * x > 0 && boxes.ear(...toE(x, y, z), 0.012 * e) },
    { name: 'eye' + n, min: m2e([b0, -0.37, -0.31]), max: m2e([b1, 0.27, 0.40]), h: 0.00115, eps: 0.0007, own: (x, y, z, e) => S * x > 0 && boxes.eye(...toE(x, y, z), 0.012 * e) }]; }),
];
export function sculptPart({ min, max, h, eps, own }, q = 1) { const m = trim(surfaceNets(bodySdf, min, max, h / q, eps), (x, y, z) => own(x, y, z, 1)); return relax(m, bodySdf, 3, eps, h / q); }
