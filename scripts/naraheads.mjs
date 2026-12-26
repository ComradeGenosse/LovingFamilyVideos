// The stills that repeat a photograph of Nara: which part of the picture, how she looks in it, and the light.  box: x0 y0 x1 y1 in pixels of the photograph; the cameras are in measure/nara/solution.json
import { readFileSync, existsSync } from 'fs';
export const DAY = { key: [1, 0.98, 0.94], ki: 1.95, sky: [0.50, 0.53, 0.58], low: [0.24, 0.22, 0.19], bg: [0.050, 0.075, 0.035] }, ROOM = { key: [1, 0.90, 0.76], ki: 1.65, sky: [0.49, 0.49, 0.49], low: [0.24, 0.20, 0.18], bg: [0.10, 0.09, 0.09] }, SOFT = { key: [1, 0.97, 0.93], ki: 1.70, sky: [0.50, 0.50, 0.50], low: [0.24, 0.23, 0.22], bg: [0.30, 0.31, 0.32] };
export const HEADS = {
  smile_front: { box: [860, 220, 1800, 1160], st: { jaw: 0.30, smile: 1.0, tongue: 0.24 }, lt: [-2.6, 3, 4], ...SOFT, look: true },
  macro_front: { box: [430, 0, 2050, 1620], st: { earL: 1.2, earR: 1.2, earOutL: 0.15, earOutR: 0.15 }, lt: [-3, 2, 4], ...ROOM, key: [1, 0.84, 0.62], look: true, bg: [0.06, 0.035, 0.03] },
  macro_34: { box: [330, 0, 1950, 1620], st: { earL: 1.2, earR: 1.2, earOutL: 0.15, earOutR: 0.15 }, lt: [-2.5, 2, 4], ...ROOM, key: [1, 0.84, 0.62], look: true, bg: [0.06, 0.035, 0.03] },
  macro_left: { box: [290, 0, 1890, 1600], st: { earL: 1.1, earR: 1.1 }, lt: [1.2, 3, 4], ...ROOM, key: [1, 0.92, 0.80], bg: [0.16, 0.15, 0.15] },
  in_arms_front: { box: [960, 640, 1660, 1340], st: { earR: 1.3, earL: 0.7 }, lt: [-2.8, 4, 3], ...SOFT, look: true, bg: [0.03, 0.018, 0.02] },
  in_arms_34: { box: [450, 560, 950, 1060], st: { earR: 1.3, earL: 0.7 }, lt: [-2.5, 4, 3], ...SOFT, look: true, bg: [0.03, 0.018, 0.02] },
  bed_curled: { box: [440, 610, 920, 1090], st: {}, lt: [-1.5, 4, 3], ...SOFT },
  sit_mexican_rug: { box: [400, 320, 960, 880], st: {}, lt: [-1.2, 4, 3], ...SOFT, bg: [0.05, 0.05, 0.055] },
  sit_plants: { box: [620, 900, 850, 1130], st: {}, lt: [0.5, 4, 3], ...SOFT, look: true, bg: [0.36, 0.38, 0.42] },
  profile_right_backlit: { box: [240, 640, 1140, 1540], st: { jaw: 0.34, smile: 0.5 }, lt: [1.5, 4, 0.6], ...SOFT, bg: [0.02, 0.018, 0.018] },
  couch_sleep_right: { box: [780, 640, 1640, 1500], st: { lidL: 1, lidR: 1 }, lt: [2.4, 4, 2], ...DAY, bg: [0.03, 0.03, 0.035] },
  window_left: { box: [430, 330, 950, 850], st: {}, lt: [-2, 3, 1], ...DAY, bg: [0.10, 0.13, 0.05] },
};
// how she holds her ears in each of them, measured (measure/nara/ears.mjs)
const f = new URL('../measure/nara/ears.json', import.meta.url); if (existsSync(f)) { const EARS = JSON.parse(readFileSync(f)); for (const n in HEADS) HEADS[n].st = { ...(EARS[n] || {}), ...HEADS[n].st }; }
