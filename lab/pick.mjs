// pick.mjs photo "u,v u,v …" ['{pose}'] : where photo pixels lie on the head -> x y z angle
import { open } from '../scripts/browser.mjs';
const [, , name, pts, st] = process.argv, { b, p } = await open('lookdev.html?fur=0.02', 300, 300);
const size = await p.evaluate(async (n) => { const S = await fetch('measure/solution.json').then((r) => r.json()); return S.cams[n].size; }, name);
await p.evaluate(([n, s, st]) => { pose(st); photo(n, [0, 0, s[0], s[1]], 300, 1); }, [name, size, st ? JSON.parse(st) : {}]);
const P = pts.trim().split(/\s+/).map((q) => q.split(',').map(Number)), r = await p.evaluate(([P, s]) => pick(P.map(([u, v]) => [u / s[0], v / s[1]])), [P, size]);
console.log('  u     v      x      y      z     angle'); r.forEach((q, i) => console.log(P[i].map((v) => v.toFixed(0).padStart(5)).join(' '), q ? q.slice(0, 4).map((v) => v.toFixed(3).padStart(7)).join(' ') : ' -')); await b.close();
