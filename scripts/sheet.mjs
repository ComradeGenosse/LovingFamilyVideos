// Neutral-light stills for the comparison sheets:  node scripts/sheet.mjs   ->  frames/s_*.jpg   (then: python3 scripts/sheet.py)
import { open } from './browser.mjs'; import fs from 'fs'; import { PH, POSES } from './look.mjs';
const { b, p } = await open('lookdev.html', 900, 900), only = process.argv[2] && new RegExp(process.argv[2]); console.log(await p.evaluate(() => infoText));
const soft = { browL: 0.4, browR: 0.4 }, O = { ...POSES.open, ...soft }, V = { front: { yaw: 0, pitch: -0.07, span: 3.3, at: [0, 0.10, -0.2] }, q34: { yaw: 0.62, pitch: 0.0, span: 3.3, at: [-0.02, 0.10, -0.25] }, side: { yaw: -1.5708, pitch: 0, span: 3.3, at: [0, 0.10, -0.28], ly: -0.55 } };
const jobs = []; for (const k in V) { jobs.push([`s_${k}_closed`, { ...V[k] }, soft], [`s_${k}_open`, { ...V[k] }, O]); }
const wide = (v) => ({ ...soft, lidL: v, lidR: v }), T = { grass: wide(0.04), shark: soft, sofa: wide(-0.16), cute: soft, office: soft, ball: wide(-0.08), profile: wide(0.10), smile: { ...O, jaw: 0.46, smile: 1 } }, away = ['office', 'profile'];
for (const n in T) jobs.push([`s_ph_${n}`, { photo: n }, T[n]]);
jobs.push(['s_ear', { photo: 'grass', box: [478, 0, 678, 200] }, soft], ['s_eye', { photo: 'office', box: [674, 462, 794, 582] }, soft], ['s_muzzle', { photo: 'grass', box: [330, 285, 545, 500] }, soft]);
const B = { world: true, dist: 4, at: [0, 0.395, 0.03], span: 1.02 }; jobs.push(['s_body_front', { ...B, yaw: 0, pitch: 0.04 }, soft], ['s_body_q34', { ...B, yaw: 0.72, pitch: 0.06, span: 1.06 }, soft], ['s_body_side', { ...B, yaw: 1.5708, pitch: 0.02, span: 1.10 }, soft], ['s_body_right', { ...B, yaw: -1.15, pitch: 0.06, span: 1.10, ly: -0.5 }, soft]);
for (const [n, o, s] of jobs) { if (only && !only.test(n)) continue; await p.evaluate((s) => pose(s), s); const u = o.photo ? await p.evaluate(([n, c, l, g]) => photo(n, c, 900, 2, l, g), [o.photo, o.box || PH[o.photo], away.includes(o.photo) ? [-1, 5, 4] : [2.6, 5, 5], !away.includes(o.photo)]) : await p.evaluate((o) => shot(o), { w: 900, h: 900, ss: 2, q: 0.95, ...o }); fs.writeFileSync(`frames/${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')); }
await b.close();
