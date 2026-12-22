// node scripts/render.mjs [shot ...]   -> renders each shot to out/shot_N.mp4, joins them, adds the soundtrack
// e.g. `node scripts/render.mjs 4` redoes only the close-up. GPU=1 uses your graphics card (much faster).
import { open, root } from './browser.mjs'; import { spawn, execFileSync } from 'child_process'; import fs from 'fs'; import { once } from 'events';
import { CUTS, SHOTS, FPS, DURATION } from '../src/config.js';
const total = Math.round(DURATION * FPS), start = CUTS.map((t) => (t >= DURATION ? total : Math.ceil(t * FPS - 1e-6)));
const want = process.argv.slice(2).length ? process.argv.slice(2).map(Number) : SHOTS.map((_, i) => i); const { b, p } = await open('index.html?render=1');
for (const i of want) {
  const tmp = `${root}/out/tmp_${i}.mp4`, ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-r', FPS, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-video_track_timescale', '15360', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = once(ff, 'close'), t0 = Date.now(); for (let f = start[i]; f < start[i + 1]; f++) { const u = await p.evaluate((n) => renderFrame(n), f); if (!ff.stdin.write(Buffer.from(u.split(',')[1], 'base64'))) await once(ff.stdin, 'drain'); if (f % 15 === 0) console.log(`${SHOTS[i]} frame ${f}/${total} · ${((Date.now() - t0) / 1000 / (f - start[i] + 1)).toFixed(1)} s/frame`); }
  ff.stdin.end(); const [code] = await done; if (code) throw new Error('ffmpeg failed'); fs.renameSync(tmp, `${root}/out/shot_${i}.mp4`); console.log('finished', SHOTS[i]);
}
await b.close();
fs.writeFileSync(`${root}/out/list.txt`, SHOTS.map((_, i) => `file 'shot_${i}.mp4'`).join('\n'));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-i', `${root}/out/list.txt`, '-i', `${root}/audio/soundtrack.wav`, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-t', DURATION, '-movflags', '+faststart', `${root}/out/Prana_Steps_Out_1080p.mp4`], { stdio: 'inherit' }); console.log('DONE');
