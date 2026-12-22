// Sculpts Prana once and stores the surface in dist/sculpt.js, so pages open quickly. Run after changing head.js or body.js:  npm run sculpt
import { Worker, isMainThread, parentPort, workerData } from 'worker_threads'; import fs from 'fs'; import crypto from 'crypto'; import os from 'os';
import { PARTS, sculptPart } from '../src/body.js';
if (!isMainThread) { const m = sculptPart(PARTS[workerData]); parentPort.postMessage(m); }
else {
  const hash = crypto.createHash('md5').update(['head', 'body', 'sdf'].map((f) => fs.readFileSync(new URL(`../src/${f}.js`, import.meta.url))).join('')).digest('hex'), out = new URL('../dist/sculpt.js', import.meta.url);
  if (fs.existsSync(out) && fs.readFileSync(out, 'utf8').slice(0, 60).includes(hash)) console.log('sculpt is up to date');
  else {
    const t = Date.now(), res = {}, order = PARTS.map((_, i) => i).sort((a, b) => PARTS[b].name.length - PARTS[a].name.length); let n = 0;
    await Promise.all(Array.from({ length: Math.max(1, os.cpus().length) }, async () => { while (order.length) { const i = order.shift(), m = await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: i }); w.on('message', ok); w.on('error', no); }); n += m.position.length / 3; res[PARTS[i].name] = [m.position, m.normal, m.index].map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64')); } }));
    fs.writeFileSync(out, `/*${hash}*/globalThis.SCULPT=${JSON.stringify(res)};`); console.log(`sculpted ${n} points in ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }
}
