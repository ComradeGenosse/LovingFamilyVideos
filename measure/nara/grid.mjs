// The outer surface of the form (skin and coat) as an unrolled grid, for sampling the photographs: node measure/nara/grid.mjs -> ref/nara_grid.json
import fs from 'fs'; import * as H from '../../src/dogs/nara/form.js';
const NT = 320, NZ = 240, Z0 = -1.20, Z1 = 0.86, P = [], op = []; const LZ = 201, cz = []; for (let i = 0; i <= LZ; i++) { const z = Z0 + (i / LZ) * (Z1 - Z0); cz.push(H.loftPoint(Math.PI / 2, z)[1]); }
const shut = (ax, y, z) => { const w = H.jawWeight(ax, y, z); return w; };
for (let j = 0; j < NZ; j++) for (let i = 0; i < NT; i++) { // from outside toward the centre line until the coat is met
  const th = -Math.PI + ((i + 0.5) / NT) * 2 * Math.PI, z = Z0 + ((j + 0.5) / NZ) * (Z1 - Z0), k = ((z - Z0) / (Z1 - Z0)) * LZ, c = cz[Math.min(LZ, Math.round(k))]; let r = 1.15, p; for (let q = 0; q < 160; q++) { p = [r * Math.sin(th), c + r * Math.cos(th), z]; const ax = Math.abs(p[0]), d = H.headForm(ax, p[1], p[2]) - 0.92 * H.coatDepth(ax, p[1], p[2]); if (d < 0.0008) break; r -= Math.max(0.0012, d * 0.7); if (r < 0.01) break; }
  if (r < 0.02) { P.push(null); op.push(0); continue; } P.push(p.map((v) => +v.toFixed(4))); const [ex, ey, ez] = H.eyeLocal(Math.abs(p[0]), p[1], p[2]); op.push(ez > 0 ? +Math.min(0.5, H.openingField(ex, ey)).toFixed(3) : 0.5); }
fs.writeFileSync('ref/nara_grid.json', JSON.stringify({ NT, NZ, Z0, Z1, P, op })); console.log(P.filter((p) => p).length, 'points');
