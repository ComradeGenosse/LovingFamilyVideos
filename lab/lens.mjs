// a part of a film frame drawn large, for inspection: lens.mjs frame x0,y0,width [name] ['js to run first']
import { open } from '../scripts/browser.mjs'; import fs from 'fs';
const f = +process.argv[2], [x, y, w] = process.argv[3].split(',').map(Number), { b, p } = await open('index.html?render=1&scale=1&still=1');
const u = await p.evaluate(([f, x, y, w, js]) => { const { furLook, L, LOOK } = film; if (js) eval(js); film.cam.setViewOffset(1920, 1080, x, y, w, w * 9 / 16); return renderFrame(f); }, [f, x, y, w, process.argv[5] || '']); fs.writeFileSync(`frames/${process.argv[4] || 'lens'}.jpg`, Buffer.from(u.split(',')[1], 'base64')); await b.close();
