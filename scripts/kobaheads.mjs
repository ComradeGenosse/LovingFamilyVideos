// The stills that repeat a photograph of Koba: which part of the picture, how he looks in it, and the light.  box: x0 y0 x1 y1 in pixels of the photograph
const DAY = { key: [1, 0.98, 0.94], ki: 1.95, sky: [0.50, 0.53, 0.58], low: [0.24, 0.22, 0.19], bg: [0.050, 0.075, 0.035] }, ROOM = { key: [1, 0.90, 0.76], ki: 1.65, sky: [0.49, 0.49, 0.49], low: [0.24, 0.20, 0.18], bg: [0.10, 0.09, 0.09] };
export const HEADS = {
  lying: { box: [380, 510, 800, 930], st: {}, lt: [-1.5, 3, 4], look: true, ...ROOM, key: [1, 0.97, 0.92] },
  lick: { box: [300, 30, 1240, 1240], st: { lidL: 0.10, lidR: 0.20, squint: 0.85, browL: 0.5, browR: 0.5 }, lt: [2.4, 4, 2.4], ...DAY },
  smile: { box: [0, 0, 1245, 760], st: { jaw: 0.42, smile: 0.9, squint: 0.45, lidL: 0.10, lidR: 0.10, tongue: 0.30,  }, lt: [-1, 5, 2.5], ...DAY },
  front34: { box: [190, 310, 960, 1250], st: {}, look: true, lt: [2.0, 4, 3], ...ROOM },
  leaves: { box: [380, 620, 700, 940], st: { lidL: 0.06, lidR: 0.06, squint: 0.70, browL: 0.5, browR: 0.5, smile: 0.1 }, lt: [2.5, 4, 1.5], ...DAY },
  front_above: { box: [640, 440, 1245, 1170], st: { lookY: -0.15, lidL: -0.12, lidR: -0.12, browL: 0.4, browR: 0.4 }, lt: [1.5, 4, 3], ...ROOM },
  profR: { box: [950, 180, 1650, 960], st: { lookY: -0.1,  }, lt: [1.0, 3, 4], ...ROOM },
  selfie: { box: [130, 430, 740, 1010], st: {}, lt: [1.0, 3, 4], ...ROOM, bg: [0.02, 0.02, 0.022] },
  lookup: { box: [340, 800, 686, 1180], st: { lookY: 0.2 }, lt: [-1.0, 3, 4], ...ROOM, key: [1, 0.97, 0.94], bg: [0.05, 0.06, 0.08] },
  profL: { box: [330, 370, 900, 1030], st: { lidL: 0.72, lidR: 0.72,  }, lt: [-1.0, 3, 4], ...ROOM },
};
// how he holds his ears in each of them, measured
import { readFileSync } from 'fs'; const EARS = JSON.parse(readFileSync(new URL('../measure/koba/ears.json', import.meta.url))); for (const n in HEADS) HEADS[n].st = { ...(EARS[n] || {}), ...HEADS[n].st };
