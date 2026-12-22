// node scripts/look.mjs "<name>:<json shot>;…" [fur density] [pose json]   |  names starting with ph= use a photo camera
import { open } from './browser.mjs'; import fs from 'fs';
export const PH = { grass: [160, 0, 700, 540], shark: [500, 640, 880, 1020], sofa: [1660, 660, 2180, 1180], car: [1160, 440, 2120, 1400], cute: [350, 510, 890, 1050], smile: [200, 110, 1000, 910], ball: [1080, 85, 1770, 775], office: [540, 270, 1000, 730], profile: [640, 120, 1180, 660], sleep: [880, 600, 1420, 960], roses: [1900, 940, 3480, 2520], grey: [1000, 240, 1900, 1140] };
export const POSES = { closed: {}, open: { jaw: 0.44, smile: 0.60 }, blink: { lidL: 1, lidR: 1 }, half: { lidL: 0.5, lidR: 0.5 } };
if (import.meta.url === `file://${process.argv[1]}`) {
const [,, jobs, fur = '1'] = process.argv, { b, p } = await open(`lookdev.html?fur=${fur}`, 900, 900); console.log(await p.evaluate(() => infoText));
const P = POSES;
for (const j of jobs.split(';')) { const i = j.indexOf(':'), name = j.slice(0, i), o = JSON.parse(j.slice(i + 1) || '{}'); await p.evaluate((s) => pose(s), { ...(P[o.pose] || {}), ...(o.state || {}) }); const u = o.photo ? await p.evaluate(([n, c, w, ss, lt]) => photo(n, c, w, ss, lt), [o.photo, o.box || PH[o.photo], o.w || 600, o.ss || 1, o.lt]) : await p.evaluate((o) => shot(o), o); fs.writeFileSync(`frames/${name}.jpg`, Buffer.from(u.split(',')[1], 'base64')); }
await b.close();
}
