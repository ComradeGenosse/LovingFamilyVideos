// Where every point of her head (at half the length of its hair) lies in each photograph, for measure/residual.py:
//   node scripts/sheet.mjs   (draws the model through the same lenses)   then   node measure/residual.mjs
import { open } from '../scripts/browser.mjs'; import { HEADS } from '../scripts/sheet.mjs'; import fs from 'fs';
const { b, p } = await open('lookdev.html?bald=1', 300, 300), S = JSON.parse(fs.readFileSync(new URL('./solution.json', import.meta.url))), meta = {}; fs.mkdirSync('frames', { recursive: true });
for (const n of (process.argv[2] || 'grass,shark,office,ball,sofa,side,smile,cute').split(',')) {
  const o = HEADS[n], size = S.cams[n].size; await p.evaluate(([n, o, s]) => { pose(o.st); photo(n, [0, 0, s[0], s[1]], 300, 1, o.lt, o.look !== false); }, [n, o, size]);
  const r = await p.evaluate(([size]) => { // x y z (rest, head units), angle, normal, picture position, depth, facing, share of white, ear, white fur length
    const { THREE } = cfg, cam = cfg.cam, d = window.dog, s = d.surface, g = s.pieces[0], F = s.coatF, R = g.mesh.geometry.attributes.rest, Nn = g.mesh.geometry.attributes.normal, hb = d.bones.head, q = new THREE.Quaternion(), out = []; hb.getWorldQuaternion(q);
    const v = new THREE.Vector3(), m = new THREE.Vector3(), c = new THREE.Vector3(), EU = 0.146, HO = [0, 0.638, 0.466], inv = q.clone().invert();
    for (let i = 0; i < g.n; i++) { const x = R.getX(i) / EU, y = (R.getY(i) - HO[1]) / EU, z = (R.getZ(i) - HO[2]) / EU; if (z < -1.35 || y < -1.2 || Math.abs(x) > 1.5) continue; const o = i * 25, len = F[o + 7]; v.fromArray(s.point(i)); m.set(Nn.getX(i), Nn.getY(i), Nn.getZ(i)).normalize(); c.set(F[o + 10], F[o + 11], F[o + 12]).applyQuaternion(q); c.addScaledVector(m, -c.dot(m)); if (c.lengthSq() > 1e-9) c.normalize();
      const w = v.clone().addScaledVector(c, len * 0.50).addScaledVector(m, len * 0.22), a = w.clone().project(cam), e = cam.position.clone().sub(w), D = e.length(), f = m.dot(e) / D; m.applyQuaternion(inv); out.push(x, y, z, m.x, m.y, m.z, (a.x * 0.5 + 0.5) * size[0], (0.5 - a.y * 0.5) * size[1], D / EU, f, F[o + 6], len); }
    let t = ''; const u8 = new Uint8Array(new Float32Array(out).buffer); for (let i = 0; i < u8.length; i += 32768) t += String.fromCharCode(...u8.subarray(i, i + 32768)); return btoa(t); }, [size]);
  fs.writeFileSync(`frames/v_${n}.f32`, Buffer.from(r, 'base64')); meta[n] = { box: o.box, size }; console.log(n, Buffer.from(r, 'base64').length / 48 | 0, 'points');
}
fs.writeFileSync('frames/v_meta.json', JSON.stringify(meta)); await b.close();
