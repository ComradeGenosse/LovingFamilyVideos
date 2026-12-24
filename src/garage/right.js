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
    const base = [217, 180, 138], line = [188, 138, 92], knot = [112, 66, 36];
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
  const W = w / 2, T = t / 2, ring = [[-W + c, T], [W - c, T], [W, T - c], [W, -T + c], [W - c, -T], [-W + c, -T], [-W, -T + c], [-W, T - c]], p = [], n = [], uv = [], s0 = Math.floor(R() * STRIPS), s1 = Math.floor(R() * STRIPS), u0 = R(), rowV = (s, v) => 1 - ((s + clamp(v, 0.02, 0.98)) * 72) / 512;
  for (let i = 0; i < 8; i++) { const P = ring[i], Q = ring[(i + 1) % 8], nx = P[1] - Q[1], ny = Q[0] - P[0], l = Math.hypot(nx, ny), face = i === 0 || i === 4, s = i < 3 || i === 7 ? s0 : s1, va = face ? P[0] / w + 0.5 : (i < 4 ? 0.62 : 0.05) + ((P[1] / t + 0.5) * 0.33), vb = face ? Q[0] / w + 0.5 : (i < 4 ? 0.62 : 0.05) + ((Q[1] / t + 0.5) * 0.33);
    for (const [pt, y, v] of [[P, 0, va], [Q, L, vb], [P, L, va], [P, 0, va], [Q, 0, vb], [Q, L, vb]]) { p.push(pt[0], y, pt[1]); n.push(nx / l, 0, ny / l); uv.push(u0 + y / LONG, rowV(s, v)); } }
  for (const [y, ny] of [[0, -1], [L, 1]]) for (let i = 1; i < 7; i++) for (const q of ny < 0 ? [0, i + 1, i] : [0, i, i + 1]) { const P = ring[q]; p.push(P[0], y, P[1]); n.push(0, ny, 0); uv.push((s0 + P[0] / w + 0.5) / 8, 0.015 + (P[1] / t + 0.5) * 0.12); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const tone = new THREE.Color(colour ?? '#ffffff'), f = 0.93 + 0.12 * R(); tone.r *= f; tone.g *= f * (0.985 + 0.03 * R()); tone.b *= f * (0.96 + 0.06 * R()); return k.add(mat, g, m, tone);
}

/* ------------------------------------------------ the tools, each standing on its handle */
const wrap = (k, m, draw) => { const was = k.base; k.base = was ? was.clone().multiply(m) : m; draw(); k.base = was; };
const T = {
  // bow rake: long wooden handle, steel bow, a bar with fourteen teeth
  bowRake(k, M, wood, L) {
    k.rod(M.tint, [0, 0, 0], [0, L - 0.10, 0], 0.0155, { r1: 0.0140, n: 10, colour: '#94796a' }); const s = '#2c2826'; k.rod(M.gloss, [0, L - 0.14, 0], [0, L, 0], 0.0165, { r1: 0.010, n: 10, colour: s });
    for (const q of [-1, 1]) k.tube(M.gloss, [[0, L - 0.02, 0], [q * 0.020, L + 0.018, 0], [q * 0.090, L + 0.034, 0.002], [q * 0.150, L + 0.060, 0.003], [q * 0.170, L + 0.100, 0.002], [q * 0.174, L + 0.150, 0]], 0.0042, { n: 6, seg: 26, colour: s });
    k.box(M.gloss, 0.374, 0.016, 0.007, 0, L + 0.152, 0, { colour: s }); for (let i = 0; i < 14; i++) { const x = -0.180 + (i * 0.360) / 13; k.tube(M.gloss, [[x, L + 0.150, 0], [x, L + 0.156, -0.022], [x, L + 0.150, -0.047]], 0.0038, { n: 4, seg: 4, colour: s }); }
  },
  // rotary cultivator: three stars of curved tines over a bracket
  weasel(k, M, L) {
    const R = rng(31), s = '#6a5d50', d = '#33281f'; k.rod(M.tint, [0, 0, 0], [0, L, 0], 0.0125, { n: 10, colour: '#17171a' }); k.rod(M.tint, [0, L - 0.72, 0], [0, L - 0.665, 0], 0.0150, { n: 10, colour: '#c08a55' }); k.rod(M.tint, [0, 0.1, 0], [0, L - 0.72, 0], 0.0148, { n: 10, colour: '#1a1614' });
    k.box(M.tint, 0.215, 0.030, 0.050, 0, L + 0.012, 0, { round: 0.006, colour: d }); k.box(M.tint, 0.05, 0.022, 0.053, 0.0, L + 0.018, 0, { colour: '#7c2f22' });
    for (let j = -1; j < 2; j++) { const x = j * 0.082; k.box(M.tint, 0.013, 0.088, 0.034, x, L + 0.068, 0, { rz: j * 0.05, colour: d }); k.cyl(M.gloss, 0.012, 0.012, 0.022, x, L + 0.112, 0, { rz: Math.PI / 2, n: 10, colour: s });
      for (let i = 0; i < 15; i++) { const a = (i / 15) * TAU + 0.35 * R() + j, q = [-1, 0, 1][i % 3], r = 0.058 + 0.012 * R(), h = [x + q * 0.004, L + 0.112, 0], e = [x + q * (0.018 + 0.010 * R()), L + 0.112 + r * Math.cos(a), r * Math.sin(a)]; k.rod(M.gloss, h, e, 0.0046, { r1: 0.0012, n: 4, open: true, colour: i % 4 ? '#5f574e' : '#7b7063' }); } }
  },
  // small fan rake for under shrubs, red handle
  shrubRake(k, M, L) {
    k.rod(M.gloss, [0, 0, 0], [0, L - 0.30, 0], 0.0130, { n: 10, colour: '#b32233' }); k.rod(M.tint, [0, L - 0.31, 0], [0, L - 0.10, 0], 0.0150, { r1: 0.0125, n: 10, colour: '#3a383b' }); wrap(k, at(0, L * 0.34 - 0.030, 0, { s: 0.66 }), () => { k.prism(M.tint, [[-0.020, -0.03], [0.020, -0.03], [0.058, 0.035], [0.052, 0.055], [-0.052, 0.055], [-0.058, 0.035]], 0.020, 0, L - 0.085, 0, { colour: '#4a4745' });
    for (let i = 0; i < 9; i++) { const q = (i - 4) / 4, x0 = q * 0.050, x1 = q * 0.105; k.tube(M.gloss, [[x0, L - 0.04, 0.002], [mix(x0, x1, 0.5), L + 0.03, 0.006], [x1 * 0.93, L + 0.095, 0.018], [x1, L + 0.108, 0.045]], 0.0032, { n: 4, seg: 9, colour: '#454341' }); }
    k.box(M.gloss, 0.150, 0.007, 0.006, 0, L + 0.030, 0.008, { colour: '#454341' }); });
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
    k.rod(M.gloss, [0, 0, 0], [0, L - 0.30, 0], 0.0110, { n: 10, colour: '#2b7fa6' }); k.rod(M.tint, [0, L - 0.31, 0], [0, L, 0], 0.0125, { r1: 0.0150, n: 10, colour: '#d5d3cc' }); const rim = [[0, 0.00], [0.050, 0.011], [0.095, 0.050], [0.116, 0.118], [0.124, 0.218], [0.114, 0.300], [0.080, 0.338], [0, 0.350]], loop = [...rim, ...rim.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x, L + y, 0.018 - 0.030 * Math.sin(clamp(y / 0.350) * Math.PI)]);
    k.tube(M.tint, loop, 0.0082, { closed: true, n: 6, seg: 64, colour: '#f3f1ea' }); const half = (y) => { for (let i = 1; i < rim.length; i++) if (y <= rim[i][1]) return mix(rim[i - 1][0], rim[i][0], (y - rim[i - 1][1]) / (rim[i][1] - rim[i - 1][1])); return 0; };
    k.add(M.cloth, sheet((u, v) => { const y = clamp(v * 0.350, 0.001, 0.349), x = (u * 2 - 1) * half(y); return [x, L + y, 0.018 - 0.030 * Math.sin((y / 0.350) * Math.PI) - 0.035 * (1 - (u * 2 - 1) ** 2) * Math.sin((y / 0.350) * Math.PI)]; }, 14, 16), null, '#cbc9c2');
  },
  // window squeegee: red head with a black rubber lip and knob, black joint, bright pole
  squeegee(k, M, L) {
    k.rod(M.galv, [0, 0, 0], [0, L - 0.16, 0], 0.0095, { n: 10 }); k.rod(M.tint, [0, L - 0.18, 0], [0, L - 0.045, 0], 0.0140, { r1: 0.0200, n: 10, colour: '#18181b' }); k.ball(M.tint, 0.024, 0, L - 0.045, 0, { n: 12, colour: '#1b1b1f' });
    k.prism(M.gloss, [[-0.045, -0.030], [0.035, -0.030], [0.056, 0.006], [0.125, 0.016], [0.125, 0.042], [-0.092, 0.042], [-0.092, 0.018], [-0.060, 0.006]], 0.030, 0, L, 0, { bevel: 0.003, colour: '#b0263a' }); k.box(M.tint, 0.222, 0.020, 0.010, 0.016, L + 0.053, 0, { colour: '#161618' }); k.cyl(M.tint, 0.014, 0.014, 0.030, -0.104, L + 0.032, 0, { rz: Math.PI / 2, n: 12, colour: '#1a1a1c' });
  },
  // snow shovel: ribbed black blade, hollow side toward +z, yellow handle
  shovel(k, M, L) {
    k.rod(M.gloss, [0, 0, 0], [0, L - 0.02, 0], 0.0175, { n: 12, colour: '#dba312' }); k.rod(M.tint, [0, L - 0.04, -0.004], [0, L + 0.13, -0.012], 0.0190, { r1: 0.011, n: 10, colour: '#8d9298' });
    const H = 0.375, W = 0.200, ribs = [-0.80, -0.53, -0.27, 0, 0.27, 0.53, 0.80], half = (t) => W * (0.72 + 0.28 * smooth(t / 0.30)) * (1 - 0.05 * smooth((t - 0.93) / 0.07)), prof = (t) => 0.012 - 0.128 * t + 0.200 * t * t; // seen from the side the blade is a shallow S
    const blade = (off) => (u, v) => { const x = u * 2 - 1, y = -0.02 + v * H; let r = 0; for (const c of ribs) { const lo = 0.13 + 0.10 * (1 - Math.abs(c)), d = Math.abs(x - c * (0.90 + 0.10 * v)) / 0.050; r = Math.max(r, (1 - smooth(d)) * smooth((v - lo) / 0.06) * smooth((0.90 - v) / 0.05)); } return [x * half(v), L + y, prof(v) + 0.062 * x * x * Math.pow(1 - v, 1.4) + 0.008 * x * x + 0.0085 * r + off]; };
    k.add(M.gloss, sheet(blade(0), 56, 18), null, '#1a1b1d'); k.add(M.gloss, sheet(blade(-0.004), 28, 12, true), null, '#141517'); for (const u of [0, 1]) k.tube(M.tint, Array.from({ length: 12 }, (_, i) => blade(0)(u, i / 11)), u ? 0.0032 : 0.0026, { n: 5, seg: 24, colour: u ? '#d9d8d2' : '#2a2b2d' });
    k.tube(M.tint, Array.from({ length: 9 }, (_, i) => blade(0)(i / 8, 1)), 0.0050, { n: 5, seg: 16, colour: '#1c1d1f' }); const c = blade(0)(1, 1); k.tube(M.tint, [[c[0] - 0.02, c[1] - 0.01, c[2]], [c[0] + 0.012, c[1] + 0.012, c[2] + 0.012], [c[0] + 0.030, c[1] - 0.012, c[2] - 0.004], [c[0] + 0.008, c[1] - 0.045, c[2] - 0.012], [c[0] - 0.012, c[1] - 0.038, c[2]]], 0.0060, { n: 5, seg: 16, colour: '#b9b8b2' });
    for (const [x, y] of [[-0.12, 0.93], [-0.06, 0.93], [0.06, 0.93], [0.12, 0.93], [0.02, 0.62], [-0.05, 0.62], [-0.03, 0.15], [0.03, 0.15]]) { const q = blade(0.010)(x / 0.47 + 0.5, y); k.ball(M.galv, 0.0042, ...q, { n: 6 }); }
  },
  // snow brush for the car: soft red grip, black shaft, red bristles on one side
  snowBrush(k, M, L, brush = true) {
    const red = '#a3203b', b = '#131316'; k.rod(M.tint, [0, 0, 0], [0, 0.055, 0], 0.0150, { r1: 0.0170, n: 12, colour: b }); k.lathe(M.tint, [[0.013, 0.050], [0.0215, 0.058], [0.0225, 0.11], [0.0205, 0.16], [0.0225, 0.205], [0.0160, 0.215]], 0, 0, 0, { n: 14, colour: red }); k.rod(M.tint, [0, 0.21, 0], [0, L - 0.20, 0], 0.0110, { n: 10, colour: b });
    if (brush) { k.box(M.tint, 0.028, 0.235, 0.022, 0, L - 0.105, 0, { round: 0.006, colour: b }); k.tube(M.tint, [[0, 0.24, 0], [-0.022, 0.29, 0], [-0.020, L - 0.24, 0], [0, L - 0.19, 0]], 0.0070, { n: 6, seg: 14, colour: b }); for (let i = 0; i < 18; i++) for (let j = 0; j < 3; j++) k.rod(M.tint, [0.010, L - 0.215 + i * 0.0125, (j - 1) * 0.008], [0.075, L - 0.218 + i * 0.0128, (j - 1) * 0.013], 0.0052, { r1: 0.0064, n: 4, open: true, colour: (i + j) % 3 ? '#c23e52' : '#a92f45' }); k.box(M.tint, 0.002, 0.225, 0.034, 0.0745, L - 0.106, 0, { colour: '#a93046' }); }
    else { k.box(M.cloth, 0.075, 0.24, 0.035, 0, L - 0.12, 0, { round: 0.015, colour: '#17213f' }); k.box(M.tint, 0.030, 0.25, 0.040, 0.030, L - 0.115, 0, { round: 0.010, colour: '#15161c' }); }
  },
};

/* ------------------------------------------------ the rack: three ladders of 2x4 held by two posts, the whole leaning a little against the wall. Its own coordinates: x from the car side toward the wall, y up, z 0 at the street end and negative toward the back */
function rack(k, M, wood, Q) {
  const { L, D, top, mid } = Q, w = 0.089, t = 0.038, on = [0, 1, 0], flat = [0, 0, 1], a = -0.070, b = -L + 0.070;
  const rail = (x, y, z0, z1) => board(k, wood, [x, y, z0], [x, y, z1], on), rung = (x0, x1, y, z) => board(k, wood, [x0, y, z], [x1, y, z], flat);
  for (const [z, q] of [[0, -1], [-L, 1]]) { board(k, wood, [0.009, 0.006, z + q * 0.036], [0.009, top - 0.002, z + q * 0.036], [0, 0, 1], { w: 0.066, t: 0.018, c: 0.002 }); board(k, wood, [0.0545, 0, z + q * 0.019], [0.0545, top, z + q * 0.019], [1, 0, 0], { w: 0.0705 }); }
  rail(t / 2, top - w / 2, a, b); for (const z of Q.rungsTop) rung(t, z > -0.1 ? D - t : D, top - t / 2, z); rail(D - t / 2, top - w / 2 - 0.004, -0.006, -0.30);
  rail(t / 2, mid - w / 2, a, b); rail(D - t / 2, mid - w / 2 - 0.004, -0.004, -L + 0.004); for (const z of Q.rungsMid) rung(t, D - t, mid - t / 2, z);
  rail(t / 2, w / 2, a, b); rail(D - t / 2, w / 2, -0.008, -L + 0.008); for (const z of Q.rungsLow) rung(t, D - t, t / 2 + 0.002, z);
  for (const z of [-0.98, -1.16]) k.box(M.tint, 0.003, 0.092, 0.012, -0.0008, mid - w / 2, z, { colour: '#4a3a2c' });
}

/* ------------------------------------------------ cloth, cord, ball and other single things */
function cloth(k, M) { // blue microfibre towel with an orange seam, thrown over the corner of the rack; own coordinates: x toward the wall, y = 0 on the wood, z toward the street
  const f = (u, v) => { const s = u * 0.235, over = 0.130, q = v - 0.5, fold = 0.011 * Math.sin(v * 11 + u * 6) + 0.007 * Math.sin(v * 23 - u * 9 + 1) + 0.005 * Math.sin(u * 21 + v * 5), bump = 0.036 * Math.exp(-(((u - 0.40) / 0.20) ** 2)) * (1 - 0.6 * v); if (s < over) return [over - s - 0.022, 0.008 + bump + Math.abs(fold) + 0.018 * smooth(1 - u * 3) * Math.sin(v * 8), q * (0.150 + 0.045 * smooth(u * 2.2)) + 0.012 * Math.sin(u * 9)]; const d = s - over, e = d * (0.70 + 0.50 * Math.exp(-((q / 0.22) ** 2))); return [-0.024 - 0.5 * fold - 0.05 * d, 0.008 + bump * smooth(1 - d / 0.045) + Math.abs(fold) * smooth(1 - d / 0.03) - e, q * 0.195 * (1 - 3.6 * d) + 0.030 * d / 0.1]; };
  k.add(M.cloth, sheet(f, 30, 24), null, '#34578f'); const e = []; for (let i = 0; i <= 10; i++) e.push(f(i / 10, 0)); for (let i = 1; i <= 8; i++) e.push(f(1, i / 8)); for (let i = 9; i >= 0; i--) e.push(f(i / 10, 1)); for (let i = 7; i > 0; i--) e.push(f(0, i / 8)); k.tube(M.tint, e, 0.0032, { closed: true, n: 5, seg: 90, colour: '#c9744f' });
}
function coil(k, M, r0 = 0.0048) { // orange extension cord, thrown down in loops; own coordinates: y = 0 on the shelf, x toward the wall, z toward the street
  const R = rng(5), c = '#e2621c', loops = 13; const p = []; for (let i = 0; i < loops; i++) { const a = 0.128 + 0.034 * R(), b = 0.080 + 0.034 * R(), cx = 0.030 * (R() - 0.5), cz = 0.050 * (R() - 0.5), h = 0.007 + 0.0072 * i, tilt = 0.16 * (R() - 0.5), turn = 0.5 * (R() - 0.5), lift = 0.022 * R(); for (let j = 0; j < 12; j++) { const q = (j / 12) * TAU, x = a * Math.cos(q), z = b * Math.sin(q), X = cx + x * Math.cos(turn) - z * Math.sin(turn), out = Math.max(0, Math.abs(X) - 0.118); p.push([X, h + lift * Math.max(0, Math.sin(q * 2 + i)) + tilt * x - out * (i < 6 ? 1.5 : 0.4), cz + x * Math.sin(turn) + z * Math.cos(turn)]); } }
  k.tube(M.gloss, p, r0, { n: 6, seg: p.length * 4, colour: c }); k.box(M.tint, 0.034, 0.046, 0.0015, -0.012, 0.062, 0.100, { rx: -0.25, rz: 0.2, colour: '#dedbd2' });
  k.tube(M.gloss, [[0.02, 0.030, 0.080], [0.018, 0.014, 0.130], [0.012, -0.020, 0.172], [0.006, -0.070, 0.180], [0.004, -0.092, 0.180]], r0, { n: 6, seg: 26, colour: c }); k.box(M.tint, 0.026, 0.050, 0.018, 0.004, -0.112, 0.180, { round: 0.005, colour: '#e8662a' }); k.box(M.tint, 0.032, 0.020, 0.022, 0.004, -0.130, 0.180, { round: 0.004, colour: '#e8662a' }); k.tube(M.gloss, [[0.010, -0.020, 0.150], [0.040, -0.075, 0.150], [0.046, -0.040, 0.120], [0.040, 0.0, 0.09]], r0, { n: 6, seg: 18, colour: c }); k.box(M.tint, 0.022, 0.062, 0.020, -0.040, -0.090, 0.130, { round: 0.005, colour: '#17171a' });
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
const wicker = () => canvas(512, 256, (c, w, h) => { const R = rng(3); c.fillStyle = '#a8a49b'; c.fillRect(0, 0, w, h); for (let j = 0; j < 34; j++) for (let i = 0; i < 26; i++) { const y = (j + 0.5) * (h / 34) + 3 * (R() - 0.5), x = (i + R()) * (w / 26), g = 158 + 52 * R(); c.fillStyle = `rgba(${g},${g * 0.98},${g * 0.93},0.85)`; c.beginPath(); c.ellipse(x, y, w / (26 + 22 * R()), h / 88, 0.10 * (R() - 0.5), 0, TAU); c.fill(); if (R() < 0.20) { c.fillStyle = `rgba(${62 + 40 * R()},${56 + 30 * R()},50,0.50)`; c.beginPath(); c.ellipse(x + 6, y + 3, w / (40 + 60 * R()), h / 170, 0.1 * (R() - 0.5), 0, TAU); c.fill(); } } });
function basket(k, M, mat, { r0 = 0.15, r1 = 0.245, h = 0.60 } = {}) { // whitewashed wicker basket, square with round corners, full of dark things
  const sq = (r, a) => { const c = Math.cos(a), s = Math.sin(a), p = 5; const q = r / Math.pow(Math.abs(c) ** p + Math.abs(s) ** p, 1 / p); return [q * c, q * s * 0.80]; }; const wall = (off) => (u, v) => { const r = mix(r0, r1, v) + off + 0.004 * Math.sin(v * 160) * 0.5, [x, z] = sq(r, u * TAU); return [x, v * h, z]; };
  k.add(mat, sheet(wall(0), 40, 18, true)); k.add(mat, sheet((u, v) => wall(-0.014)(u, 1 - v * 0.35), 40, 4, true)); k.tube(M.tint, Array.from({ length: 28 }, (_, i) => { const [x, z] = sq(r1 - 0.004, (i / 28) * TAU); return [x, h + 0.004, z]; }), 0.012, { closed: true, n: 6, seg: 56, colour: '#c9c5bc' }); k.add(M.tint, sheet((u, v) => { const [x, z] = sq((r1 - 0.02) * Math.sqrt(v), u * TAU); return [x, h - 0.06 + 0.05 * sway(x * 9, 2) + 0.05 * (1 - v), z]; }, 24, 5, false), null, '#1c1c1f');
  k.box(M.tint, 0.16, 0.10, 0.05, 0.02, h + 0.00, 0.02, { rz: 0.5, rx: 0.3, round: 0.02, colour: '#232327' }); k.box(M.tint, 0.13, 0.03, 0.09, -0.04, h + 0.012, -0.02, { rz: -0.35, colour: '#8d8b86' });
}
function chest(k, M, { w, d, h }) { // chest freezer; own coordinates: back left corner on the floor, x along the wall, z toward the street
  const white = '#e9e8e4', cream = '#e6dfcd', lid = 0.055, gap = 0.010; k.box(M.gloss, w, h - lid - gap - 0.045, d - 0.02, w / 2, 0.045 + (h - lid - gap - 0.045) / 2, d / 2 - 0.01, { round: 0.022, colour: white }); k.box(M.tint, w - 0.06, 0.05, d - 0.08, w / 2, 0.025, d / 2 - 0.01, { colour: '#4a4a4a' }); k.box(M.tint, w - 0.02, gap + 0.01, d - 0.03, w / 2, h - lid - gap / 2, d / 2 - 0.01, { colour: '#8f8c84' });
  k.box(M.tint, w + 0.006, lid - 0.006, d + 0.006, w / 2, h - lid / 2 - 0.003, d / 2, { round: 0.010, colour: cream }); k.box(M.gloss, w + 0.012, 0.030, d + 0.012, w / 2, h - lid + 0.017, d / 2, { round: 0.006, colour: '#dedcd4' });
  const R = rng(9); for (let i = 0; i < 16; i++) k.box(M.tint, 0.004 + 0.008 * R(), 0.0008, 0.003 + 0.004 * R(), w * (0.08 + 0.8 * R()), h + 0.0002, d * (0.1 + 0.8 * R()), { ry: R() * 3, colour: '#b8b19f' });
}
function wireShelf(k, M, { w = 0.61, h = 1.21 } = {}) { // a bright wire shelf standing on edge: w across, h up; its underside with the double wires toward +z
  const c = '#dfe1e2', r = 0.0032; for (const s of [-1, 1]) { for (const z of [0, 0.030]) k.rod(M.gloss, [s * w / 2, 0.02, z], [s * w / 2, h - 0.02, z], r, { n: 6, colour: c }); for (const z of [0, 0.030]) k.rod(M.gloss, [-w / 2, h * (s + 1) / 2, z], [w / 2, h * (s + 1) / 2, z], r, { n: 6, colour: c }); }
  for (let i = 1; i < 6; i++) { const x = -w / 2 + (i * w) / 6; for (const z of [0.006, 0.030]) k.rod(M.gloss, [x, 0, z], [x, h, z], r * 0.95, { n: 5, colour: c }); k.tube(M.gloss, Array.from({ length: 25 }, (_, j) => [x, (j / 24) * h, j % 2 ? 0.007 : 0.029]), 0.0021, { n: 4, seg: 48, colour: c }); }
  for (let y = 0.020; y < h - 0.01; y += 0.0254) k.rod(M.gloss, [-w / 2, y, -0.001], [w / 2, y, -0.001], 0.0021, { n: 4, open: true, colour: '#b9bcbd' }); for (const x of [-1, 1]) for (const y of [0.018, h - 0.018]) { k.cyl(M.gloss, 0.0165, 0.0150, 0.038, x * (w / 2 - 0.002), y, 0.015, { rx: Math.PI / 2, n: 14, open: true, colour: c }); k.cyl(M.tint, 0.0130, 0.0130, 0.036, x * (w / 2 - 0.002), y, 0.015, { rx: Math.PI / 2, n: 12, colour: '#4a4c4e' }); }
}
function yellowPlug(k, M) { // big round plug with a grip; own coordinates: middle of the plate on the wall, z into the room
  const y = '#dc9a16'; k.cyl(M.tint, 0.036, 0.034, 0.040, 0, 0, 0.022, { rx: Math.PI / 2, n: 20, colour: y }); k.add(M.tint, new THREE.SphereGeometry(1, 20, 12), at(0, -0.006, 0.042, { s: [0.035, 0.046, 0.020] }), y); k.box(M.tint, 0.013, 0.080, 0.026, 0, -0.006, 0.062, { round: 0.006, colour: '#e3a41f' }); k.rod(M.tint, [0, -0.040, 0.036], [0.003, -0.076, 0.034], 0.024, { r1: 0.018, n: 16, colour: y }); k.rod(M.tint, [0.003, -0.074, 0.034], [0.006, -0.100, 0.033], 0.0125, { n: 12, colour: '#141416' }); k.rod(M.galv, [0.0055, -0.090, 0.033], [0.008, -0.108, 0.033], 0.0150, { n: 14 });
}
function smallPlug(k, M, c, y = 0) { k.cyl(M.tint, 0.015, 0.012, 0.026, 0, y, 0.016, { rx: Math.PI / 2, n: 12, colour: c }); k.rod(M.tint, [0, y, 0.022], [0.001, y - 0.030, 0.018], 0.0085, { r1: 0.0050, n: 8, colour: c }); }
function doorEdge(k, M, pts, foam, W) { wrap(k, at(W, 0, 0), () => doorStrip(k, M, pts, foam)); }
function doorStrip(k, M, pts, foam) { // black foam strip on the wall that keeps the car door off the paint; pts: [z, lower edge, upper edge, how far it has come off] from the street end to the back, x = 0 on the wall, -x into the room
  const n = pts.length - 1, look = (u) => { const q = Math.min(n - 1e-6, u * n), i = Math.floor(q), f = smooth(q - i) * 0.5 + (q - i) * 0.5; return pts[i].map((a, j) => mix(a, pts[i + 1][j], f)); }, face = (off) => (u, v) => { const [z, a, b, o] = look(u); return [-(0.008 + o * (0.35 + 0.65 * v) + off), mix(a, b, v), z]; };
  k.add(M.black, sheet(face(0.006), 40, 6, true)); const edge = (v) => k.add(M.tint, sheet((u, w) => { const p = face(0.006)(u, v); return [mix(p[0], Math.min(-0.001, p[0] + 0.010), w), p[1], p[2]]; }, 40, 1, v > 0.5), null, '#3b3936'); edge(0); edge(1);
  const [z, a, b, o] = pts[0]; k.add(M.tint, sheet((u, v) => [-(0.001 + u * (0.007 + o * (0.35 + 0.65 * v))), mix(a, b, v), z + 0.001], 1, 6, true), null, '#2a2a2b'); k.box(M.tint, 0.013, (b - a) * 0.80, 0.030, -0.0070, mix(a, b, 0.56), z + 0.012, { colour: foam }); k.box(M.tint, 0.014, 0.030, 0.034, -0.0075, b - 0.020, z + 0.012, { rx: 0.35, colour: '#d2ab3d' });
}
function wallOutlet(k, M) { // outlet with a small bell transformer hanging in it; own coordinates: middle of the plate, z out of the wall, x along it
  k.box(M.trim, 0.072, 0.116, 0.006, 0, 0, 0.003, { round: 0.002 }); k.box(M.tint, 0.034, 0.028, 0.004, 0, 0.028, 0.0065, { round: 0.002, colour: '#d9d6ce' }); k.box(M.tint, 0.062, 0.076, 0.046, 0, -0.036, 0.030, { round: 0.010, colour: '#c9c4b6' }); k.box(M.tint, 0.002, 0.040, 0.016, 0.0312, -0.038, 0.030, { colour: '#1a1718' }); k.box(M.tint, 0.002, 0.009, 0.007, 0.0320, -0.047, 0.032, { colour: '#a3262b' }); k.box(M.tint, 0.014, 0.018, 0.014, 0.022, -0.080, 0.014, { colour: '#3b8a63' });
}

export function build({ M, S }) {
  const k = new Kit(), W = S.wallR, B = S.wallB; nth = 0; const wood = new THREE.MeshStandardMaterial({ map: pine(), roughness: 0.72, vertexColors: true }), cane = new THREE.MeshStandardMaterial({ map: wicker(), roughness: 0.95 });
  // every place below was read from the photographs with the survey's cameras, when the right wall stood at x 4.516 and the back wall at z -6.435; p() ties it to the walls
  const X = (x) => x + W - 4.516, Z = (z) => z + B + 6.435, p = (x, y, z) => [X(x), y, Z(z)], car = S.carRight;

  /* ---- right wall: the rack (foot of the street-side corner next to the car, length along the wall, depth, height of the top and of the middle shelf, lean toward the wall) ---- */
  const Q = S.rack ?? { x: X(4.154), z: Z(-3.32), L: 1.93, D: 0.23, top: 1.396, mid: 0.725, lean: 0.0905, yaw: 0 }, RB = at(Q.x, 0, Q.z, { rz: -Q.lean, ry: Q.yaw || 0 }), local = (l) => l.map((z) => z + 3.32);
  wrap(k, RB, () => rack(k, M, wood, { ...Q, rungsTop: [-0.056, ...local([-4.435, -3.943]), -Q.L + 0.085], rungsMid: [-0.056, ...local([-3.884, -4.317, -4.792, -5.226])], rungsLow: [-0.056, ...local([-3.720, -4.426, -5.049]), -Q.L + 0.09] }));
  const tool = (a, b, L, face, draw) => wrap(k, stand(p(...a), p(...b), face), () => draw(L)), wall = [-1, 0, 0];
  tool([4.214, 0.045, -4.865], [4.449, 1.4, -5.135], 1.385, [-1, 0, 0.06], (L) => T.bowRake(k, M, wood, L));
  tool([4.355, 0.045, -4.594], [4.394, 1.4, -4.356], 1.373, [-0.86, 0, 0.51], (L) => T.weasel(k, M, L));
  tool([4.253, 0.045, -4.405], [4.477, 1.1, -4.344], 1.150, wall, (L) => T.shrubRake(k, M, L));
  tool([4.320, 0.045, -4.160], [4.437, 1.4, -4.026], 1.224, wall, (L) => T.broom(k, M, L));
  tool([4.367, 0.045, -4.032], [4.450, 1.4, -4.102], 1.150, wall, (L) => T.scoop(k, M, L));
  tool([4.243, 0.045, -3.842], [4.416, 1.0, -3.940], 1.059, [-0.58, 0, -0.75], (L) => T.squeegee(k, M, L));
  tool([4.246, 0.045, -3.754], [4.467, 1.4, -3.594], 1.382, wall, (L) => T.shovel(k, M, L));
  { const a = [4.262, 0.045, -4.851], b = [4.492, 1.2, -5.380], q = (t) => p(...a.map((v, i) => mix(v, b[i], t))), rod = (t0, t1, r, c) => k.rod(M.gloss, q(t0), q(t1), r, { n: 10, colour: c }); rod(0, 0.03, 0.0165, '#17171a'); rod(0.03, 0.915, 0.0145, '#dfae1c'); rod(0.915, 0.955, 0.0190, '#17171a'); rod(0.955, 0.985, 0.0120, '#e3e1da'); rod(0.985, 1.005, 0.0140, '#17171a'); } // extension pole that sticks out behind the back post
  for (const [a, b, r, c] of [[[4.300, 0.045, -4.985], [4.335, 1.02, -5.045], 0.0055, '#7f6248'], [[4.318, 0.045, -4.955], [4.330, 0.98, -5.010], 0.0065, '#8d7053'], [[4.270, 0.045, -4.930], [4.362, 1.10, -5.075], 0.0060, '#75593f']]) k.rod(M.tint, p(...a), p(...b), r, { n: 6, colour: c }); board(k, wood, p(4.300, 0.05, -5.030), p(4.345, 1.06, -5.110), [0, 0, 1], { w: 0.034, t: 0.007, c: 0.001, colour: '#efe2cf' });
  // car mat, black and stiff, with one curved side, leaning on the wall behind the tools
  { const O = -4.90, side = [[1.272, -4.647], [1.139, -4.616], [1.010, -4.595], [0.881, -4.586], [0.742, -4.591], [0.550, -4.556], [0.100, -4.541]].map(([y, z]) => [z - O, y]), out = [[-0.300, 0.10], ...side.slice().reverse(), [-0.268, 1.262], [-0.285, 1.23]].filter((q, i, l) => !i || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 0.004); wrap(k, stand(p(4.402, 0, O), p(4.500, 1.262, O), wall), () => k.prism(M.tint, out, 0.018, 0, 0, 0, { colour: '#0c0d10', bevel: 0.003 })); }
  wrap(k, at(...p(4.275, 0.186, -5.080), { rx: 0.5, ry: 0.8, rz: 0.3 }), () => ball(k, M));
  wrap(k, stand(p(4.270, 0.045, -3.450), p(4.445, 0.60, -3.600), [0.45, 0, 1]), () => T.snowBrush(k, M, 0.56)); wrap(k, stand(p(4.245, 0.045, -3.530), p(4.375, 0.60, -3.620), [0.3, 0, 1]), () => T.snowBrush(k, M, 0.62, false));
  wrap(k, RB.clone().multiply(at(0, Q.top, -0.120)), () => cloth(k, M)); wrap(k, RB.clone().multiply(at(0.138, Q.mid, -0.205)), () => coil(k, M));
  wrap(k, RB.clone().multiply(at(0.005, Q.top + 0.020, -1.235, { ry: 0.80 })), () => { k.box(M.tint, 0.205, 0.022, 0.040, -0.080, 0, 0, { round: 0.010, rz: 0.03, colour: '#ecebe6' }); k.box(M.tint, 0.030, 0.030, 0.052, 0.030, -0.002, 0, { round: 0.008, colour: '#ecebe6' }); k.box(M.clear, 0.230, 0.004, 0.040, 0.155, -0.004, 0); }); // white plastic scraper on top
  doorEdge(k, M, [[-2.234, 0.323, 0.537, 0.030], [-2.450, 0.333, 0.551, 0.016], [-2.620, 0.340, 0.559, 0.010], [-2.800, 0.358, 0.561, 0.008], [-3.000, 0.363, 0.559, 0.010], [-3.200, 0.369, 0.565, 0.014], [-3.420, 0.368, 0.570, 0.016], [-4.180, 0.378, 0.570, 0.018]].map(([z, ...r]) => [Z(z), ...r]), '#a39f86', W);
  { const z = Z(-3.083), y = 1.232, x = W, brown = '#4c352b'; wrap(k, at(x, y, z, { ry: -Math.PI / 2 }), () => wallOutlet(k, M)); // outlet with a bell transformer, its twisted wire down to the footing, screw holes, a torn strip of tape
    for (const s of [0, 1]) k.tube(M.tint, Array.from({ length: 34 }, (_, i) => { const t = i / 33, a = i * 1.5 + s * Math.PI; return [x - 0.0045 + 0.0022 * Math.cos(a), mix(1.075, 0.272, t), z + mix(-0.006, 0.010, t) + 0.0026 * Math.sin(a) + 0.004 * Math.sin(t * 9)]; }), 0.0022, { n: 4, seg: 99, colour: s ? brown : '#6d5447' }); k.tube(M.tint, [[x - 0.004, 0.272, z + 0.010], [x - 0.004, 0.262, z - 0.02], [x - 0.004, 0.266, z - 0.095]], 0.0030, { n: 5, seg: 10, colour: brown });
    k.tube(M.tint, [[x - 0.030, y - 0.072, z - 0.020], [x - 0.020, y - 0.110, z - 0.012], [x - 0.006, y - 0.160, z - 0.006]], 0.0032, { n: 5, seg: 12, colour: brown }); k.tube(M.tint, [[x - 0.014, y - 0.085, z + 0.022], [x - 0.012, y - 0.125, z + 0.050], [x - 0.010, y - 0.160, z + 0.046], [x - 0.006, y - 0.150, z + 0.012], [x - 0.006, y - 0.162, z - 0.004]], 0.0030, { n: 5, seg: 18, colour: brown });
    for (const [a, b] of [[-2.94, 1.280], [-3.00, 1.244], [-2.88, 1.244], [-2.94, 1.209]]) k.cyl(M.tint, 0.0042, 0.0042, 0.002, x - 0.0008, b, Z(a), { rz: Math.PI / 2, n: 8, colour: '#3a332c' }); k.box(M.tint, 0.010, 0.034, 0.012, x - 0.005, 0.797, Z(-3.49), { round: 0.003, colour: '#dcdad5' });
    k.box(M.tint, 0.0015, 0.070, 0.042, x - 0.001, 1.112, Z(-2.36), { rx: 0.05, colour: '#a8a195' }); k.add(M.cloth, sheet((u, v) => { const a = v * 1.75; return [x - 0.003 - 0.030 * (1 - Math.cos(a)), 1.080 - 0.052 * Math.sin(a), Z(-2.36) + (u - 0.5) * 0.042 - 0.018 * v * v]; }, 3, 12), null, '#dddbd7'); }

  /* ---- back wall. The bare plates belong to room; their middles: S.plates, or as measured ---- */
  const pl = S.plates ?? {}, pw = pl.power ?? [0.413, 1.23], ou = pl.outlet ?? [1.676, 1.226], co = pl.corner ?? [X(4.350), 0.935], w0 = B + 0.006;
  const F = S.freezer ?? { x0: 1.905, x1: 2.740, z1: Z(-5.67), h: 0.875 }, zf = Math.min(F.z1, car.rear - 0.03); // it stands close behind the right car: never let it cut into it
  wrap(k, at(F.x0, 0, B + 0.03), () => chest(k, M, { w: F.x1 - F.x0, d: zf - B - 0.04, h: F.h }));
  wrap(k, at(pw[0], pw[1], w0), () => yellowPlug(k, M));
  { const x = pw[0], y = pw[1], c = '#19191b', thick = (l, seg) => k.tube(M.tint, l, 0.0125, { n: 9, seg, colour: c }); // the charging cable: down the wall, along its foot behind the freezer, out again at the right car's rear corner and under the car
    thick([[x + 0.007, y - 0.098, w0 + 0.033], [x + 0.022, y - 0.20, w0 + 0.040], [x + 0.052, y - 0.30, w0 + 0.052], [x + 0.105, y - 0.50, w0 + 0.070], [x + 0.175, y - 0.68, w0 + 0.080], [x + 0.262, y - 0.895, w0 + 0.070], [x + 0.338, y - 1.050, w0 + 0.050], [x + 0.425, y - 1.140, w0 + 0.036], [x + 0.515, 0.050, w0 + 0.028], [x + 0.69, 0.034, w0 + 0.024], [x + 0.95, 0.031, w0 + 0.026], [x + 1.25, 0.033, w0 + 0.022], [F.x0 + 0.10, 0.030, w0 + 0.022]], 90);
    thick([[F.x1 - 0.1, 0.014, w0 + 0.03], [X(3.10), 0.014, Z(-6.36)], [X(3.42), 0.014, Z(-6.22)], [X(3.66), 0.014, Z(-6.02)], [X(3.82), 0.014, Z(-5.84)], [X(3.905), 0.014, Z(-5.70)], [X(3.900), 0.014, Z(-5.56)], [X(3.840), 0.014, Z(-5.44)], [X(3.740), 0.014, Z(-5.34)], [X(3.62), 0.014, Z(-5.15)], [X(3.40), 0.014, Z(-4.95)]], 70);
    thick([[X(4.02), 0.014, Z(-5.66)], [X(4.12), 0.014, Z(-5.53)], [X(4.24), 0.014, Z(-5.485)], [X(4.34), 0.014, Z(-5.45)], [X(4.375), 0.016, Z(-5.385)], [X(4.32), 0.020, Z(-5.345)], [X(4.235), 0.026, Z(-5.375)], [X(4.215), 0.034, Z(-5.44)], [X(4.275), 0.040, Z(-5.485)]], 44); // a loop on the floor behind the rack
    k.box(M.gloss, F.x0 - 1.480 - 0.01, 0.026, 0.006, (1.480 + F.x0) / 2, 0.071, B + 0.018, { rx: -0.2, colour: '#b4b6b6' }); k.tube(M.tint, [[1.50, 0.012, B + 0.05], [1.62, 0.010, B + 0.065], [1.78, 0.012, B + 0.055], [F.x0, 0.012, B + 0.06]], 0.0075, { n: 6, seg: 20, colour: c }); }
  wrap(k, at(ou[0], ou[1], w0), () => { smallPlug(k, M, '#e4e1d8', 0.026); smallPlug(k, M, '#17171a', -0.024); });
  { const o = (l) => l.map(([x, y], i) => [x + ou[0], y + ou[1], w0 + (i ? 0.018 + 0.004 * i : 0.018)]); k.tube(M.tint, o([[0.001, -0.054], [0.028, -0.186], [0.053, -0.318], [0.111, -0.600], [0.178, -0.802], [0.245, -0.954], [0.345, -1.094]]), 0.0042, { n: 6, seg: 40, colour: '#1c1c1f' }); k.tube(M.tint, o([[0.004, 0.022], [0.020, 0.000], [0.101, -0.122], [0.126, -0.286], [0.168, -0.485], [0.259, -0.694], [0.339, -0.754]]), 0.0034, { n: 6, seg: 36, colour: '#b9b4a9' }); }
  if (!S.plates) { k.box(M.galv, 0.120, 0.120, 0.005, pw[0], pw[1], B + 0.0035); k.box(M.trim, 0.076, 0.120, 0.005, ou[0], ou[1], B + 0.0035); } // only until spec.js names the plates' places: then room draws them there
  // corner outlet with a round black plug; its thin cable runs along the wall to the freezer
  k.cyl(M.tint, 0.023, 0.021, 0.030, co[0], co[1] + 0.018, w0 + 0.017, { rx: Math.PI / 2, n: 16, colour: '#141416' }); k.tube(M.tint, [[co[0] - 0.01, co[1] - 0.005, w0 + 0.02], [co[0] - 0.07, co[1] - 0.055, w0 + 0.014], [co[0] - 0.24, co[1] - 0.135, w0 + 0.010], [co[0] - 0.42, co[1] - 0.295, w0 + 0.010], [co[0] - 0.58, co[1] - 0.440, w0 + 0.012], [co[0] - 0.95, co[1] - 0.72, w0 + 0.014], [F.x1 - 0.05, 0.14, w0 + 0.016]], 0.0032, { n: 6, seg: 50, colour: '#b4afa4' });
  // wire shelf on edge against the breast of the wall, tall blue bin with a black bag in it, wicker basket, black boards beside the freezer
  const st = S.backSteps?.[0] ?? { z: B + 0.08 }; wrap(k, stand([-0.470, 0, st.z + 0.165], [-0.470, 1.25, st.z + 0.006], [0, 0, 1]), () => wireShelf(k, M, { w: 0.625, h: 1.255 }));
  wrap(k, at(X(4.294), 0, Z(-6.100), { ry: 0.02 }), () => slimBin(k, M, { w: 0.335, d: 0.49, h: 0.855, colour: '#1c2e50' })); wrap(k, at(X(4.420), 0.62, Z(-6.250), { rz: -0.05, rx: -0.04 }), () => { k.box(M.cloth, 0.115, 0.44, 0.085, 0, 0.22, 0, { round: 0.030, colour: '#121215' }); for (const [x, h, c] of [[-0.040, 0.050, '#17171a'], [0.005, 0.030, '#1c1c20'], [0.038, 0.060, '#141417']]) k.box(M.cloth, 0.036, h, 0.050, x, 0.435 + h / 2, 0, { round: 0.010, rz: x * 3, colour: c }); k.box(M.tint, 0.012, 0.10, 0.006, -0.030, 0.27, 0.046, { colour: '#7c9a3e' }); k.box(M.tint, 0.012, 0.07, 0.006, 0.010, 0.25, 0.046, { colour: '#c9b13a' }); });
  wrap(k, at(X(3.962), 0, Z(-6.200), { ry: -0.05 }), () => basket(k, M, cane, { r0: 0.098, r1: 0.168, h: 0.520 }));
  { const z = Math.min(Z(-5.90), car.rear - 0.05), side = [[0.375, 0.00], [0.340, 0.20], [0.290, 0.44], [0.235, 0.66], [0.200, 0.78], [0.150, 0.895], [0.118, 0.940], [0.060, 0.960]]; for (const [dx, dz, s, c] of [[0, 0, 1, '#0b0c0e'], [-0.035, -0.035, 1.02, '#131417']]) wrap(k, stand(p(3.510 + dx, 0, 0).map((v, i) => (i === 2 ? z + dz : v)), p(3.510 + dx, 0.93, 0).map((v, i) => (i === 2 ? B + 0.06 + dz * 0.6 : v)), [0, 0, 1]), () => k.prism(M.gloss, [[-0.36, 0], ...side.map(([a, b]) => [a * s, b * s]), [-0.33, 0.96 * s]], 0.014, 0, 0, 0, { bevel: 0.003, colour: c })); }
  k.box(M.tint, 0.25, 0.035, 0.20, 0.46, 0.018, B + 0.20, { ry: 0.25, colour: '#8f7454' }); // piece of board in the corner behind the left car
  return { group: k.group() };
}
