// The third scene, with all three dogs (nara-scene.html):
//   node scripts/narascene.mjs build                       all three dogs and dist/nara-scene.js
//   node scripts/narascene.mjs beats 4,12,24 [scale] [draft]      these moments as pictures: frames/v_0056.jpg …
//   node scripts/narascene.mjs rough [scale] [draft] [step] [first] [last]     the film as small pictures: frames/rough/00000.jpg …; carries on where it stopped
import esbuild from 'esbuild'; import fs from 'fs'; import path from 'path';
import { open, root } from './browser.mjs'; import { dogs } from './dogs.mjs'; import { build as buildTrio } from './trio.mjs'; import { FPS, beat, CUTS, DURATION, SHOTS, world } from '../src/nara-scene/config.js'; import { DOGS } from '../src/nara-scene/timeline.js';
const [cmd, a, b, c, d, e] = process.argv.slice(2), n5 = (v, n = 5) => String(v).padStart(n, '0'), at = (f) => path.join(root, f), shot = (f) => { let i = 0; while (i < SHOTS.length - 1 && f / FPS >= CUTS[i + 1] - 1e-6) i++; return i; };
const cast = (i) => ['prana', 'koba', 'nara'].filter((n) => DOGS[n].takeAt(world(CUTS[i] + 0.01))), bundle = () => esbuild.build({ entryPoints: [at('src/nara-scene/main.js')], bundle: true, minify: true, outfile: at('dist/nara-scene.js'), plugins: [dogs], logLevel: 'error' });
if (cmd === 'build') { await buildTrio(); await bundle(); console.log('dist/nara-scene.js is ready'); process.exit(0); }
if (cmd === 'beats') await bundle(); const scale = +((cmd === 'beats' ? b : a) || 0.5), draft = +((cmd === 'beats' ? c : b) || 1); let page = null, who = '';
const draw = async (f, file) => { const w = cast(shot(f)).join(); if (w !== who) { await page?.b.close(); page = await open(`nara-scene.html?render=1&dogs=${w}&scale=${scale}&draft=${draft}`, 640, 400); who = w; } const t = Date.now(), u = await page.p.evaluate((n) => renderFrame(n), f); fs.writeFileSync(file, Buffer.from(u.split(',')[1], 'base64')); return Date.now() - t; };
if (cmd === 'beats') for (const f of a.split(',').map((x) => Math.round(beat(+x) * FPS))) console.log('frame', f, SHOTS[shot(f)], 'beat', ((f / FPS) * 128 / 60).toFixed(1), await draw(f, at(`frames/v_${n5(f, 4)}.jpg`)), 'ms');
if (cmd === 'rough') { const dir = at('frames/rough'), step = +(c || 1), from = +(d || 0), to = Math.min(+(e || 1e9), Math.round(DURATION * FPS) - 1); fs.mkdirSync(dir, { recursive: true }); let n = 0, ms = 0; for (let f = Math.ceil(from / step) * step; f <= to; f += step) { const o = `${dir}/${n5(f)}.jpg`; if (fs.existsSync(o)) continue; ms += await draw(f, o); if (++n % 50 === 0) console.log(f, 'of', to, (ms / n / 1000).toFixed(2), 's each'); } console.log(n, 'pictures', (ms / Math.max(1, n) / 1000).toFixed(2), 's each'); }
await page?.b.close();
