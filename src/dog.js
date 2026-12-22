// Prana, assembled: measured sculpt (head.js, body.js) + coat (coat.js, fur.js) + skeleton, eyes, mouth, nose
// and collar. face.js holds her facial muscles, pose.js moves her.
import * as THREE from 'three';
import { surfaceNets, trim, relax, clamp, mix, sstep, rng, noise3 } from './sdf.js';
import * as H from './head.js';
import { EU, HO, hp, EYE } from './head.js';
import { PARTS, sculptPart, bodySdf, LEG } from './body.js';
import { JOINTS, NAMES, COLLAR as NECKBAND, nearCollar } from './frame.js';
import { dressPart, unpack } from './dress.js';
import { lerp3, whiskerRoots } from './coat.js';
import { Surface, longHairs, skinMaterials } from './fur.js';
import { makeEyes, eyePieces, RIM, onEye } from './eyes.js';
import { mouthPieces, makeTongue } from './mouth.js';
import { nosePiece } from './nose.js';
import { clawPieces } from './claws.js';
import { CONTROLS } from './face.js';
import { FUR } from './config.js';
export { EU, HO };

const V = (a) => new THREE.Vector3(...a), nz = (x, y, z, f) => noise3(x * f, y * f, z * f);
const COLLAR = { at: V(NECKBAND.at), axis: V(NECKBAND.axis).normalize() };
export function buildDog({ quality = 1, fur = 1, bald = false } = {}) {
  const root = new THREE.Group(); root.name = 'Prana'; const bones = {}, list = [];
  for (const k of NAMES) { const b = new THREE.Bone(); b.name = k; bones[k] = b; list.push(b); }
  for (const k of NAMES) { const [pa, p] = JOINTS[k], v = V(p); if (pa) { v.sub(V(JOINTS[pa][1])); bones[pa].add(bones[k]); } else root.add(bones[k]); bones[k].position.copy(v); bones[k].userData.rest = v.clone(); }
  root.updateMatrixWorld(true); const skeleton = new THREE.Skeleton(list), surface = new Surface(NAMES), wet = [];
  const attach = (o, bone) => { o.position.sub(V(JOINTS[bone][1])); bones[bone].add(o); return o; };

  /* skin: everything that bends */
  const B = globalThis.SCULPT, parts = PARTS.map((d) => (B && quality === 1 ? unpack(B[d.name]) : dressPart(sculptPart(d, quality), (x, y, z) => d.own(x, y, z, 0), NAMES, nearCollar))); // baked by scripts/bake.mjs, or worked out here (a minute or so)
  const skin = surface.addSkin(parts), sm = skinMaterials(); skin.material = sm.dry; skin.cast = true; wet.push(sm.moist);
  const E = eyePieces(), M = mouthPieces(), nose = nosePiece(), K = clawPieces(); for (const p of [...E.pieces, ...M.pieces, nose, ...K.pieces]) surface.add(p); wet.push(...E.wet, ...M.wet, nose.material, ...K.wet);
  surface.build(CONTROLS); surface.splitWet(skin, sm); for (const m of surface.meshes) root.add(m);
  const eyeSet = makeEyes(attach), tongue = makeTongue(bones.jaw, V(JOINTS.jaw[1])); wet.push(...eyeSet.wet, ...tongue.wet);

  /* hair, plus whiskers and lashes placed one by one */
  if (!bald) surface.growHair(FUR.density * fur, (sf) => {
    const R = rng(8), L = [], surf = (y, z) => { let x = 0.30; for (let k = 0; k < 24; k++) x -= H.headForm(x, y, z) * 0.8; return x; };
    for (const S of [1, -1]) {
      for (const [z, y] of whiskerRoots) if (R() > 0.42) L.push({ p: hp([S * surf(y, z), y, z]), dir: [S * (0.85 + 0.25 * R()), -0.30 + 0.42 * R(), 0.16 - 0.95 * R()], len: 0.026 + 0.046 * R(), wid: 0.000125, col: R() < 0.10 ? [0.22, 0.17, 0.15] : [0.90, 0.87, 0.82], droop: 0.30, a: 0.8 }); // whiskers
      for (let k = 0; k < 4; k++) { const e = [-0.150 + 0.085 * R(), 0.135 + 0.040 * R()], a = onEye(S, e[0], e[1], EYE.r + 0.05), b = onEye(S, e[0] - 0.02 + 0.10 * R(), e[1] + 0.05, EYE.r + 0.09); L.push({ p: a, dir: b.map((v, i) => v - a[i]), len: 0.010 + 0.013 * R(), wid: 0.00008, col: [0.085, 0.045, 0.028], droop: 0.35, a: 0.7 }); } // a few longer dark hairs in the knot of the brow
      for (let k = 0; k < 4; k++) { const y = -0.40 - 0.10 * R(), z = 0.02 - 0.22 * R(); L.push({ p: hp([S * surf(y, z), y, z]), dir: [S, -0.35 * R(), -0.35], len: 0.020 + 0.022 * R(), wid: 0.00011, col: [0.35, 0.24, 0.16], droop: 0.3 }); } // on the cheek
      for (const q of RIM) for (let k = 0; k < 3; k++) { // short dark hairs fanning out from the lids: longest at the inner corner and along the outer half of the lower lid
        const inn = sstep(-0.070, -0.125, q.x), low = (1 - q.up) * sstep(-0.05, 0.05, q.x), out = sstep(0.05, 0.10, q.x), top = q.up * (1 - inn) * (1 - out), n = 0.95 * inn + 0.55 * low + 0.45 * out + 0.34 * top; if (R() > n) continue; const o = H.lidMargin(q.x, q.y) + 0.003 + 0.024 * R() * (1 - 0.7 * top), j = (R() - 0.5) * 0.7, dx = q.nx - q.ny * j, dy = q.ny + q.nx * j, a = onEye(S, q.x + q.nx * o, q.y + q.ny * o, EYE.r + 0.014), b = onEye(S, q.x + q.nx * o + dx * 0.06, q.y + q.ny * o + dy * 0.06, EYE.r + 0.030);
        L.push({ p: a, dir: b.map((v, i) => v - a[i]), len: (0.0036 + 0.0050 * inn + 0.0024 * low) * (0.6 + 0.8 * R()), wid: 0.000075, col: [0.030, 0.018, 0.014], droop: 0.10, near: true, a: 0.85 }); }
    }
    return longHairs(sf, L);
  });

  /* soft contact shadows under each paw and the belly */
  { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), q = k.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.45, '#999'); q.addColorStop(1, '#000'); k.fillStyle = q; k.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c), mk = (w, h, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#0a0604', alphaMap: t, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.004; root.add(m); return m; };
    root.userData.contact = { FL: mk(0.17, 0.21, 0.8), FR: mk(0.17, 0.21, 0.8), HL: mk(0.17, 0.21, 0.8), HR: mk(0.17, 0.21, 0.8), body: mk(0.52, 1.05, 0.5) }; }
  /* collar: marched outward until it just touches the neck, so it always fits */
  const nA = COLLAR.at, nAx = COLLAR.axis, u1 = V([1, 0, 0]), u2 = new THREE.Vector3().crossVectors(nAx, u1).normalize(), ring = [], NS = 96;
  for (let i = 0; i < NS; i++) { const a = (i / NS) * Math.PI * 2, d = u1.clone().multiplyScalar(Math.cos(a)).addScaledVector(u2, Math.sin(a)); let r = 0.05; for (let k = 0; k < 80; k++) { const q = nA.clone().addScaledVector(d, r), dd = bodySdf(q.x, q.y, q.z); if (dd > 0.0030) break; r += Math.max(0.0008, 0.0025 - dd); } ring.push({ d, r }); }
  const rs = ring.map((q, i) => { let s = 0; for (let k = -4; k <= 4; k++) s += ring[(i + k + NS) % NS].r; return s / 9 + mix(-0.024, 0.0012, sstep(0.50, 0.70, q.d.z * 0.80 - q.d.y * 0.60)); }); // clear at the throat, then it dives under the ruff
  { const prof = [[-0.0075, -0.004], [-0.0075, 0.0012], [-0.0064, 0.0022], [0, 0.0026], [0.0064, 0.0022], [0.0075, 0.0012], [0.0075, -0.004]], n = prof.length, p = [], c = [], id = [], hex = (h) => { const q = new THREE.Color(h); return [q.r, q.g, q.b]; }, red = hex('#8f1f1d'), blk = hex('#151212'); for (let i = 0; i < NS; i++) prof.forEach(([s0, o], k) => { const s = s0 * mix(0.30, 1, sstep(0.60, 0.88, ring[i].d.z * 0.80 - ring[i].d.y * 0.60)), q = nA.clone().addScaledVector(ring[i].d, rs[i] + o).addScaledVector(nAx, s); p.push(q.x, q.y, q.z); c.push(...lerp3(red, blk, k === 0 || k === n - 1 ? 1 : sstep(-0.04, 0.08, nz(i * 0.0092, k * 0.007, 3, 92)))); }); for (let i = 0; i < NS; i++) for (let k = 0; k < n - 1; k++) { const a = i * n + k, b = ((i + 1) % NS) * n + k; id.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: THREE.DoubleSide })); m.receiveShadow = m.castShadow = true; attach(m, 'neck'); root.userData.collar = m; root.userData.collarHome = m.position.clone(); }
  /* the skin under the front of the band: pose.js watches it, so the band always rests on her throat, however she moves */
  const band = { bone: skeleton.bones.indexOf(bones.neck), id: [], r: [], u: [], room: [] }; { const R = surface.rest, n = surface.pieces[0].n; for (let i = 0; i < n; i++) { const x = R[i * 3] - nA.x, y = R[i * 3 + 1] - nA.y, z = R[i * 3 + 2] - nA.z, s = x * nAx.x + y * nAx.y + z * nAx.z; if (Math.abs(s) > 0.011 || Math.abs(x) > 0.045) continue; const q = V([x, y, z]).addScaledVector(nAx, -s), r = q.length(); q.divideScalar(r); if (q.z * 0.80 - q.y * 0.60 < 0.72 || r > 0.2) continue; const a = (Math.round((Math.atan2(q.dot(u2), q.x) / (Math.PI * 2)) * NS) + NS) % NS; band.id.push(i); band.r.push([R[i * 3], R[i * 3 + 1], R[i * 3 + 2]]); band.u.push(q); band.room.push(rs[a] - r); } }
  /* bone-shaped tag engraved with her name */
  let fi = 0; ring.forEach((r, i) => { if (r.d.z - r.d.y > ring[fi].d.z - ring[fi].d.y) fi = i; });
  const tag = new THREE.Group(); tag.position.copy(nA).addScaledVector(ring[fi].d, rs[fi] + 0.008).addScaledVector(nAx, -0.010); attach(tag, 'neck');
  { const Wd = 0.028, Ht = 0.0122, rr = 0.0083, sh = new THREE.Shape(), pts = []; for (let i = 0; i <= 160; i++) { const a = (i / 160) * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a); let r = 0; for (let t = 0; t < 0.06; t += 0.0004) { const px = Math.abs(dx * t), py = Math.abs(dy * t); if (Math.min(Math.max(px - Wd * 0.62, py - Ht * 0.55), Math.hypot(px - Wd * 0.66, py - 0.0068) - rr) < 0) r = t; } pts.push(new THREE.Vector2(dx * r, dy * r)); } sh.setFromPoints(pts);
    const mb = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.002, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 2 }), new THREE.MeshPhysicalMaterial({ color: '#23222a', roughness: 0.3, metalness: 0.6, clearcoat: 0.6 })); mb.castShadow = true;
    const c = document.createElement('canvas'); c.width = 512; c.height = 160; const k = c.getContext('2d'); k.fillStyle = '#fff'; k.font = '700 118px "DejaVu Sans","Arial Rounded MT Bold",Arial,sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('PRANA', 256, 86, 480); const tx = new THREE.CanvasTexture(c); tx.anisotropy = 4;
    const tp = new THREE.Mesh(new THREE.PlaneGeometry(0.0405, 0.0127), new THREE.MeshStandardMaterial({ color: '#f3dcae', alphaMap: tx, transparent: true, roughness: 0.35, metalness: 0.3, emissive: '#e8c98f', emissiveIntensity: 0.18 })); tp.position.z = 0.0040;
    const rg = new THREE.Mesh(new THREE.TorusGeometry(0.0066, 0.0009, 8, 28), new THREE.MeshStandardMaterial({ color: '#d5cbb6', metalness: 0.9, roughness: 0.3 })); rg.rotation.y = 0.9; rg.position.set(0, -0.001, 0.005); const pl = new THREE.Group(); pl.position.set(0, -0.0185, 0.011); pl.add(mb, tp); tag.add(rg, pl); }
  const setEnv = (tex, k = 1) => { for (const m of wet) { m.envMap = tex; m.envMapIntensity = k * (m.userData.env ?? 1); m.needsUpdate = true; } };
  return { root, bones, skeleton, surface, eyes: eyeSet.eyes, pupil: eyeSet.uPupil, setTongue: tongue.set, tongue: tongue.mesh, setEnv, tag, band, legs: LEG };
}
