// Koba through the lenses of his photographs, and from all sides:  node scripts/kobasheet.mjs [regex]  ->  frames/k_*.jpg   (then: python3 scripts/kobasheet.py)
import { open } from './browser.mjs'; import fs from 'fs';
import { HEADS } from './kobaheads.mjs'; export { HEADS };
const V = (o) => ({ w: 900, h: 900, ss: 1.4, ...o });
export const VIEWS = {
  front: V({ yaw: 0, at: [0, 0.12, -0.2], span: 3.3 }), quarterL: V({ yaw: 0.7, at: [0, 0.05, -0.3], span: 3.4 }), quarterR: V({ yaw: -0.7, at: [0, 0.05, -0.3], span: 3.4 }), sideL: V({ yaw: 1.57, at: [0, 0.05, -0.4], span: 3.4 }), sideR: V({ yaw: -1.57, at: [0, 0.05, -0.4], span: 3.4 }),
  happy: V({ yaw: 0, at: [0, -0.05, -0.1], span: 3.1, st: { smile: 0.9, jaw: 0.42, tongue: 0.30 } }), happyL: V({ yaw: 0.75, at: [0, -0.10, -0.2], span: 3.3, st: { smile: 0.9, jaw: 0.42, tongue: 0.30 } }), happyR: V({ yaw: -0.95, at: [0, -0.10, -0.2], span: 3.3, st: { smile: 0.9, jaw: 0.42, tongue: 0.30 } }),
  bodyL: V({ world: true, yaw: 1.45, pitch: 0.10, at: [0, 0.40, -0.14], span: 1.30, dist: 5, w: 1300, h: 900 }), bodyR: V({ world: true, yaw: -1.45, pitch: 0.10, at: [0, 0.40, -0.14], span: 1.30, dist: 5, w: 1300, h: 900 }), stand: V({ world: true, yaw: 0.62, pitch: 0.14, at: [0, 0.42, -0.05], span: 1.22, dist: 5, w: 1000 }), rear: V({ world: true, yaw: 2.6, pitch: 0.30, at: [0, 0.40, -0.18], span: 1.2, dist: 5, w: 1000 }), top: V({ world: true, yaw: 3.05, pitch: 1.12, at: [0, 0.40, -0.16], span: 1.35, dist: 5, w: 800, h: 1100 }),
};
const only = process.argv[2] && new RegExp(process.argv[2]), Q = process.argv[3] || '', { b, p } = await open('koba.html' + (Q ? '?' + Q : ''), 900, 900), save = (n, u) => fs.writeFileSync(`frames/k_${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')); console.log(await p.evaluate(() => infoText));
for (const n in HEADS) { if (only && !only.test(n)) continue; const o = HEADS[n]; await p.evaluate((o) => { setLight(o); pose(o.st); }, o); save(n, await p.evaluate(([n, o]) => photo(n, o.box, 900, 1.4, o.lt, !!o.look), [n, o])); }
for (const n in VIEWS) { if (only && !only.test(n)) continue; const o = VIEWS[n]; await p.evaluate((o) => { setLight(o.world ? { key: [1, 0.98, 0.95], ki: 1.95, sky: [0.52, 0.53, 0.55], bg: [0.30, 0.31, 0.32] } : { key: [1, 0.97, 0.93], ki: 1.75, sky: [0.48, 0.49, 0.50], low: [0.22, 0.21, 0.20], bg: [0.055, 0.058, 0.064] }); pose({ smile: 0, ...(o.world ? { neckPitch: -0.12, headPitch: 0.04 } : { neckPitch: 0.28, headPitch: -0.31 }), ...(o.st || {}) }); /* standing he carries his head high */ }, o); save(n, await p.evaluate((o) => shot(o), o)); }
await b.close();
