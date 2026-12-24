// Koba through the lenses of his photographs, and from all sides:  node scripts/kobasheet.mjs [regex]  ->  frames/k_*.jpg   (then: python3 scripts/kobasheet.py)
import { open } from './browser.mjs'; import fs from 'fs';
const DAY = { key: [1, 0.98, 0.94], ki: 2.3, sky: [0.60, 0.62, 0.66], low: [0.24, 0.22, 0.19], bg: [0.050, 0.075, 0.035] }, ROOM = { key: [1, 0.90, 0.76], ki: 2.0, sky: [0.60, 0.59, 0.58], low: [0.30, 0.25, 0.22], bg: [0.10, 0.09, 0.09] };
export const HEADS = {
  lying: { box: [380, 510, 800, 930], st: {}, lt: [-1.5, 3, 4], look: true, ...ROOM, key: [1, 0.97, 0.92] },
  lick: { box: [300, 30, 1240, 1240], st: { lidL: 0.35, lidR: 0.30, earOutL: -0.05 }, lt: [2.4, 4, 2.4], ...DAY },
  smile: { box: [0, 0, 1245, 760], st: { jaw: 0.30, smile: 0.55, squint: 0.1, tongue: 0.1, earYawL: -0.55, earOutL: 0.40, earOutR: 0.1 }, lt: [-1, 5, 2.5], ...DAY },
  front34: { box: [190, 310, 960, 1250], st: { earL: 0.02 }, look: true, lt: [2.0, 4, 3], ...ROOM },
  leaves: { box: [380, 620, 700, 940], st: { lidL: 0.35, lidR: 0.35, smile: 0.1 }, lt: [2.5, 4, 1.5], ...DAY },
  front_above: { box: [640, 440, 1245, 1170], st: { lookY: -0.4 }, lt: [1.5, 4, 3], ...ROOM },
  profR: { box: [950, 180, 1650, 960], st: { lookY: -0.1, earYawR: -0.45, earYawL: 0.1 }, lt: [1.0, 3, 4], ...ROOM },
  selfie: { box: [130, 430, 740, 1010], st: { earYawR: -0.75, earR: 0.25, earYawL: 0.1 }, lt: [1.0, 3, 4], ...ROOM, bg: [0.02, 0.02, 0.022] },
  lookup: { box: [340, 800, 690, 1180], st: { earYawR: -0.6, earR: 0.3, lookY: 0.2 }, lt: [-1.0, 3, 4], ...ROOM, key: [1, 0.97, 0.94], bg: [0.05, 0.06, 0.08] },
  profL: { box: [330, 370, 900, 1030], st: { lidL: 0.72, lidR: 0.72, earYawL: -0.45 }, lt: [-1.0, 3, 4], ...ROOM },
};
const V = (o) => ({ w: 900, h: 900, ss: 1.4, ...o });
export const VIEWS = {
  front: V({ yaw: 0, at: [0, 0.12, -0.2], span: 3.3 }), quarterL: V({ yaw: 0.7, at: [0, 0.05, -0.3], span: 3.4 }), quarterR: V({ yaw: -0.7, at: [0, 0.05, -0.3], span: 3.4 }), sideL: V({ yaw: 1.57, at: [0, 0.05, -0.4], span: 3.4 }), sideR: V({ yaw: -1.57, at: [0, 0.05, -0.4], span: 3.4 }),
  bodyL: V({ world: true, yaw: 1.45, pitch: 0.10, at: [0, 0.40, -0.14], span: 1.30, dist: 5, w: 1300, h: 900 }), bodyR: V({ world: true, yaw: -1.45, pitch: 0.10, at: [0, 0.40, -0.14], span: 1.30, dist: 5, w: 1300, h: 900 }), stand: V({ world: true, yaw: 0.62, pitch: 0.14, at: [0, 0.42, -0.05], span: 1.22, dist: 5, w: 1000 }), rear: V({ world: true, yaw: 2.6, pitch: 0.30, at: [0, 0.40, -0.18], span: 1.2, dist: 5, w: 1000 }), top: V({ world: true, yaw: 3.05, pitch: 1.12, at: [0, 0.40, -0.16], span: 1.35, dist: 5, w: 800, h: 1100 }),
};
const only = process.argv[2] && new RegExp(process.argv[2]), Q = process.argv[3] || '', { b, p } = await open('koba.html' + (Q ? '?' + Q : ''), 900, 900), save = (n, u) => fs.writeFileSync(`frames/k_${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')); console.log(await p.evaluate(() => infoText));
for (const n in HEADS) { if (only && !only.test(n)) continue; const o = HEADS[n]; await p.evaluate((o) => { setLight(o); pose(o.st); }, o); save(n, await p.evaluate(([n, o]) => photo(n, o.box, 900, 1.4, o.lt, !!o.look), [n, o])); }
for (const n in VIEWS) { if (only && !only.test(n)) continue; const o = VIEWS[n]; await p.evaluate((o) => { setLight(o.world ? { bg: [0.30, 0.31, 0.32] } : { key: [1, 0.97, 0.92], ki: 2.2, sky: [0.60, 0.60, 0.60], low: [0.28, 0.27, 0.25], bg: [0.055, 0.058, 0.064] }); pose({ smile: 0.2, neckPitch: 0.28 }); }, o); save(n, await p.evaluate((o) => shot(o), o)); }
await b.close();
