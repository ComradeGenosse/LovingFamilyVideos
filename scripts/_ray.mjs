// where on her head do given photo pixels fall? prints eye units in the head's own space
import { open } from './browser.mjs'; import { PH } from './look.mjs';
const { b, p } = await open('lookdev.html?fur=0.02', 600, 600);
const st = JSON.parse(process.argv[2]), pts = JSON.parse(process.argv[3]), name = process.argv[4] || 'smile';
await p.evaluate((s) => pose(s), st); await p.evaluate(([n, c]) => { photo(n, c, 400, 1, [2.6, 5, 5], true); }, [name, PH[name]]);
console.log(JSON.stringify(await p.evaluate(([pts, box]) => {
  const { THREE } = cfg, cam = cfg.cam, mesh = dog.surface.meshes[0], P = mesh.geometry.attributes.position.array, I = mesh.geometry.index.array, o = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld), out = [];
  for (const [x, y] of pts) { const nd = new THREE.Vector3(((x - box[0]) / (box[2] - box[0])) * 2 - 1, 1 - ((y - box[1]) / (box[3] - box[1])) * 2, 0.5).unproject(cam), d = nd.sub(o).normalize(), a = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), h = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Vector3(); let best = 1e9;
    for (let t = 0; t < I.length; t += 3) { const i = I[t] * 3, j = I[t + 1] * 3, k = I[t + 2] * 3; a.set(P[i], P[i + 1], P[i + 2]); e1.set(P[j] - a.x, P[j + 1] - a.y, P[j + 2] - a.z); e2.set(P[k] - a.x, P[k + 1] - a.y, P[k + 2] - a.z); h.crossVectors(d, e2); const det = e1.dot(h); if (Math.abs(det) < 1e-14) continue; s.subVectors(o, a); const u = s.dot(h) / det; if (u < 0 || u > 1) continue; q.crossVectors(s, e1); const v = d.dot(q) / det; if (v < 0 || u + v > 1) continue; const z = e2.dot(q) / det; if (z > 0.01 && z < best) best = z; }
    const w = o.clone().addScaledVector(d, best), hb = dog.bones.head; dog.root.updateMatrixWorld(true); const sk = dog.skeleton || null; out.push({ px: [x, y], eu: [(w.x - 0) / 0.146, (w.y - 0.600) / 0.146, (w.z - 0.408) / 0.146].map((v) => +v.toFixed(3)), dist: +best.toFixed(3) }); }
  return out; }, [pts, PH[name]])));
await b.close();
