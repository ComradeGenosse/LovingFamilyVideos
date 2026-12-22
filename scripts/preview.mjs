// node scripts/preview.mjs 0,60,120 [scale]  -> frames/p_XXX.jpg
import { open, root } from './browser.mjs'; import fs from 'fs';
const list = process.argv[2].split(',').map(Number), scale = process.argv[3] || '1';
const { b, p } = await open(`index.html?render=1&scale=${scale}`);
for (const f of list) { const a = Date.now(); const u = await p.evaluate((n) => renderFrame(n), f); fs.writeFileSync(`${root}/frames/p_${String(f).padStart(3, '0')}.jpg`, Buffer.from(u.split(',')[1], 'base64')); console.log('frame', f, Date.now() - a, 'ms'); }
await b.close();
