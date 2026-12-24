// Inside Prana's mouth: gums, small ivory teeth and a soft tongue. Lower parts ride on the jaw.
import * as THREE from 'three';
import * as H from './head.js';
import { EU, hp } from './head.js';
import { clamp, mix, sstep, noise3 } from './sdf.js';
import { lerp3 } from './coat.js';
import { COAT } from './config.js';
import { sheltered } from './fur.js';

const nz = (x, y, z, f) => noise3(x * f, y * f, z * f), open = (y, z) => H.turnJaw(y, z, H.JAW_OPEN); // the sculpt stands with the jaw slightly dropped
// tooth rows seen from above: [half width, forward], from the middle of the front teeth to the back
const curve = (pts) => { const c = new THREE.CatmullRomCurve3([...pts.slice(1).reverse().map(([x, z]) => new THREE.Vector3(-x, 0, z)), ...pts.map(([x, z]) => new THREE.Vector3(x, 0, z))], false, 'centripetal'); return (u) => { const p = c.getPointAt(clamp(0.5 + u * 0.5)), t = c.getTangentAt(clamp(0.5 + u * 0.5)); return { x: p.x, z: p.z, tx: t.x, tz: t.z }; }; }; // u: -1 back right … 0 front … 1 back left
export const ROW = { low: curve([[0, 0.606], [0.050, 0.600], [0.094, 0.566], [0.127, 0.466], [0.166, 0.290], [0.224, 0.110], [0.274, -0.080], [0.318, -0.280]]), up: curve([[0, 0.706], [0.075, 0.690], [0.138, 0.632], [0.178, 0.510], [0.214, 0.330], [0.262, 0.130], [0.304, -0.070], [0.340, -0.270]]) };
// the gums carry on behind the last tooth and sink into the cheek
const GUM = { low: curve([[0, 0.606], [0.050, 0.600], [0.094, 0.566], [0.127, 0.466], [0.166, 0.290], [0.224, 0.110], [0.274, -0.080], [0.318, -0.280], [0.350, -0.440]]), up: curve([[0, 0.706], [0.075, 0.690], [0.138, 0.632], [0.178, 0.510], [0.214, 0.330], [0.262, 0.130], [0.304, -0.070], [0.340, -0.270], [0.366, -0.440]]) };
const gumLow = (z, x = 0) => H.lipY(z, Math.abs(x)) - mix(0.050, 0.008, sstep(0.05, 0.42, z)), gumUp = (z, x = 0) => H.lipY(z, Math.abs(x)) + 0.072 + 0.010 * sstep(0.35, 0.05, z);

function join(list) { const n = list.reduce((s, g) => s + g.P.length / 3, 0), P = [], C = [], I = []; for (const g of list) { const o = P.length / 3; P.push(...g.P); C.push(...g.C); for (const i of g.I) I.push(i + o); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I); b.computeVertexNormals(); void n; return { position: b.attributes.position.array, normal: b.attributes.normal.array, index: Uint32Array.from(I), color: Float32Array.from(C) }; }
const place = (lower, x, y, z) => { if (lower) [y, z] = open(y, z); return hp([x, y, z]); };

// one tooth: rounded cone on an oval foot, leaning and curving a little
function tooth(lower, row, u, { h, a, b, lean = 0, curl = 0, sharp = 0.5, side = 0, bow = 0, lift = 0, flat = 0, in: m = 0.066, col = [0.560, 0.495, 0.380] }) {
  const q = row(u), y0 = (lower ? gumLow : gumUp)(q.z, q.x) + (lower ? lift - 0.012 : 0.012 - lift), up = lower ? 1 : -1, nx = q.tz, nzv = -q.tx, N = 18, M = 14, P = [], C = [], I = [], [tx, tz] = H.tuck(lower, q.x, y0 - up * 0.01, q.z, m); // across the row
  for (let j = 0; j <= M; j++) { const t = mix(Math.sin((j / M) * Math.PI / 2), j / M, Math.min(1, sharp * 1.6)), r = Math.pow(Math.max(0, 1 - Math.pow(t, mix(5.5, 1.9, Math.min(1, sharp * 2)))), mix(0.5, 0.66, sharp)) * (1 + 0.10 * Math.sin(Math.PI * Math.min(1, t * 2.6))), cx = side * h * t + bow * h * t * t, cz = curl * h * t * t; for (let i = 0; i < N; i++) { const g = (i / N) * Math.PI * 2, sq = (v) => (flat ? Math.sign(v) * Math.abs(v) ** (1 - 0.52 * flat) : v), da = sq(Math.cos(g)) * a * r, db = sq(Math.sin(g)) * b * r, sg = Math.sign(u || 1); P.push(...place(lower, tx + q.tx * da + nx * db + sg * cx, y0 + up * h * t, tz + q.tz * da + nzv * db + cz + lean * h * t)); const own = nz(u * 31 + 5, lower ? 1 : 7, 3, 1), vein = nz(q.x * 5 + g * 1.4, t * 3.2, q.z * 5, 1), k = mix(0.60, 1.0, sstep(0.05, 0.65, t)) * (0.95 + 0.10 * own + 0.07 * vein), stain = clamp(sstep(0.62, 0.10, t) * (0.62 + 0.55 * vein + 0.30 * own)), ivory = lerp3(lerp3(col, [0.560, 0.430, 0.270], 0.30 * clamp(0.5 + own)), [0.560, 0.545, 0.500], 0.55 * sstep(0.70, 1.0, t)); C.push(...lerp3([0.300, 0.100, 0.108], lerp3(ivory, [0.400, 0.262, 0.140], 0.72 * stain), sstep(0.09, 0.18, t)).map((v) => v * k)); } }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const A = j * N + i, B = j * N + ((i + 1) % N); lower ? I.push(A, A + N, B, B, A + N, B + N) : I.push(A, B, A + N, B, B + N, A + N); } return { P, C, I };
}
function gum(lower, row) { // a soft ridge that swells around each tooth, mauve-pink with darker patches; it reaches down to the floor (or up to the roof) of the mouth
  const N = 170, K = 21, P = [], C = [], I = []; for (let i = 0; i <= N; i++) { const u = -0.995 + 1.99 * (i / N), q = row(u), y = (lower ? gumLow : gumUp)(q.z, q.x), nx = q.tz, nzv = -q.tx, sw = 0.0036 * Math.sin(u * 52) * sstep(0.80, 0.35, Math.abs(u)), up = lower ? 1 : -1, sink = 0.17 * sstep(0.12, -0.26, q.z) ** 1.3, taper = mix(1, 0.30, sstep(0.14, -0.20, q.z)); const near = sstep(0.42, 0.24, Math.abs(u)), more = mix(0.35, 1.45, near); for (let k = 0; k < K; k++) { const g = -0.35 + (k / (K - 1)) * (Math.PI + 0.35 + more), sn = Math.sin(g), side = g > Math.PI ? -1 + mix(2.2, 0.9, near) * sn : Math.cos(g), w = (mix(0.034, 0.019, lower ? sstep(0.24, 0.12, Math.abs(u)) : 0) + sw * 0.4 + 0.012 * Math.max(0, -sn)) * taper, yy = y + up * ((sn > 0 ? sn * (0.024 + sw) * taper : sn * mix(0.16, 0.070, near)) - sink), [x, z] = H.tuck(lower, q.x + nx * side * w, yy, q.z + nzv * side * w, mix(0.050, 0.030, sstep(Math.PI, Math.PI + 0.6, g)) + (lower ? sstep(0.17, 0.25, Math.abs(u)) * (0.052 + 0.062 * sstep(1.4, 2.3, g)) : 0)) /* in front it runs down to the lip */; P.push(...place(lower, x, yy, z)); const d = Math.max(sstep(0.10, 0.60, nz(q.x, q.z, k * 0.12, 5.5) + 0.30 * sstep(0.35, 1, Math.abs(u))) * sstep(0.20, 0.42, Math.abs(u)), sstep(0.92, 0.36, sn + 0.16 * nz(q.x, k * 0.1, q.z, 14))), crest = sstep(0.55, 1, sn), end = sstep(0.150, 0.190, Math.abs(u)); // pink only right at the teeth, dark like the lip below them (smiling photograph)
    C.push(...lerp3(lerp3([0.330, 0.125, 0.130], [0.400, 0.190, 0.186], 0.6 * crest), [0.066, 0.036, 0.038], 0.92 * Math.max(d, end)).map((v) => v * mix(1, 0.10, sstep(0.24, -0.02, q.z)))); } }
  for (let i = 0; i < N; i++) for (let k = 0; k < K - 1; k++) { const a = i * K + k, b = a + K; lower ? I.push(a, b, a + 1, b, b + 1, a + 1) : I.push(a, a + 1, b, b, a + 1, b + 1); } return { P, C, I };
}
export function mouthPieces() {
  const toothM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.44, specularIntensity: 0.45, clearcoat: 0.24, clearcoatRoughness: 0.26, side: THREE.DoubleSide }), gumM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.52, specularIntensity: 0.4, clearcoat: 0.26, clearcoatRoughness: 0.32, side: THREE.DoubleSide }), low = [], up = [];
  for (const s of [-1, 1]) {
    for (const [k, h, a, sd] of [[0.0162, 0.052, 0.0164, 0.00], [0.0490, 0.054, 0.0168, 0.02], [0.0822, 0.057, 0.0172, 0.05]]) low.push(tooth(true, ROW.low, s * k + 0.0008 * nz(k * 90, s, 1, 1), { h: h * (1 + 0.07 * nz(k * 70, s * 3, 2, 1)), a: a * (1 + 0.05 * nz(k * 40, s, 6, 1)), b: 0.0115, flat: 1, sharp: 0, lean: 0.10 + 0.07 * nz(k * 50, s * 5, 4, 1), side: sd, in: 0.045, col: [0.500, 0.440, 0.335] })); // small front teeth, flat in front like little spades, stand shoulder to shoulder, none quite like the next
    low.push(tooth(true, ROW.low, s * 0.1480, { h: s > 0 ? 0.094 : 0.088, a: 0.0245, b: 0.0225, sharp: 0.40, lean: 0.10, curl: -0.12, side: s > 0 ? 0.42 : 0.36, bow: -0.06, lift: 0.014, in: 0.036, col: [0.520, 0.450, 0.330] })); // the lower canines lean outward a little; quieter than the photograph's wide lens makes them
    for (const [k, h] of [[0.268, 0.022], [0.342, 0.022], [0.424, 0.020], [0.512, 0.020]]) low.push(tooth(true, ROW.low, s * k, { h, a: 0.033, b: 0.0140, sharp: 0.46, in: 0.135 }));
    for (const [k, h] of [[0.020, 0.026], [0.058, 0.028], [0.098, 0.032]]) up.push(tooth(false, ROW.up, s * k, { h, a: 0.0175, b: 0.0125, sharp: 0.08 }));
    up.push(tooth(false, ROW.up, s * 0.1985, { h: 0.072, a: 0.0290, b: 0.0230, sharp: 0.50, curl: -0.10 }));
    for (const [k, h] of [[0.300, 0.022], [0.372, 0.028], [0.450, 0.034], [0.548, 0.042]]) up.push(tooth(false, ROW.up, s * k, { h, a: 0.033, b: 0.0145, sharp: 0.44 }));
  }
  const base = { bone: 'head', lid: 0, stiff: true }; sheltered(toothM); sheltered(gumM);
  return { pieces: [{ name: 'teethLow', jaw: 1, material: toothM, ...base, ...join(low) }, { name: 'teethUp', jaw: 0, material: toothM, ...base, ...join(up) }, { name: 'gumLow', jaw: 1, material: gumM, ...base, ...join([gum(true, GUM.low)]) }, { name: 'gumUp', jaw: 0, material: gumM, ...base, ...join([gum(false, GUM.up)]) }], wet: [toothM, gumM] };
}

/* ------------------------------------------------------------- tongue -- */
export function makeTongue(parent, origin) {
  const N = 60, M = 35, across = (k) => Math.sin((k / (M - 1) - 0.5) * Math.PI), along = (i) => { const q = i / (N - 1); return 1 - (1 - q) ** 1.55; }; // finer toward the edges and the tip, where it curves most
  const g = new THREE.BufferGeometry(), id = [], col = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * M * 2 * 3), 3));
  for (let l = 0; l < 2; l++) for (let i = 0; i < N - 1; i++) for (let k = 0; k < M - 1; k++) { const o = l * N * M + i * M + k; l ? id.push(o, o + M, o + 1, o + 1, o + M, o + M + 1) : id.push(o, o + 1, o + M, o + 1, o + M + 1, o + M); } g.setIndex(id);
  for (let l = 0; l < 2; l++) for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const s = along(i), u = across(k), deep = mix(0.10, 1, sstep(0.14, 0.60, s)), mid = 1 - 0.22 * Math.exp(-((u * 6.5) ** 2)) * sstep(1, 0.80, s), q = deep * mid * (0.93 + 0.10 * nz(s * 3, u, l, 9) + 0.06 * nz(s * 9, u * 3, l + 4, 9)), e = 0.55 * sstep(0.55, 1, Math.abs(u)) + 0.45 * sstep(0.78, 1, s), flush = 0.10 * sstep(0.75, 0.2, Math.abs(u)); col.push(q * mix(1, 1.05, e), q * mix(0.90, 1.06, e) * (1 - flush), q * mix(0.93, 1.06, e) * (1 - 0.7 * flush)); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.MeshPhysicalMaterial({ color: COAT.tongue, vertexColors: true, roughness: 0.46, specularIntensity: 0.5, clearcoat: 0.55, clearcoatRoughness: 0.22, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { // fine velvety papillae
    s.vertexShader = 'attribute vec2 aUV; varying vec2 vT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vT = aUV;');
    s.fragmentShader = 'varying vec2 vT; float tH(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z);} float tN(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(tH(i),tH(i+vec2(1,0)),f.x),mix(tH(i+vec2(0,1)),tH(i+vec2(1,1)),f.x),f.y);}\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec2 p = vT * vec2(95., 40.); float e = .35, a = tN(p); normal = normalize(normal + .30 * vec3(a - tN(p + vec2(0., e)), a - tN(p + vec2(e, 0.)), 0.)); }'); };
  sheltered(m);
  { const uv = new Float32Array(N * M * 2 * 2); for (let l = 0; l < 2; l++) for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const o = (l * N * M + i * M + k) * 2; uv[o] = along(i); uv[o + 1] = 0.5 + 0.5 * across(k); } g.setAttribute('aUV', new THREE.BufferAttribute(uv, 2)); }
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.frustumCulled = false; parent.add(mesh);
  // out: 0 lying in the mouth … 1 lolling over the lip; open: how far the jaw is down; curl: tip lifted
  const set = (out, sway = 0, opened = 0, curl = 0, wide = 0) => { // wide: past an easy smile the jaw narrows, and the tongue with it
   
    const a = g.attributes.position.array, shut = 1 - sstep(0.06, 0.42, opened), L = (0.490 + 0.49 * out) * (1 - 0.10 * shut), over = sstep(0.26, 0.60, out), zLip = 0.500 + 0.100 * over, up = 0.080 * shut; /* with the mouth nearly shut it lies against the palate */ let z = -0.150, y = H.lipY(z) - 0.055 + up, ang = 0;
    for (let i = 0; i < N; i++) {
      const s = along(i), ds = i < N - 1 ? L * (along(i + 1) - s) : 0, tip = clamp((s - 0.60) / 0.40), round = Math.sqrt(Math.max(0, 1 - clamp((s - 0.80) / 0.20) ** 2.6)), wd = 0.152 * (1 - 0.26 * wide * sstep(0.99, 0.88, s)) * mix(1.42, 1, sstep(0.10, 0.62, s)) * mix(1, 0.93, out) * Math.pow(Math.max(0, 1 - Math.pow(tip, 3.0)), 0.52) * (1 - 0.46 * Math.exp(-(((z - 0.470) / 0.110) ** 2))) + 0.0006, thick = mix(0.050, 0.023, sstep(0.25, 0.90, s)) * mix(0.10, 1, round), back = sstep(0.62, 0.34, s);
      for (let k = 0; k < M; k++) {
        const u = across(k), e = Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.4)), groove = -0.0150 * Math.exp(-u * u * 30) * sstep(0.97, 0.80, s), ripple = 0.0016 * nz(s * 14, u * 5, 3, 1) * e, cup = 0.030 * u * u * mix(1, 0.35, s) * mix(1, 0.4, out), arch = (0.105 * Math.exp(-(((s - 0.22) / 0.22) ** 2)) * opened + 0.045 * Math.sin(Math.PI * clamp(s * 1.05)) * mix(0.25, 1, opened)) * (1 - Math.abs(u) ** 2.4) + 0.05 * curl * sstep(0.7, 1, s);
        for (let l = 0; l < 2; l++) { const th = (l ? -thick * 0.80 : thick) * e + arch * (l ? 1 - back : 1) + cup + (l ? -0.040 * back * e : groove + ripple), // the sides slope down to the teeth; underneath, the root fills the floor of the mouth
            [yy, zz] = open(y + th * Math.cos(ang), z + th * Math.sin(ang)), p = hp([0, yy, zz]), o = (l * N * M + i * M + k) * 3; a[o] = (u * wd + sway * 5 * s * s * out) * EU; a[o + 1] = p[1] - origin.y; a[o + 2] = p[2] - origin.z; }
      }
      if (z < zLip) { const y1 = H.lipY(z + ds) + up - mix(0.048, 0.055 - 0.120 * over, sstep(0.18, 0.46, z + ds)); if (ds > 0) ang = Math.atan2(y - y1, ds); y = y1; z += ds; } else { ang = Math.min(1.32, ang + (out * 0.20 * (1 - Math.min(1, curl)) + (z < zLip + 0.10 ? 0.18 : -0.10) * Math.min(1, curl) /* a lick: over the lip, then the tip comes up */) * (ds / (L / 43))); y -= Math.sin(ang) * ds; z += Math.cos(ang) * ds; }
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  set(0); return { mesh, set, wet: [m] };
}
