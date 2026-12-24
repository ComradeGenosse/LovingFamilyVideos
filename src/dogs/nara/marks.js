// Nara's markings below the head: where she is white and how her tan changes from the spine to the hem of the skirt. Read off walk_behind, sit_mexican_rug, window_left,
// couch_sleep_right, behind_with_prana and sit_plants. Her head is in coat.js and markings.js.
import { pchip } from './head.js';
import { NECK, alongNeck } from './coat.js';
import { clamp, mix, sstep } from '../../sdf.js';
const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/* round the neck: 0 at the throat, + toward her left, up to pi at the nape */
export const round = (x, y, z) => { const b = NECK.B[1] - NECK.A[1], c = NECK.B[2] - NECK.A[2], l = Math.hypot(b, c), t = alongNeck(y, z), qy = y - NECK.A[1] - b * t, qz = z - NECK.A[2] - c * t; return [Math.atan2(x, (-c * qy + b * qz) / l), t]; };
const BIB_R = pchip([-0.4, 0.0, 0.3, 0.6, 0.9, 1.3], [0.85, 0.86, 0.98, 1.02, 0.92, 0.85]), BIB_L = pchip([-0.4, 0.0, 0.25, 0.5, 0.75, 1.0, 1.3], [1.15, 1.50, 1.95, 1.95, 1.35, 1.02, 0.90]); // how far the white of the bib reaches round on each side, from the shoulders (0) to the head (1)
const NAPE_LOW = pchip([-0.42, -0.28, 0.0, 0.45, 0.85, 1.15, 1.40, 1.60], [1.30, 0.98, 0.74, 0.60, 0.44, 0.40, 0.52, 1.10]); // the white patch behind the ears reaches down much further on her right
export function neckWhite(x, y, z, j) { const [a, t] = round(x, y, z), v = a > 0 ? a - Math.PI : a + Math.PI, s = a < 0 ? BIB_R(clamp(t, -0.4, 1.3)) : BIB_L(clamp(t, -0.4, 1.3)); // v: from the nape, + toward her right
  const bib = sstep(-0.09, 0.09, s - Math.abs(a) + 9 * j), nape = v > -0.42 && v < 1.60 ? sstep(-0.045, 0.045, t - NAPE_LOW(v) + 4 * j) : 0; return Math.max(bib, nape); }
const EDGE_R = pchip([0.14, 0.24, 0.34, 0.44, 0.54], [0.160, 0.178, 0.196, 0.214, 0.250]), EDGE_L = pchip([0.14, 0.24, 0.34, 0.41, 0.47, 0.54], [0.150, 0.152, 0.146, 0.122, 0.104, 0.120]);
export function trunkWhite(x, y, z, n, j) { const side = sstep(-0.040, 0.040, x), e = mix(EDGE_R(clamp(y, 0.14, 0.54)), EDGE_L(clamp(y, 0.14, 0.54)), side), chest = sstep(-0.013, 0.015, z - e + 1.5 * j), belly = 0.95 * sstep(-0.50, -0.80, n[1] + 6 * j) * sstep(-0.34, -0.28, z), rump = sstep(-0.345, -0.375, z + j) * sstep(0.345, 0.310, y + 1.5 * j) * sstep(0.062, 0.040, Math.abs(x) + 1.2 * j); return Math.max(chest, belly, rump); }
/* her tan, measured against the white beside it: a deep red over the back, golden red on the flanks, pale gold at the hem */
const BACK = [0.405, 0.168, 0.074], MID = [0.545, 0.268, 0.134], LOW = [0.690, 0.430, 0.240], CREAM = [0.800, 0.640, 0.440];
export function bodyTan(x, y, z, n, n1, n2) { const up = sstep(0.05, 0.85, n[1]), h = sstep(0.36, 0.50, y + 0.02 * n1), low = sstep(0.290, 0.175, y + 0.02 * n1), rear = sstep(-0.33, -0.42, z) * sstep(0.40, 0.30, y);
  let t = lerp3(MID, BACK, clamp(0.80 * Math.max(up, 0.65 * h) + 0.22 * n1)); t = lerp3(t, LOW, clamp(0.75 * low * (1 + 0.4 * n1))); return lerp3(t, CREAM, clamp(0.55 * rear + 0.10 * low * n2)); }
