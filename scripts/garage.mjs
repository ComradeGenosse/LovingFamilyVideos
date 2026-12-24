// Looks at the garage while it is being built. OWNER: lead.
//   node scripts/garage.mjs --parts room,doors --cam g06 --out /tmp/x.jpg            from the place of photograph g06 (needs measure/garage/cams.json)
//   … --cam "look:0,1.5,2:0,1,-3:60"      from anywhere: place : looked at : vertical angle, in the garage's own metres (src/garage/spec.js)
//   … --cam film:600                      what the film camera sees in frame 600 of the scene
//   … --cam g05,g06,g10                   several at once; %c in --out becomes the camera's name
//   … --beside      photograph on the left, model on the right          … --blend  photograph and model laid over each other
//   … --evening     the film's light instead of the light of the photographs     … --clay  shapes only     … --open 0.4  left door     … --size 900  height in pixels
//   node scripts/garage.mjs --parts all --count    triangles, meshes and build time of every part
// Several people may run this at the same time: at most three run, the others wait their turn.
import esbuild from 'esbuild'; import fs from 'fs'; import path from 'path'; import os from 'os'; import { createRequire } from 'module'; import { root } from './browser.mjs';
const A = process.argv.slice(2), has = (n) => A.includes('--' + n), arg = (n, d) => (has(n) ? A[A.indexOf('--' + n) + 1] : d), ALL = ['room', 'doors', 'left', 'right', 'carleft', 'carright'];
const parts = arg('parts', 'all') === 'all' ? ALL : arg('parts').split(','), cams = arg('cam', '').split(/,(?=g\d\d|look:|film:)/).filter(Boolean), H = +arg('size', 900), out = arg('out', '/tmp/garage_%c.jpg');
async function slot() { for (;;) { for (let i = 0; i < 3; i++) { const f = path.join(os.tmpdir(), `garage_slot_${i}`); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); const free = () => fs.rmSync(f, { force: true }); process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1)); return; } catch { try { process.kill(+fs.readFileSync(f, 'utf8'), 0); } catch { fs.rmSync(f, { force: true }); } } } await new Promise((r) => setTimeout(r, 400)); } }
const entry = `import { preview } from './src/garage/preview.js';\n${parts.map((p) => `import * as ${p} from './src/garage/${p}.js';`).join('\n')}\nwindow.G = preview({ ${parts.join(', ')} });`;
const js = (await esbuild.build({ stdin: { contents: entry, resolveDir: root }, bundle: true, write: false, logLevel: 'error' })).outputFiles[0].text;
await slot(); const pw = createRequire(import.meta.url)('playwright'), b = await pw.chromium.launch({ args: ['--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 400, height: 300 } });
p.on('console', (m) => { const t = m.text(); if (!/GPU stall|GL Driver/.test(t)) console.log('[page]', t.slice(0, 600)); }); p.on('pageerror', (e) => { console.log('[error]', e.stack.slice(0, 900)); process.exitCode = 1; });
await p.setContent('<body></body>'); await p.addScriptTag({ content: js }); if (!(await p.evaluate(() => !!window.G))) { await b.close(); process.exit(1); }
if (has('count')) console.log(await p.evaluate(() => JSON.stringify(G.count(), null, 1)));
const camsFile = path.join(root, 'measure/garage/cams.json'), known = fs.existsSync(camsFile) ? JSON.parse(fs.readFileSync(camsFile, 'utf8')) : {};
for (const c of cams) {
  let v; if (c.startsWith('look:')) { const [, a, t, f] = c.split(':'); v = { pos: a.split(',').map(Number), at: t.split(',').map(Number), fov: +(f || 60), aspect: +arg('aspect', 4 / 3) }; }
  else if (c.startsWith('film:')) { const { camera } = await import('../src/scene/timeline.js'), { FPS } = await import('../src/scene/config.js'), { FILM } = await import('../src/garage/spec.js'), k = camera(+c.slice(5) / FPS); v = { pos: k.pos.map((x) => x / FILM), at: k.at.map((x) => x / FILM), fov: k.fov, aspect: 16 / 9 }; }
  else { v = known[c]; if (!v) { console.log(`no camera for ${c} yet (measure/garage/cams.json has: ${Object.keys(known).join(' ') || 'none'})`); continue; } v = { aspect: 1245 / 1653, ...v }; }
  const u = await p.evaluate((o) => G.shot(o), { ...v, w: Math.round(H * v.aspect), h: H, day: !has('evening'), open: +arg('open', 1), clay: has('clay'), exposure: +arg('exposure', 1) }), f = out.replace('%c', c.replace(/[^\w.]+/g, '_')); fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64'));
  if ((has('beside') || has('blend')) && /^g\d\d$/.test(c)) { const { execFileSync } = await import('child_process'); execFileSync('python3', [path.join(root, 'scripts/garage_pair.py'), path.join(root, 'ref/garage', c + '.png'), f, has('blend') ? 'blend' : 'beside']); }
  console.log(f);
}
await b.close();
