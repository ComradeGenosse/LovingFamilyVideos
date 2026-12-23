// pick2.mjs photo "u,v u,v …" ['{pose}'] : like pick.mjs, as JSON (used by refit.py)
import { open } from '../scripts/browser.mjs'; import fs from 'fs';
const [, , name, pts, st] = process.argv, S = JSON.parse(fs.readFileSync('measure/solution.json')), size = S.cams[name].size, { b, p } = await open('lookdev.html?fur=0.02', 300, 300);
await p.evaluate(([n, c, s, st]) => { addCam(n, c); pose(st); photo(n, [0, 0, s[0], s[1]], 300, 1); }, [name, S.cams[name], size, st ? JSON.parse(st) : {}]);
const P = pts.trim().split(/\s+/).map((q) => q.split(',').map(Number)); console.log(JSON.stringify(await p.evaluate(([P, s]) => pick(P.map(([u, v]) => [u / s[0], v / s[1]])), [P, size]))); await b.close();
