// node scripts/zoompair.mjs page photo x0,y0,x1,y1 width out   (renders the model through that photo's camera)
import { open } from './browser.mjs'; import fs from 'fs';
const [,, jobs, q] = process.argv; const { b, p } = await open('clay.html', 900, 900); await p.evaluate((q) => buildClay(q), +(q || 1));
for (const j of jobs.split(';')) { const [n, box, w, out] = j.split(':'); const u = await p.evaluate(([n, c, w]) => photo(n, c, w), [n, box.split(',').map(Number), +w]); fs.writeFileSync(`frames/${out}.jpg`, Buffer.from(u.split(',')[1], 'base64')); }
await b.close();
