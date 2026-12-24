// Prana, assembled: measured sculpt (head.js, body.js) + coat (coat.js, fur.js) + skeleton, eyes, mouth, nose
// and collar. face.js holds her facial muscles, pose.js moves her.
import * as THREE from 'three';
import { surfaceNets, trim, relax, clamp, mix, sstep, rng, noise3 } from './sdf.js';
import * as H from './head.js';
import { EU, HO, hp, EYE } from './head.js';
import { PARTS, sculptPart, bodySdf, LEG } from './body.js';
import { JOINTS, NAMES, COLLAR as NECKBAND, nearCollar, underBand } from './frame.js';
import { dressPart, unpack } from './dress.js';
import { lerp3, whiskerRoots } from './coat.js';
import { Surface, longHairs, skinMaterials } from './fur.js';
import { makeEyes, eyePieces, RIM, onEye } from './eyes.js';
import { mouthPieces, makeTongue } from './mouth.js';
import { nosePiece } from './nose.js';
import { clawPieces } from './claws.js';
import { makeBand, makeTag } from './collar.js';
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
  const B = globalThis.SCULPT, parts = PARTS.map((d) => (B && quality === 1 ? unpack(B[d.name]) : dressPart(sculptPart(d, quality), (x, y, z) => d.own(x, y, z, 0), NAMES, nearCollar, underBand))); // baked by scripts/bake.mjs, or worked out here (a minute or so)
  const skin = surface.addSkin(parts), sm = skinMaterials(); skin.material = sm.dry; skin.cast = true; wet.push(sm.moist);
  const E = eyePieces(), M = mouthPieces(), nose = nosePiece(), K = clawPieces(); for (const p of [...E.pieces, ...M.pieces, nose, ...K.pieces]) surface.add(p); wet.push(...E.wet, ...M.wet, nose.material, ...K.wet);
  surface.build(CONTROLS); surface.splitWet(skin, sm); for (const m of surface.meshes) root.add(m);
  const eyeSet = makeEyes(attach), tongue = makeTongue(bones.jaw, V(JOINTS.jaw[1])); wet.push(...eyeSet.wet, ...tongue.wet);

  /* hair, plus whiskers and lashes placed one by one */
  if (!bald) surface.growHair(FUR.density * fur, (sf) => {
    const R = rng(8), L = [], surf = (y, z) => { let x = 0.30; for (let k = 0; k < 24; k++) x -= H.headForm(x, y, z) * 0.8; return x; };
    for (const S of [1, -1]) {
      for (const [z, y] of whiskerRoots) if (R() > 0.50) L.push({ p: hp([S * surf(y, z), y, z]), dir: [S * (0.75 + 0.25 * R()), -0.75 + 0.45 * R(), 0.10 - 0.85 * R()], len: (0.016 + 0.030 * R() ** 1.5) * (whiskerRoots.longer || 1), wid: 0.000105, col: R() < 0.16 ? [0.20, 0.15, 0.13] : [0.86, 0.83, 0.78], droop: 0.16, a: 0.8 }); // whiskers
      for (let k = 0; k < 34; k++) { const z = -0.12 + 0.90 * ((k + R()) / 34), y = H.lipY(z, 0.2) + 0.014 + 0.070 * R() * R(), f = sstep(0.55, 0.78, z), x = Math.max(0.03 + 0.10 * R(), surf(y, z)); L.push({ p: hp([S * x, y, z]), dir: [S * (0.42 - 0.20 * f + 0.20 * R()), -1, mix(-0.55, 0.42, f) + 0.25 * (R() - 0.5)], len: mix(0.009, 0.007, f) + mix(0.021, 0.011, f) * R() ** 2, wid: 0.000115, col: R() < 0.10 ? [0.30, 0.24, 0.21] : [0.88, 0.85, 0.80], droop: 0.10, a: 0.85 }); } // a row of short white ones hanging from the edge of the lip (true profile)
      for (const [x, y, l] of [[0.270, 0.205, 0.058], [0.305, 0.165, 0.026], [0.235, 0.180, 0.036]]) { let z = 0.40; for (let k = 0; k < 40; k++) z -= Math.max(0.002, H.headForm(x, y, z) * 0.7) * (H.headForm(x, y, z) > 0 ? 1 : 0); L.push({ p: hp([S * x, y, z]), dir: [S * (0.20 + 0.2 * R()), 0.50 + 0.2 * R(), 1], len: l * (0.85 + 0.3 * R()), wid: 0.00012, col: [0.40, 0.36, 0.33], droop: 0.22, a: 0.85 }); } // the long feelers over each eye
      for (let k = 0; k < 4; k++) { const e = [-0.150 + 0.085 * R(), 0.135 + 0.040 * R()], a = onEye(S, e[0], e[1], EYE.r + 0.05), b = onEye(S, e[0] - 0.02 + 0.10 * R(), e[1] + 0.05, EYE.r + 0.09); L.push({ p: a, dir: b.map((v, i) => v - a[i]), len: 0.010 + 0.013 * R(), wid: 0.00008, col: [0.085, 0.045, 0.028], droop: 0.35, a: 0.7 }); } // a few longer dark hairs in the knot of the brow
      for (let k = 0; k < 4; k++) { const y = -0.40 - 0.10 * R(), z = 0.02 - 0.22 * R(); L.push({ p: hp([S * surf(y, z), y, z]), dir: [S, -0.35 * R(), -0.35], len: 0.020 + 0.022 * R(), wid: 0.00011, col: (whiskerRoots.cheek && whiskerRoots.cheek(S)) || [0.35, 0.24, 0.16], droop: 0.3 }); } // on the cheek
      for (const q of RIM) for (let k = 0; k < 2; k++) { // short dark hairs fanning out from the lids: longest at the inner corner and along the outer half of the lower lid
        const inn = sstep(-0.070, -0.125, q.x), low = (1 - q.up) * sstep(-0.05, 0.05, q.x), out = sstep(0.05, 0.10, q.x), top = q.up * (1 - inn) * (1 - out), n = 0.95 * inn + 0.55 * low + 0.45 * out + 0.34 * top; if (R() > n * 0.8) continue; const o = H.lidMargin(q.x, q.y) + 0.003 + 0.008 * (1 - q.up) + 0.024 * R() * (1 - 0.7 * top), j = (R() - 0.5) * 0.7, dx = q.nx - q.ny * j, dy = q.ny + q.nx * j, a = onEye(S, q.x + q.nx * o, q.y + q.ny * o, EYE.r + 0.014), b = onEye(S, q.x + q.nx * o + dx * 0.06, q.y + q.ny * o + dy * 0.06, EYE.r + 0.022);
        L.push({ p: a, dir: b.map((v, i) => v - a[i]), len: (0.0036 + 0.0050 * inn + 0.0024 * low) * (0.6 + 0.8 * R()), wid: 0.000075, col: [0.036, 0.021, 0.016], droop: 0.10, near: true, a: 0.85, gl: 34 }); }
      for (const q of RIM) for (let k = 0; k < 2; k++) { // upper lashes: a fine black fringe along the outer two thirds of the lid, pointing forward over the eye and outward at the corner
        const w = sstep(0.55, 0.95, q.up) * sstep(-0.095, -0.030, q.x), far = sstep(-0.02, 0.065, q.x); if (R() > w * 0.75) continue; const o = 0.0050 + 0.0050 * R(), dx = 0.010 + 0.030 * far + 0.012 * (R() - 0.5), dy = 0.004 - 0.006 * far + 0.008 * (R() - 0.5), h = EYE.r + q.top[0] - 0.001, a = onEye(S, q.x + q.nx * o, q.y + q.ny * o, h), b = onEye(S, q.x + q.nx * o, q.y + q.ny * o, h + 0.032 - 0.010 * far), c = onEye(S, q.x + q.nx * o + dx, q.y + q.ny * o + dy, h);
        L.push({ p: a, dir: a.map((v, i) => b[i] - v + c[i] - v), len: (0.0021 + 0.0022 * far) * (0.6 + 0.8 * R()), wid: 0.000075, col: [0.016, 0.010, 0.008], droop: 0.55, near: true, a: 0.9, gl: 24 }); }
    }
    return longHairs(sf, L);
  });

  /* soft contact shadows under each paw and the belly */
  { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), q = k.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.45, '#999'); q.addColorStop(1, '#000'); k.fillStyle = q; k.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c), mk = (w, h, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#0a0604', alphaMap: t, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.004; root.add(m); return m; };
    root.userData.contact = { FL: mk(0.17, 0.21, 0.8), FR: mk(0.17, 0.21, 0.8), HL: mk(0.17, 0.21, 0.8), HR: mk(0.17, 0.21, 0.8), body: mk(0.52, 1.05, 0.5) }; }
  /* collar: marched outward until it just touches the neck, so it always fits */
  const nA = COLLAR.at, nAx = COLLAR.axis, u1 = V([1, 0, 0]), u2 = new THREE.Vector3().crossVectors(nAx, u1).normalize(), ring = [], NS = 96;
  for (let i = 0; i < NS; i++) { const a = (i / NS) * Math.PI * 2, d = u1.clone().multiplyScalar(Math.cos(a)).addScaledVector(u2, Math.sin(a)); let r = 0.05; for (let k = 0; k < 80; k++) { const q = nA.clone().addScaledVector(d, r), dd = bodySdf(q.x, q.y, q.z); if (dd > 0.0030) break; r += Math.max(0.0008, 0.0025 - dd); } ring.push({ d, r }); }
  const rs = ring.map((q, i) => { let s = 0; for (let k = -4; k <= 4; k++) s += ring[(i + k + NS) % NS].r; return s / 9 + mix(-0.024, 0.0012, sstep(0.64, 0.86, q.d.z * 0.80 - q.d.y * 0.60)); }); // clear at the throat, then it dives under the ruff
  { const m = makeBand(ring, rs, nA, nAx); attach(m, 'neck'); root.userData.collar = m; root.userData.collarHome = m.position.clone(); }
  /* the skin under the front of the band: pose.js watches it, so the band always rests on her throat, however she moves */
  const band = { bone: skeleton.bones.indexOf(bones.neck), id: [], r: [], u: [], room: [] }; { const R = surface.rest, n = surface.pieces[0].n; for (let i = 0; i < n; i++) { const x = R[i * 3] - nA.x, y = R[i * 3 + 1] - nA.y, z = R[i * 3 + 2] - nA.z, s = x * nAx.x + y * nAx.y + z * nAx.z; if (Math.abs(s) > 0.011 || Math.abs(x) > 0.045) continue; const q = V([x, y, z]).addScaledVector(nAx, -s), r = q.length(); q.divideScalar(r); if (q.z * 0.80 - q.y * 0.60 < 0.72 || r > 0.2) continue; const a = (Math.round((Math.atan2(q.dot(u2), q.x) / (Math.PI * 2)) * NS) + NS) % NS; band.id.push(i); band.r.push([R[i * 3], R[i * 3 + 1], R[i * 3 + 2]]); band.u.push(q); band.room.push(rs[a] - r); } }
  /* bone-shaped tag engraved with her name */
  let fi = 0; ring.forEach((r, i) => { if (r.d.z - r.d.y > ring[fi].d.z - ring[fi].d.y) fi = i; });
  const { tag, wet: shiny } = makeTag(); wet.push(...shiny); tag.position.copy(nA).addScaledVector(ring[fi].d, rs[fi] + 0.008).addScaledVector(nAx, -0.013); attach(tag, 'neck');
  const setEnv = (tex, k = 1) => { for (const m of wet) { m.envMap = tex; m.envMapIntensity = k * (m.userData.env ?? 1); m.needsUpdate = true; } };
  return { root, bones, skeleton, surface, eyes: eyeSet.eyes, shut: E.shut, pupil: eyeSet.uPupil, setTongue: tongue.set, tongue: tongue.mesh, setEnv, tag, band, legs: LEG };
}
