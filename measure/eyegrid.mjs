// points on the skin around each eye (eye-local x outward, y up), for sampling the photographs
import fs from 'fs'; import * as H from '../src/head.js';
const N = 57, R = 0.36, P = [], op = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const ex = -R + (2 * R * i) / (N - 1), ey = -R + (2 * R * j) / (N - 1), [a, b, c] = H.EYE_AXES, o = H.EYE.c; let t = 0.45; const at = (t) => [0, 1, 2].map((k) => o[k] + ex * a[k] + ey * b[k] + t * c[k]); for (let k = 0; k < 90; k++) { const p = at(t), d = H.headForm(Math.max(0, p[0]), p[1], p[2]); t -= Math.min(0.03, Math.max(-0.02, d * 0.8)); if (t < -0.35) break; } P.push(...at(t).map((v) => +v.toFixed(4))); op.push(+H.openingField(ex, ey).toFixed(4)); }
fs.writeFileSync('measure/eyegrid.json', JSON.stringify({ N, R, P, op }));
