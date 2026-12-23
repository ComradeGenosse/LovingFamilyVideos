// asphoto.mjs name "x0,y0,x1,y1" width '{pose}' '{light}' [extra url]  -> frames/a_name.jpg : the model through the lens of a photograph (camera from measure/solution.json)
import { open } from '../scripts/browser.mjs'; import fs from 'fs';
const [, , n, box, w, st, lt, q] = process.argv, S = JSON.parse(fs.readFileSync('measure/solution.json')), o = lt ? JSON.parse(lt) : {};
const { b, p } = await open(`lookdev.html?${q || ''}`, 900, 900); await p.evaluate(([n, c, st, o]) => { addCam(n, c); setLight(o); pose(st); }, [n, S.cams[n], st ? JSON.parse(st) : {}, o]);
const u = await p.evaluate(([n, box, w, o]) => photo(n, box, w, 1.5, o.lt || [0, 4, 4], !!o.look, o.ft || [-3, 1, 1.5]), [n, box.split(',').map(Number), +w || 700, o]); fs.writeFileSync(`frames/a_${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')); await b.close();
