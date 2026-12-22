// node scripts/render.mjs                       the whole film -> out/Prana_Steps_Out_1080p.mp4
// node scripts/render.mjs --frames 345-449 --name closeup     only these frames, with their sound -> out/closeup.mp4
// Options: --minutes 9  stops after about nine minutes. Run the same command again and it carries on where it stopped:
// finished pieces are kept in out/pieces-<version>, and any change to the film starts a new version.
// GPU=1 uses your graphics card for everything except the fur.
import { open, root } from './browser.mjs'; import { spawn, execFileSync } from 'child_process'; import fs from 'fs'; import crypto from 'crypto'; import { once } from 'events';
import { CUTS, FPS, DURATION } from '../src/config.js';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, total = Math.round(DURATION * FPS), PIECE = 30;
const [from, to] = arg('frames', `0-${total - 1}`).split('-').map(Number), name = arg('name', 'Prana_Steps_Out_1080p'), until = Date.now() + 60000 * +arg('minutes', 1e6);
const hash = crypto.createHash('md5'); for (const f of ['dist/film.js', 'dist/sculpt.js', 'index.html']) hash.update(fs.readFileSync(`${root}/${f}`)); const dir = `${root}/out/pieces-${hash.digest('hex').slice(0, 8)}`; fs.mkdirSync(dir, { recursive: true });
const cuts = new Set(CUTS.map((t) => Math.ceil(t * FPS - 1e-6))), pieces = []; for (let a = 0; a < total; ) { let b = a + 1; while (b < total && !cuts.has(b) && b - a < PIECE) b++; if (b > from && a <= to) pieces.push([Math.max(a, from), Math.min(b - 1, to)]); a = b; } // a piece never runs across a cut
const file = ([a, b]) => `${dir}/${String(a).padStart(4, '0')}-${String(b).padStart(4, '0')}.mp4`, todo = pieces.filter((q) => !fs.existsSync(file(q)));
if (todo.length) {
  const { b: br, p } = await open('index.html?render=1'); let n = 0; const t0 = Date.now(), left = todo.reduce((s, [a, b]) => s + b - a + 1, 0);
  for (const q of todo) {
    const each = n ? (Date.now() - t0) / n : 10000; if (Date.now() + each * (q[1] - q[0] + 1) > until) { console.log(`stopped with ${left - n} frames to go; run the same command again to carry on`); await br.close(); process.exit(3); }
    const tmp = file(q).replace('.mp4', '.part.mp4'), ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-r', FPS, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-video_track_timescale', '15360', tmp], { stdio: ['pipe', 'inherit', 'inherit'] }), done = once(ff, 'close');
    for (let f = q[0]; f <= q[1]; f++, n++) { const u = await p.evaluate((i) => renderFrame(i), f); if (!ff.stdin.write(Buffer.from(u.split(',')[1], 'base64'))) await once(ff.stdin, 'drain'); }
    ff.stdin.end(); const [code] = await done; if (code) throw new Error('ffmpeg failed'); fs.renameSync(tmp, file(q)); console.log(`frames ${q[0]}-${q[1]} done, ${((Date.now() - t0) / 1000 / n).toFixed(1)} s each, ${left - n} to go`);
  }
  await br.close();
}
fs.writeFileSync(`${dir}/list.txt`, pieces.map((q) => `file '${file(q)}'`).join('\n')); const len = (to - from + 1) / FPS, out = `${root}/out/${name}.mp4`;
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${dir}/list.txt`, '-ss', String(from / FPS), '-i', `${root}/audio/soundtrack.wav`, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-t', String(len), '-movflags', '+faststart', out.replace('.mp4', '.part.mp4')], { stdio: 'inherit' }); fs.renameSync(out.replace('.mp4', '.part.mp4'), out); console.log('DONE', out);
