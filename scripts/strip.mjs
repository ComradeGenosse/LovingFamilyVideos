// quick look at the motion: node scripts/strip.mjs from to step [scale] -> frames/strip/0000.jpg … (small frames, thinner fur)
import { open, root } from './browser.mjs'; import fs from 'fs'; import { execFileSync } from 'child_process';
const [a, b, st, sc = '0.3'] = process.argv.slice(2), { b: br, p } = await open(`index.html?render=1&scale=${sc}&draft=4`), dir = `${root}/frames/strip`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
let i = 0; const t = Date.now(); for (let f = +a; f <= +b; f += +st) { const u = await p.evaluate((n) => renderFrame(n), f); fs.writeFileSync(`${dir}/${String(i++).padStart(4, '0')}.jpg`, Buffer.from(u.split(',')[1], 'base64')); }
console.log(i, 'frames,', ((Date.now() - t) / i / 1000).toFixed(2), 's each'); await br.close();
