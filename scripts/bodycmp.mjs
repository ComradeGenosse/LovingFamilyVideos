// the model through the cameras of the standing photographs:  node scripts/bodycmp.mjs  -> frames/b_right.jpg, frames/b_left.jpg
import { open } from './browser.mjs'; import fs from 'fs';
const { b, p } = await open('lookdev.html?fur=' + (process.argv[2] || 1), 900, 900);
const J = { right: [[150, 540, 1200, 1400], { headYaw: -0.30, headPitch: -0.18, neckPitch: 0.30 }], left: [[160, 290, 1100, 1310], { headYaw: 0.12, headPitch: -0.15, neckPitch: 0.30 }] };
for (const k in J) { await p.evaluate((s) => pose(s), J[k][1]); const u = await p.evaluate(([n, c]) => bodyPhoto(n, c, Math.round((c[2] - c[0]) * 0.9), 1.4), [k, J[k][0]]); fs.writeFileSync(`frames/b_${k}.jpg`, Buffer.from(u.split(',')[1], 'base64')); }
await b.close();
