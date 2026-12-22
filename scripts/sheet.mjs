// Prana through the lenses of her photographs, lit roughly as each photo was:  node scripts/sheet.mjs [regex]  ->  frames/s_*.jpg   (then: python3 scripts/sheet.py)
import { open } from './browser.mjs'; import fs from 'fs'; import { fileURLToPath } from 'url';
// box: part of the photograph; lt: where its main light comes from, seen by the camera (right, up, toward it); colours in linear light
export const HEADS = {
  grass: { box: [130, 0, 730, 600], st: { smile: 0.24, browL: 0.3, browR: 0.3 }, lt: [-1.6, 5, 3.2], key: [1, 1, 1.02], ki: 1.75, sky: [0.60, 0.65, 0.74], low: [0.11, 0.15, 0.08], bg: [0.036, 0.075, 0.022] },
  smile: { box: [430, 390, 870, 830], st: { jaw: 0.27, smile: 1, squint: 0.1, tongue: 0.18 }, lt: [0.2, 2.2, 5], key: [1, 0.95, 0.80], ki: 2.5, sky: [0.62, 0.60, 0.52], low: [0.36, 0.34, 0.30], bg: [0.55, 0.53, 0.42] },
  office: { box: [540, 270, 1000, 730], st: {}, look: false, lt: [-1.2, 4, 4], key: [1, 0.86, 0.64], ki: 2.0, sky: [0.62, 0.58, 0.50], low: [0.20, 0.17, 0.14], bg: [0.055, 0.055, 0.060] },
  ball: { box: [1080, 85, 1770, 775], st: {}, lt: [0.3, 1.4, 5], key: [1, 0.88, 0.66], ki: 2.3, sky: [0.46, 0.42, 0.35], low: [0.10, 0.09, 0.08], bg: [0.012, 0.012, 0.014] },
  sofa: { box: [1660, 660, 2180, 1180], st: { browL: 0.4, browR: 0.4 }, lt: [0.4, 2.0, 5], key: [1, 0.86, 0.60], ki: 2.2, sky: [0.48, 0.43, 0.34], low: [0.12, 0.10, 0.08], bg: [0.016, 0.016, 0.018] },
  shark: { box: [500, 640, 880, 1020], st: {}, lt: [0.8, 5, 2.6], key: [1, 0.90, 0.70], ki: 1.9, sky: [0.60, 0.55, 0.45], low: [0.20, 0.16, 0.11], bg: [0.115, 0.080, 0.050] },
  cute: { box: [350, 510, 890, 1050], st: {}, lt: [-3.0, 3.4, 3.6], key: [1, 0.90, 0.84], ki: 1.5, fill: [1, 0.10, 0.22], fi: 2.2, ft: [3.4, 0.8, 1.6], sky: [0.22, 0.17, 0.19], low: [0.07, 0.04, 0.05], bg: [0.006, 0.005, 0.007] },
  side: { box: [560, 480, 1040, 1080], st: { lookX: 0.6, earYawR: -0.55, earOutR: -0.12, earYawL: -0.4, lidL: 0.25, lidR: 0.25 }, look: false, lt: [-2.0, 1.5, 2.4], key: [1, 0.86, 0.62], ki: 2.5, sky: [0.30, 0.27, 0.25], low: [0.14, 0.08, 0.06], bg: [0.012, 0.012, 0.016] },
};
export const BODIES = { right: { box: [150, 540, 1200, 1400], st: { headYaw: -0.30, headPitch: -0.18, neckPitch: 0.30 } }, left: { box: [160, 290, 1100, 1310], st: { headYaw: 0.12, headPitch: -0.15, neckPitch: 0.30 } } };
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { b, p } = await open('lookdev.html', 900, 900), only = process.argv[2] && new RegExp(process.argv[2]), save = (n, u) => fs.writeFileSync(`frames/s_${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')); console.log(await p.evaluate(() => infoText));
  for (const n in HEADS) { if (only && !only.test(n)) continue; const o = HEADS[n]; await p.evaluate((o) => { setLight(o); pose(o.st); }, o); save(n, await p.evaluate(([n, o]) => photo(n, o.box, 900, 1.6, o.lt, o.look !== false, o.ft), [n, o])); }
  for (const n in BODIES) { if (only && !only.test(n)) continue; const o = BODIES[n]; await p.evaluate((o) => { setLight({ key: [1, 0.93, 0.80], ki: 2.3, sky: [0.62, 0.60, 0.56] }); pose(o.st); }, o); save(n, await p.evaluate(([n, o]) => bodyPhoto(n, o.box, 1200, 1.4, [0.4, 3.2, 4]), [n, o])); }
  await b.close();
}
