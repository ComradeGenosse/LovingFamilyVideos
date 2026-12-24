// Koba's one tan patch on the head: over his left eye, cheek and the foot of his left ear. The outline was traced on seven photographs and thrown onto
// the head (measure/koba/borders.py): angle round the head (0 = middle, + = his left), distance forward. Everything else on his head is white.
import { clamp } from '../../sdf.js';
const LINE = [[0.30, -0.700], [0.20, -0.690], [0.125, -0.620], [0.095, -0.500], [0.105, -0.330], [0.105, -0.170], [0.125, -0.050], [0.095, 0.030], [0.065, 0.100], [0.095, 0.170], [0.155, 0.225], [0.300, 0.275], [0.470, 0.290], [0.630, 0.300], [0.830, 0.285], [1.020, 0.235],
  [1.290, 0.155], [1.510, 0.070], [1.690, -0.040], [1.850, -0.170], [1.950, -0.320], [2.010, -0.480], [2.030, -0.660], [2.010, -0.830], [1.910, -0.970], [1.760, -1.080], [1.560, -1.140], [1.260, -1.160], [0.960, -1.150], [0.680, -1.080], [0.470, -0.960], [0.360, -0.820]];
const AX = 0.62, P = []; { const n = LINE.length, q = (i) => LINE[(i + n) % n]; for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) { const t = k / 5, a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2), f = (m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t); P.push([f(0) * AX, f(1)]); } }
export function patch(th, z) { // how far inside the patch (eye units; negative outside)
  const x = th * AX; let d = 9, s = -1; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const ex = P[j][0] - P[i][0], ey = P[j][1] - P[i][1], wx = x - P[i][0], wy = z - P[i][1], h = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey + 1e-12)); d = Math.min(d, Math.hypot(wx - ex * h, wy - ey * h)); if (P[i][1] > z !== P[j][1] > z && x < (ex * wy) / ey + P[i][0]) s = -s; } return s * d;
}
