// Finds an FFmpeg that can write H.264: the one named in FFMPEG, the one that came with "npm install", or the one on this computer.
import { createRequire } from 'module'; import { spawnSync } from 'child_process';
const req = createRequire(import.meta.url), works = (f) => { const r = spawnSync(f, ['-hide_banner', '-encoders'], { encoding: 'utf8', windowsHide: true }); return r.status === 0 && /libx264/.test(r.stdout); };
let own; try { own = req('@ffmpeg-installer/ffmpeg').path; } catch { /* not installed */ }
export const ffmpeg = [process.env.FFMPEG, own, 'ffmpeg'].find((f) => f && works(f));
