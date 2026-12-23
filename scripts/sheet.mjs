// Prana through the lenses of her photographs, lit roughly as each photo was:  node scripts/sheet.mjs [regex]  ->  frames/s_*.jpg   (then: python3 scripts/sheet.py)
import { open } from './browser.mjs'; import fs from 'fs'; import { fileURLToPath } from 'url';
// box: part of the photograph; lt: where its main light comes from, seen by the camera (right, up, toward it); colours in linear light
export const HEADS = {
  grass: { box: [130, 0, 730, 600], st: { smile: 0.24, browL: 0.3, browR: 0.3, pupil: 0.44 }, lt: [-1.6, 5, 3.2], key: [0.914, 0.933, 1.0], ki: 1.86, sky: [0.582, 0.643, 0.77], low: [0.194, 0.228, 0.177], bg: [0.036, 0.075, 0.022] },
  smile: { box: [430, 390, 870, 830], st: { jaw: 0.26, smile: 0.62, squint: 0.1, tongue: 0.20, tongueSway: 0.022 }, lt: [0.2, 2.2, 5], key: [0.973, 1.0, 0.786], ki: 2.49, sky: [0.601, 0.63, 0.51], low: [0.349, 0.357, 0.294], bg: [0.55, 0.53, 0.42] },
  office: { box: [540, 270, 1000, 730], st: {}, look: false, lt: [-1.2, 4, 4], key: [1.0, 0.913, 0.706], ki: 1.94, sky: [0.601, 0.597, 0.535], low: [0.194, 0.175, 0.15], bg: [0.055, 0.055, 0.060] },
  ball: { box: [1080, 85, 1770, 775], st: {}, lt: [0.3, 1.4, 5], key: [1.0, 0.972, 0.797], ki: 2.44, sky: [0.488, 0.491, 0.448], low: [0.106, 0.105, 0.102], bg: [0.012, 0.012, 0.014] },
  sofa: { box: [1660, 660, 2180, 1180], st: { browL: 0.4, browR: 0.4 }, lt: [0.4, 2.0, 5], key: [1.0, 0.914, 0.731], ki: 2.11, sky: [0.461, 0.439, 0.398], low: [0.115, 0.102, 0.094], bg: [0.016, 0.016, 0.018] },
  shark: { box: [500, 640, 880, 1020], st: {}, lt: [0.8, 5, 2.6], key: [0.859, 0.989, 1.0], ki: 1.90, sky: [0.516, 0.605, 0.643], low: [0.172, 0.176, 0.157], bg: [0.115, 0.080, 0.050] },
  cute: { box: [350, 510, 890, 1050], st: {}, lt: [-3.0, 3.4, 3.6], key: [1.0, 0.698, 0.756], ki: 1.20, fill: [1, 0.34, 0.44], fi: 1.25, ft: [3.4, 0.8, 1.6], sky: [0.176, 0.105, 0.137], low: [0.056, 0.025, 0.036], bg: [0.006, 0.005, 0.007] },
  side: { box: [560, 480, 1040, 1080], st: { lookX: 0.6, earYawR: -0.55, earOutR: -0.12, earYawL: -0.4, lidL: 0.25, lidR: 0.25 }, look: false, lt: [-1.6, 1.5, 5], key: [1, 0.92, 0.80], ki: 3.5, sky: [0.52, 0.50, 0.50], low: [0.24, 0.18, 0.15], bg: [0.012, 0.012, 0.016] },
};
// details: the same photographs' lenses, closer in (cam: which photograph)
const GRASS = { lt: [-1.6, 3.4, 3], key: [1, 1, 1], ki: 2.0, sky: [0.62, 0.63, 0.66], low: [0.18, 0.20, 0.13], bg: [0.036, 0.075, 0.022] }, SUN = { lt: [-1.2, 1.2, 5], key: [1, 0.95, 0.86], ki: 2.7, fi: 0.2, sky: [0.50, 0.51, 0.54], low: [0.16, 0.14, 0.13], bg: [0.05, 0.05, 0.055] }, WINDOW = { lt: [-4, 3.4, 2.2], key: [1, 1, 1.04], ki: 3.4, fi: 0, sky: [0.36, 0.38, 0.42], low: [0.12, 0.10, 0.09], bg: [0.05, 0.05, 0.05] };
export const DETAILS = {
  above: { cam: 'top', box: [90, 320, 790, 1300], st: { smile: 0.24, earL: -0.12, earR: -0.12, earOutL: -0.22, earOutR: -0.22, lidL: 0.40, lidR: 0.40, lookY: -0.7, lookX: 0 }, look: false, ...SUN },
  nose: { cam: 'top', box: [320, 980, 600, 1270], st: { smile: 0.24 }, look: false, ...SUN },
  close: { cam: 'macro', box: [400, 150, 1500, 1653], st: { smile: 0, cross: 0.12 }, look: false, ...WINDOW },
  eyes: { cam: 'macro', box: [540, 380, 1400, 900], st: { smile: 0, cross: 0.12 }, look: false, ...WINDOW },
  earR: { cam: 'grass', box: [185, 30, 385, 260], st: { smile: 0.24 }, ...GRASS },
  earL: { cam: 'grass', box: [430, 0, 660, 240], st: { smile: 0.24 }, ...GRASS },
  mouth: { cam: 'grass', box: [345, 285, 570, 510], st: { smile: 0.24 }, ...GRASS },
};
export const NAPE = { box: [420, 440, 960, 1150], st: { smile: 0.24, earOutL: -0.16, earOutR: -0.16, earL: -0.05, earR: -0.05 }, view: { yaw: 3.1416, pitch: 0.62, span: 4.24, at: [0.10, -0.37, -1.41], w: 1040, h: 1368, ss: 1.4, ly: -0.5 } }; // from behind; the viewpoint is only close to the photograph's, her ears stood differently
export const BODIES = { right: { box: [150, 540, 1200, 1400], st: { headYaw: -0.30, headPitch: -0.18, neckPitch: 0.30 } }, left: { box: [160, 290, 1100, 1310], st: { headYaw: 0.12, headPitch: -0.15, neckPitch: 0.30 } } };
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { b, p } = await open('lookdev.html', 900, 900), only = process.argv[2] && new RegExp(process.argv[2]), save = (n, u) => fs.writeFileSync(`frames/s_${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')); console.log(await p.evaluate(() => infoText));
  for (const n in HEADS) { if (only && !only.test(n)) continue; const o = HEADS[n]; await p.evaluate((o) => { setLight(o); pose(o.st); }, o); save(n, await p.evaluate(([n, o]) => photo(n, o.box, 900, 1.6, o.lt, o.look !== false, o.ft), [n, o])); }
  for (const n in DETAILS) { if (only && !only.test(n)) continue; const o = DETAILS[n]; await p.evaluate((o) => { setLight(o); pose(o.st); }, o); save(n, await p.evaluate(([n, o]) => photo(n, o.box, 1000, 1.6, o.lt, o.look !== false, o.ft), [o.cam, o])); }
  if (!only || only.test('nape')) { await p.evaluate((o) => { setLight({ key: [1, 0.95, 0.88], ki: 2.2, sky: [0.60, 0.60, 0.58], low: [0.30, 0.28, 0.25], bg: [0.16, 0.17, 0.18] }); pose(o.st); }, NAPE); save('nape', await p.evaluate((o) => shot(o.view), NAPE)); }
  for (const n in BODIES) { if (only && !only.test(n)) continue; const o = BODIES[n]; await p.evaluate((o) => { setLight({ key: [1, 0.93, 0.80], ki: 2.3, sky: [0.62, 0.60, 0.56] }); pose(o.st); }, o); save(n, await p.evaluate(([n, o]) => bodyPhoto(n, o.box, 1200, 1.4, [0.4, 3.2, 4]), [n, o])); }
  await b.close();
}
