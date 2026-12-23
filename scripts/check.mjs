// Is the film still the approved one? Draws five of its frames and compares them with the approved stills in docs/approved:
//   npm run check              all five, two to three minutes
//   npm run check -- 400       only that frame
// Run it after every change that is meant to leave Prana, the house or the light as they are. A frame that differs is saved as frames/check_<number>.jpg.
// Single hairs come out a little differently with another browser version, so the pictures are compared by the average colour of small squares (24 pixels wide).
import { open, root } from './browser.mjs'; import fs from 'fs'; import path from 'path';
const MOST = 5.5, MANY = 1.5; // levels of 255 in any one square; per cent of the squares off by more than 1.5 levels. Measured: another browser gives at most 3.9 and 0.5; a coat only a touch darker gives 7.4 and 4.3
const dir = path.join(root, 'docs', 'approved'), have = fs.readdirSync(dir).map((f) => /^frame_(\d+)\.jpg$/.exec(f)?.[1]).filter(Boolean).sort(), asked = process.argv.slice(2).map(Number), list = asked.length ? have.filter((n) => asked.includes(+n)) : have;
if (!list.length) { console.error(`There are approved stills for the frames ${have.map(Number).join(', ')}.`); process.exit(2); }
const { b, p } = await open('index.html?render=1'); let bad = 0;
for (const n of list) {
  const r = await p.evaluate(async ([f, old]) => {
    const Q = 24, squares = async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'), w = (c.width = i.width), h = (c.height = i.height), k = c.getContext('2d', { willReadFrequently: true }); k.drawImage(i, 0, 0); const d = k.getImageData(0, 0, w, h).data, W = Math.ceil(w / Q), H = Math.ceil(h / Q), s = new Float64Array(W * H * 3), m = new Float64Array(W * H); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, q = ((y / Q) | 0) * W + ((x / Q) | 0); s[q * 3] += d[o]; s[q * 3 + 1] += d[o + 1]; s[q * 3 + 2] += d[o + 2]; m[q]++; } return { W, H, s: s.map((v, j) => v / m[(j / 3) | 0]) }; };
    const now = renderFrame(f), A = await squares(old), B = await squares(now); if (A.W !== B.W || A.H !== B.H) return { now, most: 255, x: 0, y: 0, many: 100 }; let most = 0, at = 0, many = 0;
    for (let q = 0; q < A.W * A.H; q++) { const d = Math.max(...[0, 1, 2].map((c) => Math.abs(A.s[q * 3 + c] - B.s[q * 3 + c]))); if (d > most) { most = d; at = q; } if (d > 1.5) many++; }
    return { now, most, x: (at % A.W) * Q + Q / 2, y: ((at / A.W) | 0) * Q + Q / 2, many: (100 * many) / (A.W * A.H) };
  }, [+n, 'data:image/jpeg;base64,' + fs.readFileSync(path.join(dir, `frame_${n}.jpg`)).toString('base64')]);
  const same = r.most < MOST && r.many < MANY; if (!same) { bad++; fs.writeFileSync(path.join(root, 'frames', `check_${n}.jpg`), Buffer.from(r.now.split(',')[1], 'base64')); }
  console.log(`frame ${n}: ${same ? 'as approved' : `DIFFERENT, see frames/check_${n}.jpg`}   (largest difference ${r.most.toFixed(1)} of 255, at ${r.x},${r.y}; ${r.many.toFixed(1)} % of the picture changed)`);
}
await b.close(); console.log(bad ? `${bad} of ${list.length} frames differ from the approved film.` : 'The film looks as approved.'); process.exit(bad ? 1 : 0);
