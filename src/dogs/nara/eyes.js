// Nara's eyes. A copy of Prana's (../../eyes.js); places that differ are marked NARA: heights over the lids are asked on the form (formField), brown iris, black lids, a paler white of the eye.
import * as THREE from 'three';
import * as H from './head.js';
import { EU, EYE, hp } from './head.js';
import { clamp, mix, sstep, noise3 } from '../../sdf.js';
import { C, lerp3 } from './coat.js';

const nz = (x, y, z, f) => noise3(x * f, y * f, z * f), [e1, e2, e3] = H.EYE_AXES;
const at = (S, ex, ey, rad, floor = 0) => { const ez = Math.max(floor, Math.sqrt(Math.max(1e-5, rad * rad - ex * ex - ey * ey))), p = EYE.c.map((c, i) => c + ex * e1[i] + ey * e2[i] + ez * e3[i]); p[0] *= S; return hp(p); }; // a point above the eyeball, in her resting pose

/* evenly spaced points along the opening, with the outward direction at each */
const RIM = (() => {
  const L = H.LID_LINE, n = L.length, g = (i) => L[(i + n) % n], P = []; for (let i = 0; i < n; i++) for (let k = 0; k < 24; k++) { const t = k / 24, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), q = (m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t); P.push([q(0), q(1)]); }
  const M = 320, D = [0]; for (let i = 1; i <= P.length; i++) D.push(D[i - 1] + Math.hypot(P[i % P.length][0] - P[i - 1][0], P[i % P.length][1] - P[i - 1][1])); const o = []; let j = 0; for (let i = 0; i < M; i++) { const s = (i / M) * D[P.length]; while (D[j + 1] < s) j++; const t = (s - D[j]) / (D[j + 1] - D[j] || 1), a = P[j % P.length], b = P[(j + 1) % P.length]; o.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]); }
  return o.map(([x, y]) => { const e = 0.004, a = H.openingField(x + e, y) - H.openingField(x - e, y), b = H.openingField(x, y + e) - H.openingField(x, y - e), l = Math.hypot(a, b) || 1; return { x, y, nx: a / l, ny: b / l, up: sstep(-0.055, 0.045, y), inner: sstep(-0.104, -0.122, x) * sstep(0.01, -0.02, y) }; }).map((q, i, A) => { let nx = 0, ny = 0; for (let k = -6; k <= 6; k++) { const r = A[(i + k + M) % M]; nx += r.nx; ny += r.ny; } const l = Math.hypot(nx, ny) || 1; return { ...q, nx: nx / l, ny: ny / l }; });
})();

// how high the skin of the lids stands above the eyeball, just outside the opening
{ const [a, b, c] = H.EYE_AXES, height = (x, y) => { let z = 0.30; for (let k = 0; k < 400; k++) { const p = EYE.c.map((v, j) => v + x * a[j] + y * b[j] + z * c[j]), d = H.formField(p[0], p[1], p[2]); if (d < 0.0004) return Math.hypot(x, y, z) - EYE.r; z -= Math.max(0.0008, d * 0.6); if (z < 0) break; } return 0.030; };
  const T = RIM.map((q) => [0.0125, 0.0145, 0.0190].map((o) => height(q.x + q.nx * o, q.y + q.ny * o))), M = RIM.length; RIM.forEach((q, i) => { q.top = [0, 1, 2].map((j) => { let s = 0; for (let k = -8; k <= 8; k++) s += T[(i + k + M) % M][j]; return s / 17; }); }); }

const pebbled = (m, shut = { value: 0 }) => { m.userData.shut = shut; m.onBeforeCompile = (s) => { s.uniforms.uShut = shut; // shut: 0 open … 1 closed; the moist inner edge disappears where the lids meet
  s.vertexShader = 'attribute vec3 rest; varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = rest;');
  s.fragmentShader = `varying vec3 vRest; uniform float uShut;
    float pH(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float pN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(pH(i), pH(i + vec3(1,0,0)), f.x), mix(pH(i + vec3(0,1,0)), pH(i + vec3(1,1,0)), f.x), f.y), mix(mix(pH(i + vec3(0,0,1)), pH(i + vec3(1,0,1)), f.x), mix(pH(i + vec3(0,1,1)), pH(i + vec3(1,1,1)), f.x), f.y), f.z); }
    vec3 pG(vec3 p) { const vec2 e = vec2(0.35, 0.0); return vec3(pN(p + e.xyy) - pN(p - e.xyy), pN(p + e.yxy) - pN(p - e.yxy), pN(p + e.yyx) - pN(p - e.yyx)); }
  ` + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= mix(1.0, 0.16, uShut * smoothstep(0.02, 0.16, vColor.g));').replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
    { vec3 g = 0.75 * pG(vRest * 1500.0) + 0.45 * pG(vRest * 3300.0); normal = normalize(normal + 0.60 * (g - normal * dot(g, normal))); clearcoatNormal = normalize(clearcoatNormal + 0.75 * (g - clearcoatNormal * dot(g, clearcoatNormal))); }`)
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat *= mix(0.16, 1.0, smoothstep(0.03, 0.20, vColor.g)) * (1.0 - 0.8 * uShut);'); }; return m; }; // moist where the skin is pale, dry above

function sweep(S, rows, colour) { // rows: functions of a rim point -> [offset outward, radius above the eyeball]
  const M = RIM.length, K = rows.length, P = [], c = [], I = []; for (const q of RIM) rows.forEach((f, k) => { const [o, r] = f(q); P.push(...at(S, q.x + q.nx * o, q.y + q.ny * o, EYE.r + r, 0.030)); c.push(...colour(q, k)); });
  for (let i = 0; i < M; i++) for (let k = 0; k < K - 1; k++) { const a = i * K + k, b = ((i + 1) % M) * K + k; S > 0 ? I.push(a, a + 1, b, b, a + 1, b + 1) : I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return { position: g.attributes.position.array, normal: g.attributes.normal.array, index: Uint32Array.from(I), color: Float32Array.from(c) };
}

/* ------------------------------------------------------------ eyeball -- */
const EYE_FRAG = `
  vec3 eP = vEye, eN = normalize(vEyeN), eV = normalize(vEyeV); float eR = length(eP.xy), eRho = 9.0; vec3 eBase = normalize(vNormal);
  // look through the cornea: bend the line of sight, then find where it meets the iris behind it
  vec3 eD = refract(-eV, eN, 0.745); float eT = (IRIS_Z - eP.z) / min(eD.z, -0.05); vec2 eQ = eP.xy + eD.xy * max(eT, 0.0); eRho = length(eQ) / IRIS_R; float eA = atan(eQ.y, eQ.x);
  float eF = 0.55 * eNoise(vec2(eA * 26.0, eRho * 2.2)) + 0.30 * eNoise(vec2(eA * 61.0 + 4.0, eRho * 3.1)) + 0.15 * eNoise(vec2(eA * 9.0, eRho * 7.0));
  float eCol = smoothstep(0.50, 0.58, eRho + 0.05 * eF) , eLim = smoothstep(0.74, 1.02, eRho);
  vec3 eIris = mix(vec3(0.0070, 0.0036, 0.0025), vec3(0.0300, 0.0122, 0.0062), 0.30 + 0.60 * eF) /* NARA: brown (macro_front, in_arms_34) */; eIris = mix(eIris * 1.22, eIris, eCol); eIris *= 0.86 * (0.84 + 0.32 * eF) * (0.42 + 1.05 * smoothstep(0.45, -0.85, eQ.y / IRIS_R)); eIris = mix(eIris, vec3(0.0062, 0.0042, 0.0040), eLim * 0.90); // dark brown, fibrous, warmest low down where light pools
  float ePup = smoothstep(uPupil + 0.150, uPupil - 0.110, eRho + 0.030 * (eF - 0.5)); eIris = mix(eIris, vec3(0.0044, 0.0036, 0.0036), ePup);
  // white of the eye: creamy grey, pinker and darker toward the corners, with a few fine vessels
  float eVein = smoothstep(0.80, 0.97, 1.0 - abs(eNoise(vec2(atan(eP.y, eP.x) * 7.0 + 2.0 * eNoise(eP.xy * 14.0), eR * 9.0)) * 2.0 - 1.0)) * smoothstep(0.80, 0.98, eR);
  float eNasal = smoothstep(0.15, 0.75, -eP.x * uSide); vec3 eWhite = mix(mix(vec3(0.045, 0.034, 0.032), vec3(0.250, 0.235, 0.235), eNasal), vec3(0.030, 0.021, 0.021), smoothstep(0.84, 1.0, eR)); // brown beside the iris, pale only toward the nose
  eWhite = mix(eWhite, vec3(0.26, 0.070, 0.060), 0.40 * eVein);
  float eIn = smoothstep(LIMBUS + 0.030, LIMBUS - 0.035, eR) * step(0.0, eP.z); diffuseColor.rgb = mix(eWhite * 0.80, eIris, eIn);
  diffuseColor.rgb *= mix(1.0, 0.28, smoothstep(0.075, 0.0, abs(eR - LIMBUS)));
`;
export function makeEyes(attach) {
  const er = EYE.r * EU, g = new THREE.SphereGeometry(1, 72, 56); g.rotateX(Math.PI / 2); // poles front and back: round pupils, no pinching at the sides
  const limbus = EYE.iris / EYE.r, p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), r = Math.hypot(p.getX(i), p.getY(i)), b = z > 0 ? 0.055 * sstep(limbus + 0.05, limbus * 0.35, r) - 0.010 * Math.exp(-(((r - limbus) / 0.05) ** 2)) : 0, k = 1 + b; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, z * k); } g.computeVertexNormals(); { const n = g.attributes.normal, W = 73; for (let j = 0; j <= 56; j++) { if (j === 0 || j === 56) { for (let i = 0; i < W; i++) n.setXYZ(j * W + i, 0, 0, Math.sign(p.getZ(j * W + i))); continue; } const a = j * W, b = a + 72, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } } g.scale(er, er, er); // no seam in the reflections
  const uPupil = { value: 0.56 }, material = (S) => { const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.55, specularIntensity: 0.25, clearcoat: 1, clearcoatRoughness: 0.018, ior: 1.376 }), uSide = { value: S };
  m.onBeforeCompile = (s) => {
    s.uniforms.uPupil = uPupil; s.uniforms.uSide = uSide;
    s.vertexShader = 'varying vec3 vEye, vEyeN, vEyeV; varying mat3 vEyeM;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vEye = position / ${er.toFixed(6)}; vEyeN = normal; vEyeV = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz - position; vEyeM = normalMatrix;`);
    s.fragmentShader = `varying vec3 vEye, vEyeN, vEyeV; varying mat3 vEyeM; uniform float uPupil, uSide;
      #define IRIS_Z 0.600
      #define IRIS_R ${(limbus * 0.985).toFixed(4)}
      #define LIMBUS ${limbus.toFixed(4)}
      float eHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float eNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(eHash(i), eHash(i + vec2(1, 0)), f.x), mix(eHash(i + vec2(0, 1)), eHash(i + vec2(1, 1)), f.x), f.y); }
    ` + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + EYE_FRAG)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 q = normalize(vec3(-eQ * 0.62, 1.0)); vec3 w = normalize(vEyeM * q); normal = normalize(mix(normal, w, eIn)); } // the iris is a shallow bowl: light pools on the side away from the lamp`);
  }; return m; }, wet = [];
  const eyes = {};
  for (const [s, S] of [['L', 1], ['R', -1]]) {
    const G = new THREE.Group(); G.position.set(...hp([S * EYE.c[0], EYE.c[1], EYE.c[2]])); G.rotation.y = S * EYE.yaw; attach(G, 'head'); G.userData.nara = true;
    const m = material(S), ball = new THREE.Mesh(g, m); wet.push(m); ball.receiveShadow = true; ball.scale.setScalar(H.EYE_SIZE); m.userData.env = 0.42; /* NARA: small clear glints, no grey veil over the pupil */ G.add(ball); eyes[s] = { g: G, ball };
  }
  return { eyes, wet, uPupil };
}

/* ------------------------------------------------- what surrounds them -- */
export function eyePieces() { // pieces for the deforming surface: lid margins, tear line, tear duct, shade under the lids
  const out = [], [rimM, rimR] = [0, 1].map(() => pebbled(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.60, specularIntensity: 0.32, clearcoat: 0.22, clearcoatRoughness: 0.36, side: THREE.DoubleSide }))), tearM = new THREE.MeshPhysicalMaterial({ color: '#000000', roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), ductM = pebbled(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, specularIntensity: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.22, side: THREE.DoubleSide })), shM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  // measured on nine photographs: a black line of lashes above; below, right beside the eyeball, a pale moist line, paler still in the inner corner, then thinly haired mauve-brown skin
  const black = [0.0080, 0.0055, 0.0052], flesh = [0.018, 0.010, 0.010], pale = [0.042, 0.034, 0.035], skinLow = [0.020, 0.0145, 0.014], crestUp = [0.0140, 0.0095, 0.0085], skinUp = [0.026, 0.017, 0.015] /* NARA: black rims, only a faint wet line below */;
  for (const S of [1, -1]) {
    const n = S > 0 ? 'L' : 'R';
    // the margin itself: from the wet contact with the eyeball up over a soft rounded edge, and a little way out over the skin, so its line is smooth from every side
    const A = 9, K = A + 4, prof = (k) => (q) => { const m = 0.0082, h = q.top; if (k === 0) return [-0.0045, 0.0008]; if (k === 1) return [0.0012, 0.0050]; if (k < A + 2) { const a = ((k - 1) / A) * Math.PI * 0.5; return [mix(0.0012, m, 1 - Math.cos(a)) + 0.0012 * Math.sin(2 * a), mix(0.0050, h[0] + 0.0014, Math.sin(a))]; } return k === A + 2 ? [0.0145, h[1] + 0.0010] : [0.0190, h[2] - 0.0050]; };
    out.push({ name: 'lid' + n, bone: 'head', jaw: 0, material: S > 0 ? rimM : rimR, order: 1, receive: true, ...sweep(S, Array.from({ length: K }, (_, k) => prof(k)), (q, k) => {
      const t = clamp((k - 1) / A), far = k > A + 1 ? (k - A - 1) / 2 : 0, lo = sstep(0.62, 0.20, q.up), p1 = nz(q.x + 0.013 * k, q.y, S * 5, 150), p2 = nz(q.x, q.y + 0.011 * k, S, 48), line = sstep(0.42, 0.74, t + 0.12 * p2), light = clamp(0.80 + 0.45 * nz(q.x, q.y, S * 3, 30) + 0.30 * p1 + 0.30 * q.inner) * (1 - 0.45 * sstep(0.055, 0.085, q.x));
      const low = lerp3(lerp3(lerp3(black, flesh, sstep(0.02, 0.18, t)), lerp3(skinLow, pale, light), line), skinLow, far), up = lerp3(lerp3(black, crestUp, t), skinUp, far); return lerp3(up, low, lo).map((c) => c * (1 + 0.16 * p1 + 0.10 * p2)); }) });
    // a thin meniscus of tears along the lower lid
    out.push({ name: 'tear' + n, bone: 'head', jaw: 0, material: tearM, order: 3, receive: false, ...sweep(S, [[-0.0085, 0.0012], [-0.0058, 0.0022], [-0.0028, 0.0046], [0.0004, 0.0084]].map(([o, r]) => (q) => { const k = (1 - sstep(0.15, 0.55, q.up)) * (1 - 0.5 * sstep(0.10, 0.60, q.inner)) * sstep(-0.22, 0.18, nz(q.x, q.y, S * 2, 26) + 0.5 * nz(q.x, q.y, S, 70)); return [mix(0.004, o, k), mix(-0.004, r, k)]; }), () => [0, 0, 0]) });
    // soft shadow the lids and lashes drop on the eyeball, deepest under the upper lid
    { const K = 7, rows = Array.from({ length: K }, (_, k) => (q) => { const f = k / (K - 1); return [-f * mix(0.016, 0.052, q.up) + 0.002, 0.0100]; }), s = sweep(S, rows, () => [0, 0, 0]), c = []; for (const q of RIM) for (let k = 0; k < K; k++) c.push(0.006, 0.004, 0.005, (1 - k / (K - 1)) ** 1.5 * mix(0.50, 0.86, q.up)); out.push({ name: 'lidshade' + n, bone: 'head', jaw: 0, material: shM, order: 2, receive: false, ...s, color: null, extra: { color: [Float32Array.from(c), 4] } }); }
    // tear duct: a small moist pink bump in the inner corner, with the edge of the third eyelid beside it
    { const g = new THREE.SphereGeometry(1, 18, 14), pos = g.attributes.position, P = [], N = [], c = []; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), b = 1 + 0.10 * nz(x, y, z, 2.2), ex = -0.1175 + x * 0.0170 * b, ey = -0.0535 + y * 0.0165 * b + 0.45 * x * 0.0170; P.push(...at(S, ex, ey, EYE.r - 0.0050 + 0.0062 * z * b, 0.02)); c.push(...lerp3([0.050, 0.034, 0.034], [0.150, 0.108, 0.106], clamp(sstep(-0.4, 0.8, -x) + 0.35 * nz(x, y, z, 3)))); }
      const id = Array.from(g.index.array); if (S < 0) for (let k = 0; k < id.length; k += 3) { const t = id[k]; id[k] = id[k + 1]; id[k + 1] = t; } const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); h.setIndex(id); h.computeVertexNormals(); out.push({ name: 'duct' + n, bone: 'head', jaw: 0, lid: 0, material: ductM, position: h.attributes.position.array, normal: h.attributes.normal.array, index: Uint32Array.from(id), color: Float32Array.from(c) }); }
  }
  rimM.userData.env = rimR.userData.env = 0.30; tearM.userData.env = 0.50; ductM.userData.env = 0.42;
  return { pieces: out, wet: [rimM, rimR, tearM, ductM], shut: { L: rimM.userData.shut, R: rimR.userData.shut } };
}
export { RIM, at as onEye };
