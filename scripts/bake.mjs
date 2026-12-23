// Sculpts Prana, works out her coat and stores both in dist/sculpt.js, so pages open quickly. Runs as part of  npm run build
import { Worker, isMainThread, parentPort, workerData } from 'worker_threads'; import fs from 'fs'; import crypto from 'crypto'; import os from 'os';
import { PARTS, sculptPart } from '../src/body.js'; import { dressPart, pack } from '../src/dress.js'; import { NAMES, nearCollar, underBand } from '../src/frame.js'; import { BODY } from '../src/config.js';
const at = (f) => new URL(f, import.meta.url), md5 = (L) => crypto.createHash('md5').update(L.map((f) => fs.readFileSync(at(`../src/${f}.js`))).join('')).digest('hex'), cache = at('../dist/cache/');
if (!isMainThread) { // shape and coat are cached separately: changing a colour does not re-sculpt
  const d = PARTS[workerData], shape = md5(['head', 'body', 'sdf']) + '+' + BODY.longer, file = new URL(`${d.name}.bin`, cache); let m; const own = (x, y, z) => d.own(x, y, z, 0);
  if (fs.existsSync(file)) { const b = fs.readFileSync(file), h = JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString()); if (h.shape === shape) { let o = 4 + b.readUInt32LE(0); const take = (T, n) => { const a = new T(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + n * 4)); o += n * 4; return a; }; m = { position: take(Float32Array, h.n[0]), normal: take(Float32Array, h.n[1]), index: take(Uint32Array, h.n[2]) }; } }
  if (!m) { m = sculptPart(d); fs.mkdirSync(cache, { recursive: true }); const h = Buffer.from(JSON.stringify({ shape, n: [m.position.length, m.normal.length, m.index.length] })), l = Buffer.alloc(4); l.writeUInt32LE(h.length); fs.writeFileSync(file, Buffer.concat([l, h, ...[m.position, m.normal, m.index].map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength))])); }
  parentPort.postMessage(pack(dressPart(m, own, NAMES, nearCollar, underBand)));
} else {
  const hash = md5(['head', 'body', 'sdf', 'coat', 'markings', 'photo', 'ears', 'detail', 'config', 'dress', 'frame']), out = at('../dist/sculpt.js');
  if (fs.existsSync(out) && fs.readFileSync(out, 'utf8').slice(0, 60).includes(hash)) console.log('sculpt and coat are up to date');
  else {
    const t = Date.now(), res = {}, order = PARTS.map((_, i) => i).sort((a, b) => PARTS[b].name.length - PARTS[a].name.length);
    await Promise.all(Array.from({ length: Math.max(1, os.cpus().length) }, async () => { while (order.length) { const i = order.shift(); res[PARTS[i].name] = await new Promise((ok, no) => { const w = new Worker(at(import.meta.url), { workerData: i }); w.on('message', ok); w.on('error', no); }); } }));
    fs.writeFileSync(out, `/*${hash}*/globalThis.SCULPT=${JSON.stringify(Object.fromEntries(PARTS.map((d) => [d.name, res[d.name]])))};`) /* always in the same order, so the same sources give the same file */; console.log(`sculpted and dressed in ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }
}
