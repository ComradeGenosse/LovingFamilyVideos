// Where the inner side of each ear lies in the photographs, for measure/ears.py:  node measure/ears.mjs
import { open } from '../scripts/browser.mjs'; import { HEADS } from '../scripts/sheet.mjs'; import fs from 'fs'; import * as H from '../src/head.js';
const { b, p } = await open('lookdev.html?bald=1', 300, 300), S = JSON.parse(fs.readFileSync(new URL('./solution.json', import.meta.url)));
for (const n of ['grass', 'shark', 'sofa', 'ball', 'office', 'cute']) {
  const o = HEADS[n], size = S.cams[n].size; await p.evaluate(([n, o, s]) => { pose(o.st); photo(n, [0, 0, s[0], s[1]], 300, 1, o.lt, o.look !== false); }, [n, o, size]);
  const r = await p.evaluate(([size]) => { const { THREE } = cfg, cam = cfg.cam, d = window.dog, s = d.surface, g = s.pieces[0], R = g.mesh.geometry.attributes.rest, Nn = g.mesh.geometry.attributes.normal, out = [], v = new THREE.Vector3(), m = new THREE.Vector3(), EU = 0.146;
    for (let i = 0; i < g.n; i++) { const x = R.getX(i) / EU, y = (R.getY(i) - 0.638) / EU, z = (R.getZ(i) - 0.466) / EU; if (y < 0.10 || z > -0.35 || z < -1.5 || Math.abs(x) < 0.2) continue; v.fromArray(s.point(i)); m.set(Nn.getX(i), Nn.getY(i), Nn.getZ(i)).normalize(); const e = cam.position.clone().sub(v), D = e.length(), a = v.clone().project(cam); out.push(x, y, z, (a.x * 0.5 + 0.5) * size[0], (0.5 - a.y * 0.5) * size[1], D / EU, m.dot(e) / D); } return out; }, [size]);
  const q = []; for (let i = 0; i < r.length; i += 7) { const [x, y, z, u, v, D, f] = r.slice(i, i + 7), c = H.earCoords(Math.abs(x), y, z); if (c[1] < -0.12 || c[3] > 0.03 || c[2] < -0.004) continue; q.push(Math.sign(x), c[0], c[1], c[2], c[3], u, v, D, f); } fs.writeFileSync(`frames/e_${n}.f32`, Buffer.from(new Float32Array(q).buffer)); console.log(n, q.length / 9);
}
await b.close();
