// Prana from the neck down (metres, facing +Z, paws on y = 0), joined to the measured head.
import { smin, smax, sstep, ellipsoid, cone, surfaceNets, trim, relax } from './sdf.js';
import { EU, HO, headField, lipNearness } from './head.js';
import { BODY } from './config.js';

const two = (cx, cy, cz, rx, ry, rz, k) => [[ellipsoid(cx, cy, cz, rx, ry, rz), k], [ellipsoid(-cx, cy, cz, rx, ry, rz), k]];
export const evalGroup = (g, x, y, z) => { let d = 9; for (const [f, k] of g) d = smin(d, f(x, y, z), k); return d; };

// everything below is modelled with the approved back; a longer one is stretched between the ribs and the hips only
const Z0 = -0.010, Z1 = -0.200, LO = BODY.longer;
export const stretched = (z) => (!LO || z >= Z0 ? z : z <= Z1 ? z - LO : Z0 + ((z - Z0) * (Z1 - LO - Z0)) / (Z1 - Z0)); // modelled place -> place on the finished dog
export const modelled = (z) => (!LO || z >= Z0 ? z : z <= Z1 - LO ? z + LO : Z0 + ((z - Z0) * (Z1 - Z0)) / (Z1 - LO - Z0)); // and back

const HIND = { x: 0.092, a: [0.27, -0.275], b: [0.165, -0.232], c: [0.082, -0.325], paw: -0.29 }, back = ([y, z]) => [y, stretched(z)];
export const LEG = { front: { x: 0.088, a: [0.255, 0.165], b: [0.15, 0.135], c: [0.058, 0.172], paw: 0.20 }, hind: { x: HIND.x, a: back(HIND.a), b: back(HIND.b), c: back(HIND.c), paw: stretched(HIND.paw) } };

export const G = {
  // long, low and sturdy: one deep barrel from the shoulders to the rump
  torso: [
    [ellipsoid(0, 0.322, 0.105, 0.140, 0.146, 0.165), 0.05], [ellipsoid(0, 0.320, -0.030, 0.137, 0.132, 0.20), 0.08],
    [ellipsoid(0, 0.324, -0.170, 0.128, 0.121, 0.16), 0.08], [ellipsoid(0, 0.320, -0.285, 0.142, 0.138, 0.122), 0.08],
    ...two(0.076, 0.372, 0.100, 0.078, 0.092, 0.100, 0.09),       // shoulder blades, carrying the line of the neck into the back
    [ellipsoid(0, 0.332, 0.190, 0.116, 0.122, 0.092), 0.09],      // forechest: a shallow keel, not a ball
  ],
  // short thick neck, as wide as the skull, set low between the shoulders
  neck: [
    [cone([0, 0.400, 0.110], [0, 0.552, 0.250], 0.130, 0.096), 0.08], [ellipsoid(0, 0.425, 0.225, 0.114, 0.112, 0.088), 0.10],
  ],
  tail: [[ellipsoid(0, 0.374, -0.398, 0.036, 0.036, 0.044), 0.04]],
};
export const LEGS = {};
for (const [s, S] of [['L', 1], ['R', -1]]) {
  const fx = S * LEG.front.x, hx = S * HIND.x, P = (x, a) => [x, a[0], a[1]];
  LEGS['sh' + s] = [[ellipsoid(S * 0.084, 0.250, 0.150, 0.060, 0.092, 0.076), 0.05], [cone(P(fx, LEG.front.a), P(fx, LEG.front.b), 0.056, 0.047), 0.04]];
  LEGS['el' + s] = [[cone(P(fx, LEG.front.b), P(fx, LEG.front.c), 0.047, 0.039), 0.03]];
  LEGS['wr' + s] = [[ellipsoid(fx, 0.034, 0.196, 0.044, 0.033, 0.056), 0.03]];
  LEGS['hp' + s] = [[ellipsoid(S * 0.086, 0.232, -0.268, 0.066, 0.108, 0.098), 0.05]];
  LEGS['kn' + s] = [[cone(P(hx, HIND.b), P(hx, HIND.c), 0.052, 0.035), 0.04]];
  LEGS['hk' + s] = [[cone(P(hx, HIND.c), [hx, 0.04, -0.318], 0.035, 0.034), 0.03], [ellipsoid(hx, 0.033, -0.288, 0.042, 0.032, 0.054), 0.03]];
  for (const i of [-1.5, -0.5, 0.5, 1.5]) { // toes
    const zz = 0.010 * (1.5 - Math.abs(i));
    LEGS['wr' + s].push([ellipsoid(fx + i * 0.0205, 0.024, 0.236 + zz, 0.0135, 0.021, 0.019), 0.007]);
    LEGS['hk' + s].push([ellipsoid(hx + i * 0.0195, 0.024, -0.250 + zz, 0.0130, 0.020, 0.019), 0.007]);
  }
}
export const headM = (x, y, z) => headField((x - HO[0]) / EU, (y - HO[1]) / EU, (z - HO[2]) / EU) * EU;
export function trunkSdf(x, y, z) { // everything but the head
  let d = 9; z = modelled(z);
  if (y < 0.62) d = smin(evalGroup(G.torso, x, y, z), evalGroup(G.tail, x, y, z), 0.04);
  if (y < 0.44) for (const s of ['L', 'R']) {
    const S = s === 'L' ? 1 : -1; if (S * x < -0.03) continue;
    d = smin(d, smin(smin(evalGroup(LEGS['sh' + s], x, y, z), evalGroup(LEGS['el' + s], x, y, z), 0.03), evalGroup(LEGS['wr' + s], x, y, z), 0.025), 0.055);
    d = smin(d, smin(smin(evalGroup(LEGS['hp' + s], x, y, z), evalGroup(LEGS['kn' + s], x, y, z), 0.04), evalGroup(LEGS['hk' + s], x, y, z), 0.025), 0.045);
  }
  return smin(d, evalGroup(G.neck, x, y, z), 0.11);
}
export function bodySdf(x, y, z) {
  if (z > 0.430) return headM(x, y, z);
  const d = trunkSdf(x, y, z); return y < 0.33 || z < 0.06 ? d : smin(d, headM(x, y, z), 0.046 - 0.042 * sstep(0.27, 0.40, z)); // the chin stays free, the skull melts into the neck
}

/* ------------------------------------------------------------- meshing -- */
// Different parts need different detail: about 6 mm on the back, 1 mm around the eyes.
const collarSide = (y, z) => (y - 0.452) * 0.738 + (z - 0.182) * 0.674; // the coarse/fine seam lies under the collar
const toE = (x, y, z) => [Math.abs(x) / EU, (y - HO[1]) / EU, (z - HO[2]) / EU];
const boxes = { // in eye units, grown by e
  eye: (x, y, z, e) => Math.abs(x - 0.365) < 0.285 + e && Math.abs(y + 0.055) < 0.275 + e && z > -0.27 - e && z < 0.33 + e,
  ear: (x, y, z, e) => y > -0.06 - e && x > 0.26 - e && z < -0.30 + e && z > -1.38 - e,
  muzzle: (x, y, z, e) => y < -0.50 + e && y > -1.07 - e && z > -0.40 - e && !(Math.abs(x - 0.365) < 0.285 && y > -0.33 && z < 0.33),
};
const m2e = (b) => b.map((v, i) => (i === 0 ? v * EU : HO[i] + v * EU)), side = (S, a, b) => (S > 0 ? [a, b] : [-b, -a]);
export const PARTS = [
  { name: 'body', min: [-0.21, -0.01, -0.50 - LO], max: [0.21, 0.64, 0.36], h: 0.0060, eps: 0.003, own: (x, y, z, e) => collarSide(y, z) < e * 0.004 },
  { name: 'skull', min: [-0.21, 0.28, -0.03], max: [0.21, 0.76, 0.56], h: 0.0033, eps: 0.0022, own: (x, y, z, e) => { if (collarSide(y, z) < -e * 0.004) return false; const p = toE(x, y, z); return !boxes.eye(...p, -0.015 * e) && !boxes.ear(...p, -0.022 * e) && !boxes.muzzle(...p, -0.015 * e); } },
  { name: 'muzzle', min: m2e([-0.90, -1.13, -0.45]), max: m2e([0.90, -0.46, 0.82]), h: 0.0017, eps: 0.0009, own: (x, y, z, e) => { const p = toE(x, y, z); return boxes.muzzle(...p, 0.012 * e) && lipNearness(...p) > 0.055 - 0.014 * e; } },
  { name: 'lips', min: m2e([-0.62, -1.13, -0.45]), max: m2e([0.62, -0.56, 0.82]), h: 0.00098, eps: 0.0006, own: (x, y, z, e) => { const p = toE(x, y, z); return boxes.muzzle(...p, 0.012 * e) && p[0] < 0.58 && lipNearness(...p) < 0.055 + 0.008 * e; } },
  ...[1, -1].flatMap((S) => { const [a0, a1] = side(S, 0.22, 1.42), [b0, b1] = side(S, 0.05, 0.69), n = S > 0 ? 'L' : 'R'; return [
    { name: 'ear' + n, min: m2e([a0, -0.12, -1.42]), max: m2e([a1, 1.62, -0.24]), h: 0.00185, eps: 0.0010, own: (x, y, z, e) => S * x > 0 && boxes.ear(...toE(x, y, z), 0.012 * e) },
    { name: 'eye' + n, min: m2e([b0, -0.37, -0.31]), max: m2e([b1, 0.27, 0.40]), h: 0.00115, eps: 0.0007, own: (x, y, z, e) => S * x > 0 && boxes.eye(...toE(x, y, z), 0.012 * e) }]; }),
];
export function sculptPart({ min, max, h, eps, own }, q = 1) { const m = trim(surfaceNets(bodySdf, min, max, h / q, eps), (x, y, z) => own(x, y, z, 1)); return relax(m, bodySdf, 3, eps, h / q); }
