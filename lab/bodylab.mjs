// A dog's bare shape in any pose, within seconds and without a browser: for working on body.js, skinning.js, frame.js and pose.js.
//   node lab/bodylab.mjs out.jpg jobs.json            jobs: [{ "label": "...", "st": { acting state }, "yaw": 1.5, "pitch": 0.1, "at": [0, 0.35, -0.1], "span": 1.2, "w": 600, "h": 450 }, …]
//   DOG=nara (default), koba or prana; Q=0.7 coarser body (default), 1 = as fine as the film; COLS=3 pictures in a row; FRESH=0 takes shape and skin weights from dist/ instead of from the source
//   "cam": { rotvec, t, f, size, box } looks through the lens of a photograph (body coordinates), "under": true looks up through the floor, "paint": "bones" colours the skin by the bone it follows, "len": 1 adds the hair as a shell
// Red = below the floor. It prints for every pose how low each paw, the belly and the rump are.
import esbuild from 'esbuild'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath, pathToFileURL } from 'url';
import { dogs } from '../scripts/dogs.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), TMP = path.join(os.tmpdir(), 'bodylab_' + path.basename(root)); fs.mkdirSync(TMP, { recursive: true });
const ctx = new Proxy({}, { get: (_, k) => (k === 'createImageData' || k === 'getImageData' ? (...a) => { const [w, h] = a.length > 2 ? a.slice(2) : a; return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; } : k === 'measureText' ? () => ({ width: 100 }) : /^create/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => ctx }) };

export async function load({ dog = process.env.DOG || 'nara', q = +(process.env.Q || 0.7), fresh = process.env.FRESH !== '0' } = {}) {
  const own = dog !== 'prana', f = (n) => (own ? `dog:${dog}/${n}` : `./src/${n}`), file = path.join(TMP, `${dog}_${process.pid}_${Date.now()}.mjs`);
  await esbuild.build({ stdin: { contents: `export * as THREE from 'three'; export { buildDog } from '${f('dog.js')}'; export { poseDog, poseBones, NEUTRAL } from '${f('pose.js')}'; export * as BODY from '${f('body.js')}'; export { JOINTS, NAMES, nearCollar, underBand } from '${f('frame.js')}'; export * as COAT from '${f('coat.js')}'; export * as HEAD from '${f('head.js')}'; export * as DRESS from '${f('dress.js')}';`, resolveDir: root, loader: 'js' }, bundle: true, platform: 'node', format: 'esm', outfile: file, plugins: [dogs], logLevel: 'error' });
  const m = await import(pathToFileURL(file)); fs.unlinkSync(file); const { BODY, COAT, HEAD, DRESS, NAMES, THREE } = m, t0 = Date.now();
  const src = fs.readFileSync(path.join(root, 'dist', own ? dog : '', 'sculpt.js'), 'utf8'); (0, eval)(src); const S = own ? globalThis.SCULPTS[dog] : globalThis.SCULPT;
  if (fresh) for (const part of BODY.PARTS) { /* the seam between body and head runs through the neck: a changed neck needs the skull part again, too (SKULL=1) */
    const body = part.name === "body" || (part.name === "skull" && process.env.SKULL === "1"); if (!body && !/skull|muzzle|lips/.test(part.name)) continue; let d;
    if (body) { const g = BODY.sculptPart(part, q), n = g.position.length / 3, N = DRESS.FN; d = { ...g, F: new Float32Array(n * N), color: new Float32Array(n * 3).fill(0.6), wet: new Float32Array(n), thin: new Float32Array(n), si: new Uint8Array(n * 4), sw: new Float32Array(n * 4), jaw: new Float32Array(n), lid: new Float32Array(n), own: new Uint8Array(g.index.length / 3).fill(1) }; for (let i = 0; i < n; i++) { const p = d.position.subarray(i * 3, i * 3 + 3), h = HEAD.toEU(...p), ax = Math.abs(h[0]); d.jaw[i] = HEAD.jawWeight(ax, h[1], h[2]); } } else d = DRESS.unpack(S[part.name]);
    const n = d.position.length / 3, P = d.position; for (let i = 0; i < n; i++) { if (!body && P[i * 3 + 1] > HEAD.HO[1] - 0.02 && P[i * 3 + 2] > HEAD.HO[2] - 0.10) continue; d.si.fill(0, i * 4, i * 4 + 4); d.sw.fill(0, i * 4, i * 4 + 4); COAT.weights(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], NAMES).forEach(([b, w], e) => { d.si[i * 4 + e] = b; d.sw[i * 4 + e] = w; }); }
    S[part.name] = DRESS.pack(d);
  }
  const o = m.buildDog({ bald: true }); console.error(`${dog}: built in ${((Date.now() - t0) / 1000).toFixed(1)} s, ${o.surface.nv} points`); return { ...m, dog: o, NAMES, THREE };
}
const nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function camera(j) { // -> { W, H, C (eye), R (right, up, back), f, cx, cy }
  if (j.cam) { const { rotvec: v, t, f, size, box = [0, 0, ...size] } = j.cam, a = Math.hypot(...v), k = v.map((x) => x / (a || 1)), c = Math.cos(a), s = Math.sin(a), M = [0, 1, 2].map((r) => [0, 1, 2].map((q) => (r === q ? c : 0) + (1 - c) * k[r] * k[q] + s * [[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]][r][q])), C = [0, 1, 2].map((i) => -(M[0][i] * t[0] + M[1][i] * t[1] + M[2][i] * t[2])), g = (j.w || 600) / (box[2] - box[0]); return { W: Math.round((box[2] - box[0]) * g), H: Math.round((box[3] - box[1]) * g), C, R: M, f: f * g, cx: (size[0] / 2 - box[0]) * g, cy: (size[1] / 2 - box[1]) * g }; }
  const { yaw = 0, pitch = 0, at = [0, 0.36, -0.10], span = 1.2, dist = 5, w: W = 600, h: H = 450 } = j, b = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)], r = nrm(cross(Math.abs(pitch) > 1.5 ? [-Math.sin(yaw), 0, -Math.cos(yaw)] : [0, 1, 0], b)), u = cross(b, r); return { W, H, C: at.map((v, i) => v + b[i] * dist), R: [r, u, b], f: (H * dist) / span, cx: W / 2, cy: H / 2 };
}
const HUES = {}; const hue = (n) => (HUES[n] ??= (() => { const h = (Object.keys(HUES).length * 0.381966) % 1, f = (k) => { const a = (k + h * 12) % 12; return 0.55 - 0.42 * Math.max(-1, Math.min(a - 3, 9 - a, 1)); }; return [f(0), f(8), f(4)]; })());
export function draw(L, j) {
  const { dog, NAMES } = L, c = camera(j), { W, H } = c, Z = new Float32Array(W * H).fill(1e9), img = new Float32Array(W * H * 3), S = dog.surface, mask = new Uint8Array(W * H), floorY = 0, look = nrm(c.R[2]), key = nrm([0, 1, 2].map((i) => 0.75 * c.R[0][i] * -0.8 + 0.75 * c.R[1][i] + 0.6 * c.R[2][i])), draws = S.pieces.filter((g) => !(g.mesh && g.mesh.visible === false));
  const X = new Float32Array(S.nv * 3); let P = S.meshes.map((m) => m.geometry.attributes);
  draws.forEach((g) => {
    const A = P[S.pieces.indexOf(g)], p = A.position.array, n = A.normal.array, I = g.index, base = g.name === 'skin' ? null : /eye|ball|cornea|iris/.test(g.name) ? [0.05, 0.04, 0.04] : /claw|nose/.test(g.name) ? [0.12, 0.10, 0.10] : /teeth/.test(g.name) ? [0.9, 0.88, 0.8] : [0.55, 0.30, 0.30];
    for (let i = 0; i < g.n; i++) { const x = p[i * 3] - c.C[0], y = p[i * 3 + 1] - c.C[1], z = p[i * 3 + 2] - c.C[2], w = -(x * c.R[2][0] + y * c.R[2][1] + z * c.R[2][2]); X[i * 3] = c.cx + (c.f * (x * c.R[0][0] + y * c.R[0][1] + z * c.R[0][2])) / w; X[i * 3 + 1] = c.cy - (c.f * (x * c.R[1][0] + y * c.R[1][1] + z * c.R[1][2])) / w; X[i * 3 + 2] = w; }
    let col = null; if (j.paint === 'bones' && base === null) { col = new Float32Array(g.n * 3); for (let i = 0; i < g.n; i++) for (let k = 0; k < 4; k++) { const w = g.sw[i * 4 + k]; if (w > 0) { const h = hue(NAMES[g.si[i * 4 + k]]); for (let e = 0; e < 3; e++) col[i * 3 + e] += w * h[e]; } } }
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, d = I[t + 2] * 3, ax = X[a], ay = X[a + 1], bx = X[b], by = X[b + 1], dx = X[d], dy = X[d + 1], D = (bx - ax) * (dy - ay) - (dx - ax) * (by - ay); if (Math.abs(D) < 1e-9) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, dx) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, dx) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, dy) - 0.5)), y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, dy) - 0.5)); if (x1 < x0 || y1 < y0) continue;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5 - ax, py = y + 0.5 - ay, u = (px * (dy - ay) - (dx - ax) * py) / D, v = ((bx - ax) * py - px * (by - ay)) / D; if (u < 0 || v < 0 || u + v > 1) continue; const w = 1 - u - v, z = X[a + 2] * w + X[b + 2] * u + X[d + 2] * v, o = y * W + x; if (z >= Z[o]) continue; Z[o] = z; mask[o] = 1;
        let nx = n[a] * w + n[b] * u + n[d] * v, ny = n[a + 1] * w + n[b + 1] * u + n[d + 1] * v, nz = n[a + 2] * w + n[b + 2] * u + n[d + 2] * v; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const face = nx * c.R[2][0] + ny * c.R[2][1] + nz * c.R[2][2], wy = p[a + 1] * w + p[b + 1] * u + p[d + 1] * v;
        const s = 0.16 + 0.62 * Math.max(0, nx * key[0] + ny * key[1] + nz * key[2]) + 0.22 * (0.5 + 0.5 * ny) + 0.10 * Math.max(0, face), q = base || (col ? [0, 1, 2].map((e) => col[a + e] * w + col[b + e] * u + col[d + e] * v) : [0.80, 0.74, 0.68]); let r = q; if (wy < floorY - 0.0015 && !j.keepred) r = [0.95, 0.15, 0.10]; else if (j.under && wy < 0.004) r = [0.25, 0.45, 0.95]; if (face < -0.05 && !base) r = [0.3, 0.1, 0.35]; img[o * 3] = r[0] * s; img[o * 3 + 1] = r[1] * s; img[o * 3 + 2] = r[2] * s;
      }
    }
  });
  // the floor, with a line every 0.1 units (a thicker one through the front paws) and the contact shadows of the pose
  const ct = dog.root.userData.contact, blobs = ct ? Object.values(ct).map((m) => ({ x: m.position.x, z: m.position.z, a: (m.scale.x * m.geometry.parameters.width) / 2, b: (m.scale.y * m.geometry.parameters.height) / 2, r: m.rotation.z, o: m.visible === false ? 0 : m.material.opacity })) : [], inv = dog.root.matrixWorld;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W + x, u = (x + 0.5 - c.cx) / c.f, v = -(y + 0.5 - c.cy) / c.f, d = [0, 1, 2].map((i) => c.R[0][i] * u + c.R[1][i] * v - c.R[2][i]), t = (floorY - c.C[1]) / d[1]; let q = [0.44, 0.47, 0.49];
    if (t > 0 && t < 60 && !j.under) { if (t > Z[o] + 0.002 && mask[o]) continue; if (mask[o] && t > Z[o] - 0.02) continue; const fx = c.C[0] + d[0] * t, fz = c.C[2] + d[2] * t, w = (0.8 * t) / c.f, near = (a) => Math.abs(a / 0.1 - Math.round(a / 0.1)) * 0.1, ln = Math.max(Math.exp(-((near(fx) / (0.0010 + w)) ** 2)), Math.exp(-((near(fz) / (0.0010 + w)) ** 2))) * 0.10; let k = 0.62 - ln; for (const b of blobs) { const e = Math.hypot((fx - b.x) / b.a, (fz - b.z) / b.b); if (e < 1) k *= 1 - 0.75 * b.o * (1 - e) ** 1.3; } q = [k, k, k * 1.01]; }
    else if (mask[o]) continue; img[o * 3] = q[0]; img[o * 3 + 1] = q[1]; img[o * 3 + 2] = q[2]; }
  return { W, H, img, Z, mask, cam: c };
}
export function report(L) { // how low each part of her is
  const { dog, NAMES } = L, g = dog.surface.pieces[0], p = dog.surface.meshes[0].geometry.attributes.position.array, low = {}; for (let i = 0; i < g.n; i++) { let b = 0, m = 0; for (let k = 0; k < 4; k++) if (g.sw[i * 4 + k] > m) { m = g.sw[i * 4 + k]; b = g.si[i * 4 + k]; } const n = NAMES[b], y = p[i * 3 + 1]; if (!(n in low) || y < low[n]) low[n] = y; }
  return Object.entries(low).filter(([, y]) => y < 0.06).map(([n, y]) => `${n} ${(y * 1000).toFixed(0)}`).join('  ') || 'nothing near the floor';
}
export function sheet(out, pics, labels, cols = +(process.env.COLS || 3)) { const f = path.join(TMP, `s_${process.pid}`); const meta = pics.map((q, i) => { const b = Buffer.alloc(q.W * q.H * 3); for (let k = 0; k < b.length; k++) b[k] = Math.max(0, Math.min(255, 255 * Math.max(0, q.img[k]) ** (1 / 2.2))); fs.writeFileSync(`${f}_${i}.raw`, b); return [q.W, q.H, labels[i] || '']; }); fs.writeFileSync(f + '.json', JSON.stringify(meta));
  execFileSync('python3', ['-c', `
import json,sys,numpy as np,cv2,os
f,out,cols=sys.argv[1],sys.argv[2],int(sys.argv[3]); M=json.load(open(f+'.json')); A=[]
for i,(w,h,l) in enumerate(M):
    a=np.fromfile(f'{f}_{i}.raw',np.uint8).reshape(h,w,3)[:,:,::-1].copy(); os.remove(f'{f}_{i}.raw')
    for c,t in (((0,0,0),3),((255,255,255),1)): cv2.putText(a,l,(8,20),0,0.5,c,t,cv2.LINE_AA)
    A.append(a)
R=[]
for k in range(0,len(A),cols):
    r=A[k:k+cols]; h=max(x.shape[0] for x in r); R.append(np.hstack([np.vstack([x,np.full((h-x.shape[0],x.shape[1],3),60,np.uint8)]) for x in r]))
w=max(x.shape[1] for x in R); cv2.imwrite(out,np.vstack([np.hstack([x,np.full((x.shape[0],w-x.shape[1],3),60,np.uint8)]) for x in R]),[1,90])
os.remove(f+'.json')`, f, out, String(cols)], { stdio: 'inherit' }); }
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , out, jobs] = process.argv, J = JSON.parse(fs.existsSync(jobs) ? fs.readFileSync(jobs) : jobs), L = await load(), pics = []; let last = '';
  for (const j of J) { const k = JSON.stringify(j.st || {}); if (k !== last) { L.poseDog(L.dog, { smile: 0, neckPitch: 0.02, headPitch: -0.08, ...(j.st || {}) }); last = k; console.log((j.label || '').padEnd(18), report(L)); if (process.env.JOINTS) for (const n of ['hips', 'loin', 'spine', 'chest', 'neck', 'head', 'shL', 'elL', 'wrL', 'hpL', 'knL', 'hkL', 'htL']) { const v = new L.THREE.Vector3().setFromMatrixPosition(L.dog.bones[n].matrixWorld); console.log('   ', n.padEnd(6), v.toArray().map((q) => q.toFixed(3)).join('  ')); } } pics.push(draw(L, j)); }
  sheet(out, pics, J.map((j) => j.label));
}
