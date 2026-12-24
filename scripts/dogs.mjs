// Builds the dogs in src/dogs/<name>/ :  node scripts/dogs.mjs koba   ->  dist/koba/sculpt.js, dist/koba/lookdev.js (shown by koba.html)
// How a dog is put together: the code in src/ belongs to Prana. A dog folder holds only the files that differ; every import inside the dog looks there first and takes
// Prana's file otherwise. So each dog gets modules of its own, and Prana's files stay untouched. 'base:x.js' in a dog's file means "the file in src/, but inside this dog",
// '../../x.js' means plainly the file in src/.
import esbuild from 'esbuild'; import fs from 'fs'; import path from 'path'; import os from 'os'; import crypto from 'crypto'; import { Worker } from 'worker_threads'; import { fileURLToPath, pathToFileURL } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), src = path.join(root, 'src'), at = (d) => path.join(src, 'dogs', d);
export const dogs = { // import 'dog:koba/lookdev.js' = that file as seen by Koba
  name: 'dogs', setup(b) {
    const find = (dog, f) => { const own = path.join(at(dog), f), p = fs.existsSync(own) ? own : path.join(src, f); return { path: p, namespace: 'dog-' + dog, pluginData: { dog } }; };
    b.onResolve({ filter: /^dog:/ }, (a) => { const [, dog, f] = a.path.match(/^dog:([^/]+)\/(.*)$/); return find(dog, f); });
    b.onResolve({ filter: /^base:/ }, (a) => ({ path: path.join(src, a.path.slice(5)), namespace: a.namespace, pluginData: a.pluginData }));
    b.onResolve({ filter: /.*/, namespace: 'dog-.*' }, () => undefined);
    b.onResolve({ filter: /^\.\.?\// }, (a) => {
      if (!a.namespace.startsWith('dog-')) return; const dog = a.namespace.slice(4), from = a.pluginData?.file || a.importer, dir = path.dirname(from.replace(/^dog-[^:]+:/, '')), own = dir === at(dog);
      if (a.path.startsWith('./')) return find(dog, a.path.slice(2)); const p = path.resolve(dir, a.path); if (!own && /measure\/[^/]+\.json$/.test(p)) { const q = path.join(root, 'measure', dog, path.basename(p)); if (fs.existsSync(q)) return { path: q }; } return { path: p }; });
    b.onLoad({ filter: /.*/, namespace: 'dog-.*' }, () => undefined);
    b.onLoad({ filter: /\.js$/ }, (a) => (a.namespace.startsWith('dog-') ? { contents: fs.readFileSync(a.path, 'utf8'), loader: 'js', resolveDir: path.dirname(a.path), pluginData: { file: a.path } } : undefined));
  },
};
const md5 = (L) => crypto.createHash('md5').update(L.map((f) => (fs.existsSync(f) ? fs.readFileSync(f) : '')).join('')).digest('hex');
export async function build(dog) {
  const out = path.join(root, 'dist', dog), cache = path.join(out, 'cache'); fs.mkdirSync(cache, { recursive: true }); const own = fs.readdirSync(at(dog)).filter((f) => f.endsWith('.js') && !['pose.js', 'dog.js'].includes(f)).map((f) => path.join(at(dog), f)), S = (l) => l.map((f) => path.join(src, f + '.js'));
  const json = path.join(root, 'measure', dog, 'warp.json'), shape = md5([json, ...own.filter((f) => /(head|form|body|config)\.js$/.test(f)), ...S(['head', 'sdf'])]), all = md5([json, ...own, ...S(['head', 'sdf', 'coat', 'detail', 'ears', 'dress'])]), file = path.join(out, 'sculpt.js');
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8').slice(0, 60).includes(all)) console.log(`${dog}: sculpt and coat are up to date`);
  else {
    const t = Date.now(), wk = path.join(out, 'worker.mjs'); await esbuild.build({ stdin: { contents: `
      import { parentPort, workerData } from 'worker_threads'; import fs from 'fs'; import { PARTS, sculptPart } from 'dog:${dog}/body.js'; import { dressPart, pack } from 'dog:${dog}/dress.js'; import { NAMES, nearCollar, underBand } from 'dog:${dog}/frame.js';
      if (workerData.list) parentPort.postMessage(PARTS.map((p) => p.name)); else { const d = PARTS[workerData.i], f = workerData.cache + '/' + d.name + '.json'; let m; if (fs.existsSync(f)) { const o = JSON.parse(fs.readFileSync(f)); if (o.shape === workerData.shape) { const F = (s, T) => { const b = Buffer.from(s, 'base64'); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }; m = { position: F(o.p, Float32Array), normal: F(o.n, Float32Array), index: F(o.i, Uint32Array) }; } }
      if (!m) { m = sculptPart(d); const B = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64'); fs.writeFileSync(f, JSON.stringify({ shape: workerData.shape, p: B(m.position), n: B(m.normal), i: B(m.index) })); }
      parentPort.postMessage(pack(dressPart(m, (x, y, z) => d.own(x, y, z, 0), NAMES, nearCollar, underBand))); }`, resolveDir: root, loader: 'js' }, bundle: true, platform: 'node', format: 'esm', outfile: wk, plugins: [dogs], logLevel: 'error' });
    const run = (workerData) => new Promise((ok, no) => { const w = new Worker(pathToFileURL(wk), { workerData }); w.on('message', ok); w.on('error', no); }), names = await run({ list: true }), res = {}, order = names.map((_, i) => i).sort((a, b) => names[b].length - names[a].length);
    await Promise.all(Array.from({ length: os.cpus().length }, async () => { while (order.length) { const i = order.shift(); res[names[i]] = await run({ i, shape, cache }); } }));
    fs.writeFileSync(file, `/*${all}*/(globalThis.SCULPTS??={}).${dog}=${JSON.stringify(Object.fromEntries(names.map((n) => [n, res[n]])))};`); console.log(`${dog}: sculpted and dressed in ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }
  const name = dog[0].toUpperCase() + dog.slice(1), page = path.join(out, 'lookdev.js');
  await esbuild.build({ stdin: { contents: `import 'dog:${dog}/lookdev.js';`, resolveDir: root, loader: 'js' }, bundle: true, minify: true, outfile: path.join(out, 'lookdev.js'), plugins: [dogs], logLevel: 'error' });
  fs.writeFileSync(page, fs.readFileSync(page, 'utf8').replace('Prana, close up', `${name}, close up`).replace('Drag to turn her,', `Drag to turn ${name},`));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const d of process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(path.join(src, 'dogs'))) await build(d);
