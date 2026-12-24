// How he holds his ears in each photograph: three marks per ear (tip, middle of the front edge, middle of the back edge, pixels) -> pose values.  node measure/koba/ears.mjs  -> measure/koba/ears.json
import { open } from '../../scripts/browser.mjs'; import { HEADS } from '../../scripts/kobaheads.mjs'; import fs from 'fs'; import { build } from 'esbuild';
const PX = {
  profR: { R: [[1065, 368], [1113, 465], [1010, 570]], L: [[1214, 214], [1205, 318], [1232, 318]] }, profL: { L: [[795, 530], [745, 560], [846, 690]], R: [[548, 388], [562, 480], [615, 468]] },
  front34: { R: [[268, 345], [375, 440], [250, 560]], L: [[870, 370], [765, 465], [915, 570]] }, selfie: { L: [[483, 440], [463, 529], [496, 529]], R: [[105, 765], [190, 700], [165, 858]] },
  lookup: { R: [[355, 1112], [395, 1068], [425, 1150]], L: [[290, 925], [350, 951], [350, 921]] }, lying: { R: [[440, 578], [497, 625], [422, 655]], L: [[730, 542], [690, 590], [757, 640]] },
  lick: { R: [[365, 45], [480, 150], [322, 230]], L: [[1178, 112], [1075, 195], [1215, 300]] }, front_above: { R: [[730, 485], [812, 530], [684, 610]], L: [[1265, 445], [1190, 500], [1225, 600]] },
  smile: { L: [[1252, 235], [1080, 262], [1175, 430]], R: [[598, -40], [575, 80], [625, 60]] },
};
const AHEAD = { profR: 'L', selfie: 'L', lookup: 'L' }; // seen from his other side these open forward: tan back, tan front edge in the middle, and past it the white inside
import { dogs } from '../../scripts/dogs.mjs'; await build({ stdin: { contents: "export * from 'dog:koba/head.js';", resolveDir: '.', loader: 'js' }, bundle: true, platform: 'node', format: 'esm', outfile: '/tmp/kh.mjs', plugins: [dogs], logLevel: 'error' }); const H = await import('/tmp/kh.mjs');
const { b, p } = await open('koba.html?bald=1', 300, 300), rest = await p.evaluate(() => { const S = dog.surface, g = S.pieces[0], P = S.rest.subarray(g.first * 3, (g.first + g.n) * 3); return Array.from(P, (v) => +v.toFixed(5)); }), id = { R: [], L: [] }, best = {};
for (let i = 0; i < rest.length; i += 3) { if (rest[i + 1] < 0.63) continue; const [x, y, z] = H.toEU(rest[i], rest[i + 1], rest[i + 2]), ax = Math.abs(x); if (ax < 0.35 || y < 0.1 || z > -0.3) continue; const [s, v, h, rim] = H.earCoords(ax, y, z), k = x > 0 ? 'L' : 'R'; for (const [n, q] of [[0, -v], [1, Math.abs(rim) * 3 + Math.abs(v - 0.52) + (s < 0 ? 0 : 9)], [2, Math.abs(rim) * 3 + Math.abs(v - 0.45) + (s > 0 ? 0 : 9)]]) { const e = best[k + n]; if (!e || q < e) { best[k + n] = q; id[k][n] = i / 3; } } }
const out = {}, CAMS = JSON.parse(fs.readFileSync('measure/koba/solution.json')).cams;
for (const n in PX) {
  const o = HEADS[n]; out[n] = await p.evaluate(([n, o, px, id, c, ahead]) => {
    const [W, Hh] = c.size, st = { ...o.st }; for (const k of ['ear', 'earYaw', 'earOut', 'earTip']) for (const s of ['L', 'R']) delete st[k + s]; pose(st); photo(n, [0, 0, W, Hh], 80, 1, o.lt, !!o.look); const sh = c.shift || [0, 0], cam = cfg.cam, v = new cfg.THREE.Vector3(), res = {};
    const at = (i) => { v.fromArray(dog.surface.point(i)).project(cam); return [(v.x * 0.5 + 0.5) * W + 0, (0.5 - v.y * 0.5) * Hh + 0]; };
    for (const s of ['L', 'R']) {
      const err = (q) => { pose({ ...st, ['ear' + s]: q[0], ['earYaw' + s]: q[1], ['earOut' + s]: q[2] }); let e = 0; px[s].forEach((t, j) => { const a = at(id[s][j]); e += (j ? 0.5 : 1) * ((a[0] - t[0]) ** 2 + (a[1] - t[1]) ** 2); }); return Math.sqrt(e) + 22 * (q[0] ** 2 + 0.5 * (q[1] - (ahead === s ? 0.55 : -0.40)) ** 2 + 2 * q[2] ** 2); }, y0 = ahead === s ? 0.55 : 0;
      let S = [[0, y0, 0], [0.4, y0, 0], [0, y0 - 0.4, 0], [0, y0, 0.3]].map((q) => ({ q, e: err(q) })); for (let it = 0; it < 70; it++) { S.sort((a, b) => a.e - b.e); const m = [0, 1, 2].map((i) => (S[0].q[i] + S[1].q[i] + S[2].q[i]) / 3), w = S[3], mv = (t) => { const q = m.map((x, i) => x + t * (w.q[i] - x)); return { q, e: err(q) }; }; const r = mv(-1); if (r.e < S[0].e) { const x = mv(-2); S[3] = x.e < r.e ? x : r; } else if (r.e < S[2].e) S[3] = r; else { const k = mv(r.e < w.e ? -0.5 : 0.5); if (k.e < Math.min(r.e, w.e)) S[3] = k; else for (let i = 1; i < 4; i++) { const q = S[i].q.map((x, j) => S[0].q[j] + 0.5 * (x - S[0].q[j])); S[i] = { q, e: err(q) }; } } }
      S.sort((a, b) => a.e - b.e); const q = S[0].q; pose({ ...st, ['ear' + s]: q[0], ['earYaw' + s]: q[1], ['earOut' + s]: q[2] }); res['ear' + s] = +q[0].toFixed(3); res['earYaw' + s] = +q[1].toFixed(3); res['earOut' + s] = +q[2].toFixed(3); res['off' + s] = px[s].map((t, j) => at(id[s][j]).map((a, i) => Math.round(a - t[i])));
    } return res;
  }, [n, o, PX[n], id, { size: CAMS[n].size }, AHEAD[n]]); console.log(n, JSON.stringify(out[n]));
}
await b.close(); for (const n in out) { delete out[n].offL; delete out[n].offR; } fs.writeFileSync('measure/koba/ears.json', JSON.stringify(out, null, 1));
