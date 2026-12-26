// Still pictures with any of the three dogs, in the evening set or in the grey studio (src/trio/main.js, trio.html):
//   node scripts/trio.mjs build                 all three dogs and dist/trio.js (after any change in src/)
//   node scripts/trio.mjs                       every picture in scripts/triostills.mjs  ->  frames/t_<name>.jpg
//   node scripts/trio.mjs '^(looks|row)$'       only these       … small    quick and thin, for the framing        … --size 0.6    any share of the size        … --file more.mjs    another list
//   node scripts/trio.mjs same                  draws a moment of "Koba Comes Out" on this stage and in the finished scene and compares them to the last bit
// Several pictures per page: loading the dogs takes most of the time. Only the dogs that are needed are loaded. Three dogs at film size need about 5 GB.
import esbuild from 'esbuild'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath, pathToFileURL } from 'url';
import { open, root } from './browser.mjs'; import { dogs, build as buildDog } from './dogs.mjs';
export const ORDER = ['prana', 'koba', 'nara'], save = (f, u) => fs.writeFileSync(path.join(root, 'frames', f), Buffer.from(u.split(',')[1], 'base64'));
export async function bundle() { await esbuild.build({ entryPoints: [path.join(root, 'src/trio/main.js')], bundle: true, minify: true, outfile: path.join(root, 'dist/trio.js'), plugins: [dogs], logLevel: 'error' }); }
export async function build() { execFileSync(process.execPath, [path.join(root, 'scripts', 'bake.mjs')], { cwd: root, stdio: 'inherit' }); for (const d of ['koba', 'nara']) await buildDog(d); await bundle(); console.log('dist/trio.js is ready'); }
// how much memory the browser takes right now, and the most each of its processes ever took (Linux only)
export function memory() {
  try { const P = {}; for (const d of fs.readdirSync('/proc')) if (/^\d+$/.test(d)) try { const s = fs.readFileSync(`/proc/${d}/status`, 'utf8'); P[d] = { up: /PPid:\s+(\d+)/.exec(s)[1], most: +(/VmHWM:\s+(\d+)/.exec(s)?.[1] || 0) }; } catch { /* gone */ }
    const mine = (d) => { for (let k = 0; d && k < 20; k++) { if (d === String(process.pid)) return true; d = P[d]?.up; } return false; }; let now = 0, most = 0; for (const d in P) if (d !== String(process.pid) && mine(d)) { most += P[d].most; try { now += +/^Pss:\s+(\d+)/m.exec(fs.readFileSync(`/proc/${d}/smaps_rollup`, 'utf8'))[1]; } catch { /* gone */ } }
    return `${(now / 1048576).toFixed(1)} GB now, ${(most / 1048576).toFixed(1)} GB at most`; } catch { return ''; }
}
const clear = async (p) => { const c = await p.context().newCDPSession(p); await c.send('HeapProfiler.collectGarbage'); await c.detach(); }; // the packed sculpts are big; let go of them before the large picture sheets are made
// draws a list { name: spec } and returns what the page knows about each picture
export async function drawAll(list, { how = {}, query = '', prefix = 't_' } = {}) {
  const names = Object.keys(list), who = ORDER.filter((d) => names.some((n) => d in list[n].dogs)); if (!names.length) return {}; const t0 = Date.now(), { b, p } = await open(`trio.html?dogs=${who.join()}${query ? '&' + query : ''}`, 640, 400), all = {}; await clear(p); console.log(`${who.join(', ')} on the stage after ${((Date.now() - t0) / 1000).toFixed(0)} s; ${memory()}`);
  const set = (n) => `${list[n].set || 'evening'} ${list[n].w || 1920} ${list[n].h || 1080}`; for (const n of [...names].sort((x, y) => (set(x) < set(y) ? -1 : set(x) > set(y) ? 1 : names.indexOf(x) - names.indexOf(y)))) { // one size after the other: changing it is expensive
    const { caption, ...spec } = list[n], u = await p.evaluate(([s, h]) => still(s, h), [spec, how]), i = (all[n] = await p.evaluate(() => lastStill)); save(`${prefix}${n}.jpg`, u); if (list[n].lines) fs.writeFileSync(path.join(root, 'frames', `${prefix}${n}.json`), JSON.stringify(i));
    const near = Object.entries(i.gaps).filter(([, g]) => g.cm !== null).map(([k, g]) => (g.inside > 3 ? `${k.toUpperCase()} INTERSECT at ${g.at}` : `${k} ${g.cm} cm apart`)); console.log(`frames/${prefix}${n}.jpg   ${(i.ms / 1000).toFixed(1)} s, ${(i.hairs / 1e6).toFixed(2)} million hairs, ${memory()}${near.length ? '; ' + near.join(', ') : ''}`); }
  await b.close(); return all;
}
// the proof that this stage shows the same set, light, lens and dogs as the finished scene
async function same(frame = 997) {
  const TL = await import('../src/scene/timeline.js'), { FPS, CUTS, SHOTS, HEIGHT, SCALE } = await import('../src/scene/config.js'), t = frame / FPS, i = TL.shotAt(t), names = Object.keys(TL.DOGS).filter((n) => TL.DOGS[n].takeAt(t));
  const stride = (n) => { let m = 1; for (let k = 0; k <= 60; k++) { const u = Math.min(CUTS[i + 1] - 1e-4, CUTS[i] + (k / 60) * (CUTS[i + 1] - CUTS[i])), q = TL.DOGS[n].takeAt(u); if (!q) continue; const c = TL.camera(u, i), [x, z, a] = q.path(u), far = Math.hypot(c.pos[0] - x - 0.2 * SCALE * Math.sin(a), c.pos[1] - 0.45 * SCALE, c.pos[2] - z - 0.2 * SCALE * Math.cos(a)); m = Math.max(m, (HEIGHT / 2) / Math.tan((c.fov * Math.PI) / 360) / far); } return Math.min(14, Math.max(1, Math.round(2850 / m))); }; // the scene keeps one thickness of coat for a whole shot
  const S = await open('scene.html?render=1&still=1'); const [a, domes] = await S.p.evaluate(([f, t, i, names]) => { for (const c of film.cast) c.swing = new Proxy([], { get: () => () => null }); /* no swinging fur: a still has none */ const u = renderFrame(f); return [u, names.map((n) => film.around(n, i, t))]; }, [frame, t, i, names]); await S.b.close();
  const spec = { w: 1920, h: 1080, time: t, seed: (frame * 17.13) % 97, look: SHOTS[i], door: [1, 1], foreground: SHOTS[i] === 'call', camera: TL.camera(t, i), dogs: Object.fromEntries(names.map((n, k) => [n, { ...TL.DOGS[n].pose(t), dome: domes[k], stride: stride(n) }])) };
  const T = await open(`trio.html?dogs=${names.join()}`, 640, 400), b = await T.p.evaluate((s) => { const c = document.createElement('canvas'); void c; still(s); return trio.renderer.domElement.toDataURL('image/jpeg', 0.96); }, spec); await T.b.close(); save('same_scene.jpg', a); save('same_trio.jpg', b);
  console.log(a === b ? `Frame ${frame} is the same to the last bit on both stages.` : `Frame ${frame} differs: compare frames/same_scene.jpg and frames/same_trio.jpg`); return a === b;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const A = process.argv.slice(2), flag = (n) => A.includes('--' + n), arg = (n, d) => (flag(n) ? A[A.indexOf('--' + n) + 1] : d);
  if (A[0] === 'build') await build(); else { await bundle(); // the picture list changes more often than the dogs
    if (A[0] === 'same') process.exit((await same(+(A[1] || 997))) ? 0 : 1);
    const { STILLS } = await import(flag('file') ? pathToFileURL(path.resolve(arg('file'))).href : './triostills.mjs'), small = A.includes('small'), only = A[0] && A[0] !== 'small' && !A[0].startsWith('--') ? new RegExp(A[0]) : /./, list = Object.fromEntries(Object.entries(STILLS).filter(([n]) => only.test(n)));
    await drawAll(list, { how: { scale: +arg('size', small ? 0.4 : 1), draft: +arg('draft', small ? 4 : 1) }, query: arg('query', small ? 'fur=0.5' : '') }); }
}
