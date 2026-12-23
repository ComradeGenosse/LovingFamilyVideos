// orbit.mjs '[{"yaw":0},{"yaw":0.7,"span":2,"st":{"jaw":0.3}}]' [columns] : her head from any side in plain light -> frames/c5.jpg (yaw, pitch in radians, span = height of the picture in head units, st = pose)
import { open } from '../scripts/browser.mjs'; import fs from 'fs'; import { execSync } from 'child_process';
const { b, p } = await open('lookdev.html', 900, 900), V = JSON.parse(process.argv[2]); let i = 0; await p.evaluate(() => setLight({ key: [1, 0.96, 0.88], ki: 2.2, sky: [0.60, 0.60, 0.58], low: [0.30, 0.28, 0.25], bg: [0.16, 0.17, 0.17] }));
for (const o of V) { await p.evaluate((o) => pose(o.st || { smile: 0.24 }), o); fs.writeFileSync(`frames/tmp_or_${i++}.jpg`, Buffer.from((await p.evaluate((o) => shot({ w: 800, h: 800, ss: 1.5, ...o }), o)).split(',')[1], 'base64')); } await b.close();
fs.writeFileSync('frames/tmp_or.py', `import cv2,numpy as np
im=[cv2.imread(f'frames/tmp_or_{i}.jpg') for i in range(${i})]; k=${+(process.argv[3] || 3)}
while len(im)%k: im.append(im[0]*0)
cv2.imwrite('frames/c5.jpg',np.vstack([np.hstack(im[i:i+k]) for i in range(0,len(im),k)]),[1,92])`); execSync('python3 frames/tmp_or.py');
