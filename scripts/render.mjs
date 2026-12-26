// node scripts/render.mjs                       the whole film -> out/Prana_Steps_Out_1080p.mp4
// node scripts/render.mjs --frames 345-449 --name closeup     only these frames, with their sound -> out/closeup.mp4
// node scripts/render.mjs --film scene          the second scene, with both dogs -> out/Koba_Comes_Out_1080p.mp4
// node scripts/render.mjs --film nara [--quick]     the third scene, with all three dogs -> out/Nara_Comes_Out_Cello_1080p.mp4, …_Horn_…, …_Trumpet_…; quick: half the size and half the hairs
// Options: --jobs 4       how many renders work side by side; left out, as many as this computer has room for
//          --minutes 9    stops after about nine minutes
//          --gpu          uses the graphics card for everything except the fur; the picture can then differ a little
// Run the same command again and it carries on where it stopped: finished pieces are kept in out/pieces-<version>,
// and any change to the film starts a new version.
import { open, root } from './browser.mjs'; import { ffmpeg } from './ffmpeg.mjs';
import { spawn, fork, execFileSync } from 'child_process'; import { once } from 'events'; import { fileURLToPath } from 'url';
import crypto from 'crypto'; import fs from 'fs'; import os from 'os'; import path from 'path';

const has = (n) => process.argv.includes('--' + n), arg = (n, d) => (has(n) ? process.argv[process.argv.indexOf('--' + n) + 1] : d);
const scene = arg('film', 'prana') === 'scene', nara = arg('film', 'prana') === 'nara', quick = nara && has('quick'), { CUTS, FPS, DURATION } = await import(nara ? '../src/nara-scene/config.js' : scene ? '../src/scene/config.js' : '../src/config.js'); // which film: its page, its parts, its sound
const page = nara ? 'nara-scene.html' : scene ? 'scene.html' : 'index.html', parts = nara ? ['dist/nara-scene.js', 'dist/sculpt.js', 'dist/koba/sculpt.js', 'dist/nara/sculpt.js', page] : scene ? ['dist/scene.js', 'dist/sculpt.js', 'dist/koba/sculpt.js', page] : ['dist/film.js', 'dist/sculpt.js', page], sound = scene ? 'scene.wav' : 'soundtrack.wav';
const helper = has('helper'), total = Math.round(DURATION * FPS), PIECE = 15;
const [from, to] = arg('frames', `0-${total - 1}`).split('-').map(Number), name = arg('name', nara ? 'Nara_Comes_Out' : scene ? 'Koba_Comes_Out_1080p' : 'Prana_Steps_Out_1080p'), until = +arg('until', Date.now() + 60000 * +arg('minutes', 1e6));
if (has('gpu')) process.env.GPU = '1';
if (!ffmpeg) { console.error('No FFmpeg that can write H.264 was found. Run "npm install" in this folder, then start again.'); process.exit(1); }

// the film in pieces of at most half a second; a piece never runs across a cut
const hash = crypto.createHash('md5'); for (const f of parts) hash.update(fs.readFileSync(path.join(root, f)));
const dir = path.join(root, 'out', `pieces-${hash.digest('hex').slice(0, 8)}${process.env.GPU === '1' ? '-gpu' : ''}${quick ? '-quick' : ''}`); fs.mkdirSync(dir, { recursive: true });
const cuts = new Set(CUTS.map((t) => Math.ceil(t * FPS - 1e-6))), pieces = [];
for (let a = 0; a < total; ) { let b = a + 1; while (b < total && !cuts.has(b) && b - a < PIECE) b++; if (b > from && a <= to) pieces.push([Math.max(a, from), Math.min(b - 1, to)]); a = b; }
const size = ([a, b]) => b - a + 1, base = ([a, b]) => `${String(a).padStart(4, '0')}-${String(b).padStart(4, '0')}`, file = (q) => path.join(dir, base(q) + '.mp4'), busy = (q) => path.join(dir, base(q) + '.busy');
const todo = () => pieces.filter((q) => !fs.existsSync(file(q))), frames = (list) => list.reduce((s, q) => s + size(q), 0);
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function rename(a, b) { for (let i = 0; ; i++) try { return fs.renameSync(a, b); } catch (e) { if (i > 40) throw e; await wait(250); } } // a virus scanner may still be reading the new file

// one render: takes the next piece that nobody is working on, until none are left
async function work(tell) {
  let browser = null, p = null, now = null, each = 10000; const cast = nara ? (await import('../src/nara-scene/timeline.js')).castAt : () => '';
  const page_ = async (who) => { if (who === now) return; await browser?.close(); ({ b: browser, p } = await open(page + '?render=1' + (who && `&dogs=${who}`) + (quick ? '&scale=0.5&draft=2' : ''))); now = who; }; if (!nara) await page_(''); // Nara's scene: only the dogs of that shot are loaded
  for (const q of todo()) {
    if (fs.existsSync(file(q))) continue; try { fs.writeFileSync(busy(q), String(process.pid), { flag: 'wx' }); } catch { continue; }
    if (Date.now() + each * size(q) > until) { fs.rmSync(busy(q), { force: true }); break; }
    await page_(cast(q[0] / FPS)); const tmp = file(q).replace('.mp4', '.part.mp4'), t0 = Date.now();
    const ff = spawn(ffmpeg, ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-r', FPS, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-video_track_timescale', '15360', tmp], { stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true }), closed = once(ff, 'close');
    for (let f = q[0]; f <= q[1]; f++) { const u = await p.evaluate((i) => renderFrame(i), f); if (!ff.stdin.write(Buffer.from(u.split(',')[1], 'base64'))) await once(ff.stdin, 'drain'); tell(1); }
    ff.stdin.end(); const [code] = await closed; if (code) throw new Error('FFmpeg stopped with an error');
    await rename(tmp, file(q)); fs.rmSync(busy(q), { force: true }); each = (Date.now() - t0) / size(q);
  }
  await browser?.close();
}

if (helper) { process.on('disconnect', () => process.exit(1)); await work((n) => process.send?.(n)); process.exit(0); }

// what a stopped run left behind
for (const f of fs.readdirSync(dir)) if (f.endsWith('.busy')) { const own = path.join(dir, f); if (!alive(+fs.readFileSync(own, 'utf8'))) { fs.rmSync(own, { force: true }); fs.rmSync(own.replace('.busy', '.part.mp4'), { force: true }); } }

const threads = os.cpus().length, room = Math.floor(os.freemem() / (nara ? 5e9 : 3e9)); // a render needs 3 GB (5 GB with three dogs) and keeps about one processor core busy
let jobs = Math.max(1, Math.min(+arg('jobs', 0) || Math.min(24, Math.max(2, Math.round(threads * 0.75)), Math.max(1, room)) /* everything the computer has: a render for every core, as far as memory goes */, todo().length));
const all = frames(pieces), t0 = Date.now(), before = all - frames(todo()); let made = 0, shown = 0;
const clock = (s) => (s > 90 ? `${Math.round(s / 60)} min` : `${Math.max(5, Math.ceil(s / 5) * 5)} s`), live = process.stdout.isTTY;
const show = (end) => { const n = Math.min(all, before + made); if (!end && Date.now() - shown < (live ? 500 : 15000)) return; shown = Date.now(); const s = (Date.now() - t0) / 1000, left = made >= 3 * jobs ? `, about ${clock((s / made) * (all - n))} left` : ''; const t = `${String(Math.floor((100 * n) / all)).padStart(3)} %   frame ${n} of ${all}${end ? '' : left}`; if (live) { process.stdout.write('\r' + t.padEnd(70) + (end ? '\n' : '')); process.title = `${nara ? 'Nara' : scene ? 'Koba' : 'Prana'} ${Math.floor((100 * n) / all)} %`; } else console.log(t); };
if (before && todo().length) console.log(`${before} of ${all} frames are already done; carrying on.`);
while (todo().length) {
  const start = made; console.log(jobs > 1 ? `${jobs} renders working side by side. The first frames take a moment.` : 'Rendering. The first frames take a moment.');
  const list = Array.from({ length: jobs }, () => { const c = fork(fileURLToPath(import.meta.url), [...process.argv.slice(2), '--helper', '--until', String(until)], { stdio: ['ignore', 'pipe', 'pipe', 'ipc'], windowsHide: true }), log = []; let n = 0; for (const s of [c.stdout, c.stderr]) s.on('data', (d) => { log.push(String(d)); if (log.length > 40) log.shift(); }); c.on('message', (k) => { n += k; made += k; show(); }); return once(c, 'close').then(([code]) => ({ code, log: log.join('') })); });
  const res = await Promise.all(list), bad = res.filter((r) => r.code); made = all - before - frames(todo()); show(true);
  for (const q of todo()) fs.rmSync(busy(q), { force: true });
  if (!todo().length) break;
  if (Date.now() > until - 60000 && !bad.length) { console.log(`Stopped with ${frames(todo())} frames to go. Run the same command again to carry on.`); process.exit(3); }
  if (bad.length && (made > start || jobs > 1)) { jobs = made > start ? Math.max(1, Math.floor(jobs / 2)) : 1; console.log(`A render stopped early, perhaps for lack of memory. Carrying on with ${jobs}.`); continue; }
  console.error('\nThe render could not finish. What it said last:\n' + (bad[0]?.log || '(nothing)').slice(-1500)); process.exit(1);
}

// put the pieces and the sound together
const list = path.join(dir, 'list.txt'); fs.writeFileSync(list, pieces.map((q) => `file '${base(q)}.mp4'`).join('\n'));
const films = nara ? [['cello', 'Cello'], ['horn', 'Horn'], ['mute', 'Trumpet']].map(([v, n]) => [`nara/scene_${v}.mp3`, `${name}_${n}_${quick ? 'quick' : '1080p'}`]) : [[sound, name]]; // Nara: the same pictures with each of the three instruments
for (const [sound, name] of films) {
  const out = path.join(root, 'out', name + '.mp4'), part = path.join(root, 'out', name + '.part.mp4');
  execFileSync(ffmpeg, ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'list.txt', '-ss', String(from / FPS), '-i', path.join(root, 'audio', sound), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-t', String((to - from + 1) / FPS), '-movflags', '+faststart', part], { cwd: dir, stdio: 'inherit', windowsHide: true }); // from inside that folder: on Windows FFmpeg does not find the pieces next to a list given with its whole path
  await rename(part, out); console.log(`Done${made ? ` in ${clock((Date.now() - t0) / 1000)}` : ''}: ${out}`);
}
