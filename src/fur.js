// Turns the bare sculpt into skin plus individually modelled hairs.
import * as THREE from 'three';
import { clamp, mix, sstep, rng, noise3 } from './sdf.js';
import { coat, weights, lerp3 } from './coat.js';
import { lidAngle, toEU, EYE, EYE_AXES, hp, EU } from './head.js';
import { bodySdf } from './body.js';
import { FUR } from './config.js';

const LID_RANGE = 1.5; // lid angles are stored as signed bytes
function occlusion(p, n) { let o = 0, w = 1; for (const d of [0.010, 0.024, 0.050, 0.090]) { o += w * clamp((d - bodySdf(p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d)) / d); w *= 0.72; } return clamp(1 - 0.42 * o, 0.22, 1); }

// evaluates the coat at every vertex and joins the parts into one surface
export function dress(parts, NAMES, nearCollar) {
  let nv = 0, ni = 0; for (const p of parts) { nv += p.position.length / 3; ni += p.index.length; }
  const o = { P: new Float32Array(nv * 3), N: new Float32Array(nv * 3), I: new Uint32Array(ni), grow: new Uint8Array(ni / 3), skin: new Float32Array(nv * 3), tan: new Float32Array(nv * 3), white: new Float32Array(nv * 3), W: new Float32Array(nv), len: new Float32Array(nv), dens: new Float32Array(nv), lift: new Float32Array(nv), comb: new Float32Array(nv * 3), lid: new Float32Array(nv), calm: new Float32Array(nv), si: new Uint16Array(nv * 4), sw: new Float32Array(nv * 4) };
  let v0 = 0, t0 = 0;
  for (const part of parts) {
    const { position: P, normal: N, index: I } = part, n = P.length / 3; o.P.set(P, v0 * 3); o.N.set(N, v0 * 3);
    for (let i = 0; i < n; i++) {
      const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], nn = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], q = coat(...p, nn), ao = mix(occlusion(p, nn), 1, Math.min(0.85, 0.30 * q.soft + 0.16 * q.calm + 0.55 * q.lit)), k = v0 + i, base = q.skin || lerp3(q.tan, q.white, q.W), sh = mix(ao, 1, 0.22) * (q.skin ? 1 : 0.80);
      for (let c = 0; c < 3; c++) { o.skin[k * 3 + c] = base[c] * sh; o.tan[k * 3 + c] = q.tan[c] * mix(ao, 1, 0.22); o.white[k * 3 + c] = q.white[c] * mix(ao, 1, 0.22); o.comb[k * 3 + c] = q.comb[c]; }
      o.W[k] = q.W; o.calm[k] = q.calm; o.len[k] = q.len * nearCollar(p, nn); o.dens[k] = q.dens; o.lift[k] = q.lift; const [hx, hy, hz] = toEU(...p); o.lid[k] = lidAngle(Math.abs(hx), hy, hz);
      weights(...p, NAMES).forEach(([b, w], e) => { o.si[k * 4 + e] = b; o.sw[k * 4 + e] = w; });
    }
    for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; o.I[t0 + t] = I[t] + v0; o.I[t0 + t + 1] = I[t + 1] + v0; o.I[t0 + t + 2] = I[t + 2] + v0; o.grow[(t0 + t) / 3] = part.own((P[a] + P[b] + P[c]) / 3, (P[a + 1] + P[b + 1] + P[c + 1]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3) ? 1 : 0; }
    v0 += n; t0 += I.length;
  }
  return o;
}
export function skinGeometry(o) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(o.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(o.N, 3)); g.setAttribute('color', new THREE.BufferAttribute(o.skin, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(o.si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(o.sw, 4));
  g.setAttribute('aLid', new THREE.BufferAttribute(Int8Array.from(o.lid, (v) => (v / LID_RANGE) * 127), 1, true)); g.setIndex(new THREE.BufferAttribute(o.I, 1)); return g;
}

// hair strands: tapered blades, two segments, combed along the coat and drawn together into small locks
const hairWidth = (len) => mix(0.00027, FUR.width, sstep(0.006, 0.040, len));
export function growHair(o, density, seed) {
  const { P, N, I, grow, tan, white, W, len: LEN, dens, lift: LIFT, comb, lid, calm, si, sw } = o, T = I.length / 3, cdf = new Float64Array(T); let tot = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < T; t++) { if (grow[t]) { a.fromArray(P, I[t * 3] * 3); b.fromArray(P, I[t * 3 + 1] * 3).sub(a); c.fromArray(P, I[t * 3 + 2] * 3).sub(a); tot += (b.cross(c).length() / 2) * Math.min(dens[I[t * 3]], dens[I[t * 3 + 1]], dens[I[t * 3 + 2]]); } cdf[t] = tot; }
  const K = Math.round(tot * density), R = rng(seed), sp = new Float32Array(K * 15), sn = new Int8Array(K * 20), st = new Int8Array(K * 20), rt = new Int8Array(K * 20), sl = new Int8Array(K * 5), sc = new Float32Array(K * 15), ix = new Uint32Array(K * 9), ssi = new Uint16Array(K * 20), ssw = new Float32Array(K * 20);
  const order = new Uint32Array(K); for (let i = 0; i < K; i++) order[i] = i; for (let i = K - 1; i > 0; i--) { const q = (R() * (i + 1)) | 0, v = order[i]; order[i] = order[q]; order[q] = v; } // shuffled, so a shorter draw range is a thinner coat
  const p = new THREE.Vector3(), nn = new THREE.Vector3(), dir = new THREE.Vector3(), side = new THREE.Vector3(), q = new THREE.Vector3(), mid = new THREE.Vector3(), tip = new THREE.Vector3(), tg = new THREE.Vector3(), g = new THREE.Vector3(), sh = new THREE.Vector3(); let t = 0;
  const nz = (x, y, z, f) => noise3(x * f, y * f, z * f);
  for (let s = 0; s < K; s++) {
    const target = ((s + R()) / K) * tot; while (t < T - 1 && cdf[t] < target) t++;
    let r1 = R(), r2 = R(); if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; } const r0 = 1 - r1 - r2, i0 = I[t * 3], i1 = I[t * 3 + 1], i2 = I[t * 3 + 2], L3 = (A, k) => A[i0 * 3 + k] * r0 + A[i1 * 3 + k] * r1 + A[i2 * 3 + k] * r2, L1 = (A) => A[i0] * r0 + A[i1] * r1 + A[i2] * r2;
    p.set(L3(P, 0), L3(P, 1), L3(P, 2)); nn.set(L3(N, 0), L3(N, 1), L3(N, 2)).normalize(); const best = r0 > r1 && r0 > r2 ? i0 : r1 > r2 ? i1 : i2;
    const len = L1(LEN) * (0.70 + 0.5 * R()), fine = sstep(0.020, 0.008, len), cf = mix(58, 150, fine), e = 0.35 / cf, NN = (x, y, z) => nz(x, y, z, cf) + 0.8 * nz(x + 3, y, z, cf * 0.43), n0 = NN(p.x, p.y, p.z);
    g.set(NN(p.x + e, p.y, p.z) - n0, NN(p.x, p.y + e, p.z) - n0, NN(p.x, p.y, p.z + e) - n0).multiplyScalar(2.2 * (1 - 0.75 * L1(calm))); g.addScaledVector(nn, -g.dot(nn));
    dir.set(L3(comb, 0), L3(comb, 1), L3(comb, 2)).normalize(); const cm = 1 - 0.7 * L1(calm), wa = mix(0.20, 0.10, fine) * cm; dir.x += wa * nz(p.x, p.y, p.z, 24); dir.y += wa * nz(p.x + 7, p.y, p.z, 24); dir.z += wa * nz(p.x, p.y + 7, p.z, 24);
    dir.addScaledVector(nn, -dir.dot(nn)).normalize().addScaledVector(g, mix(0.24, 0.18, fine)); const jt = mix(0.26, 0.16, fine); dir.x += (R() - 0.5) * jt; dir.y += (R() - 0.5) * jt; dir.z += (R() - 0.5) * jt; dir.addScaledVector(nn, -dir.dot(nn)).normalize();
    side.crossVectors(nn, dir).normalize(); const roll = (R() - 0.5) * 1.3; side.addScaledVector(nn, Math.sin(roll)).normalize();
    const lf = L1(LIFT) * (0.70 + 0.6 * R());
    mid.copy(p).addScaledVector(nn, len * 0.40 * lf).addScaledVector(dir, len * 0.42); tip.copy(p).addScaledVector(nn, len * 0.52 * lf).addScaledVector(dir, len * 0.92).addScaledVector(g, len * 0.12 * (1 - fine)); tip.y -= len * 0.12 * (1 - fine); tg.copy(tip).sub(p).normalize();
    sh.copy(nn).addScaledVector(g, -mix(0.17, 0.14, fine)).normalize(); // light the little locks, not a smooth ball
    const wd = hairWidth(len) * (0.7 + 0.6 * R()), wq = L1(W) + 0.44 * (R() - 0.5) + 0.16 * nz(p.x, p.y, p.z, 210), ww = sstep(0.36, 0.64, wq), pick = R(), br = (0.90 + 0.18 * R()) * (1 + 0.06 * cm * n0) * (ww < 0.5 ? (pick < 0.10 ? 0.82 : pick > 0.90 ? 1.10 : 1) : 1), root = mix(ww > 0.5 ? 0.76 : 0.66, 0.90, fine), cr = mix(L3(tan, 0), L3(white, 0), ww), cg = mix(L3(tan, 1), L3(white, 1), ww), cb = mix(L3(tan, 2), L3(white, 2), ww), ld = clamp((L1(lid) / LID_RANGE) * 127, -127, 127);
    const pts = [[p, -wd, root, -len * 0.05], [p, wd, root, -len * 0.05], [mid, -wd * 0.72, 0.96, 0], [mid, wd * 0.72, 0.96, 0], [tip, 0, 1.10, 0]];
    for (let k = 0; k < 5; k++) {
      const [pt, sd, sv, off] = pts[k], u = (s * 5 + k) * 3, u4 = (s * 5 + k) * 4; q.copy(pt).addScaledVector(side, sd).addScaledVector(nn, off); sp[u] = q.x; sp[u + 1] = q.y; sp[u + 2] = q.z;
      q.copy(sh).addScaledVector(side, Math.sign(sd) * 0.26).addScaledVector(dir, 0.10).normalize(); sn[u4] = q.x * 127; sn[u4 + 1] = q.y * 127; sn[u4 + 2] = q.z * 127;
      st[u4] = tg.x * 127; st[u4 + 1] = tg.y * 127; st[u4 + 2] = tg.z * 127; rt[u4] = nn.x * 127; rt[u4 + 1] = nn.y * 127; rt[u4 + 2] = nn.z * 127; sl[s * 5 + k] = ld;
      sc[u] = cr * sv * br; sc[u + 1] = cg * sv * br; sc[u + 2] = cb * sv * br; for (let m = 0; m < 4; m++) { ssi[u4 + m] = si[best * 4 + m]; ssw[u4 + m] = sw[best * 4 + m]; }
    }
    const v = s * 5; ix.set([v, v + 1, v + 2, v + 1, v + 3, v + 2, v + 2, v + 3, v + 4], order[s] * 9);
  }
  const G = new THREE.BufferGeometry(), A = (n, arr, k, z) => G.setAttribute(n, new THREE.BufferAttribute(arr, k, z)); A('position', sp, 3); A('normal', sn, 4, true); A('aTan', st, 4, true); A('aRoot', rt, 4, true); A('aLid', sl, 1, true); A('color', sc, 3); A('skinIndex', ssi, 4); A('skinWeight', ssw, 4); G.setIndex(new THREE.BufferAttribute(ix, 1)); G.userData.count = K; return G;
}

/* ----------------------------------------------------------- materials -- */
export const furUniforms = { uRim: { value: 0.5 }, uRimColor: { value: new THREE.Color(1.0, 0.72, 0.42) }, uKeyDir: { value: new THREE.Vector3(0.4, 0.6, 0.7) }, uSheen: { value: 0.55 } };
export const lidUniforms = { uLid: { value: new THREE.Vector4() }, uEyeC: { value: new THREE.Vector3(...hp(EYE.c)) }, uEyeX: { value: new THREE.Vector3(...EYE_AXES[0]) } }; // uLid: upper L, upper R, lower L, lower R (0 open, 1 shut)
const LID_HEAD = `attribute float aLid; uniform vec4 uLid; uniform vec3 uEyeC, uEyeX;
vec3 lidTurn(vec3 v, float a, float s) { vec3 k = vec3(uEyeX.x, s * uEyeX.y, s * uEyeX.z); float c = cos(a), n = sin(a); return v * c + cross(k, v) * n + k * dot(k, v) * (1.0 - c); }
float lidAngleNow(float s) { return aLid * ${LID_RANGE.toFixed(1)} * (aLid > 0.0 ? (s > 0.0 ? uLid.x : uLid.y) : (s > 0.0 ? uLid.z : uLid.w)); }
`;
export function lidShader(s) { // eyelids slide around the eyeball
  Object.assign(s.uniforms, lidUniforms); s.vertexShader = LID_HEAD + s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
    float eS = position.x > 0.0 ? 1.0 : -1.0, eA = lidAngleNow(eS); if (eA != 0.0) objectNormal = lidTurn(objectNormal, eA, eS);`).replace('#include <begin_vertex>', `#include <begin_vertex>
    { float s0 = position.x > 0.0 ? 1.0 : -1.0, a0 = lidAngleNow(s0); if (a0 != 0.0) { vec3 c0 = vec3(s0 * uEyeC.x, uEyeC.yz); transformed = c0 + lidTurn(transformed - c0, a0, s0); } }`);
}
export function furMaterial(hair) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: hair ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, furUniforms); lidShader(s);
    if (hair) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec3 rn = aRoot; vec3 tg = aTan;
      #ifdef USE_SKINNING
        rn = (skinMatrix * vec4(rn, 0.0)).xyz; tg = (skinMatrix * vec4(tg, 0.0)).xyz;
      #endif
      vTan = normalMatrix * tg;
      if (normalize(normalMatrix * rn).z < -0.6) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`).replace('#include <common>', 'attribute vec3 aRoot; attribute vec3 aTan; varying vec3 vTan;\n#include <common>'); // hairs on the far side are never seen: skip them
    s.fragmentShader = 'uniform float uRim, uSheen; uniform vec3 uRimColor, uKeyDir;\n' + (hair ? 'varying vec3 vTan;\n' : '') + s.fragmentShader
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;') // hairs keep the body normal on both faces
      .replace('#include <opaque_fragment>', `vec3 vd = normalize(vViewPosition); float rimF = pow(1.0 - clamp(abs(dot(normal, vd)),0.0,1.0), 2.6); outgoingLight += uRimColor * uRim * rimF * (0.02 + 1.15*diffuseColor.rgb);
      ${hair ? `vec3 kd = normalize((viewMatrix * vec4(uKeyDir, 0.0)).xyz), hv = normalize(kd + vd), tn = normalize(vTan); float th = dot(tn, hv), th2 = dot(normalize(tn + normal * 0.18), hv); // silky highlight running across the strands
      outgoingLight += uSheen * reflectedLight.directDiffuse / max(diffuseColor.rgb, vec3(0.04)) * (0.07 * pow(1.0 - th*th, 40.0) + 0.14 * diffuseColor.rgb * pow(1.0 - th2*th2, 12.0));` : ''}
      #include <opaque_fragment>`);
  };
  return m;
}
