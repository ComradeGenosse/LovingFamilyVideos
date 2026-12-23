// marks2.mjs name "x0,y0,x1,y1" w '{pose}' : the share of white of the model through a photo's lens -> frames/m_name.jpg (white = white fur)
import { open } from '../scripts/browser.mjs'; import fs from 'fs';
const [, , n, box, w, st] = process.argv, S = JSON.parse(fs.readFileSync('measure/solution.json')), { b, p } = await open('lookdev.html?bald=1&dome=0', 900, 900);
const u = await p.evaluate(([n, c, st, box, w]) => { addCam(n, c); pose(st); setLight({ key: [0, 0, 0], ki: 0, fi: 0, sky: [1, 1, 1], low: [1, 1, 1], bg: [0, 0, 1] }); paintMarkings(); return photo(n, box, w, 1, [0, 1, 5]); }, [n, S.cams[n], st ? JSON.parse(st) : {}, box.split(',').map(Number), +w]);
fs.writeFileSync(`frames/m_${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')); await b.close();
