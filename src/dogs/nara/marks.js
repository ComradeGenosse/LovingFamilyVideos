// Nara's markings below the head: where she is white and how her tan changes from the spine to the hem of the skirt. Read off walk_behind, sit_mexican_rug, window_left,
// couch_sleep_right, behind_with_prana and sit_plants. Her head is in coat.js and markings.js.
import { pchip } from './head.js';
import { NECK, alongNeck } from './coat.js';
import { clamp, mix, sstep } from '../../sdf.js';
const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/* round the neck: 0 at the throat, + toward her left, up to pi at the nape */
export const round = (x, y, z) => { const b = NECK.B[1] - NECK.A[1], c = NECK.B[2] - NECK.A[2], l = Math.hypot(b, c), t = alongNeck(y, z), qy = y - NECK.A[1] - b * t, qz = z - NECK.A[2] - c * t; return [Math.atan2(x, (-c * qy + b * qz) / l), t]; };
const BIB_R = pchip([-0.4, 0.0, 0.3, 0.6, 0.9, 1.3], [0.85, 0.86, 0.98, 1.02, 0.92, 0.85]), BIB_L = pchip([-0.4, 0.0, 0.25, 0.5, 0.75, 1.0, 1.3], [1.15, 1.50, 1.95, 1.95, 1.35, 1.02, 0.90]); // how far the white of the bib reaches round on each side, from the shoulders (0) to the head (1)
const NAPE_LOW = pchip([-0.42, -0.28, 0.0, 0.45, 0.80, 1.08, 1.28, 1.48], [1.30, 1.02, 0.80, 0.72, 0.68, 0.72, 0.90, 1.25]); // the white patch behind the ears: a corner on her left, on her right it runs on behind the ear and ends in a long lock
export function neckWhite(x, y, z, j) { const [a, t] = round(x, y, z), v = a > 0 ? a - Math.PI : a + Math.PI, s = a < 0 ? BIB_R(clamp(t, -0.4, 1.3)) : BIB_L(clamp(t, -0.4, 1.3)); // v: from the nape, + toward her right
  const bib = sstep(-0.09, 0.09, s - Math.abs(a) + 9 * j), nape = v > -0.42 && v < 1.60 ? sstep(-0.045, 0.045, t - NAPE_LOW(v) + 4 * j) : 0; return Math.max(bib, nape); }
// where the white of her chest ends at the side: distance forward for each height. On her left a red point pushes forward into the bib over the upper arm (sit_plants)
const EDGE_R = pchip([0.14, 0.20, 0.27, 0.34, 0.44, 0.54], [0.160, 0.184, 0.204, 0.200, 0.214, 0.250]), EDGE_L = pchip([0.14, 0.19, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.54], [0.165, 0.216, 0.250, 0.238, 0.214, 0.182, 0.142, 0.118, 0.124]);
export function trunkWhite(x, y, z, n, j) { const side = sstep(-0.040, 0.040, x), e = mix(EDGE_R(clamp(y, 0.14, 0.54)), EDGE_L(clamp(y, 0.14, 0.54)), side), chest = sstep(-0.013, 0.015, z - e + 1.5 * j), belly = 0.95 * sstep(-0.50, -0.80, n[1] + 6 * j) * sstep(-0.34, -0.28, z) * sstep(0.082, 0.058, Math.abs(x) + 1.5 * j) /* only between the legs: the fold in front of the thigh lies on top when she lies down */, rump = rearWhite(x, y, z, n, j); return Math.max(chest, belly, rump); }
/* her tan, measured against the white beside it: a deep red over the back, golden red on the flanks, pale gold at the hem */
const BAND = [0.530, 0.212, 0.120], SIDE = [0.385, 0.130, 0.058], LOW = [0.680, 0.365, 0.180], CREAM = [0.840, 0.700, 0.520], PALE = [0.800, 0.560, 0.340];
/* the front of the thigh stays red: it shows when she sits */
export const thighFront = (y, z, n) => sstep(-0.05, 0.45, n[2] + 0.80 * Math.abs(n[0])) * sstep(-0.080, -0.150, z) * sstep(0.055, 0.095, y);
export function bodyTan(x, y, z, n, n1, n2) { const X = Math.abs(x), band = sstep(0.095, 0.045, X + 0.014 * n1) * sstep(0.10, 0.60, n[1]), low = sstep(0.285, 0.165, y + 0.025 * n1), rear = sstep(-0.27, -0.36, z + 0.012 * n1) * sstep(0.315, 0.240, y + 0.015 * n1), hem = sstep(0.215, 0.140, y + 0.02 * n1) * sstep(-0.16, -0.24, z);
  let t = lerp3(SIDE, BAND, clamp(0.85 * band + 0.16 * n1)); const thigh = thighFront(y, z, n); t = lerp3(t, LOW, clamp(0.90 * low * (1 + 0.4 * n1)) * (1 - 0.90 * thigh)); return lerp3(t, lerp3(PALE, CREAM, sstep(0.140, 0.095, X + 0.02 * n1)), clamp(Math.max(rear, 0.85 * hem * (1 - thigh)))); }
/* behind: bright white in the middle, right below the red tuft and with a clear edge, a wedge that widens downward; cream outside */
export const rearWhite = (x, y, z, n, j) => { const w = mix(0.046, 0.112, sstep(0.335, 0.150, y)); return sstep(w + 0.011, w - 0.011, Math.abs(x) + 1.8 * j) * sstep(0.350, 0.334, y + 1.4 * j) * sstep(-0.300, -0.335, z + j) * sstep(0.05, 0.40, -n[2]); };
