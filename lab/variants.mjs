// node variants.mjs frame '[{"n":"name","q":"extra url","js":"code run before drawing"},…]' x,y,w,h zoom  -> frames/c9.jpg (side by side)
import { open } from '../scripts/browser.mjs'; import fs from 'fs'; import { execSync } from 'child_process';
const F = +process.argv[2], V = JSON.parse(process.argv[3]), box = process.argv[4] || '560,60,800,1000', Z = process.argv[5] || '1'; let i = 0, last = null, b, p;
for (const v of V) { const q = v.q || ''; if (q !== last) { if (b) await b.close(); ({ b, p } = await open(`index.html?render=1${q}`)); last = q; }
  if (v.js) await p.evaluate(v.js); const a = Date.now(), u = await p.evaluate((n) => renderFrame(n), v.f || F); fs.writeFileSync(`frames/tmp_va_${i}.jpg`, Buffer.from(u.split(',')[1], 'base64')); console.log(v.n, Date.now() - a, 'ms'); i++; }
await b.close();
fs.writeFileSync('frames/tmp_va.py', `import cv2,numpy as np
x,y,w,h=[int(q) for q in '${box}'.split(',')]; z=${Z}
im=[cv2.resize(cv2.imread(f'frames/tmp_va_{i}.jpg')[y:y+h,x:x+w],None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC) for i in range(${i})]
cv2.imwrite('frames/c9.jpg',np.hstack(im),[1,92]); print(np.hstack(im).shape)`); console.log(execSync('python3 frames/tmp_va.py').toString());
