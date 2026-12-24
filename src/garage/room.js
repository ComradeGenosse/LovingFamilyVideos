// Everything that belongs to the building, seen from inside: walls, ceiling and the boxes under it, slab with its joints, footing, house door with its steps, plates on the walls. OWNER OF THIS FILE: room.
// Every surface carries its place in metres as UV, so that one pattern fits everywhere. Walls: along the wall and up. Ceiling: x and z. Floor: x and -z.
// Corners and the foot of every step are a little darker than open wall, as in the photographs: worked out once from the shapes themselves (class Shade) and kept as a colour at every corner of the mesh.
// Nothing but the slab reaches in front of the inner face of the front wall (S.frontWall.z1), and nothing near the doors above TOP: there stands the house front of the film with its roof.
import * as THREE from 'three';
import { Kit, at, canvas, rounded } from './kit.js';
import { rng } from '../sdf.js';
const v3 = (x, y, z) => new THREE.Vector3(x, y, z), X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1), neg = (v) => v.clone().negate(), O = v3(0, 0, 0), TOP = 3.385;

/* what the survey has measured, and what this part takes for it as long as it has not */
export function plan(S) {
  const L = S.wallL, R = S.wallR, B = S.wallB, C = S.ceiling, F = S.frontWall?.z1 ?? -0.12, f = S.frontCeiling ?? { z0: -1.63, y0: C, z1: 0, y1: C - 0.2 }, bands = []; let x = L;
  for (const s of [...(S.backSteps ?? [{ x0: -0.785, x1: 0.143, z: B + 0.08 }])].sort((a, b) => a.x0 - b.x0)) { if (s.x0 > x + 0.01) bands.push([x, s.x0, B]); bands.push([Math.max(x, s.x0), s.x1, s.z]); x = s.x1; } if (x < R) bands.push([x, R, B]);
  const hang = S.soffit.map(([x0, x1, z0, z1, y]) => [x0 < L + 0.02 ? L : x0, x1 > R - 0.02 ? R : x1, z0 < B + 0.12 ? B : z0, z1, y]);
  return { L, R, B, C, F, H: S.opening.h, q: S.houseDoor, J: S.joints, bands, hang, beam: hang.find((s) => s[0] === L && s[1] === R), // bands: the back wall from left to right, [x0, x1, z]; hang: the boxes under the ceiling, [x0, x1, z0, z1, underside]
    curb: [S.curbL ?? S.curb, S.curb], // footing left and right; the left wall has the same one (g05, g07, g10)
    over: (z) => Math.min(TOP, f.y0 + ((f.y1 - f.y0) * (z - f.z0)) / (f.z1 - f.z0)), kink: Math.max(f.z0, f.z0 + ((TOP - f.y0) * (f.z1 - f.z0)) / (f.y1 - f.y0 || -1)), // height of the sloping ceiling over the doors, and where it comes down below TOP
    // measured by this part with the survey's cameras, version 2 (photographs agree within 2 cm). Middle of each plate: on the back wall [x, y], on the left wall [z, y], under the ceiling [x, z]
    // power, outlet, corner: for now the places where right.js hangs its plugs; measured are [0.418, 1.227], [1.675, 1.231], [4.347, 0.951]. As S.plates in spec.js both parts follow them
    plates: { control: [-1.548, 1.811], switch: [-1.504, 1.548], power: [0.475, 1.243], outlet: [1.749, 1.243], corner: [4.350, 0.935], left: [-2.920, 1.205], above: [[-0.16, -3.05], [2.82, -3.04]], ...S.plates },
    scuff: S.scuff ?? { x0: 0.55, x1: 2.09, y: 1.101, low: 1.009, x2: 1.60, mark: [1.803, 1.500] }, // two pale lines, the lower one ends at x2; mark: a patch of scratches
    lamp: S.lampHolder ?? [1.375, -4.07],
    steps: S.steps ?? { x: -1.142, y: 0.213, rise: 0.79, z: -5.40, post: [-1.258, -1.172], top: 1.125 } }; // front end of the side boards, their height there, slope, street side of the post, its two edges and its height
}

/* ------------------------------------------------ how much of the room a point of a surface sees */
class Shade {
  constructor(boxes, room, n = 48) { // boxes: [x0, x1, y0, y1, z0, z1] that stand or hang in the room; room: the same for the room itself
    this.b = boxes; this.r = room; this.seen = new Map(); this.d = []; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, a = i * Math.PI * (3 - Math.sqrt(5)), r = Math.sqrt(u); this.d.push([r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)]); }
  }
  // what stands closer than REACH takes light away, the nearer the more; pale walls give most of it back. null: the point is hidden behind something
  at(p, n) {
    const key = `${p.x.toFixed(3)} ${p.y.toFixed(3)} ${p.z.toFixed(3)} ${n.x.toFixed(1)} ${n.y.toFixed(1)} ${n.z.toFixed(1)}`; if (this.seen.has(key)) return this.seen.get(key);
    const REACH = 1.15, BACK = 0.80, E = 0.004, a = Math.abs(n.y) > 0.9 ? [1, 0, 0] : [0, 1, 0], t = [a[1] * n.z - a[2] * n.y, a[2] * n.x - a[0] * n.z, a[0] * n.y - a[1] * n.x], l = Math.hypot(...t), T = t.map((v) => v / l), Q = [n.y * T[2] - n.z * T[1], n.z * T[0] - n.x * T[2], n.x * T[1] - n.y * T[0]], P = [p.x + n.x * E, p.y + n.y * E, p.z + n.z * E];
    const within = (b, m) => P[0] > b[0] + m && P[0] < b[1] - m && P[1] > b[2] + m && P[1] < b[3] - m && P[2] > b[4] + m && P[2] < b[5] - m; if (!within(this.r, -1e-4) || this.b.some((b) => within(b, 1e-4))) { this.seen.set(key, null); return null; } let lost = 0;
    for (const [u, v, w] of this.d) {
      const D = [T[0] * u + Q[0] * v + n.x * w, T[1] * u + Q[1] * v + n.y * w, T[2] * u + Q[2] * v + n.z * w]; let far = REACH;
      for (let k = 0; k < 3; k++) if (Math.abs(D[k]) > 1e-6) { const e = ((D[k] > 0 ? this.r[2 * k + 1] : this.r[2 * k]) - P[k]) / D[k]; if (e < far) far = Math.max(0, e); }
      for (const b of this.b) { let lo = 0, hi = far; for (let k = 0; k < 3 && lo < hi; k++) { if (Math.abs(D[k]) < 1e-6) { if (P[k] < b[2 * k] || P[k] > b[2 * k + 1]) lo = 9; continue; } let e = (b[2 * k] - P[k]) / D[k], f = (b[2 * k + 1] - P[k]) / D[k]; if (e > f) [e, f] = [f, e]; if (e > lo) lo = e; if (f < hi) hi = f; } if (lo < hi) far = lo; }
      lost += (1 - far / REACH) ** 2;
    }
    const s = lost / this.d.length, v = (1 - s) / (1 - BACK * s); this.seen.set(key, v); return v;
  }
}

export function build({ M, S }) {
  const k = new Kit(), rand = rng(41), P = plan(S), { L, R, B, C, F, H, q, hang, beam, over, kink } = P, RAD = 0.003, OV = 0.012, zc = beam ? beam[2] : F, zo = beam ? beam[3] : F; // OV: how far surfaces run on behind each other, so that no gap can open in a corner; zc: end of the high ceiling, zo: beginning of the sloping one
  const gap = new THREE.MeshStandardMaterial({ color: '#1d1a17', roughness: 1 }); // the dark in joints and cracks
  const breast = P.bands.filter((b) => b[2] > B + 0.005), solid = [...hang.map((s) => [s[0], s[1], s[4], s === beam ? TOP : C, s[2], s[3]]), ...breast.map(([x0, x1, z]) => [x0, x1, 0, C, B, z])];
  const near = [...solid, [L, L + P.curb[0].d, 0, P.curb[0].h, B, F], [R - P.curb[1].d, R, 0, P.curb[1].h, B, F], [L, R, C, 4, B, zc]]; if (beam) for (let i = 0; i < 4; i++) { const a = zo + ((F - zo) * i) / 4; near.push([L, R, over(a) + 0.002, 4, a, a + (F - zo) / 4]); }
  const shade = new Shade(near, [L, R, 0, Math.max(C, TOP), B, F]);

  /* ---- surfaces: rectangles are collected here, with their pattern in metres and their shade ---- */
  const store = new Map(), plain = new Set([M.floor, gap]); // the floor keeps its own material: the dogs' shadows are laid over it
  const shaded = (m) => { const t = m.clone(); t.vertexColors = true; t.onBeforeCompile = m.onBeforeCompile; t.customProgramCacheKey = m.customProgramCacheKey; return t; };
  const shadeOf = (mat, p, n) => mat === M.curb ? (n.y > 0.7 ? 0.78 + 0.22 * Math.min(1, Math.min(p.x - L, R - p.x) / 0.07) : 0.80 + 0.20 * Math.min(1, p.y / 0.15)) : mat === M.trim && p.x < L + 0.001 ? (n.z > 0.5 ? 0.92 : 1 - 0.34 * Math.exp(-Math.max(0, Math.min(p.z - q.z0, q.z1 - p.z, q.sill + q.h - p.y)) / 0.06)) : shade.at(p, n);
  const uvOf = (n, p) => { const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z); return ay >= ax && ay >= az ? [p.x, n.y > 0 ? -p.z : p.z] : ax >= az ? [n.x > 0 ? -p.z : p.z, p.y] : [n.z > 0 ? p.x : -p.x, p.y]; };
  const tri = (mat, ps, ns) => {
    const n = v3().subVectors(ps[1], ps[0]).cross(v3().subVectors(ps[2], ps[0])); if (n.lengthSq() < 1e-14) return; if (n.dot(ns[0]) + n.dot(ns[1]) + n.dot(ns[2]) < 0) { ps = [ps[0], ps[2], ps[1]]; ns = [ns[0], ns[2], ns[1]]; n.negate(); } n.normalize(); if (!store.has(mat)) store.set(mat, { p: [], n: [], u: [], c: [] });
    const o = store.get(mat), sh = plain.has(mat) ? null : ps.map((p, i) => shadeOf(mat, p, ns[i])), known = sh ? sh.filter((x) => x !== null) : []; ps.forEach((p, i) => { o.p.push(p.x, p.y, p.z); o.n.push(ns[i].x, ns[i].y, ns[i].z); o.u.push(...uvOf(n, p)); if (sh) { const s = sh[i] ?? (known.length ? Math.min(...known) : 0.7); o.c.push(s, Math.pow(s, 1.05), Math.pow(s, 1.12)); } }); // what comes back from the greige walls is a little warmer
  };
  const quad = (mat, a, b, d, e, na, nb = na, nd = nb, ne = na) => { tri(mat, [a, b, d], [na, nb, nd]); tri(mat, [a, d, e], [na, nd, ne]); }; // corners in order round the rectangle
  const put = (o, U, V, u, v) => o.clone().addScaledVector(U, u).addScaledVector(V, v);
  // where a surface is cut: close together near its ends and near `marks` (corners, edges of what stands in front of it), wide apart elsewhere; lo and hi: how far it runs on behind its neighbours
  const cuts = (a, b, marks = [], lo = 0, hi = 0, wide = 1.1) => { const s = [], fix = [a, b, ...marks.filter((m) => m > a + 0.012 && m < b - 0.012)], keep = (x) => fix.some((m) => Math.abs(m - x) < 1e-6), out = []; for (const m of fix) for (const d of [0, 0.025, 0.08, 0.22, 0.55]) s.push(m - d, m + d); s.sort((x, y) => x - y); for (const x of s) { if (x < a - 1e-6 || x > b + 1e-6) continue; const l = out[out.length - 1]; if (l === undefined || x - l > 0.011) out.push(x); else if (keep(x) && !keep(l)) out[out.length - 1] = x; } const all = lo ? [a - lo] : []; out.forEach((x, i) => { all.push(x); const g = out[i + 1] - x, n = g > wide ? Math.ceil(g / wide) : 1; for (let j = 1; j < n; j++) all.push(x + (g * j) / n); }); if (hi) all.push(b + hi); return all; };
  // a flat surface: o a point on it, U and V its directions, N where it looks; us, vs where it is cut; holes [u0, u1, v0, v1]; lid: greatest height at a depth z. What lies inside a box is left out
  const hid = (p, n) => solid.some((b) => { const x = p.x + n.x * 0.004, y = p.y + n.y * 0.004, z = p.z + n.z * 0.004; return x > b[0] && x < b[1] && y > b[2] && y < b[3] && z > b[4] && z < b[5]; });
  const flat = (mat, o, U, V, N, us, vs, holes = [], lid = null) => { const pt = (u, v) => { const p = put(o, U, V, u, v); if (lid) p.y = Math.min(p.y, lid(p.z)); return p; }; for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < vs.length; j++) { const cu = (us[i] + us[i + 1]) / 2, cv = (vs[j] + vs[j + 1]) / 2; if (holes.some((h) => cu > h[0] && cu < h[1] && cv > h[2] && cv < h[3]) || (!plain.has(mat) && hid(put(o, U, V, cu, cv), N))) continue; quad(mat, pt(us[i], vs[j]), pt(us[i + 1], vs[j]), pt(us[i + 1], vs[j + 1]), pt(us[i], vs[j + 1]), N); } };
  // an outer corner between two faces that look along n0 and n1, with the tiny radius of a drywall corner: crisp, but it catches a line of light; e: a point on the sharp edge, W its direction
  const soft = (mat, e, W, ws, n0, n1, r = RAD) => { const nm = n0.clone().add(n1).normalize(), A = e.clone().addScaledVector(n1, -r), D = e.clone().addScaledVector(n0, -r), m = A.clone().addScaledVector(n0, -r).addScaledVector(nm, r), f = (p, w) => p.clone().addScaledVector(W, w); for (let i = 0; i + 1 < ws.length; i++) { quad(mat, f(A, ws[i]), f(m, ws[i]), f(m, ws[i + 1]), f(A, ws[i + 1]), n0, nm, nm, n0); quad(mat, f(m, ws[i]), f(D, ws[i]), f(D, ws[i + 1]), f(m, ws[i + 1]), nm, n1, n1, nm); } };
  const tools = { k, M, P, gap, quad, flat };

  /* ---- walls ---- */
  const foot = 0.020, hole = [-q.z1, -q.z0, q.sill, q.sill + q.h], top = Math.max(C, TOP), lid = (z) => (z > zo - 0.001 ? over(z) + 0.004 : z < zc + 0.001 ? C + OV : TOP);
  { const by = (x) => hang.filter((s) => s[0] <= x + 0.01 && s[1] >= x - 0.01), zs = (x) => [...by(x).flatMap((s) => [s[2], s[3]]), kink], ys = (x) => [C, ...by(x).map((s) => s[4])];
    flat(M.wall, v3(L, 0, 0), neg(Z), Y, X, cuts(-F, -B, [...zs(L).map((z) => -z), hole[0], hole[1]], 0, OV), cuts(P.curb[0].h + 0.004, top, [...ys(L), hole[2], hole[3]], OV), [hole], lid);
    flat(M.wall, v3(R, 0, 0), Z, Y, neg(X), cuts(B, F, zs(R), OV), cuts(P.curb[1].h + 0.004, top, ys(R), OV), [], lid); }
  { const back = hang.filter((s) => s[2] === B), ys = cuts(foot, C, back.map((s) => s[4]), 0, OV); P.bands.forEach(([x0, x1, z], i) => { const a = P.bands[i - 1], b = P.bands[i + 1], ea = a && a[2] < z - 0.002, eb = b && b[2] < z - 0.002;
      flat(M.wall, v3(0, 0, z), X, Y, Z, cuts(x0 + (ea ? RAD : 0), x1 - (eb ? RAD : 0), back.flatMap((s) => [s[0], s[1]]), ea ? 0 : OV, eb ? 0 : OV), ys); quad(gap, v3(x0, 0, z - 0.012), v3(x1, 0, z - 0.012), v3(x1, foot + 0.004, z - 0.012), v3(x0, foot + 0.004, z - 0.012), Z);
      for (const [on, x, n, s] of [[ea, x0, neg(X), a], [eb, x1, X, b]]) if (on) { flat(M.wall, v3(x, 0, 0), Z, Y, n, [s[2] - OV, s[2], (s[2] + z) / 2, z - RAD], ys); soft(M.wall, v3(x, 0, z), Y, ys, n, Z); } }); }
  { const o = [S.left, S.right].map((d) => [d.x0, d.x1]), y1 = over(F); flat(M.wall, v3(0, 0, F - 0.004), neg(X), Y, neg(Z), cuts(-R, -L, o.flatMap(([a, b]) => [-a, -b])), cuts(0, y1, [H], 0, OV), o.map(([a, b]) => [-b, -a, -1, H]));
    // the shell outside, never seen: it only keeps the light of the lamps in the garage
    for (const [x0, x1, y0] of [[L, o[0][0], 0], [o[0][1], o[1][0], 0], [o[1][1], R, 0], [...o[0], H], [...o[1], H]]) quad(gap, v3(x0, y0, F), v3(x1, y0, F), v3(x1, y1 + 0.02, F), v3(x0, y1 + 0.02, F), Z);
    const w = L - 0.16, line = [[R + 0.02, F], [R + 0.02, kink], [R + 0.02, B - 0.04], [w, B - 0.04], [w, q.z1 + 0.10], [L - 0.02, q.z1 + 0.25], [L - 0.02, kink], [L - 0.02, F]], yt = (z) => (z > kink ? over(z) + 0.01 : TOP + 0.01), roof = (z0, z1, a, b) => quad(gap, v3(w, a, z0), v3(R + 0.02, a, z0), v3(R + 0.02, b, z1), v3(w, b, z1), Y);
    for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]]; quad(gap, v3(a[0], -0.1, a[1]), v3(b[0], -0.1, b[1]), v3(b[0], yt(b[1]), b[1]), v3(a[0], yt(a[1]), a[1]), v3(a[1] - b[1], 0, b[0] - a[0]).normalize()); }
    roof(B - 0.04, zo, C + 0.02, C + 0.02); roof(zc, kink, TOP + 0.01, TOP + 0.01); { const a = L - 0.02; quad(gap, v3(a, TOP + 0.01, kink), v3(R + 0.02, TOP + 0.01, kink), v3(R + 0.02, y1 + 0.01, F), v3(a, y1 + 0.01, F), Y); } }

  /* ---- ceiling and what hangs below it: stamped underneath, smooth on the sides ---- */
  { const rest = hang.filter((s) => s !== beam); flat(M.ceiling, v3(0, C, 0), X, Z, neg(Y), cuts(L, R, [...rest, ...breast].flatMap((s) => [s[0], s[1]]), OV, OV), cuts(B, zc, rest.map((s) => s[3]), OV, OV));
    if (beam) { const xs = cuts(L, R, [], OV, OV), zs = cuts(zo, F, [kink], OV); for (let j = 0; j + 1 < zs.length; j++) { const a = v3(0, over(zs[j]), zs[j]), b = v3(0, over(zs[j + 1]), zs[j + 1]), n = v3(0, a.z - b.z, b.y - a.y).normalize(); for (let i = 0; i + 1 < xs.length; i++) quad(M.ceiling, a.clone().setX(xs[i]), a.clone().setX(xs[i + 1]), b.clone().setX(xs[i + 1]), b.clone().setX(xs[i]), n); } } } // the sloping ceiling over the doors
  for (const s of hang) {
    const [x0, x1, z0, z1, y] = s, others = hang.filter((t) => t !== s), hits = (x, z) => others.some((t) => t[4] <= y + 0.02 && x > t[0] - 0.02 && x < t[1] + 0.02 && z > t[2] - 0.02 && z < t[3] + 0.02), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, free = [x0 > L && !hits(x0, mz), x1 < R && !hits(x1, mz), z0 > B && !hits(mx, z0), !hits(mx, z1)], e = (i) => (free[i] ? 0 : OV), r = (i) => (free[i] ? RAD : 0);
    const us = cuts(x0 + r(0), x1 - r(1), (s === beam ? others : breast).flatMap((t) => [t[0], t[1]]), e(0), e(1)), ws = cuts(z0 + r(2), z1 - r(3), [], e(2), e(3)), hs = cuts(y + RAD, s === beam ? TOP : C, s === beam ? [C, ...others.map((t) => t[4])] : [], 0, 0.004), sides = [[X, x0, -1], [X, x1, 1], [Z, z0, -1], [Z, z1, 1]];
    flat(z1 - z0 > 2 ? M.ceiling : M.wall, v3(0, y, 0), X, Z, neg(Y), us, ws);
    sides.forEach(([A, w, d], i) => { if (!free[i]) return; const n = A.clone().multiplyScalar(d), W = A === X ? Z : X, run = A === X ? ws : us, o = A.clone().multiplyScalar(w); flat(M.wall, o, W, Y, n, run, hs); soft(M.wall, o.clone().setY(y), W, run, n, neg(Y)); });
    for (const i of [0, 1]) for (const j of [2, 3]) if (free[i] && free[j]) { const x = sides[i][1], d = sides[i][2], z = sides[j][1], dz = sides[j][2], g = RAD, a = v3(x, y + g, z - dz * g), b = v3(x - d * g, y + g, z), c = v3(x - d * g, y, z - dz * g), m = v3(x - d * g * 0.42, y + g * 0.42, z - dz * g * 0.42), na = v3(d, 0, 0), nb = v3(0, 0, dz), nc = neg(Y), nm = v3(d, -1, dz).normalize(); soft(M.wall, v3(x, 0, z), Y, hs, na, nb); tri(M.wall, [a, b, m], [na, nb, nm]); tri(M.wall, [b, c, m], [nb, nc, nm]); tri(M.wall, [c, a, m], [nc, na, nm]); }
  }

  /* ---- slab: flat at y = 0 as far as the plane of the doors, cut by two sawn joints, a worn edge under the doors ---- */
  { const w = 0.0035, b = 0.0035, dep = 0.022, g = w + b, e = 0.005, xs = [L - OV, P.J.x, R + OV], zs = [B - 0.05, P.J.z, 0];
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) flat(M.floor, O, X, neg(Z), Y, [xs[i] + (i ? g : 0), xs[i + 1] - (i ? 0 : g)], [-(zs[j + 1] - (j ? e : g)), -(zs[j] + (j ? g : 0))]);
    for (const [A, W, c0, w0, w1] of [[X, Z, P.J.x, zs[0], -e], [Z, X, P.J.z, xs[0], xs[2]]]) { const pt = (a, y, z) => put(O, A, W, c0 + a, z).setY(y); for (const s of [-1, 1]) { const nb = A.clone().multiplyScalar(-s * 0.8).setY(0.6); quad(M.floor, pt(s * g, 0, w0), pt(s * w, -b, w0), pt(s * w, -b, w1), pt(s * g, 0, w1), Y, nb, nb, Y); quad(M.floor, pt(s * w, -b, w0), pt(s * w, -dep, w0), pt(s * w, -dep, w1), pt(s * w, -b, w1), A.clone().multiplyScalar(-s)); } quad(gap, pt(-w, -dep, w0), pt(w, -dep, w0), pt(w, -dep, w1), pt(-w, -dep, w1), Y); }
    soft(M.floor, O, X, [xs[0], xs[2]], Z, Y, e); quad(M.floor, v3(xs[0], -0.10, 0), v3(xs[2], -0.10, 0), v3(xs[2], -e, 0), v3(xs[0], -e, 0), Z); }

  /* ---- footing along the side walls: cast concrete, its upper edge a little crooked ---- */
  for (const [x, s, c] of [[L, 1, P.curb[0]], [R, -1, P.curb[1]]]) {
    const n = 56, z = (i) => B + ((F - B) * i) / n, wob = Array.from({ length: n + 1 }, (_, i) => { const t = (z(i) * 2.3 + s) * 1.7; return { y: c.h + 0.004 * Math.sin(t) + 0.005 * (rand() - 0.5) - (rand() < 0.10 ? 0.012 * rand() : 0), d: c.d + 0.003 * Math.sin(t * 1.9 + 1) + 0.006 * (rand() - 0.5) }; }), N = (nx, ny) => v3(s * nx, ny, 0).normalize(), r = 0.010, up = N(0.04, 1), out = N(1, 0.04), u = 0.004;
    for (let i = 0; i < n; i++) { const a = wob[i], b = wob[i + 1], v = (d, y, j) => v3(x + s * d, y, z(j)), m = 0.05; quad(M.curb, v(c.d + u, 0, i), v(c.d + u, 0, i + 1), v(c.d + u, m, i + 1), v(c.d + u, m, i), out); quad(M.curb, v(c.d + u, m, i), v(c.d + u, m, i + 1), v(b.d + u, b.y - r, i + 1), v(a.d + u, a.y - r, i), out); quad(M.curb, v(a.d + u, a.y - r, i), v(b.d + u, b.y - r, i + 1), v(b.d - r, b.y + u, i + 1), v(a.d - r, a.y + u, i), out, out, up, up); quad(M.curb, v(a.d - r, a.y + u, i), v(b.d - r, b.y + u, i + 1), v(0.03, c.h + u, i + 1), v(0.03, c.h + u, i), up, up, Y, Y); quad(M.curb, v(0.03, c.h + u, i), v(0.03, c.h + u, i + 1), v(0, c.h + u, i + 1), v(0, c.h + u, i), Y); }
  }
  { const m = (S.left.x1 + S.right.x0) / 2; box(tools, M.curb, m - 0.065, m + 0.065, 0, 0.20, F - 0.022, F - 0.004); } // the footing shows at the foot of the pier, too

  houseDoor(tools); steps(tools);
  const zAt = (x) => (P.bands.find((s) => x >= s[0] && x <= s[1]) || P.bands[P.bands.length - 1])[2]; plates(tools, (x, y) => at(x, y, zAt(x))); scuffs(k, P, zAt); lampHolder(k, M, P);

  const G = k.group(); for (const [mat, o] of store) { const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', o.p, 3], ['normal', o.n, 3], ['uv', o.u, 2], ['color', o.c, 3]]) if (a.length) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); const m = new THREE.Mesh(g, plain.has(mat) ? mat : shaded(mat)); m.castShadow = m.receiveShadow = true; G.add(m); } return { group: G };
}
// a plain box out of rectangles, with its shade; its underside only if asked for
function box({ quad }, mat, x0, x1, y0, y1, z0, z1, under = false) { const p = v3; quad(mat, p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1), Z); quad(mat, p(x0, y0, z0), p(x1, y0, z0), p(x1, y1, z0), p(x0, y1, z0), neg(Z)); quad(mat, p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1), p(x0, y1, z0), neg(X)); quad(mat, p(x1, y0, z0), p(x1, y0, z1), p(x1, y1, z1), p(x1, y1, z0), X); quad(mat, p(x0, y1, z0), p(x1, y1, z0), p(x1, y1, z1), p(x0, y1, z1), Y); if (under) quad(mat, p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1), neg(Y)); }

/* ------------------------------------------------ a six-panel door in the left wall; it opens into the house, so from here one sees the depth of the frame and no hinges */
function houseDoor(t) {
  const { k, M, P, gap, quad, flat } = t, { L, q } = P, u0 = -q.z1, u1 = -q.z0, y0 = q.sill, y1 = q.sill + q.h, deep = 0.085, xd = L - deep, v = (x, u, y) => v3(x, y, -u), U = neg(Z);
  // frame: sides and head, then the stop the door shuts against
  quad(M.trim, v(L, u0, y0), v(xd - 0.05, u0, y0), v(xd - 0.05, u0, y1), v(L, u0, y1), neg(Z)); quad(M.trim, v(L, u1, y0), v(xd - 0.05, u1, y0), v(xd - 0.05, u1, y1), v(L, u1, y1), Z); quad(M.trim, v(L, u0, y1), v(xd - 0.05, u0, y1), v(xd - 0.05, u1, y1), v(L, u1, y1), neg(Y));
  const st = 0.012, sd = 0.034; box(t, M.trim, xd + 0.006, xd + 0.006 + sd, y0, y1, -u0 - st, -u0, true); box(t, M.trim, xd + 0.006, xd + 0.006 + sd, y0, y1, -u1, -u1 + st, true); box(t, M.trim, xd + 0.006, xd + 0.006 + sd, y1 - st, y1, -u1, -u0, true);
  // the leaf, with a dark gap all round
  const g = 0.005, a0 = u0 + g, a1 = u1 - g, b0 = y0 + 0.012, b1 = y1 - g, w = a1 - a0, h = b1 - b0, stile = 0.118 * (w / 0.81), mid = 0.105 * (w / 0.81), pw = (w - 2 * stile - mid) / 2;
  quad(gap, v(xd - 0.03, u0, y0), v(xd - 0.03, u1, y0), v(xd - 0.03, u1, y1), v(xd - 0.03, u0, y1), X);
  const rows = [[0.235, 0.525], [0.945, 0.645], [1.690, 0.225]].map(([y, s]) => [b0 + (y / 2.03) * h, b0 + ((y + s) / 2.03) * h]), cols = [a0 + stile, a0 + stile + pw + mid].map((a) => [a, a + pw]), holes = rows.flatMap(([p0, p1]) => cols.map(([c0, c1]) => [c0, c1, p0, p1])), uniq = (l) => [...new Set(l)].sort((a, b) => a - b);
  flat(M.trim, v3(xd, 0, 0), U, Y, X, uniq([a0, a1, ...cols.flat()]), uniq([b0, b1, ...rows.flat()]), holes);
  const ring = [[0, 0], [0.010, -0.009], [0.022, -0.009], [0.052, -0.0015]], rc = ([c0, c1, p0, p1], i, j) => { const [o, d] = ring[i], [u, y] = [[c0 + o, p0 + o], [c1 - o, p0 + o], [c1 - o, p1 - o], [c0 + o, p1 - o]][j % 4]; return v(xd + d, u, y); };
  for (const p of holes) { for (let i = 0; i + 1 < ring.length; i++) { const s = (ring[i + 1][1] - ring[i][1]) / (ring[i + 1][0] - ring[i][0]), l = Math.hypot(1, s); for (let j = 0; j < 4; j++) { const [iu, iy] = [[0, 1], [-1, 0], [0, -1], [1, 0]][j]; quad(M.trim, rc(p, i, j), rc(p, i, j + 1), rc(p, i + 1, j + 1), rc(p, i + 1, j), v3(1 / l, (-s * iy) / l, (s * iu) / l)); } } quad(M.trim, rc(p, 3, 0), rc(p, 3, 1), rc(p, 3, 2), rc(p, 3, 3), X); }
  // casing: a flat moulding with a thicker outer edge, mitred at the top
  const cw = q.casing ?? 0.065, prof = [[0.004, 0], [0.004, 0.009], [0.010, 0.012], [0.036, 0.010], [0.044, 0.016], [0.058, 0.017], [0.060, 0.015], [0.060, 0]].map(([a, b]) => [(a * cw) / 0.06, b]), way = (o) => [[u0 - o, y0 - 0.02], [u0 - o, y1 + o], [u1 + o, y1 + o], [u1 + o, y0 - 0.02]];
  for (let i = 0; i + 1 < prof.length; i++) { const [oa, ta] = prof[i], [ob, tb] = prof[i + 1], l = Math.hypot(ob - oa, tb - ta), no = -(tb - ta) / l, nt = (ob - oa) / l, A = way(oa), D = way(ob), out = [[-1, 0], [0, 1], [1, 0]]; for (let j = 0; j < 3; j++) quad(M.trim, v(L + ta, ...A[j]), v(L + ta, ...A[j + 1]), v(L + tb, ...D[j + 1]), v(L + tb, ...D[j]), v3(nt, no * out[j][1], -no * out[j][0])); }
  k.box(M.steel, deep + 0.045, 0.020, u1 - u0, L - deep / 2, y0, -(u0 + u1) / 2); // sill
  // handle on the side of the back wall: a rose and a short lever of dark metal
  const hu = a1 - 0.062, hy = b0 + 0.93; k.cyl(M.blackSteel, 0.031, 0.028, 0.010, xd + 0.005, hy, -hu, { rz: -Math.PI / 2, n: 20 }); k.cyl(M.blackSteel, 0.011, 0.011, 0.045, xd + 0.030, hy, -hu, { rz: -Math.PI / 2, n: 10 }); k.box(M.blackSteel, 0.014, 0.020, 0.105, xd + 0.052, hy, -hu + 0.040, { round: 0.006 });
}

/* ------------------------------------------------ wooden steps down from the house door (g05, g07, g08, g09): two sloping side boards with the treads between them, on the open side a post with a sloping rail up to the wall */
function steps({ k, M, P }) {
  const { L, B, q, steps: t } = P, wood = M.lumber.clone(), T = 0.038; wood.color.set('#ad755d'); // older and redder than the rack
  // an outline in x and y (against the clock), sawn out of a plank of width w whose grain runs along dx, dy
  const board = (pts, z0, z1, [dx, dy], w) => { const p = [], n = [], uv = [], add = (a, z, nx, ny, nz, u, v) => { p.push(a[0], a[1], z); n.push(nx, ny, nz); uv.push(u, v); }, on = ([x, y]) => [(x * dx + y * dy) / 0.8, (y * dx - x * dy) / w];
    for (const [z, s] of [[z1, 1], [z0, -1]]) for (let i = 1; i + 1 < pts.length; i++) for (const j of s > 0 ? [0, i, i + 1] : [0, i + 1, i]) add(pts[j], z, 0, 0, s, ...on(pts[j]));
    pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const [c, z, u, v] of [[a, z1, 0, 1], [a, z0, 0, 0], [b, z0, 1, 0], [a, z1, 0, 1], [b, z0, 1, 0], [b, z1, 1, 1]]) add(c, z, (b[1] - a[1]) / l, (a[0] - b[0]) / l, 0, u, v); });
    const g = new THREE.BufferGeometry(); for (const [name, arr, s] of [['position', p, 3], ['normal', n, 3], ['uv', uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(arr, s)); k.add(wood, g); };
  const c = Math.hypot(1, t.rise), up = [-1 / c, t.rise / c], wall = L + 0.002, y = (x) => t.y + t.rise * (t.x - x), deep = 0.30, side = [[t.x, 0], [t.x, t.y], [wall, y(wall)], [wall, y(wall) - deep], [t.x - (deep - t.y) / t.rise, 0]], zn = t.z - 2 * T, zf = B + 0.012, [p0, p1] = t.post;
  board(side, zn, zn + T, up, 0.235); board(side, zf, zf + T, up, 0.235);
  for (const i of [1, 2, 3]) { const h = (q.sill * i) / 3, nose = Math.min(t.x - 0.01, t.x - (h + 0.02 - t.y) / t.rise), back = Math.max(wall, nose - 0.26); k.box(wood, nose - back, T, zn - zf - T, (nose + back) / 2, h - T / 2, (zn + zf + T) / 2); }
  board([[p1, 0], [p1, t.top], [p0, t.top - 0.047], [p0, 0]], t.z - T, t.z, [0, 1], 0.089); const e = t.top + t.rise * (p1 - wall); board([[p1, t.top], [wall, e], [wall, e - 0.116], [p0, t.top - 0.047]], t.z - T, t.z, up, 0.089);
  for (const h of [0.10, 0.20]) k.cyl(M.trim, 0.009, 0.007, 0.005, (p0 + p1) / 2 + 0.006, h, t.z + 0.0025, { rx: Math.PI / 2, n: 10 }); // bolts
}

/* ------------------------------------------------ plates: right size and place, no more detail than one can see. What is plugged into them belongs to left, right and doors */
function plates({ k, M, P }, wallAt) {
  const slab = (mat, m, w, h, d, dx, dy, dz, r = 0, colour) => k.add(mat, r ? rounded(w, h, d, r, 1) : new THREE.BoxGeometry(w, h, d), m.clone().multiply(at(dx, dy, dz + d / 2)), colour);
  const duplex = (m) => { slab(M.trim, m, 0.070, 0.115, 0.006, 0, 0, 0, 0.003); for (const s of [-1, 1]) { slab(M.trim, m, 0.034, 0.029, 0.0022, 0, s * 0.0195, 0.006, 0.002); for (const e of [-1, 1]) slab(M.black, m, 0.0022, 0.009, 0.0004, e * 0.0063, s * 0.0195 + 0.003, 0.0082); } }, p = P.plates;
  { const m = wallAt(...p.control); for (const s of [1, -1]) { slab(M.black, m, 0.040, 0.082, 0.016, 0, s * 0.043, 0, 0.006); slab(M.tint, m, 0.024, 0.026, 0.001, 0, s * 0.043 + 0.016, 0.0162, 0, s > 0 ? '#8a6a62' : '#8d8a84'); for (const e of [-1, 1]) slab(M.tint, m, 0.008, 0.010, 0.0025, e * 0.009, s * 0.043 - 0.018, 0.0155, 0, '#8f8c86'); } } // two wall controls for the doors, one above the other
  { const m = wallAt(...p.switch); slab(M.trim, m, 0.116, 0.115, 0.006, 0, 0, 0, 0.003); for (const s of [-1, 1]) { slab(M.black, m, 0.011, 0.025, 0.0004, s * 0.023, 0, 0.006); slab(M.trim, m, 0.008, 0.011, 0.012, s * 0.023, 0.005, 0.006); } }
  slab(M.galv, wallAt(...p.power), 0.118, 0.118, 0.006, 0, 0, 0, 0.002); duplex(wallAt(...p.outlet)); duplex(wallAt(...p.corner)); duplex(at(P.L, p.left[1], p.left[0], { ry: Math.PI / 2 })); for (const [x, z] of p.above) duplex(at(x, P.C, z, { rx: Math.PI / 2 }));
}

/* ------------------------------------------------ two pale lines on the back wall where a strip was once glued, and scratches: drawn on two thin sheets just in front of it, light paint and dark dirt */
function scuffs(k, { scuff: q }, zAt) {
  const x0 = q.x0 - 0.06, w = q.x1 - q.x0 + 0.12, y0 = q.low - 0.10, h = q.mark[1] + 0.08 - y0, N = 1024 / w, Hp = Math.round(h * N), r = rng(9), px = (x) => (x - x0) * N, py = (y) => (y0 + h - y) * N;
  const sheet = (color, off, draw) => { const m = new THREE.MeshStandardMaterial({ color, alphaMap: canvas(1024, Hp, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 1024, Hp); g.fillStyle = '#fff'; draw(g); }, { srgb: false }), transparent: true, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.userData.noShadow = true; k.add(m, new THREE.PlaneGeometry(w, h), at(x0 + w / 2, y0 + h / 2, zAt(x0 + w / 2) + off)); };
  const line = (g, y, a, b, n, dy) => { for (let i = 0; i < n; i++) { g.globalAlpha = 0.3 + 0.6 * r(); g.fillRect(px(a + (b - a) * r()), py(y) + dy + (r() - 0.5) * 6, 6 + 60 * r() * r(), 1 + 2.6 * r() * r()); } };
  sheet('#f1ede6', 0.0010, (g) => { line(g, q.y, q.x0, q.x1, 150, 0); line(g, q.low, q.x0, q.x2, 110, 0); });
  sheet('#857c72', 0.0014, (g) => { line(g, q.y, q.x0 + 0.05, q.x1 - 0.10, 40, 4); line(g, q.low, q.x0 + 0.05, q.x2 - 0.10, 26, 4); for (let i = 0; i < 50; i++) { g.globalAlpha = 0.08 + 0.2 * r(); g.fillRect(r() * 1024, py(q.y + 0.08 - 0.25 * r()), 2 + 9 * r(), 1 + 2 * r()); } for (let i = 0; i < 46; i++) { g.globalAlpha = 0.12 + 0.3 * r(); g.fillRect(px(q.mark[0] + 0.11 * (r() - 0.5)), py(q.mark[1] + 0.10 * (r() - 0.3)), 1 + 1.5 * r(), 8 + 26 * r()); } });
}

/* ------------------------------------------------ a bare lamp holder under the long box, with a spiral bulb that is off */
function lampHolder(k, M, P) {
  const [x, z] = P.lamp, s = P.hang.find((b) => x > b[0] && x < b[1] && z > b[2] && z < b[3]), y = s ? s[4] : P.C;
  k.lathe(M.trim, [[0.0, -0.052], [0.021, -0.052], [0.024, -0.046], [0.026, -0.020], [0.050, -0.010], [0.056, 0.0]], x, y, z, { n: 24 }); k.cyl(M.trim, 0.020, 0.024, 0.045, x, y - 0.074, z, { n: 16 });
  const pts = []; for (let i = 0; i <= 44; i++) { const a = (i / 44) * Math.PI * 2 * 3.4, r = 0.024; pts.push([x + r * Math.cos(a), y - 0.098 - (i / 44) * 0.055, z + r * Math.sin(a)]); } k.tube(M.trim, pts, 0.0058, { seg: 88, n: 6 });
}
