// the outer surface of the sculpt as an unrolled grid, for sampling the photographs
import fs from 'fs'; import { loftPoint } from '../src/head.js';
const NT = 256, NZ = 192, Z0 = -1.35, Z1 = 0.74, P = []; for (let j = 0; j < NZ; j++) for (let i = 0; i < NT; i++) P.push(...loftPoint(-Math.PI + (i / NT) * 2 * Math.PI, Z0 + (j / (NZ - 1)) * (Z1 - Z0)).map((v) => +v.toFixed(4)));
fs.writeFileSync('measure/grid.json', JSON.stringify({ NT, NZ, Z0, Z1, P }));
