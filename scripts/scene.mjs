// The second scene, "Koba Comes Out" (scene.html):
//   node scripts/scene.mjs build                  both dogs and dist/scene.js
//   node scripts/scene.mjs 60,300 [scale] [query]  frames as pictures: frames/s_0060.jpg …
//   node scripts/scene.mjs beats 17,28.5 [scale]   the same, by beats of the music
//   node scripts/scene.mjs strip 0 1124 3 [scale]  many small, thinly furred pictures: frames/strip/00000.jpg …
import esbuild from 'esbuild'; import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url'; import { execFileSync } from 'child_process';
import { open, root } from './browser.mjs'; import { dogs, build as buildDog } from './dogs.mjs'; import { FPS, beat } from '../src/scene/config.js';
export async function build() {
  execFileSync(process.execPath, [path.join(root, 'scripts', 'bake.mjs')], { cwd: root, stdio: 'inherit' }); for (const d of fs.readdirSync(path.join(root, 'src', 'dogs'))) await buildDog(d);
  await esbuild.build({ entryPoints: [path.join(root, 'src/scene/main.js')], bundle: true, minify: true, outfile: path.join(root, 'dist/scene.js'), plugins: [dogs], logLevel: 'error' }); console.log('dist/scene.js is ready');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, a, b, c, d] = process.argv.slice(2), n4 = (v, n = 4) => String(v).padStart(n, '0'), save = (f, u) => fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64'));
  if (cmd === 'build') await build();
  else if (cmd === 'strip') { const dir = path.join(root, 'frames/strip'); fs.mkdirSync(dir, { recursive: true }); const { b: br, p } = await open(`scene.html?render=1&scale=${d || 0.3}&draft=4`); const t = Date.now(); let k = 0; for (let f = +a; f <= +b; f += +c) { if (fs.existsSync(`${dir}/${n4(f, 5)}.jpg`)) continue; fs.writeFileSync(`${dir}/${n4(f, 5)}.jpg`, ''); save(`${dir}/${n4(f, 5)}.jpg`, await p.evaluate((n) => renderFrame(n, 0.93), f)); k++; } console.log(k, 'frames,', ((Date.now() - t) / Math.max(1, k) / 1000).toFixed(2), 's each'); await br.close(); }
  else { const list = cmd === 'beats' ? a.split(',').map((x) => Math.round(beat(+x) * FPS)) : cmd.split(',').map(Number), sc = (cmd === 'beats' ? b : a) || '1', q = (cmd === 'beats' ? c : b) || ''; const { b: br, p } = await open(`scene.html?render=1&scale=${sc}${q ? '&' + q : ''}`); for (const f of list) { const t = Date.now(); save(`${root}/frames/s_${n4(f)}.jpg`, await p.evaluate((n) => renderFrame(n), f)); console.log('frame', f, `beat ${((f / FPS) * 128 / 60).toFixed(1)}`, Date.now() - t, 'ms'); } await br.close(); }
}
