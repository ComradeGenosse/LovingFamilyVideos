// Prana, assembled: measured sculpt (head.js, body.js) + coat (coat.js, fur.js) + skeleton,
// eyes, nose, tongue, whiskers and collar. pose.js moves her.
import * as THREE from 'three';
import { surfaceNets, trim, relax, clamp, mix, sstep, rng, noise3 } from './sdf.js';
import * as H from './head.js';
import { EU, HO, hp, EYE } from './head.js';
import { sculpt, bodySdf, LEG } from './body.js';
import { C, lerp3, whiskerRoots } from './coat.js';
import { dress, skinGeometry, growHair, furMaterial, lidShader } from './fur.js';
import { COAT, FUR } from './config.js';
export { furUniforms } from './fur.js'; export { EU, HO };

const V = (a) => new THREE.Vector3(...a), nz = (x, y, z, f) => noise3(x * f, y * f, z * f);
/* ------------------------------------------------------------ skeleton -- */
// rest positions, facing +Z, +X is Prana's left
const earAt = (S, v) => hp([S * (H.EAR.O[0] + H.EAR.V[0] * v), H.EAR.O[1] + H.EAR.V[1] * v, H.EAR.O[2] + H.EAR.V[2] * v - 0.10]), mir = (S, a) => hp([S * a[0], a[1], a[2]]);
export const JOINTS = {
  hips: [null, [0, 0.315, -0.26]], spine: ['hips', [0, 0.325, -0.08]], chest: ['spine', [0, 0.325, 0.10]],
  neck: ['chest', [0, 0.425, 0.135]], head: ['neck', hp([0, -0.15, -1.08])], jaw: ['head', hp(H.TMJ)],
  browL: ['head', hp([0.30, 0.215, 0])], browR: ['head', hp([-0.30, 0.215, 0])], cheekL: ['head', mir(1, H.CORNER)], cheekR: ['head', mir(-1, H.CORNER)],
  earL: ['head', earAt(1, 0)], earR: ['head', earAt(-1, 0)], earTipL: ['earL', earAt(1, 0.50)], earTipR: ['earR', earAt(-1, 0.50)], tail: ['hips', [0, 0.375, -0.385]],
};
for (const [s, S] of [['L', 1], ['R', -1]]) {
  JOINTS['sh' + s] = ['chest', [S * LEG.front.x, ...LEG.front.a]]; JOINTS['el' + s] = ['sh' + s, [S * LEG.front.x, ...LEG.front.b]]; JOINTS['wr' + s] = ['el' + s, [S * LEG.front.x, ...LEG.front.c]];
  JOINTS['hp' + s] = ['hips', [S * LEG.hind.x, ...LEG.hind.a]]; JOINTS['kn' + s] = ['hp' + s, [S * LEG.hind.x, ...LEG.hind.b]]; JOINTS['hk' + s] = ['kn' + s, [S * LEG.hind.x, ...LEG.hind.c]];
}
const NAMES = Object.keys(JOINTS);
// the collar sits high on the neck, square to it
export const COLLAR = { at: V([0, 0.486, 0.212]), axis: V([0, 0.800, 0.600]).normalize() };

export function buildDog({ quality = 1, fur = 1 } = {}) {
  const root = new THREE.Group(); root.name = 'Prana'; const bones = {}, list = [];
  for (const k of NAMES) { const b = new THREE.Bone(); b.name = k; bones[k] = b; list.push(b); }
  for (const k of NAMES) { const [pa, p] = JOINTS[k], v = V(p); if (pa) { v.sub(V(JOINTS[pa][1])); bones[pa].add(bones[k]); } else root.add(bones[k]); bones[k].position.copy(v); bones[k].userData.rest = v.clone(); }
  root.updateMatrixWorld(true); const skeleton = new THREE.Skeleton(list);

  /* skin and coat */
  const nearCollar = (p, n) => { // fur is pressed flat under the band; from above it falls back over it, leaving the band clear only at the throat
    const s = (p[1] - COLLAR.at.y) * COLLAR.axis.y + (p[2] - COLLAR.at.z) * COLLAR.axis.z; if (Math.abs(s) > 0.07 || p[1] < 0.33) return 1; const throat = sstep(0.52, 0.95, n[2] * 0.80 - n[1] * 0.60), flat = 0.12;
    return s > 0 ? mix(flat, 1, sstep(0.0085, mix(0.0120, 0.056, throat), s)) : mix(flat, 1, sstep(-0.0085, -0.022, s)); };
  const all = sculpt(quality), groups = { head: all.filter((p) => p.name !== 'body'), body: all.filter((p) => p.name === 'body') }, matSkin = furMaterial(false), matHair = furMaterial(true), hairs = {};
  const bind = (g, m) => { const o = new THREE.SkinnedMesh(g, m); o.bind(skeleton, new THREE.Matrix4()); o.frustumCulled = false; o.receiveShadow = true; root.add(o); return o; };
  for (const [k, seed] of [['head', 11], ['body', 12]]) { const o = dress(groups[k], NAMES, nearCollar), skin = bind(skinGeometry(o), matSkin); skin.castShadow = true; hairs[k] = bind(growHair(o, FUR.density * fur, seed), matHair); hairs[k].renderOrder = 2; } // after the skin, so depth testing rejects hidden hair cheaply
  // rest-space geometry that follows one bone
  const rigid = (g, m, bone) => { const n = g.attributes.position.count, i = new Uint16Array(n * 4), w = new Float32Array(n * 4); for (let k = 0; k < n; k++) { i[k * 4] = NAMES.indexOf(bone); w[k * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(i, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); return bind(g, m); };
  const attach = (o, bone) => { o.position.sub(V(JOINTS[bone][1])); bones[bone].add(o); return o; }, wet = [];

  /* nose leather */
  { const f = (x, y, z) => { const p = H.toEU(x, y, z); return H.noseField(Math.abs(p[0]), p[1], p[2]) * EU; }, m = relax(trim(surfaceNets(f, hp([-0.24, -0.82, 0.58]), hp([0.24, -0.38, 0.98]), 0.00095, 0.0005)), f, 3, 0.0005, 0.00095), g = new THREE.BufferGeometry(), c = [], N = m.normal, P = m.position;
    for (let i = 0; i < P.length; i += 3) { const [x, y, z] = [P[i], P[i + 1], P[i + 2]], e = H.toEU(x, y, z), k = 0.10; N[i] += k * nz(x, y, z, 1150); N[i + 1] += k * nz(x + 3, y, z, 1150); N[i + 2] += k * nz(x, y + 3, z, 1150); const v = mix(1, 0.05, sstep(0.003, 0.028, -H.noseFull(Math.abs(e[0]), e[1], e[2]))) * (0.92 + 0.22 * nz(x, y, z, 640)); c.push(v, v, v); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(m.index, 1));
    const mat = new THREE.MeshPhysicalMaterial({ color: '#151213', vertexColors: true, roughness: 0.52, specularIntensity: 0.75, clearcoat: 0.22, clearcoatRoughness: 0.40, side: THREE.DoubleSide }); wet.push(mat); rigid(g, mat, 'head').castShadow = true;
    for (const S of [1, -1]) { const h = new THREE.SphereGeometry(1, 20, 14); h.scale(0.047 * EU, 0.037 * EU, 0.016 * EU); h.rotateZ(-S * 0.45); h.translate(...hp([S * 0.110, -0.633, 0.816])); rigid(h, new THREE.MeshBasicMaterial({ color: '#030203' }), 'head'); } } // unlit depth of the nostrils

  /* eyes: dark brown, lighter toward the bottom where light pools, with a clear bulging cornea */
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x2 = cv.getContext('2d'), RI = 192;
  x2.fillStyle = '#6d5b52'; x2.fillRect(0, 0, 512, 512); let gr = x2.createRadialGradient(256, 256, RI - 4, 256, 256, 256); gr.addColorStop(0, '#120a08'); gr.addColorStop(0.16, '#4a3934'); gr.addColorStop(0.45, '#8a706a'); gr.addColorStop(1, '#7a5d57'); x2.fillStyle = gr; x2.fillRect(0, 0, 512, 512);
  x2.save(); x2.beginPath(); x2.arc(256, 256, RI, 0, 7); x2.clip(); gr = x2.createLinearGradient(0, 56, 0, 456); gr.addColorStop(0, '#0c0605'); gr.addColorStop(0.45, '#170b07'); gr.addColorStop(0.72, COAT.eyeWarm); gr.addColorStop(0.92, '#43230f'); gr.addColorStop(1, '#2b150c'); x2.fillStyle = gr; x2.fillRect(0, 0, 512, 512);
  const R = rng(3); for (let i = 0; i < 620; i++) { const a = R() * 6.283, r0 = 74 + R() * 24, r1 = 106 + R() * 58, up = mix(0.30, 1, sstep(-0.7, 0.8, Math.sin(a))); x2.strokeStyle = R() > 0.45 ? `rgba(132,78,42,${0.13 * up})` : 'rgba(10,4,2,.26)'; x2.lineWidth = 0.7 + 1.5 * R(); x2.beginPath(); x2.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0); x2.lineTo(256 + Math.cos(a + 0.03) * r1, 256 + Math.sin(a + 0.03) * r1); x2.stroke(); }
  gr = x2.createRadialGradient(256, 256, RI * 0.80, 256, 256, RI); gr.addColorStop(0, '#0a040200'); gr.addColorStop(1, '#0a0402f0'); x2.fillStyle = gr; x2.fillRect(0, 0, 512, 512); gr = x2.createRadialGradient(256, 256, 72, 256, 256, 92); gr.addColorStop(0, '#040202'); gr.addColorStop(1, '#04020200'); x2.fillStyle = gr; x2.fillRect(0, 0, 512, 512); x2.fillStyle = '#040202'; x2.beginPath(); x2.arc(256, 256, 74, 0, 7); x2.fill(); x2.restore();
  const etex = new THREE.CanvasTexture(cv); etex.colorSpace = THREE.SRGBColorSpace; etex.anisotropy = 4;
  const er = EYE.r * EU, eg = new THREE.SphereGeometry(er, 64, 48); { const p = eg.attributes.position, uv = eg.attributes.uv; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) / er; z >= -1e-5 ? uv.setXY(i, 0.5 + p.getX(i) / er / 2, 0.5 + p.getY(i) / er / 2) : uv.setXY(i, 0.01, 0.01); const k = 1 + 0.035 * sstep(0.62, 0.95, z); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } eg.computeVertexNormals(); }
  const eyeM = new THREE.MeshPhysicalMaterial({ map: etex, roughness: 0.6, specularIntensity: 0.0, clearcoat: 1, clearcoatRoughness: 0.025, emissive: '#ffffff', emissiveMap: etex, emissiveIntensity: 0.10 }); wet.push(eyeM);
  const eyes = {}, rimM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, specularIntensity: 0.45, clearcoat: 0.22, clearcoatRoughness: 0.3 }), shM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }); rimM.onBeforeCompile = lidShader; shM.onBeforeCompile = lidShader; wet.push(rimM);
  const [e1, e2, e3] = H.EYE_AXES, onEye = (S, ex, ey, rad, floor = 0) => { const ez = Math.max(floor, Math.sqrt(Math.max(1e-5, rad * rad - ex * ex - ey * ey))), p = EYE.c.map((c, i) => c + ex * e1[i] + ey * e2[i] + ez * e3[i]); p[0] *= S; return V(hp(p)); };
  const lidAttr = (g, S, ex) => { const p = g.attributes.position, a = new Int8Array(p.count); for (let i = 0; i < p.count; i++) { const [hx, hy, hz] = H.toEU(p.getX(i), p.getY(i), p.getZ(i)); a[i] = clamp((H.lidAngle(Math.abs(hx), hy, hz) / 1.5) * 127, -127, 127); } g.setAttribute('aLid', new THREE.BufferAttribute(a, 1, true)); };
  for (const [s, S] of [['L', 1], ['R', -1]]) {
    const g = new THREE.Group(); g.position.set(...mir(S, EYE.c)); g.rotation.y = S * EYE.yaw; attach(g, 'head'); const ball = new THREE.Mesh(eg, eyeM); ball.receiveShadow = true; g.add(ball); eyes[s] = { g, ball };
    { const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(H.LID_LINE.map(([a, b]) => onEye(S, a * 1.0, b * 1.0, EYE.r + 0.0050, 0.060)), true, 'centripetal'), 150, 0.0050 * EU, 8, true); lidAttr(t, S); const q = t.attributes.position, c = []; for (let i = 0; i < q.count; i++) { const [hx, hy, hz] = H.toEU(q.getX(i), q.getY(i), q.getZ(i)), [ex, ey] = H.eyeLocal(Math.abs(hx), hy, hz), lo = sstep(-0.02, -0.075, ey); c.push(...lerp3(lerp3(C.lip, [0.004, 0.003, 0.003], 0.5), lerp3(C.lidSkin, C.skin, 0.10), lo * 0.62)); } t.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); rigid(t, rimM, 'head'); } // moist lid margin: black above, mauve-grey below
    { const pos = [], col = [], id = [], L = H.LID_LINE, n = L.length, K = 6, M = n * 6, pt = (u) => { const i = Math.floor(u) % n, f = u - Math.floor(u), a = L[i], b = L[(i + 1) % n]; return [mix(a[0], b[0], f), mix(a[1], b[1], f)]; }; // soft shadow the lids drop on the eyeball
      for (let i = 0; i < M; i++) { const [a, b] = pt((i / M) * n), top = sstep(-0.06, 0.09, b); for (let k = 0; k < K; k++) { const f = 1 - (k / (K - 1)) * mix(0.20, 0.50, top), p = onEye(S, a * f, b * f, EYE.r * 1.038 + 0.0015); pos.push(p.x, p.y, p.z); col.push(0.02, 0.012, 0.01, (1 - k / (K - 1)) ** 1.6 * mix(0.55, 0.92, top)); } }
      for (let i = 0; i < M; i++) for (let k = 0; k < K - 1; k++) { const a = i * K + k, b = ((i + 1) % M) * K + k; S > 0 ? id.push(a, a + 1, b, b, a + 1, b + 1) : id.push(a, b, a + 1, b, b + 1, a + 1); }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); q.setIndex(id); lidAttr(q, S); rigid(q, shM, 'head').renderOrder = 1; }
  }

  /* tongue: broad and soft, lying in the lower jaw */
  const TN = 36, TM = 15, tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TN * TM * 2 * 3), 3));
  { const id = []; for (let l = 0; l < 2; l++) for (let i = 0; i < TN - 1; i++) for (let k = 0; k < TM - 1; k++) { const o = l * TN * TM + i * TM + k; l ? id.push(o, o + TM, o + 1, o + 1, o + TM, o + TM + 1) : id.push(o, o + 1, o + TM, o + 1, o + TM + 1, o + TM); } tg.setIndex(id);
    const c = []; for (let l = 0; l < 2; l++) for (let i = 0; i < TN; i++) for (let k = 0; k < TM; k++) { const s = i / (TN - 1), q = mix(0.10, 1, sstep(0.20, 0.70, s)) * (1 - 0.22 * Math.exp(-((((k / (TM - 1)) * 2 - 1) * 6) ** 2))) * (0.95 + 0.1 * nz(s, k * 0.1, l, 30)); c.push(q, q * 0.98, q); } tg.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
  const tongue = new THREE.Mesh(tg, new THREE.MeshPhysicalMaterial({ color: COAT.tongue, vertexColors: true, roughness: 0.40, specularIntensity: 0.35, side: THREE.DoubleSide })); tongue.receiveShadow = true; tongue.frustumCulled = false; bones.jaw.add(tongue); const J = V(JOINTS.jaw[1]);
  const setTongue = (out, sway = 0, open = 0) => { // out: 0 resting in the mouth, 1 lolling over the lip; it arches up a little as the mouth opens
    const a = tg.attributes.position.array, L = 0.640 + 0.48 * out, ds = L / (TN - 1); let z = -0.16, y = H.lipY(z) - 0.04, ang = 0; const zLip = 0.52;
    for (let i = 0; i < TN; i++) {
      const s = i / (TN - 1), wd = 0.158 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (s - 0.60) / 0.40), 2.0))) * mix(1.0, mix(0.94, 0.84, out), sstep(0.35, 0.8, s)) + 0.002;
      for (let k = 0; k < TM; k++) { const u = (k / (TM - 1)) * 2 - 1, e = Math.sqrt(Math.max(0, 1 - u * u)), groove = -0.017 * Math.exp(-u * u * 22) * sstep(1.0, 0.80, s), up = -0.010 * u * u; for (let l = 0; l < 2; l++) { const arch = 0.075 * open * Math.sin(Math.PI * clamp(s * 1.15)) , th = (l ? -0.034 : 0.044) * e * mix(1, 0.75, sstep(0.75, 1, s)) + arch + (l ? 0 : groove) + up, [yy, zz] = H.turnJaw(y + th * Math.cos(ang), z + th * Math.sin(ang), H.JAW_OPEN), p = hp([0, yy, zz]), o = (l * TN * TM + i * TM + k) * 3; a[o] = (u * wd + sway * 5 * s * s * out) * EU; a[o + 1] = p[1] - J.y; a[o + 2] = p[2] - J.z; } }
      if (z < zLip) { const y1 = H.lipY(z + ds) - 0.022; ang = Math.atan2(y - y1, ds); y = y1; z += ds; } else { ang = Math.min(1.40, ang + out * 0.24); y -= Math.sin(ang) * ds; z += Math.cos(ang) * ds; }
    }
    tg.attributes.position.needsUpdate = true; tg.computeVertexNormals();
  };
  setTongue(0);

  /* soft contact shadows under each paw and the belly */
  { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), q = k.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.45, '#999'); q.addColorStop(1, '#000'); k.fillStyle = q; k.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c), mk = (w, h, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#0a0604', alphaMap: t, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.004; root.add(m); return m; };
    root.userData.contact = { FL: mk(0.17, 0.21, 0.8), FR: mk(0.17, 0.21, 0.8), HL: mk(0.17, 0.21, 0.8), HR: mk(0.17, 0.21, 0.8), body: mk(0.52, 1.05, 0.5) }; }
  /* whiskers, rooted in the rows of dots on the muzzle */
  { const pts = [], Rn = rng(8), strand = (a, d, L, w) => { const sd = new THREE.Vector3().crossVectors(d, V([0.2, 0.3, 1])).normalize(), at = (u) => { const q = a.clone().addScaledVector(d, L * u); q.y -= L * 0.26 * u * u; return q; }; for (let k = 0; k < 7; k++) { const u0 = k / 7, u1 = (k + 1) / 7, A = at(u0), B = at(u1), q = [A.clone().addScaledVector(sd, w * (1 - u0)), A.clone().addScaledVector(sd, -w * (1 - u0)), B.clone().addScaledVector(sd, w * (1 - u1)), B.clone().addScaledVector(sd, -w * (1 - u1))]; for (const i of [0, 1, 2, 1, 3, 2]) pts.push(q[i].x, q[i].y, q[i].z); } };
    const surf = (y, z) => { let x = 0.30; for (let k = 0; k < 24; k++) x -= H.headForm(x, y, z) * 0.8; return x; };
    for (const S of [1, -1]) { for (const [z, y] of whiskerRoots) { if (Rn() < 0.60) continue; strand(V(hp([S * (surf(y, z) - 0.01), y, z])), V([S * (0.80 + 0.25 * Rn()), -0.32 + 0.40 * Rn(), 0.22 - 0.85 * Rn()]).normalize(), 0.024 + 0.044 * Rn(), 0.00013); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.computeVertexNormals(); rigid(g, new THREE.MeshStandardMaterial({ color: '#e9e2da', side: THREE.DoubleSide, roughness: 0.5 }), 'head'); }

  /* collar: marched outward until it just touches the neck, so it always fits */
  const nA = COLLAR.at, nAx = COLLAR.axis, u1 = V([1, 0, 0]), u2 = new THREE.Vector3().crossVectors(nAx, u1).normalize(), ring = [], NS = 96;
  for (let i = 0; i < NS; i++) { const a = (i / NS) * Math.PI * 2, d = u1.clone().multiplyScalar(Math.cos(a)).addScaledVector(u2, Math.sin(a)); let r = 0.05; for (let k = 0; k < 80; k++) { const q = nA.clone().addScaledVector(d, r), dd = bodySdf(q.x, q.y, q.z); if (dd > 0.0030) break; r += Math.max(0.0008, 0.0025 - dd); } ring.push({ d, r }); }
  const rs = ring.map((q, i) => { let s = 0; for (let k = -4; k <= 4; k++) s += ring[(i + k + NS) % NS].r; return s / 9 + mix(-0.024, 0.0012, sstep(0.50, 0.70, q.d.z * 0.80 - q.d.y * 0.60)); }); // clear at the throat, then it dives under the ruff
  { const prof = [[-0.0075, -0.004], [-0.0075, 0.0012], [-0.0064, 0.0022], [0, 0.0026], [0.0064, 0.0022], [0.0075, 0.0012], [0.0075, -0.004]], n = prof.length, p = [], c = [], id = [], hex = (h) => { const q = new THREE.Color(h); return [q.r, q.g, q.b]; }, red = hex('#8f1f1d'), blk = hex('#151212'); for (let i = 0; i < NS; i++) prof.forEach(([s0, o], k) => { const s = s0 * mix(0.30, 1, sstep(0.60, 0.88, ring[i].d.z * 0.80 - ring[i].d.y * 0.60)), q = nA.clone().addScaledVector(ring[i].d, rs[i] + o).addScaledVector(nAx, s); p.push(q.x, q.y, q.z); c.push(...lerp3(red, blk, k === 0 || k === n - 1 ? 1 : sstep(-0.04, 0.08, nz(i * 0.0092, k * 0.007, 3, 92)))); }); for (let i = 0; i < NS; i++) for (let k = 0; k < n - 1; k++) { const a = i * n + k, b = ((i + 1) % NS) * n + k; id.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: THREE.DoubleSide })); m.receiveShadow = m.castShadow = true; attach(m, 'neck'); }
  /* bone-shaped tag engraved with her name */
  let fi = 0; ring.forEach((r, i) => { if (r.d.z - r.d.y > ring[fi].d.z - ring[fi].d.y) fi = i; });
  const tag = new THREE.Group(); tag.position.copy(nA).addScaledVector(ring[fi].d, rs[fi] + 0.008).addScaledVector(nAx, -0.010); attach(tag, 'neck');
  { const Wd = 0.028, Ht = 0.0122, rr = 0.0083, sh = new THREE.Shape(), pts = []; for (let i = 0; i <= 160; i++) { const a = (i / 160) * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a); let r = 0; for (let t = 0; t < 0.06; t += 0.0004) { const px = Math.abs(dx * t), py = Math.abs(dy * t); if (Math.min(Math.max(px - Wd * 0.62, py - Ht * 0.55), Math.hypot(px - Wd * 0.66, py - 0.0068) - rr) < 0) r = t; } pts.push(new THREE.Vector2(dx * r, dy * r)); } sh.setFromPoints(pts);
    const mb = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.002, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 2 }), new THREE.MeshPhysicalMaterial({ color: '#23222a', roughness: 0.3, metalness: 0.6, clearcoat: 0.6 })); mb.castShadow = true;
    const c = document.createElement('canvas'); c.width = 512; c.height = 160; const k = c.getContext('2d'); k.fillStyle = '#fff'; k.font = '700 118px "DejaVu Sans","Arial Rounded MT Bold",Arial,sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('PRANA', 256, 86, 480); const tx = new THREE.CanvasTexture(c); tx.anisotropy = 4;
    const tp = new THREE.Mesh(new THREE.PlaneGeometry(0.0405, 0.0127), new THREE.MeshStandardMaterial({ color: '#f3dcae', alphaMap: tx, transparent: true, roughness: 0.35, metalness: 0.3, emissive: '#e8c98f', emissiveIntensity: 0.18 })); tp.position.z = 0.0040;
    const rg = new THREE.Mesh(new THREE.TorusGeometry(0.0066, 0.0009, 8, 28), new THREE.MeshStandardMaterial({ color: '#d5cbb6', metalness: 0.9, roughness: 0.3 })); rg.rotation.y = 0.9; rg.position.set(0, -0.001, 0.005); const pl = new THREE.Group(); pl.position.set(0, -0.0185, 0.011); pl.add(mb, tp); tag.add(rg, pl); }
  const setEnv = (tex, k = 1) => { for (const m of wet) { m.envMap = tex; m.envMapIntensity = k; m.needsUpdate = true; } };
  return { root, bones, eyes, setTongue, setEnv, tag, hairs, legs: LEG };
}
