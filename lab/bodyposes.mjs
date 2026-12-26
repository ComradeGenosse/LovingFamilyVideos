// All of Nara's named poses (scripts/naraposes.mjs) as bare shapes on one sheet, each from its own view and from the side:  node lab/bodyposes.mjs out.jpg [regex]
import { load, draw, report, sheet } from './bodylab.mjs'; import { POSES } from '../scripts/naraposes.mjs';
const [, , out, re] = process.argv, L = await load(), P = [], T = []; for (const [n, { st, view }] of Object.entries(POSES)) { if (re && !new RegExp(re).test(n)) continue; L.poseDog(L.dog, { smile: 0, ...st }); console.log(n.padEnd(12), report(L)); P.push(draw(L, { ...view, w: 520, h: 420 })); T.push(n); P.push(draw(L, { ...view, yaw: view.yaw + (Math.abs(Math.sin(view.yaw)) > 0.8 ? -1.2 : 1.35), pitch: 0.06, w: 520, h: 420 })); T.push(''); }
sheet(out, P, T, 4);
