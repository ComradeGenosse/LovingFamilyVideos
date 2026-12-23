// Her collar and tag, made after the photographs: a red nylon band with black markings, a steel ring
// and a polished steel bone engraved with her name.
import * as THREE from 'three';
import { mix, sstep, noise3 } from './sdf.js';
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d'), d = k.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = f(x, y), o = (y * w + x) * 4; d.data[o] = q[0] * 255; d.data[o + 1] = q[1] * 255; d.data[o + 2] = q[2] * 255; d.data[o + 3] = 255; } k.putImageData(d, 0, 0); return c; };
const tex = (c, srgb, repeat) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

// ring: directions round the neck, rs: distance of the band from its middle, at / axis: where it sits and which way the neck runs
export function makeBand(ring, rs, at, axis, half = 0.0125) {
  const n = ring.length, prof = [[-1, -0.0040], [-1, 0.0008], [-0.90, 0.0019], [-0.45, 0.0024], [0, 0.0026], [0.45, 0.0024], [0.90, 0.0019], [1, 0.0008], [1, -0.0040]], m = prof.length, P = [], uv = [], I = [];
  for (let i = 0; i <= n; i++) prof.forEach(([s0, o], k) => { const j = i % n, s = s0 * half * mix(0.45, 1, sstep(0.45, 0.80, ring[j].d.z * 0.80 - ring[j].d.y * 0.60)), q = at.clone().addScaledVector(ring[j].d, rs[j] + o).addScaledVector(axis, s); P.push(q.x, q.y, q.z); uv.push(i / n, k === 0 ? 0 : k === m - 1 ? 1 : 0.5 + 0.5 * s0); });
  for (let i = 0; i < n; i++) for (let k = 0; k < m - 1; k++) { const a = i * m + k, b = a + m; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const W = 2048, H = 72, L = 0.82, hx = (h) => { const c = new THREE.Color(h).convertLinearToSRGB(); return [c.r, c.g, c.b]; }, red = hx('#d2303a'), red2 = hx('#ee6a64'), blk = hx('#1a1618'); // the woven pattern: mostly red, with ragged black shapes large enough to read from a distance
  const col = paint(W, H, (x, y) => { const a = (x / W) * 6.28318, r = L / 6.28318, X = Math.cos(a) * r, Y = Math.sin(a) * r, v = (y / H - 0.5) * 2 * half, b = noise3(X * 66, Y * 66, v * 66) + 0.50 * noise3(X * 190 + 5, Y * 190, v * 190), k = sstep(0.31, 0.39, b), e = Math.min(y, H - 1 - y), seam = sstep(4, 2, e), weave = ((x + y) & 3) < 2 ? 0.93 : 1.04, w = 0.90 + 0.20 * noise3(X * 900, Y * 900, v * 900); return [0, 1, 2].map((i) => Math.min(1, mix(mix(mix(red[i], red2[i], 0.5 + 0.5 * noise3(X * 60, Y * 60, v * 60 + 9)), blk[i], k), blk[i] * 1.2, seam) * weave * w)); });
  const bump = paint(W, H, (x, y) => { const e = Math.min(y, H - 1 - y), v = (((x + y) & 3) < 2 ? 0.35 : 0.65) * 0.6 + (e < 7 && e > 3 ? 0.35 : 0.2); return [v, v, v]; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: new THREE.Color(1.30, 1.22, 1.22), map: tex(col, true, true), bumpMap: tex(bump, false, true), bumpScale: 0.6, roughness: 0.80, side: THREE.DoubleSide })); mesh.receiveShadow = mesh.castShadow = true; return mesh;
}

export function makeTag() { // hangs from its own origin; returns the group and the shiny materials
  const Wd = 0.028, Ht = 0.0122, rr = 0.0083, sh = new THREE.Shape(), pts = [], tag = new THREE.Group(); for (let i = 0; i <= 160; i++) { const a = (i / 160) * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a); let r = 0; for (let t = 0; t < 0.06; t += 0.0004) { const px = Math.abs(dx * t), py = Math.abs(dy * t); if (Math.min(Math.max(px - Wd * 0.62, py - Ht * 0.55), Math.hypot(px - Wd * 0.66, py - 0.0068) - rr) < 0) r = t; } pts.push(new THREE.Vector2(dx * r, dy * r)); } sh.setFromPoints(pts);
  const steel = new THREE.MeshPhysicalMaterial({ color: '#b4b8bd', roughness: 0.40, metalness: 1.0, side: THREE.DoubleSide }), body = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.0012, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0009, bevelSegments: 5 }), steel); body.castShadow = true;
  { const p = body.geometry.attributes.position, n = body.geometry.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) if (n.getZ(i) > 0.9) { v.set(n.getX(i) + p.getX(i) * 7 + 0.05 * noise3(p.getX(i) * 260, p.getY(i) * 260, 1), n.getY(i) + p.getY(i) * 16 + 0.05 * noise3(p.getX(i) * 260, p.getY(i) * 260, 5), n.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); } } // worn, slightly domed metal: the reflections run across it
 
  // the name is cut into the metal: dark inside, with a bright lower edge
  const c = document.createElement('canvas'); c.width = 768; c.height = 240; const k = c.getContext('2d'); k.font = '700 176px "DejaVu Sans","Arial Rounded MT Bold",Arial,sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = 'rgba(205,208,212,0.55)'; k.fillText('PRANA', 385, 134, 720); k.fillStyle = 'rgb(16,16,19)'; k.fillText('PRANA', 383, 129, 720);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.0405, 0.0127), new THREE.MeshStandardMaterial({ map: tex(c, true), transparent: true, roughness: 0.85, metalness: 0.0, depthWrite: false })); face.position.z = 0.00215;
  const wire = new THREE.MeshStandardMaterial({ color: '#94979b', metalness: 1.0, roughness: 0.44 }), ring = new THREE.Mesh(new THREE.TorusGeometry(0.0098, 0.0010, 10, 40), wire), eye = new THREE.Mesh(new THREE.TorusGeometry(0.0034, 0.0007, 8, 24), wire); ring.rotation.y = 0.55; ring.position.set(0, -0.0045, 0.006); eye.rotation.y = 1.4; eye.position.set(0, -0.0160, 0.010); ring.castShadow = true;
  const plate = new THREE.Group(); plate.position.set(0, -0.0300, 0.0115); plate.rotation.z = -0.10; plate.add(body, face); tag.add(ring, eye, plate); steel.userData.env = 1.5; wire.userData.env = 1.2; return { tag, wet: [steel, wire] };
}
