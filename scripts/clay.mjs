// node scripts/clay.mjs views|photos [quality]
import { open } from './browser.mjs'; import fs from 'fs';
const PH = { grass: [160, 0, 700, 540], shark: [500, 640, 880, 1020], sofa: [1660, 660, 2180, 1180], car: [1160, 440, 2120, 1400], cute: [350, 510, 890, 1050], smile: [200, 110, 1000, 910], ball: [1100, 60, 1740, 820], office: [540, 270, 1000, 730], profile: [640, 120, 1180, 660], sleep: [880, 600, 1420, 960], roses: [1900, 940, 3480, 2520], grey: [1000, 240, 1900, 1140] };
const { b, p } = await open('clay.html', 900, 900); const what = process.argv[2] || 'views', q = +(process.argv[3] || 1);
console.log(await p.evaluate((q) => buildClay(q), q)); const save = (n, u) => fs.writeFileSync(`frames/${n}.jpg`, Buffer.from(u.split(',')[1], 'base64'));
if (/views/.test(what)) for (const [n, a] of Object.entries({ front: [0, 0], q34: [0.7, 0.05], side: [1.5708, 0], low: [0.35, -0.35], top: [0, 0.75], back: [2.5, 0.3] })) save('clay_' + n, await p.evaluate((a) => view(...a), a));
if (/body/.test(what)) for (const [n, a] of Object.entries({ bfront: [0, 0.03, 6.2, [0, -1.55, -0.6]], bq34: [0.75, 0.10, 6.6, [0, -1.55, -1.6]], bside: [1.5708, 0.02, 7.2, [0, -1.5, -2.2]], bback: [2.6, 0.25, 6.6, [0, -1.55, -1.8]] })) save('clay_' + n, await p.evaluate((a) => view(...a), a));
if (/eye/.test(what)) { save('clay_eye1', await p.evaluate(() => view(0.15, 0.05, 0.95, [0.32, 0.0, 0]))); save('clay_eye2', await p.evaluate(() => view(0.75, 0.05, 0.95, [0.35, 0.0, 0]))); }
if (/mouth/.test(what)) { save('clay_m1', await p.evaluate(() => view(0.0, -0.05, 1.3, [0, -0.7, 0.3]))); save('clay_m2', await p.evaluate(() => view(1.1, 0.0, 1.5, [0.1, -0.7, 0.3]))); }
if (/open/.test(what)) { await p.evaluate(() => jaw(0.20)); save('clay_o1', await p.evaluate(() => view(0.0, -0.05, 1.9, [0, -0.6, 0.1]))); save('clay_o2', await p.evaluate(() => view(0.8, 0.0, 1.9, [0.1, -0.6, 0.1]))); save('clay_o3', await p.evaluate(() => view(1.57, 0.0, 1.9, [0.1, -0.6, 0.1]))); await p.evaluate(() => jaw(0)); }
if (/ear/.test(what)) { save('clay_ear1', await p.evaluate(() => view(0.2, 0.05, 1.7, [0.7, 0.75, -0.7]))); save('clay_ear2', await p.evaluate(() => view(1.2, 0.05, 1.7, [0.7, 0.75, -0.7]))); }
if (/photos/.test(what)) for (const n of (process.argv[4] || Object.keys(PH).join()).split(',')) save('ph_' + n, await p.evaluate(([n, c]) => photo(n, c, 600), [n, PH[n]]));
await b.close();
