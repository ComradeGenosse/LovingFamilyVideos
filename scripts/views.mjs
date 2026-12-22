// the model from the directions of the newer photographs:  node scripts/views.mjs [regex] -> frames/v_*.jpg
import { open } from './browser.mjs'; import fs from 'fs'; import { BODY } from '../src/config.js';
const { b, p } = await open('lookdev.html', 800, 800), only = process.argv[2] && new RegExp(process.argv[2]);
const J = [['v_top', { yaw: 0.10, pitch: 0.62, span: 3.5, at: [0, 0.15, -0.35], dist: 9 }, { lookY: -0.6, lidL: 0.35, lidR: 0.35 }], ['v_right', { yaw: -1.62, pitch: 0.06, span: 3.6, at: [0, 0.05, -0.45], ly: 0.35 }, {}], ['v_nape', { yaw: 2.75, pitch: 0.55, span: 4.2, at: [0, -0.1, -0.9], dist: 9, ly: -0.5 }, {}],
  ['v_ear', { yaw: 0.95, pitch: 0.35, span: 1.5, at: [0.78, 0.62, -0.75], ly: -0.35, lp: 0.6 }, {}], ['v_earF', { yaw: -0.15, pitch: 0.05, span: 1.6, at: [-0.72, 0.80, -0.7], ly: 0.5 }, {}], ['v_nose', { yaw: 0.05, pitch: 0.75, span: 0.9, at: [0, -0.45, 0.6], ly: 0.4 }, {}],
  ['v_bodyR', { world: true, yaw: -1.95, pitch: 0.50, span: 1.15, dist: 3.2, at: [0, 0.36, 0.0], ly: 0.5 }, {}], ['v_bodyL', { world: true, yaw: 2.15, pitch: 0.50, span: 1.15, dist: 3.2, at: [0, 0.36, 0.0], ly: -0.5 }, {}], ['v_leftF', { world: true, yaw: 1.05, pitch: 0.45, span: 1.05, dist: 3.2, at: [0, 0.38, 0.05], ly: -0.4 }, {}]];
for (const [n, o, s] of J) { if (only && !only.test(n)) continue; if (o.world) o.at[2] -= BODY.longer / 2; await p.evaluate((s) => pose(s), s); const u = await p.evaluate((o) => shot(o), { w: 800, h: 800, ss: 1.5, q: 0.94, ...o }); fs.writeFileSync(`frames/${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')); }
await b.close();
