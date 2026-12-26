// Nara with her coat through the cameras found by lab/bodyfit.mjs:  node lab/bodyphoto.mjs out/fit.json 'fur=0.5' [name ...]  ->  frames/bp_<name>.jpg   (page: PAGE=nara.html)
import { open } from '../scripts/browser.mjs'; import fs from 'fs';
const [, , file, Q = '', ...only] = process.argv, F = JSON.parse(fs.readFileSync(file)), { b, p } = await open((process.env.PAGE || 'nara.html') + (Q ? '?' + Q : ''), 900, 900); console.log(await p.evaluate(() => infoText));
for (const [n, r] of Object.entries(F)) { if (only.length && !only.includes(n)) continue;
  const u = await p.evaluate(([n, r]) => { setLight(r.light || { key: [1, 0.98, 0.95], ki: 1.95, sky: [0.52, 0.53, 0.55], bg: [0.30, 0.31, 0.32] }); addBodyCam(n, r.cam); pose({ smile: 0, ...r.st }); return bodyPhoto(n, r.cam.box, r.w || 900, 1.2, r.lt || [1, 4, 3]); }, [n, r]); fs.writeFileSync(`frames/bp_${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')); console.log(`frames/bp_${n}.jpg`); }
await b.close();
