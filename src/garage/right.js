// OWNER OF THIS FILE: right. Everything along the right wall and at the back wall: the home-made lumber rack with the garden tools, the black strip on the wall, outlets and cables, chest freezer, bins, wire shelf.
// Every thing is modelled once in its own small coordinates (standing on y = 0, handle upwards, its face toward +z) and then set up between two measured points. Places are measured from the walls (S.wallR, S.wallB), so they follow when a wall moves.
import * as THREE from 'three';
import { Kit, at, canvas, rounded } from './kit.js';
import { rng, clamp, mix, sstep } from '../sdf.js';

const V = (a) => new THREE.Vector3(...a), TAU = Math.PI * 2, smooth = (x) => sstep(0, 1, x);
const sway = (x, s = 0) => Math.sin(x * 1.7 + s * 4.1) * 0.5 + Math.sin(x * 3.1 + s * 1.3 + 1) * 0.3 + Math.sin(x * 7.3 + s * 2.7) * 0.2; // a slow wobble between -1 and 1
// stands a thing up: its foot at a, its y axis toward b, its face (+z) as nearly as possible toward `face`
function stand(a, b, face = [-1, 0, 0]) { const Y = V(b).sub(V(a)).normalize(), Z = V(face), X = new THREE.Vector3().crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y); return new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(...a); }
// a surface from a function f(u, v) -> [x, y, z], u and v from 0 to 1
function sheet(f, nu, nv, flip = false) { const p = [], n = [], uv = [], e = 1e-3, A = new THREE.Vector3(), B = new THREE.Vector3(), at3 = (u, v) => { const q = f(u, v), a = V(f(Math.min(1, u + e), v)), a0 = V(f(Math.max(0, u - e), v)), b = V(f(u, Math.min(1, v + e))), b0 = V(f(u, Math.max(0, v - e))); A.subVectors(a, a0); B.subVectors(b, b0); A.cross(B).normalize(); if (flip) A.negate(); return [q, [A.x, A.y, A.z], [u, v]]; };
  const G = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) G.push(at3(i / nu, j / nv)); const put = (k) => { p.push(...G[k][0]); n.push(...G[k][1]); uv.push(...G[k][2]); };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; for (const k of flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c]) put(k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; }

/* ------------------------------------------------ fresh pine: six boards seen from the broad side and, below them, the end grain */
const STRIPS = 6, LONG = 2.4; // metres of board along the picture
function pine() {
  return canvas(1024, 512, (c, w, h) => {
    const img = c.createImageData(w, h), R = rng(11), px = img.data, row = 72, boards = Array.from({ length: STRIPS }, () => ({ v0: mix(-0.5, 1.5, R()), d: mix(0.004, 0.03, R()), s: R() * 40, warm: mix(-1, 1, R()), knots: Array.from({ length: 2 + Math.floor(R() * 3) }, () => [R() * LONG, mix(0.12, 0.88, R()) * 0.089, mix(0.006, 0.0125, R())]) }));
    const base = [214, 173, 124], line = [178, 124, 72], knot = [112, 66, 36];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let t, k = 0; if (y < row * STRIPS) { // broad side: cut through the rings of a slightly crooked trunk
        const b = boards[Math.floor(y / row)], u = (x / w) * LONG, v = ((y % row) / row) * 0.089; let r = 0; for (const [ku, kv, kr] of b.knots) { const du = Math.min(Math.abs(u - ku), LONG - Math.abs(u - ku)), d = Math.hypot(du * 0.55, v - kv); r += 0.011 * Math.exp(-((d / (kr * 2.0)) ** 2)); k = Math.max(k, sstep(kr * 1.15, kr * 0.55, Math.hypot(du * 0.8, v - kv))); }
        const c0 = Math.cos((u / LONG) * TAU + b.s), c1 = Math.sin((u / LONG) * TAU * 2 + b.s * 2), D = b.d + 0.013 * (1 + c0) + 0.005 * c1, ring = (Math.hypot(v - b.v0 * 0.089 - 0.006 * c1, D) + r) / 0.0075; t = Math.pow(ring - Math.floor(ring), 2.2) * 0.75 + 0.10 * Math.sin(v * 5200 + u * 3 + b.s) + 0.10 * Math.sin(v * 2600 - u * 5 + b.s * 3); t += 0.10 * b.warm;
      } else { const u = (x % 128) / 128, v = (y - row * STRIPS) / (h - row * STRIPS), ring = Math.hypot((u - 0.5) * 0.089 * 1.0, v * 0.05 + 0.02 + 0.01 * Math.floor(x / 128) * 0.3) / 0.0048; t = 0.25 + Math.pow(ring - Math.floor(ring), 2) * 0.7; }
      t = clamp(t); const i = (y * w + x) * 4; for (let a = 0; a < 3; a++) px[i + a] = mix(mix(base[a], line[a], t), knot[a], k * 0.85); px[i + 3] = 255;
    } c.putImageData(img, 0, 0);
  });
}
// a sawn board from a to b (middle of its ends): broad side `w` across `wide`, thickness t; every board gets its own piece of the picture and its own tone
let nth = 0;
function board(k, mat, a, b, wide, o = {}) {
  const { w = 0.089, t = 0.038, colour = null, c = 0.003 } = o, R = rng(500 + nth++), A = V(a), Y = V(b).sub(A), L = Y.length(); Y.normalize(); const Zt = new THREE.Vector3().crossVectors(V(wide), Y).normalize(), X = new THREE.Vector3().crossVectors(Y, Zt).normalize(), m = new THREE.Matrix4().makeBasis(X, Y, Zt).setPosition(A);
  const W = w / 2, T = t / 2, ring = [[-W + c, T], [W - c, T], [W, T - c], [W, -T + c], [W - c, -T], [-W + c, -T], [-W, -T + c], [-W, T - c]], p = [], n = [], uv = [], s0 = Math.floor(R() * STRIPS), s1 = Math.floor(R() * STRIPS), u0 = R(), rowV = (s, v) => 1 - ((s + clamp(v, 0.02, 0.98)) * 72) / 512; const bow = (o.bow ?? 0.0012) * (R() < 0.5 ? -1 : 1);
  for (let i = 0; i < 8; i++) { const P = ring[i], Q = ring[(i + 1) % 8], nx = P[1] - Q[1], ny = Q[0] - P[0], l = Math.hypot(nx, ny), broad = i % 4 < 1 || i % 4 === 3 || i % 4 === 1, face = i === 0 || i === 4, s = i < 3 || i === 7 ? s0 : s1, va = face ? P[0] / w + 0.5 : (i < 4 ? 0.62 : 0.05) + ((P[1] / t + 0.5) * 0.33), vb = face ? Q[0] / w + 0.5 : (i < 4 ? 0.62 : 0.05) + ((Q[1] / t + 0.5) * 0.33);
    for (const [pt, y, v] of [[P, 0, va], [P, L, va], [Q, L, vb], [P, 0, va], [Q, L, vb], [Q, 0, vb]]) { p.push(pt[0], y, pt[1]); n.push(-nx / l, 0, -ny / l); uv.push(u0 + y / LONG, rowV(s, v)); } }
  for (const [y, ny] of [[0, -1], [L, 1]]) for (let i = 1; i < 7; i++) for (const q of ny < 0 ? [0, i, i + 1] : [0, i + 1, i]) { const P = ring[q]; p.push(P[0], y, P[1]); n.push(0, ny, 0); uv.push((s0 + P[0] / w + 0.5) / 8, 0.015 + (P[1] / t + 0.5) * 0.12); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const tone = new THREE.Color(colour ?? '#ffffff'), f = 0.93 + 0.12 * R(); tone.r *= f; tone.g *= f * (0.985 + 0.03 * R()); tone.b *= f * (0.96 + 0.06 * R()); return k.add(mat, g, m, tone);
}

/* ------------------------------------------------ the tools, each standing on its handle */
const wrap = (k, m, draw) => { const was = k.base; k.base = was ? was.clone().multiply(m) : m; draw(); k.base = was; };
const T = {
  // bow rake: long wooden handle, steel bow, a bar with fourteen teeth
  bowRake(k, M, wood, L) {
    k.rod(wood, [0, 0, 0], [0, L - 0.10, 0], 0.0155, { r1: 0.0140, n: 10, colour: '#b7a08c' }); const s = '#2c2826'; k.rod(M.gloss, [0, L - 0.14, 0], [0, L, 0], 0.0165, { r1: 0.010, n: 10, colour: s });
    for (const q of [-1, 1]) k.tube(M.gloss, [[0, L - 0.02, 0], [q * 0.020, L + 0.018, 0], [q * 0.090, L + 0.034, 0.002], [q * 0.150, L + 0.060, 0.003], [q * 0.182, L + 0.105, 0.002], [q * 0.186, L + 0.155, 0]], 0.0042, { n: 6, seg: 26, colour: s });
    k.box(M.gloss, 0.40, 0.016, 0.007, 0, L + 0.160, 0, { colour: s }); for (let i = 0; i < 14; i++) { const x = -0.193 + (i * 0.386) / 13; k.tube(M.gloss, [[x, L + 0.158, 0], [x, L + 0.160, -0.030], [x, L + 0.150, -0.066]], 0.0038, { n: 4, seg: 4, colour: s }); }
  },
  // rotary cultivator: three stars of curved tines over a bracket
  weasel(k, M, L) {
    const R = rng(31), s = '#6a5d50', d = '#33281f'; k.rod(M.tint, [0, 0, 0], [0, L, 0], 0.0125, { n: 10, colour: '#17171a' }); k.rod(M.tint, [0, L - 0.72, 0], [0, L - 0.665, 0], 0.0150, { n: 10, colour: '#c08a55' }); k.rod(M.tint, [0, 0.1, 0], [0, L - 0.72, 0], 0.0148, { n: 10, colour: '#1a1614' });
    k.box(M.tint, 0.215, 0.030, 0.050, 0, L + 0.012, 0, { round: 0.006, colour: d }); k.box(M.tint, 0.05, 0.022, 0.053, 0.0, L + 0.018, 0, { colour: '#7c2f22' });
    for (let j = -1; j < 2; j++) { const x = j * 0.082; k.box(M.tint, 0.013, 0.088, 0.034, x, L + 0.068, 0, { rz: j * 0.05, colour: d }); k.cyl(M.gloss, 0.012, 0.012, 0.022, x, L + 0.112, 0, { rz: Math.PI / 2, n: 10, colour: s });
      for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + 0.2 * R() + j, side = i % 2 ? 1 : -1, r = 0.066 + 0.010 * R(), q = 0.45; k.tube(M.gloss, [[x, L + 0.112, 0], [x + side * 0.010, L + 0.112 + 0.035 * Math.cos(a), 0.035 * Math.sin(a)], [x + side * 0.028, L + 0.112 + r * Math.cos(a + q), r * Math.sin(a + q)]], 0.0030, { n: 4, seg: 5, colour: i % 3 ? s : '#80705e' }); } }
  },
  // small fan rake for under shrubs, red handle
  shrubRake(k, M, L) {
    k.rod(M.gloss, [0, 0, 0], [0, L - 0.30, 0], 0.0130, { n: 10, colour: '#b32233' }); k.rod(M.tint, [0, L - 0.31, 0], [0, L - 0.10, 0], 0.0150, { r1: 0.0125, n: 10, colour: '#3a383b' }); k.prism(M.tint, [[-0.020, -0.03], [0.020, -0.03], [0.058, 0.035], [0.052, 0.055], [-0.052, 0.055], [-0.058, 0.035]], 0.020, 0, L - 0.085, 0, { colour: '#4a4745' });
    for (let i = 0; i < 9; i++) { const q = (i - 4) / 4, x0 = q * 0.050, x1 = q * 0.105; k.tube(M.gloss, [[x0, L - 0.04, 0.002], [mix(x0, x1, 0.5), L + 0.03, 0.006], [x1 * 0.93, L + 0.095, 0.018], [x1, L + 0.108, 0.045]], 0.0032, { n: 4, seg: 9, colour: '#454341' }); }
    k.box(M.gloss, 0.150, 0.007, 0.006, 0, L + 0.030, 0.008, { colour: '#454341' });
  },
  // angled broom, bristles up: black, the last quarter red
  broom(k, M, L) {
    const R = rng(77); k.rod(M.gloss, [0, 0, 0], [0, L, 0], 0.0120, { n: 10, colour: '#111113' }); k.rod(M.tint, [0, L - 0.05, 0], [0, L + 0.055, 0], 0.0150, { r1: 0.0230, n: 10, colour: '#141416' });
    k.prism(M.tint, [[-0.035, 0], [0.030, 0], [0.135, 0.050], [0.150, 0.085], [-0.150, 0.045], [-0.140, 0.020]], 0.045, 0.01, L + 0.030, 0, { bevel: 0.004, colour: '#161618' });
    for (let i = 0; i < 26; i++) for (let j = 0; j < 4; j++) { const q = (i + 0.5) / 26, x = mix(-0.138, 0.148, q), y = L + 0.030 + mix(0.045, 0.082, q), lean = (q - 0.5) * 0.105 + 0.010 * (R() - 0.5), z = (j - 1.5) * 0.0105, len = 0.118 + 0.012 * R(), red = q > 0.74; k.rod(M.tint, [x, y - 0.004, z], [x + lean, y + len - 0.010 * q, z * 2.2 + 0.006 * (R() - 0.5)], 0.0050, { r1: 0.0068, n: 5, open: true, colour: red ? (i + j) % 3 ? '#a62b34' : '#c0434a' : (i + j) % 3 ? '#17181a' : '#26282a' }); }
    k.box(M.tint, 0.245, 0.002, 0.056, -0.012, L + 0.168, 0, { rz: 0.09, colour: '#0f1011' });
  },
  // scoop of milky plastic with a white rim on a blue pole
  scoop(k, M, L) {
    k.rod(M.gloss, [0, 0, 0], [0, L - 0.30, 0], 0.0110, { n: 10, colour: '#2b7fa6' }); k.rod(M.tint, [0, L - 0.31, 0], [0, L, 0], 0.0125, { r1: 0.0150, n: 10, colour: '#d5d3cc' }); const rim = [[0, 0.00], [0.050, 0.012], [0.095, 0.055], [0.118, 0.13], [0.128, 0.24], [0.120, 0.33], [0.085, 0.372], [0, 0.385]], loop = [...rim, ...rim.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x, L + y, 0.018 - 0.030 * Math.sin(clamp(y / 0.385) * Math.PI)]);
    k.tube(M.tint, loop, 0.0068, { closed: true, n: 6, seg: 64, colour: '#eceae4' }); const half = (y) => { for (let i = 1; i < rim.length; i++) if (y <= rim[i][1]) return mix(rim[i - 1][0], rim[i][0], (y - rim[i - 1][1]) / (rim[i][1] - rim[i - 1][1])); return 0; };
    k.add(M.clear, sheet((u, v) => { const y = clamp(v * 0.385, 0.001, 0.384), x = (u * 2 - 1) * half(y); return [x, L + y, 0.018 - 0.030 * Math.sin((y / 0.385) * Math.PI) - 0.035 * (1 - (u * 2 - 1) ** 2) * Math.sin((y / 0.385) * Math.PI)]; }, 14, 16));
  },
  // window squeegee: red head with a black rubber lip and knob, black joint, bright pole
  squeegee(k, M, L) {
    k.rod(M.galv, [0, 0, 0], [0, L - 0.16, 0], 0.0095, { n: 10 }); k.rod(M.tint, [0, L - 0.18, 0], [0, L - 0.045, 0], 0.0140, { r1: 0.0200, n: 10, colour: '#18181b' }); k.ball(M.tint, 0.024, 0, L - 0.045, 0, { n: 12, colour: '#1b1b1f' });
    k.prism(M.gloss, [[-0.050, -0.030], [0.040, -0.030], [0.062, 0.006], [0.135, 0.016], [0.135, 0.044], [-0.135, 0.044], [-0.135, 0.018], [-0.070, 0.006]], 0.030, 0, L, 0, { bevel: 0.003, colour: '#b0263a' }); k.box(M.tint, 0.285, 0.020, 0.010, 0.004, L + 0.055, 0, { colour: '#161618' }); k.cyl(M.tint, 0.014, 0.014, 0.036, -0.152, L + 0.034, 0, { rz: Math.PI / 2, n: 12, colour: '#1a1a1c' });
  },
  // snow shovel: ribbed black blade, hollow side toward +z, yellow handle
  shovel(k, M, L) {
    k.rod(M.gloss, [0, 0, 0], [0, L - 0.02, 0], 0.0175, { n: 12, colour: '#dba312' }); k.rod(M.tint, [0, L - 0.04, -0.004], [0, L + 0.13, -0.012], 0.0190, { r1: 0.011, n: 10, colour: '#8d9298' });
    const H = 0.46, W = 0.235, ribs = [-0.80, -0.53, -0.27, 0, 0.27, 0.53, 0.80], half = (t) => W * (0.72 + 0.28 * smooth(t / 0.30)) * (1 - 0.05 * smooth((t - 0.93) / 0.07)), prof = (t) => -0.120 * Math.sin(Math.PI * clamp(t * 0.92 + 0.02)) + 0.052 * t; // seen from the side the blade is a shallow S
    const blade = (off) => (u, v) => { const x = u * 2 - 1, y = -0.02 + v * H; let r = 0; for (const c of ribs) { const lo = 0.13 + 0.10 * (1 - Math.abs(c)), d = Math.abs(x - c * (0.90 + 0.10 * v)) / 0.050; r = Math.max(r, (1 - smooth(d)) * smooth((v - lo) / 0.06) * smooth((0.90 - v) / 0.05)); } return [x * half(v), L + y, prof(v) + 0.030 * x * x * (1 - 0.4 * v) + 0.0085 * r + off]; };
    k.add(M.gloss, sheet(blade(0), 56, 18), null, '#1a1b1d'); k.add(M.gloss, sheet(blade(-0.004), 28, 12, true), null, '#141517'); for (const u of [0, 1]) k.tube(M.tint, Array.from({ length: 12 }, (_, i) => blade(0)(u, i / 11)), u ? 0.0032 : 0.0026, { n: 5, seg: 24, colour: u ? '#d9d8d2' : '#2a2b2d' });
    k.tube(M.tint, Array.from({ length: 9 }, (_, i) => blade(0)(i / 8, 1)), 0.0050, { n: 5, seg: 16, colour: '#1c1d1f' }); const c = blade(0)(1, 1); k.tube(M.tint, [[c[0] - 0.02, c[1] - 0.01, c[2]], [c[0] + 0.012, c[1] + 0.012, c[2] + 0.012], [c[0] + 0.030, c[1] - 0.012, c[2] - 0.004], [c[0] + 0.008, c[1] - 0.045, c[2] - 0.012], [c[0] - 0.012, c[1] - 0.038, c[2]]], 0.0060, { n: 5, seg: 16, colour: '#b9b8b2' });
    for (const [x, y] of [[-0.12, 0.93], [-0.06, 0.93], [0.06, 0.93], [0.12, 0.93], [0.02, 0.62], [-0.05, 0.62], [-0.03, 0.15], [0.03, 0.15]]) { const q = blade(0.010)(x / 0.47 + 0.5, y); k.ball(M.galv, 0.0042, ...q, { n: 6 }); }
  },
  // snow brush for the car: soft red grip, black shaft, red bristles on one side
  snowBrush(k, M, L, brush = true) {
    const red = '#a3203b', b = '#131316'; k.rod(M.tint, [0, 0, 0], [0, 0.055, 0], 0.0150, { r1: 0.0170, n: 12, colour: b }); k.lathe(M.tint, [[0.013, 0.050], [0.0215, 0.058], [0.0225, 0.11], [0.0205, 0.16], [0.0225, 0.205], [0.0160, 0.215]], 0, 0, 0, { n: 14, colour: red }); k.rod(M.tint, [0, 0.21, 0], [0, L - 0.20, 0], 0.0110, { n: 10, colour: b });
    if (brush) { k.box(M.tint, 0.028, 0.235, 0.022, 0, L - 0.105, 0, { round: 0.006, colour: b }); k.tube(M.tint, [[0, 0.24, 0], [-0.022, 0.29, 0], [-0.020, L - 0.24, 0], [0, L - 0.19, 0]], 0.0070, { n: 6, seg: 14, colour: b }); for (let i = 0; i < 18; i++) for (let j = 0; j < 3; j++) k.rod(M.tint, [0.010, L - 0.215 + i * 0.0125, (j - 1) * 0.008], [0.075, L - 0.218 + i * 0.0128, (j - 1) * 0.013], 0.0052, { r1: 0.0064, n: 4, open: true, colour: (i + j) % 3 ? '#c23e52' : '#a92f45' }); k.box(M.tint, 0.002, 0.225, 0.034, 0.0745, L - 0.106, 0, { colour: '#a93046' }); }
    else { k.box(M.cloth, 0.075, 0.24, 0.035, 0, L - 0.12, 0, { round: 0.015, colour: '#1c2c55' }); k.box(M.tint, 0.030, 0.25, 0.040, 0.030, L - 0.115, 0, { round: 0.010, colour: '#15161c' }); }
  },
};

/* ------------------------------------------------ the rack: three ladders of 2x4 held by two posts, the whole leaning a little against the wall. Its own coordinates: x from the car side toward the wall, y up, z 0 at the street end and negative toward the back */
function rack(k, wood, Q) {
  const { L, D, top, mid } = Q, w = 0.089, t = 0.038, on = [0, 1, 0], flat = [0, 0, 1];
  const rail = (x, y, z0, z1) => board(k, wood, [x, y, z0], [x, y, z1], on), rung = (x0, x1, y, z) => board(k, wood, [x0, y, z], [x1, y, z], flat);
  for (const z of [0, -L]) { const s = z ? 1 : -1; board(k, wood, [t / 2, 0.012, z + (s * w) / 2], [t / 2, top, z + (s * w) / 2], [0, 0, 1]); board(k, wood, [t + w / 2 + 0.001, 0, z - (z ? 0 : 0.019) + (z ? 0.019 : 0)], [t + w / 2 + 0.001, top - 0.003, z - (z ? 0 : 0.019) + (z ? 0.019 : 0)], [1, 0, 0]); }
  const a = -w - 0.001, b = -L + w + 0.001;
  rail(t / 2, top - w / 2, a, b); for (const z of Q.rungsTop) rung(t, D, top - t / 2, z); board(k, wood, [D + t / 2, top - w / 2 - 0.004, 0.0], [D + t / 2, top - w / 2 - 0.004, -0.42], on);
  rail(t / 2, mid - w / 2, a, b); rail(D - t / 2, mid - w / 2 - 0.004, 0, -L); for (const z of Q.rungsMid) rung(t, D - t, mid - t / 2, z);
  rail(t / 2, w / 2, a, b); rail(D - t / 2, w / 2, 0, -L); for (const z of Q.rungsLow) rung(t, D - t, t / 2 + 0.002, z);
  rung(t + w, D - t, mid - t / 2, -0.045); rung(t + w, D - t, t / 2 + 0.002, -0.045);
}

/* ------------------------------------------------ cloth, cord, ball and other single things */
function cloth(k, M) { // blue microfibre towel with an orange seam, thrown over the corner of the rack; own coordinates: x toward the wall, y = 0 on the wood, z toward the street
  const f = (u, v) => { const s = u * 0.36, fold = 0.016 * Math.sin(v * 9 + u * 5) + 0.010 * Math.sin(v * 17 - u * 7 + 1), z = (v - 0.5) * 0.24 + 0.020 * Math.sin(u * 6 + 1) * (0.4 + u); const over = 0.17, bump = 0.030 * Math.exp(-(((u - 0.32) / 0.22) ** 2)); if (s < over) return [over - s - 0.012, 0.010 + bump + Math.abs(fold) * 1.1 + 0.020 * smooth(1 - u * 2.6) * Math.sin(v * 7), z]; const d = s - over; return [-0.018 - 0.35 * fold - 0.10 * d, 0.012 + bump - d * (0.98 - 0.35 * Math.abs(v - 0.62)), z + 0.10 * d * (v - 0.2)]; };
  k.add(M.cloth, sheet(f, 26, 20), null, '#2b559f'); const e = []; for (let i = 0; i <= 10; i++) e.push(f(i / 10, 0)); for (let i = 1; i <= 8; i++) e.push(f(1, i / 8)); for (let i = 9; i >= 0; i--) e.push(f(i / 10, 1)); for (let i = 7; i > 0; i--) e.push(f(0, i / 8)); k.tube(M.tint, e, 0.0032, { closed: true, n: 5, seg: 90, colour: '#c9744f' });
}
function coil(k, M, r0 = 0.0048) { // orange extension cord, thrown down in loops; own coordinates: y = 0 on the shelf, x toward the wall, z toward the street
  const R = rng(5), c = '#e2621c', loops = 11; let p = []; for (let i = 0; i < loops; i++) { const a = 0.185 + 0.050 * R(), b = 0.095 + 0.035 * R(), cx = 0.030 * (R() - 0.5), cz = 0.050 * (R() - 0.5), h = 0.010 + 0.010 * i, tilt = 0.10 * (R() - 0.5), turn = 0.35 * (R() - 0.5); for (let j = 0; j < 12; j++) { const q = (j / 12) * TAU, x = a * Math.cos(q), z = b * Math.sin(q), X = cx + x * Math.cos(turn) - z * Math.sin(turn), Zz = cz + x * Math.sin(turn) + z * Math.cos(turn), out = Math.max(0, Math.abs(X) - 0.15); p.push([X, h + 0.030 * Math.max(0, Math.sin(q * 2 + i)) * R() + tilt * x - out * 0.9 * (i < 5 ? 1 : 0.3), Zz]); } }
  k.tube(M.gloss, p, r0, { n: 6, seg: p.length * 4, colour: c });
}

function ball(k, M, r = 0.119) { // basketball without a name: eight fields, dark seams
  k.ball(M.tint, r, 0, 0, 0, { n: 30, colour: '#9c5531' }); const s = '#1d1512', e = r * 1.003, ring = (f) => Array.from({ length: 40 }, (_, i) => f((i / 40) * TAU)); const seam = (f) => k.tube(M.tint, ring(f), 0.0022, { closed: true, n: 4, seg: 56, colour: s });
  seam((a) => [e * Math.cos(a), e * Math.sin(a), 0]); seam((a) => [0, e * Math.cos(a), e * Math.sin(a)]); for (const q of [-1, 1]) seam((a) => { const y = 0.80 * Math.cos(a), z = 0.62 * Math.sin(a) , l = Math.hypot(y, z); return [q * e * Math.sqrt(Math.max(0, 1 - Math.min(0.99, l) ** 2)), e * y, e * z]; });
}
function slimBin(k, M, { w = 0.29, d = 0.52, h = 0.76, colour = '#24427f' } = {}) { // tall narrow bin, open at the top; own coordinates: middle of the bottom
  const R = 0.035, lo = 0.80, dark = new THREE.Color(colour).multiplyScalar(0.55), ring = (s, y, g = 0) => { const a = (w / 2) * s + g, b = (d / 2) * (s + (1 - s) * 0.45) + g, p = []; for (const [cx, cz, q] of [[a - R, b - R, 0], [-a + R, b - R, 1], [-a + R, -b + R, 2], [a - R, -b + R, 3]]) for (let i = 0; i <= 3; i++) { const t = ((q + i / 3) * Math.PI) / 2; p.push([cx + R * Math.cos(t), y, cz + R * Math.sin(t)]); } p.push(p[0]); return p; };
  const loft = (rings, c, flip) => { const n = rings[0].length - 1, m = rings.length - 1; k.add(M.tint, sheet((u, v) => { const j = Math.min(m - 1, Math.floor(v * m)), f = v * m - j, i = Math.min(n - 1, Math.floor(u * n)), g = u * n - i, A = rings[j], B2 = rings[j + 1]; return [0, 1, 2].map((q) => mix(mix(A[i][q], A[i + 1][q], g), mix(B2[i][q], B2[i + 1][q], g), f)); }, n, m, flip), null, c); };
  loft([ring(lo, 0), ring(lo, 0.004), ring(mix(lo, 1, 0.80), h * 0.84), ring(1, h * 0.86, 0.004), ring(1, h - 0.030, 0.006), ring(1, h - 0.030, 0.014), ring(1, h, 0.014), ring(1, h, 0.004)], colour, true); loft([ring(1, h, 0.004), ring(mix(lo, 1, 0.5), h * 0.45, -0.004)], dark, true); k.box(M.tint, w * 0.86, 0.004, d * 0.88, 0, h * 0.46, 0, { colour: '#10182b' });
  for (const s of [-1, 1]) { for (const q of [-0.30, 0, 0.30]) k.box(M.tint, 0.010, h * 0.62, 0.016, s * (w / 2) * 0.915, h * 0.44, q * d, { rz: -s * 0.040, colour }); k.box(M.tint, 0.006, 0.035, 0.12, s * (w / 2 + 0.006), h * 0.91, 0, { colour: dark }); for (const q of [-1, 1]) k.box(M.tint, 0.015, h * 0.62, 0.010, q * w * 0.27, h * 0.44, s * (d / 2) * 0.955, { rx: s * 0.022, colour }); }
}
const wicker = () => canvas(512, 256, (c, w, h) => { const R = rng(3); c.fillStyle = '#8f8a82'; c.fillRect(0, 0, w, h); for (let j = 0; j < 26; j++) for (let i = 0; i < 40; i++) { const y = (j + 0.5) * (h / 26) + 2 * (R() - 0.5), x = i * (w / 40) + (j % 2 ? w / 80 : 0), g = 150 + 70 * R(); c.fillStyle = `rgb(${g},${g * 0.98},${g * 0.93})`; c.beginPath(); c.ellipse(x + 6, y, w / 60, h / 62, 0.05 * (R() - 0.5), 0, TAU); c.fill(); if (R() < 0.16) { c.fillStyle = `rgba(${70 + 50 * R()},${60 + 40 * R()},55,0.55)`; c.beginPath(); c.ellipse(x + 6, y + 2, w / 70, h / 120, 0, 0, TAU); c.fill(); } } });
function basket(k, M, mat, { r0 = 0.15, r1 = 0.245, h = 0.60 } = {}) { // whitewashed wicker basket, square with round corners, full of dark things
  const sq = (r, a) => { const c = Math.cos(a), s = Math.sin(a), p = 5; const q = r / Math.pow(Math.abs(c) ** p + Math.abs(s) ** p, 1 / p); return [q * c, q * s * 0.80]; }; const wall = (off) => (u, v) => { const r = mix(r0, r1, v) + off + 0.004 * Math.sin(v * 160) * 0.5, [x, z] = sq(r, u * TAU); return [x, v * h, z]; };
  k.add(mat, sheet(wall(0), 40, 18, true)); k.add(mat, sheet((u, v) => wall(-0.014)(u, 1 - v * 0.35), 40, 4, true)); k.tube(M.tint, Array.from({ length: 28 }, (_, i) => { const [x, z] = sq(r1 - 0.004, (i / 28) * TAU); return [x, h + 0.004, z]; }), 0.012, { closed: true, n: 6, seg: 56, colour: '#c9c5bc' }); k.add(M.tint, sheet((u, v) => { const [x, z] = sq((r1 - 0.02) * Math.sqrt(v), u * TAU); return [x, h - 0.06 + 0.05 * sway(x * 9, 2) + 0.05 * (1 - v), z]; }, 24, 5, true), null, '#1c1c1f');
  k.box(M.tint, 0.16, 0.10, 0.05, 0.02, h + 0.00, 0.02, { rz: 0.5, rx: 0.3, round: 0.02, colour: '#232327' }); k.box(M.tint, 0.13, 0.03, 0.09, -0.04, h + 0.012, -0.02, { rz: -0.35, colour: '#8d8b86' });
}
function chest(k, M, { w, d, h }) { // chest freezer; own coordinates: back left corner on the floor, x along the wall, z toward the street
  const white = '#e9e8e4', cream = '#e6dfcd', lid = 0.055, gap = 0.010; k.box(M.gloss, w, h - lid - gap - 0.045, d - 0.02, w / 2, 0.045 + (h - lid - gap - 0.045) / 2, d / 2 - 0.01, { round: 0.022, colour: white }); k.box(M.tint, w - 0.06, 0.05, d - 0.08, w / 2, 0.025, d / 2 - 0.01, { colour: '#4a4a4a' }); k.box(M.tint, w - 0.02, gap + 0.01, d - 0.03, w / 2, h - lid - gap / 2, d / 2 - 0.01, { colour: '#8f8c84' });
  k.box(M.tint, w + 0.006, lid - 0.006, d + 0.006, w / 2, h - lid / 2 - 0.003, d / 2, { round: 0.010, colour: cream }); k.box(M.gloss, w + 0.012, 0.030, d + 0.012, w / 2, h - lid + 0.017, d / 2, { round: 0.006, colour: '#dedcd4' });
  const R = rng(9); for (let i = 0; i < 16; i++) k.box(M.tint, 0.004 + 0.008 * R(), 0.0008, 0.003 + 0.004 * R(), w * (0.08 + 0.8 * R()), h + 0.0002, d * (0.1 + 0.8 * R()), { ry: R() * 3, colour: '#8a8475' });
}
function wireShelf(k, M, { w = 0.61, h = 1.21 } = {}) { // a bright wire shelf standing on edge: w across, h up; its underside with the double wires toward +z
  const c = '#c9ccce', r = 0.0032; for (const s of [-1, 1]) { for (const z of [0, 0.030]) k.rod(M.galv, [s * w / 2, 0.02, z], [s * w / 2, h - 0.02, z], r, { n: 6 }); for (const z of [0, 0.030]) k.rod(M.galv, [-w / 2, h * (s + 1) / 2, z], [w / 2, h * (s + 1) / 2, z], r, { n: 6 }); }
  for (let i = 1; i < 6; i++) { const x = -w / 2 + (i * w) / 6; for (const z of [0.006, 0.030]) k.rod(M.galv, [x, 0, z], [x, h, z], r * 0.95, { n: 5 }); k.tube(M.galv, Array.from({ length: 25 }, (_, j) => [x, (j / 24) * h, j % 2 ? 0.007 : 0.029]), 0.0021, { n: 4, seg: 48 }); }
  for (let y = 0.020; y < h - 0.01; y += 0.0254) k.rod(M.galv, [-w / 2, y, -0.001], [w / 2, y, -0.001], 0.0020, { n: 4, open: true }); for (const x of [-1, 1]) for (const y of [0.018, h - 0.018]) { k.cyl(M.galv, 0.0165, 0.0150, 0.038, x * (w / 2 - 0.002), y, 0.015, { rx: Math.PI / 2, n: 14, open: true }); k.cyl(M.tint, 0.0130, 0.0130, 0.036, x * (w / 2 - 0.002), y, 0.015, { rx: Math.PI / 2, n: 12, colour: '#4a4c4e' }); }
}
function yellowPlug(k, M) { // big round plug with a grip; own coordinates: middle of the plate on the wall, z into the room
  const y = '#dc9a16'; k.cyl(M.tint, 0.036, 0.034, 0.040, 0, 0, 0.022, { rx: Math.PI / 2, n: 20, colour: y }); k.add(M.tint, new THREE.SphereGeometry(1, 20, 12), at(0, -0.006, 0.042, { s: [0.035, 0.046, 0.020] }), y); k.box(M.tint, 0.013, 0.080, 0.026, 0, -0.006, 0.062, { round: 0.006, colour: '#e3a41f' }); k.rod(M.tint, [0, -0.040, 0.036], [0.003, -0.076, 0.034], 0.024, { r1: 0.018, n: 16, colour: y }); k.rod(M.tint, [0.003, -0.074, 0.034], [0.006, -0.100, 0.033], 0.0125, { n: 12, colour: '#141416' }); k.rod(M.galv, [0.0055, -0.090, 0.033], [0.008, -0.108, 0.033], 0.0150, { n: 14 });
}
function smallPlug(k, M, c, y = 0) { k.cyl(M.tint, 0.015, 0.012, 0.026, 0, y, 0.016, { rx: Math.PI / 2, n: 12, colour: c }); k.rod(M.tint, [0, y, 0.022], [0.001, y - 0.030, 0.018], 0.0085, { r1: 0.0050, n: 8, colour: c }); }
function doorEdge(k, M, pts, foam) { // black foam strip on the wall that keeps the car door off the paint; pts: [z, lower edge, upper edge, how far it has come off] from the street end to the back, x = 0 on the wall, -x into the room
  const n = pts.length - 1, look = (u) => { const q = Math.min(n - 1e-6, u * n), i = Math.floor(q), f = smooth(q - i) * 0.5 + (q - i) * 0.5; return pts[i].map((a, j) => mix(a, pts[i + 1][j], f)); }, face = (off) => (u, v) => { const [z, a, b, o] = look(u); return [-(0.008 + o * (0.35 + 0.65 * v) + off), mix(a, b, v), z]; };
  k.add(M.black, sheet(face(0.006), 40, 6, false)); const edge = (v) => k.add(M.tint, sheet((u, w) => { const p = face(0.006)(u, v); return [mix(p[0], Math.min(-0.001, p[0] + 0.010), w), p[1], p[2]]; }, 40, 1, v < 0.5), null, '#3b3936'); edge(0); edge(1);
  const [z, a, b, o] = pts[0]; k.add(M.tint, sheet((u, v) => [-(0.001 + u * (0.007 + o * (0.35 + 0.65 * v))), mix(a, b, v), z + 0.001], 1, 6, false), null, '#2a2a2b'); k.box(M.tint, 0.013, (b - a) * 0.80, 0.030, -0.0070, mix(a, b, 0.56), z + 0.012, { colour: foam }); k.box(M.tint, 0.014, 0.030, 0.034, -0.0075, b - 0.020, z + 0.012, { rx: 0.35, colour: '#d2ab3d' });
}
function wallOutlet(k, M) { // outlet with a small bell transformer hanging in it; own coordinates: middle of the plate, z out of the wall, x along it
  k.box(M.trim, 0.072, 0.116, 0.006, 0, 0, 0.003, { round: 0.002 }); k.box(M.tint, 0.034, 0.028, 0.004, 0, 0.028, 0.0065, { round: 0.002, colour: '#d9d6ce' }); k.box(M.tint, 0.062, 0.076, 0.046, 0, -0.036, 0.030, { round: 0.010, colour: '#c9c4b6' }); k.box(M.tint, 0.022, 0.034, 0.002, 0.010, -0.040, 0.0535, { colour: '#1a1718' }); k.box(M.tint, 0.007, 0.007, 0.002, 0.014, -0.050, 0.0545, { colour: '#a3262b' }); k.box(M.tint, 0.014, 0.018, 0.014, 0.022, -0.080, 0.014, { colour: '#3b8a63' });
}

export function build({ M, S }) {
  const k = new Kit(), W = S.wallR, B = S.wallB; nth = 0; const wood = new THREE.MeshStandardMaterial({ map: pine(), roughness: 0.72, vertexColors: true }), cane = new THREE.MeshStandardMaterial({ map: wicker(), roughness: 0.95 });
  /* ---- the rack as measured: foot of the street-side corner next to the car, length along the wall, depth, height of the top and of the middle shelf, lean toward the wall ---- */
  const Q = S.rack ?? { x: W - 0.32, z: B + 3.0, L: 2.2, D: 0.30, top: 1.50, mid: 0.76, lean: 0.09, yaw: 0 };
  const RB = at(Q.x, 0, Q.z, { rz: -Q.lean, ry: Q.yaw || 0 }), P = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(RB).toArray(), L = Q.L;
  wrap(k, RB, () => rack(k, wood, { ...Q, rungsTop: [-0.045, -L * 0.30, -L * 0.58, -L + 0.045], rungsMid: [-L * 0.27, -L * 0.50, -L * 0.74, -L + 0.12], rungsLow: [-0.30, -L * 0.35, -L * 0.6, -L + 0.12] }));
  wrap(k, stand(P(0.10, 0.045, -L * 0.72), P(0.17, 1.7, -L + 0.10)), () => T.bowRake(k, M, wood, 1.62));
  wrap(k, stand(P(0.10, 0.045, -L * 0.55), P(0.18, 1.7, -L * 0.60)), () => T.weasel(k, M, 1.50));
  wrap(k, stand(P(0.18, 0.045, -L * 0.47), P(0.24, 1.4, -L * 0.56)), () => T.shrubRake(k, M, 1.26));
  wrap(k, stand(P(0.10, 0.045, -L * 0.42), P(0.16, 1.6, -L * 0.45)), () => T.broom(k, M, 1.45));
  wrap(k, stand(P(0.16, 0.045, -L * 0.38), P(0.24, 1.6, -L * 0.47)), () => T.scoop(k, M, 1.30));
  wrap(k, stand(P(0.16, 0.045, -L * 0.30), P(0.24, 1.3, -L * 0.36)), () => T.squeegee(k, M, 1.22));
  wrap(k, stand(P(0.14, 0.045, -L * 0.10), P(0.27, 1.6, -L * 0.20)), () => T.shovel(k, M, 1.52));
  wrap(k, stand(P(0.15, 0.045, -0.12), P(0.27, 0.6, -0.25), [0, 0, 1]), () => T.snowBrush(k, M, 0.60));
  wrap(k, RB.clone().multiply(at(0.08, Q.top, -0.10)), () => cloth(k, M)); wrap(k, RB.clone().multiply(at(0.17, Q.mid, -0.16)), () => coil(k, M));
  wrap(k, at(...P(0.13, 0.16, -L + 0.45), { rx: 0.5, ry: 0.8, rz: 0.3 }), () => ball(k, M));

  /* ---- back wall: plugs and cables (the bare plates belong to room), freezer, wire shelf ---- */
  const pl = S.plates ?? {}, pw = pl.power ?? [0.475, 1.243], ou = pl.outlet ?? [1.749, 1.243], co = pl.corner ?? [W - 0.42, 0.95], w0 = B + 0.006, F = S.freezer ?? { x: 2.045, w: 1.05, d: 0.66, h: 0.86 };
  wrap(k, at(pw[0], pw[1], w0), () => yellowPlug(k, M));
  { const x = pw[0], y = pw[1], c = '#19191b'; k.tube(M.tint, [[x + 0.007, y - 0.098, w0 + 0.033], [x + 0.022, y - 0.20, w0 + 0.045], [x + 0.052, y - 0.30, w0 + 0.060], [x + 0.110, y - 0.50, w0 + 0.085], [x + 0.175, y - 0.68, w0 + 0.095], [x + 0.262, y - 0.895, w0 + 0.080], [x + 0.338, y - 1.050, w0 + 0.055], [x + 0.425, y - 1.140, w0 + 0.040], [x + 0.515, 0.045, w0 + 0.030], [x + 0.69, 0.030, w0 + 0.026], [x + 0.95, 0.029, w0 + 0.028], [x + 1.25, 0.030, w0 + 0.024], [F.x + 0.10, 0.030, w0 + 0.03]], 0.0125, { n: 9, seg: 90, colour: c }); }
  wrap(k, at(ou[0], ou[1], w0), () => { smallPlug(k, M, '#e4e1d8', 0.026); smallPlug(k, M, '#17171a', -0.024); });
  return { group: k.group() };
}
