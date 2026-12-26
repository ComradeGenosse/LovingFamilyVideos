// The bare shape of every named pose, through the camera of its still -> out/bare_<name>.jpg:  node lab/bodysheet.mjs     (then: python3 lab/bodysheet.py out/nara_body_1.jpg out/fit.json)
import { load, draw, report, sheet } from './bodylab.mjs'; import { POSES } from '../scripts/naraposes.mjs';
const L = await load(); for (const [n, { st, view }] of Object.entries(POSES)) { L.poseDog(L.dog, { smile: 0, ...st }); console.log(n.padEnd(10), report(L)); sheet(`out/bare_${n}.jpg`, [draw(L, { ...view, w: Math.round((view.w || 1000) * 0.4), h: Math.round((view.h || 900) * 0.4) })], [''], 1); }
