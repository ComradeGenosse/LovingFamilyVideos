// Inside Prana's mouth: gums, small ivory teeth and a soft tongue. Lower parts ride on the jaw.
import * as THREE from 'three';
import * as H from './head.js';
import { EU, hp } from './head.js';
import { clamp, mix, sstep, noise3 } from './sdf.js';
import { lerp3 } from './coat.js';
import { COAT } from './config.js';

const nz = (x, y, z, f) => noise3(x * f, y * f, z * f), open = (y, z) => H.turnJaw(y, z, H.JAW_OPEN); // the sculpt stands with the jaw slightly dropped
// tooth rows seen from above: [half width, forward], from the middle of the front teeth to the back
const curve = (pts) => { const c = new THREE.CatmullRomCurve3([...pts.slice(1).reverse().map(([x, z]) => new THREE.Vector3(-x, 0, z)), ...pts.map(([x, z]) => new THREE.Vector3(x, 0, z))], false, 'centripetal'); return (u) => { const p = c.getPointAt(clamp(0.5 + u * 0.5)), t = c.getTangentAt(clamp(0.5 + u * 0.5)); return { x: p.x, z: p.z, tx: t.x, tz: t.z }; }; }; // u: -1 back right … 0 front … 1 back left
export const ROW = { low: curve([[0, 0.548], [0.062, 0.538], [0.112, 0.500], [0.146, 0.420], [0.184, 0.290], [0.232, 0.110], [0.276, -0.080], [0.318, -0.280]]), up: curve([[0, 0.640], [0.075, 0.626], [0.138, 0.578], [0.176, 0.480], [0.214, 0.330], [0.262, 0.130], [0.304, -0.070], [0.340, -0.270]]) };
const gumLow = (z) => H.lipY(z) - 0.036 - 0.014 * sstep(0.35, 0.05, z), gumUp = (z) => H.lipY(z) + 0.064 + 0.010 * sstep(0.35, 0.05, z);

function join(list) { const n = list.reduce((s, g) => s + g.P.length / 3, 0), P = [], C = [], I = []; for (const g of list) { const o = P.length / 3; P.push(...g.P); C.push(...g.C); for (const i of g.I) I.push(i + o); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I); b.computeVertexNormals(); void n; return { position: b.attributes.position.array, normal: b.attributes.normal.array, index: Uint32Array.from(I), color: Float32Array.from(C) }; }
const place = (lower, x, y, z) => { if (lower) [y, z] = open(y, z); return hp([x, y, z]); };

// one tooth: rounded cone on an oval foot, leaning and curving a little
function tooth(lower, row, u, { h, a, b, lean = 0, curl = 0, sharp = 0.5, side = 0, col = [0.78, 0.715, 0.585] }) {
  const q = row(u), y0 = (lower ? gumLow : gumUp)(q.z) + (lower ? -0.012 : 0.012), up = lower ? 1 : -1, nx = q.tz, nzv = -q.tx, N = 14, M = 10, P = [], C = [], I = [], [tx, tz] = H.tuck(lower, q.x, y0 - up * 0.01, q.z, 0.058); // across the row
  for (let j = 0; j <= M; j++) { const t = j / M, r = Math.pow(Math.max(0, 1 - Math.pow(t, mix(3.4, 1.9, sharp))), mix(0.5, 0.72, sharp)) * (1 + 0.10 * Math.sin(Math.PI * Math.min(1, t * 2.6))), cx = side * h * t * t, cz = curl * h * t * t; for (let i = 0; i < N; i++) { const g = (i / N) * Math.PI * 2, da = Math.cos(g) * a * r, db = Math.sin(g) * b * r, sg = Math.sign(u || 1); P.push(...place(lower, tx + q.tx * da + nx * db + sg * cx, y0 + up * h * t, tz + q.tz * da + nzv * db + cz + lean * h * t)); const k = mix(0.66, 1.0, sstep(0.05, 0.6, t)) * (0.97 + 0.06 * nz(q.x + g, t, q.z, 9)); C.push(...lerp3([0.52, 0.36, 0.25], col, sstep(0.02, 0.45, t)).map((v) => v * k)); } }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const A = j * N + i, B = j * N + ((i + 1) % N); lower ? I.push(A, A + N, B, B, A + N, B + N) : I.push(A, B, A + N, B, B + N, A + N); } return { P, C, I };
}
function gum(lower, row) { // a soft ridge that swells around each tooth, mauve-pink with darker patches; it reaches down to the floor (or up to the roof) of the mouth
  const N = 130, K = 15, P = [], C = [], I = []; for (let i = 0; i <= N; i++) { const u = -0.985 + 1.97 * (i / N), q = row(u), y = (lower ? gumLow : gumUp)(q.z), nx = q.tz, nzv = -q.tx, sw = 0.0035 * Math.sin(u * 60) * sstep(0.9, 0.4, Math.abs(u)), up = lower ? 1 : -1, end = sstep(1.0, 0.74, Math.abs(u)); for (let k = 0; k < K; k++) { const g = -0.35 + (k / (K - 1)) * (Math.PI + 0.7), sn = Math.sin(g), w = 0.034 + sw * 0.4 + 0.010 * Math.max(0, -sn), yy = y + up * ((sn > 0 ? sn * (0.024 + sw) : sn * 0.16) - 0.075 * (1 - end)), [x, z] = H.tuck(lower, q.x + nx * Math.cos(g) * w, yy, q.z + nzv * Math.cos(g) * w, 0.050); P.push(...place(lower, x, yy, z)); const d = sstep(0.05, 0.55, nz(q.x, q.z, k * 0.12, 5.5) + 0.35 * sstep(0.35, 1, Math.abs(u))); C.push(...lerp3([0.340, 0.115, 0.120], [0.050, 0.027, 0.030], 0.80 * d).map((v) => v * mix(1, 0.16, sstep(0.20, -0.12, q.z)))); } }
  for (let i = 0; i < N; i++) for (let k = 0; k < K - 1; k++) { const a = i * K + k, b = a + K; lower ? I.push(a, b, a + 1, b, b + 1, a + 1) : I.push(a, a + 1, b, b, a + 1, b + 1); } return { P, C, I };
}
export function mouthPieces() {
  const toothM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.40, specularIntensity: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.20, side: THREE.DoubleSide }), gumM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, specularIntensity: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.24, side: THREE.DoubleSide }), low = [], up = [];
  for (const s of [-1, 1]) {
    for (const [k, h] of [[0.020, 0.034], [0.058, 0.036], [0.096, 0.040]]) low.push(tooth(true, ROW.low, s * k, { h, a: 0.0165, b: 0.0125, sharp: 0.06, lean: 0.12 }));
    low.push(tooth(true, ROW.low, s * 0.1645, { h: 0.098, a: 0.0290, b: 0.0240, sharp: 0.55, lean: 0.12, curl: -0.16, side: 0.14 }));
    for (const [k, h] of [[0.283, 0.024], [0.360, 0.034], [0.444, 0.040], [0.535, 0.048]]) low.push(tooth(true, ROW.low, s * k, { h, a: 0.031, b: 0.0135, sharp: 0.40 }));
    for (const [k, h] of [[0.020, 0.026], [0.058, 0.028], [0.098, 0.032]]) up.push(tooth(false, ROW.up, s * k, { h, a: 0.0175, b: 0.0125, sharp: 0.08 }));
    up.push(tooth(false, ROW.up, s * 0.1985, { h: 0.058, a: 0.0290, b: 0.0230, sharp: 0.50, curl: -0.10 }));
    for (const [k, h] of [[0.306, 0.028], [0.375, 0.036], [0.451, 0.042], [0.551, 0.054]]) up.push(tooth(false, ROW.up, s * k, { h, a: 0.032, b: 0.0140, sharp: 0.38 }));
  }
  const base = { bone: 'head', lid: 0, stiff: true };
  return { pieces: [{ name: 'teethLow', jaw: 1, material: toothM, ...base, ...join(low) }, { name: 'teethUp', jaw: 0, material: toothM, ...base, ...join(up) }, { name: 'gumLow', jaw: 1, material: gumM, ...base, ...join([gum(true, ROW.low)]) }, { name: 'gumUp', jaw: 0, material: gumM, ...base, ...join([gum(false, ROW.up)]) }], wet: [toothM, gumM] };
}

/* ------------------------------------------------------------- tongue -- */
export function makeTongue(parent, origin) {
  const N = 44, M = 21, g = new THREE.BufferGeometry(), id = [], col = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * M * 2 * 3), 3));
  for (let l = 0; l < 2; l++) for (let i = 0; i < N - 1; i++) for (let k = 0; k < M - 1; k++) { const o = l * N * M + i * M + k; l ? id.push(o, o + M, o + 1, o + 1, o + M, o + M + 1) : id.push(o, o + 1, o + M, o + 1, o + M + 1, o + M); } g.setIndex(id);
  for (let l = 0; l < 2; l++) for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const s = i / (N - 1), u = (k / (M - 1)) * 2 - 1, deep = mix(0.10, 1, sstep(0.16, 0.62, s)), mid = 1 - 0.20 * Math.exp(-((u * 7) ** 2)) * sstep(1, 0.75, s), q = deep * mid * (0.95 + 0.10 * nz(s * 3, u, l, 9)), e = sstep(0.55, 1, Math.abs(u)) * 0.5 + sstep(0.75, 1, s) * 0.5; col.push(q, q * mix(0.94, 1.02, e), q * mix(0.95, 1.03, e)); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.MeshPhysicalMaterial({ color: COAT.tongue, vertexColors: true, roughness: 0.46, specularIntensity: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.26, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { // fine velvety papillae
    s.vertexShader = 'attribute vec2 aUV; varying vec2 vT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vT = aUV;');
    s.fragmentShader = 'varying vec2 vT; float tH(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z);} float tN(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(tH(i),tH(i+vec2(1,0)),f.x),mix(tH(i+vec2(0,1)),tH(i+vec2(1,1)),f.x),f.y);}\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec2 p = vT * vec2(95., 40.); float e = .35, a = tN(p); normal = normalize(normal + .30 * vec3(a - tN(p + vec2(0., e)), a - tN(p + vec2(e, 0.)), 0.)); }'); };
  { const uv = new Float32Array(N * M * 2 * 2); for (let l = 0; l < 2; l++) for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const o = (l * N * M + i * M + k) * 2; uv[o] = i / (N - 1); uv[o + 1] = k / (M - 1); } g.setAttribute('aUV', new THREE.BufferAttribute(uv, 2)); }
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.frustumCulled = false; parent.add(mesh);
  // out: 0 lying in the mouth … 1 lolling over the lip; open: how far the jaw is down; curl: tip lifted
  const set = (out, sway = 0, opened = 0, curl = 0) => {
    const a = g.attributes.position.array, L = 0.660 + 0.42 * out, ds = L / (N - 1), zLip = 0.535; let z = -0.150, y = H.lipY(z) - 0.055, ang = 0;
    for (let i = 0; i < N; i++) {
      const s = i / (N - 1), tip = clamp((s - 0.62) / 0.38), wd = 0.150 * mix(1, 0.93, sstep(0.2, 0.7, s)) * mix(1, 0.93, out) * Math.pow(Math.max(0, 1 - Math.pow(tip, 3.4)), 0.52) * mix(0.84, 1, sstep(0.10, 0.45, s)) + 0.0015, thick = mix(0.050, 0.020, sstep(0.25, 0.95, s));
      for (let k = 0; k < M; k++) {
        const u = (k / (M - 1)) * 2 - 1, e = Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.6), 0.5), groove = -0.0145 * Math.exp(-u * u * 34) * sstep(1.0, 0.82, s), cup = 0.030 * u * u * mix(1, 0.35, s) * mix(1, 0.4, out), arch = (0.105 * Math.exp(-(((s - 0.22) / 0.22) ** 2)) * opened + 0.045 * Math.sin(Math.PI * clamp(s * 1.05)) * mix(0.25, 1, opened)) * (1 - mix(0.35, 1, sstep(0.66, 0.40, s)) * Math.abs(u) ** 2.2) + 0.05 * curl * sstep(0.7, 1, s);
        for (let l = 0; l < 2; l++) { const root = l ? sstep(0.62, 0.40, s) : 1, th = (l ? -thick * 0.75 : thick) * e + arch * (l ? 1 - root : 1) + cup + (l ? -0.030 * root * e : groove), // underneath, the root of the tongue fills the floor of the mouth
            [yy, zz] = open(y + th * Math.cos(ang), z + th * Math.sin(ang)), p = hp([0, yy, zz]), o = (l * N * M + i * M + k) * 3; a[o] = (u * wd + sway * 5 * s * s * out) * EU; a[o + 1] = p[1] - origin.y; a[o + 2] = p[2] - origin.z; }
      }
      if (z < zLip) { const y1 = H.lipY(z + ds) - mix(0.040, 0.040 - 0.052 * sstep(0.10, 0.30, out), sstep(0.30, 0.50, z + ds)); ang = Math.atan2(y - y1, ds); y = y1; z += ds; } else { ang = Math.min(1.32, ang + out * 0.20); y -= Math.sin(ang) * ds; z += Math.cos(ang) * ds; }
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  set(0); return { mesh, set, wet: [m] };
}
