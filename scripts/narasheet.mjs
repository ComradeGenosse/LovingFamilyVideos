// Nara through the lenses of her photographs, and from all sides:  node scripts/narasheet.mjs [regex] [query]  ->  frames/n_*.jpg   (then: python3 scripts/narasheet.py)
//   node scripts/narasheet.mjs '^front$' 'fur=0.35'     quick look: a third of the hair
//   node scripts/narasheet.mjs '^bodyL$' 'bald=1'       the bare sculpt
//   SIZE=520 SS=1 node scripts/narasheet.mjs 'macro_left|in_arms_34' 'fur=0.35'     small and fast, for searching
//   node scripts/narasheet.mjs --view '{"name":"x","world":true,"yaw":1.2,"pitch":0.1,"at":[0,0.4,-0.1],"span":1.3,"dist":5,"w":1200,"h":900,"st":{"headYaw":0.4}}' ''     any view, any pose
import { open } from './browser.mjs'; import fs from 'fs';
import { HEADS } from './naraheads.mjs'; export { HEADS };
const V = (o) => ({ w: 900, h: 900, ss: 1.4, ...o });
export const VIEWS = {
  front: V({ yaw: 0, at: [0, 0.0, -0.2], span: 3.9 }), quarterL: V({ yaw: 0.7, at: [0, -0.05, -0.3], span: 4.0 }), quarterR: V({ yaw: -0.7, at: [0, -0.05, -0.3], span: 4.0 }), sideL: V({ yaw: 1.57, at: [0, -0.05, -0.5], span: 4.0 }), sideR: V({ yaw: -1.57, at: [0, -0.05, -0.5], span: 4.0 }),
  happy: V({ yaw: 0, at: [0, -0.10, -0.1], span: 3.8, st: { smile: 0.9, jaw: 0.42, tongue: 0.30 } }), happyL: V({ yaw: 0.75, at: [0, -0.15, -0.2], span: 3.9, st: { smile: 0.9, jaw: 0.42, tongue: 0.30 } }), happyR: V({ yaw: -0.95, at: [0, -0.15, -0.2], span: 3.9, st: { smile: 0.9, jaw: 0.42, tongue: 0.30 } }),
  bodyL: V({ world: true, yaw: 1.45, pitch: 0.10, at: [0, 0.36, -0.10], span: 1.20, dist: 5, w: 1300, h: 900 }), bodyR: V({ world: true, yaw: -1.45, pitch: 0.10, at: [0, 0.36, -0.10], span: 1.20, dist: 5, w: 1300, h: 900 }), stand: V({ world: true, yaw: 0.62, pitch: 0.14, at: [0, 0.38, -0.05], span: 1.14, dist: 5, w: 1000 }), rear: V({ world: true, yaw: 2.6, pitch: 0.30, at: [0, 0.36, -0.14], span: 1.15, dist: 5, w: 1000 }), top: V({ world: true, yaw: 3.05, pitch: 1.12, at: [0, 0.36, -0.14], span: 1.35, dist: 5, w: 800, h: 1100 }),
};
if (process.argv[1].endsWith('narasheet.mjs')) {
  const save = (n, u) => fs.writeFileSync(`frames/n_${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')); let list, Q; if (process.argv[2] === '--view') { const o = JSON.parse(process.argv[3]); list = { [o.name]: V(o) }; Q = process.argv[4] || ''; } else { const only = process.argv[2] && new RegExp(process.argv[2]); Q = process.argv[3] || ''; list = Object.fromEntries(Object.entries(VIEWS).filter(([n]) => !only || only.test(n))); for (const n in HEADS) if (!only || only.test(n)) list[n] = { photo: n, ...HEADS[n] }; }
  const { b, p } = await open('nara.html' + (Q ? '?' + Q : ''), 900, 900); console.log(await p.evaluate(() => infoText));
  for (const [n, o] of Object.entries(list)) {
    if (o.photo) { await p.evaluate((o) => { setLight(o); pose(o.st); }, o); save(n, await p.evaluate(([n, o, W, SS]) => photo(n, o.box, W, SS, o.lt, !!o.look), [n, o, +(process.env.SIZE || 900), +(process.env.SS || 1.4)])); }
    else { await p.evaluate((o) => { setLight(o.light || (o.world ? { key: [1, 0.98, 0.95], ki: 1.95, sky: [0.52, 0.53, 0.55], bg: [0.30, 0.31, 0.32] } : { key: [1, 0.97, 0.93], ki: 1.75, sky: [0.48, 0.49, 0.50], low: [0.22, 0.21, 0.20], bg: [0.055, 0.058, 0.064] })); pose({ smile: 0, ...(o.world ? { neckPitch: 0.02, headPitch: -0.08 } : {}), ...(o.st || {}) }); }, o); if (process.env.SIZE) { o.h = Math.round((o.h * process.env.SIZE) / o.w); o.w = +process.env.SIZE; } if (process.env.SS) o.ss = +process.env.SS; save(n, await p.evaluate((o) => shot(o), o)); }
    console.log('frames/n_' + n + '.jpg');
  }
  await b.close();
}
