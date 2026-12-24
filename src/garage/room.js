// Everything that belongs to the building, seen from inside: walls, ceiling and the boxes under it, slab with its joints, footing, house door, plates on the walls. OWNER OF THIS FILE: room.
// Every surface carries its place in metres as UV, so that one pattern fits everywhere. Walls: along the wall and up. Ceiling: x and z. Floor: x and -z.
import * as THREE from 'three';
import { Kit, at, canvas, rounded } from './kit.js';
import { rng } from '../sdf.js';
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), neg = (v) => v.clone().negate();

// what the survey has measured, and what this part takes for it as long as it has not
const plan = (S) => { const L = S.wallL, R = S.wallR, B = S.wallB, C = S.ceiling, front = S.frontCeiling ?? { z0: -1.67, y0: C, z1: 0, y1: C }, F = S.wallF ?? front.z1, bands = []; let x = L;
  for (const s of [...(S.backSteps ?? [{ x0: -0.75, x1: 0.17, z: B + 0.07 }])].sort((a, b) => a.x0 - b.x0)) { if (s.x0 > x + 0.01) bands.push([x, s.x0, B]); bands.push([Math.max(x, s.x0), s.x1, s.z]); x = s.x1; } if (x < R) bands.push([x, R, B]);
  return { L, R, B, C, F, H: S.opening.h, curb: S.curb, q: S.houseDoor, J: S.joints, front, bands, // bands: the back wall from left to right, [x0, x1, z]
    tape: S.tape ?? { x0: 0.75, x1: 2.75, y: 1.13 }, plates: S.plates ?? { control: [-1.22, 1.55], switch: [-1.17, 1.30], power: [0.72, 1.24], outlet: [2.05, 1.25], corner: [4.25, 0.95], left: [-2.35, 1.12] }, lamp: S.lampHolder ?? [1.75, -3.6] }; };

export function build({ M, S }) {
  const k = new Kit(), rand = rng(41), P = plan(S), { L, R, B, C, F, H } = P, T = 0.10;
  const gap = new THREE.MeshStandardMaterial({ color: '#1d1a17', roughness: 1 }); // the dark in joints and cracks

  /* ---- three tools ---- */
  // lays the surface on a shape: every triangle gets its pattern in metres; pick names the surface, or is a function of the direction a triangle faces and gives null where nobody ever sees it
  const skin = (geo, pick, m = null) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (m) g.applyMatrix4(m); const p = g.attributes.position.array, q = g.attributes.normal.array, by = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < p.length; i += 9) {
      a.fromArray(p, i); b.fromArray(p, i + 3).sub(a); c.fromArray(p, i + 6).sub(a); n.crossVectors(b, c); if (n.lengthSq() < 1e-16) continue; n.normalize();
      const mat = pick.isMaterial ? pick : pick(n); if (!mat) continue; if (!by.has(mat)) by.set(mat, { p: [], n: [], u: [] });
      const o = by.get(mat), ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
      for (let j = i; j < i + 9; j += 3) { const [x, y, z] = [p[j], p[j + 1], p[j + 2]]; o.p.push(x, y, z); o.n.push(q[j], q[j + 1], q[j + 2]); o.u.push(...(ay >= ax && ay >= az ? [x, n.y > 0 ? -z : z] : ax >= az ? [n.x > 0 ? -z : z, y] : [n.z > 0 ? x : -x, y])); }
    }
    for (const [mat, o] of by) { const f = new THREE.BufferGeometry(); for (const [name, arr, s] of [['position', o.p, 3], ['normal', o.n, 3], ['uv', o.u, 2]]) f.setAttribute(name, new THREE.Float32BufferAttribute(arr, s)); k.add(mat, f); }
  };
  // rectangles: [corner, corner, corner, corner, normal at each side …] collected and laid on at once
  const quads = (list, pick) => { const p = [], n = []; for (const [a, b, c, d, na, nb = na, nc = nb, nd = na] of list) { const e = new THREE.Vector3().subVectors(b, a), f = new THREE.Vector3().subVectors(d, a), turn = e.cross(f).dot(na) < 0; for (const [v, w] of turn ? [[a, na], [d, nd], [c, nc], [a, na], [c, nc], [b, nb]] : [[a, na], [b, nb], [c, nc], [a, na], [c, nc], [d, nd]]) { p.push(v.x, v.y, v.z); n.push(w.x, w.y, w.z); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); skin(g, pick); };
  const put = (o, U, V, u, v) => o.clone().addScaledVector(U, u).addScaledVector(V, v);
  // a flat wall between u0 … u1 and v0 … v1 with holes [u0, u1, v0, v1]; o: a point on it, U and V: its directions, N: where it looks
  const flat = (mat, o, U, V, N, u0, u1, v0, v1, holes = []) => { const cut = (a, b, i) => [...new Set([a, b, ...holes.flatMap((h) => [h[i], h[i + 1]])])].filter((x) => x >= a && x <= b).sort((x, y) => x - y), us = cut(u0, u1, 0), vs = cut(v0, v1, 2), list = []; for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < vs.length; j++) { const cu = (us[i] + us[i + 1]) / 2, cv = (vs[j] + vs[j + 1]) / 2; if (holes.some((h) => cu > h[0] && cu < h[1] && cv > h[2] && cv < h[3])) continue; list.push([put(o, U, V, us[i], vs[j]), put(o, U, V, us[i + 1], vs[j]), put(o, U, V, us[i + 1], vs[j + 1]), put(o, U, V, us[i], vs[j + 1]), N]); } quads(list, mat); };
  // faces that follow a bent line (pts: [p, q] along the directions A and Q), drawn out along W from w0 to w1. The room lies to the left of the line. Outer corners are softened by the radius r, as drywall corners are
  const run = (pick, A, Q, W, pts, w0, w1, r = 0.005) => {
    const seg = pts.slice(1).map((b, i) => { const a = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; }), out = [], left = (d) => [-d[1], d[0]]; let from = pts[0];
    seg.forEach((s, i) => { const n = left(s.d), e = seg[i + 1], turn = e ? s.d[0] * e.d[1] - s.d[1] * e.d[0] : 0; if (!e || turn > -0.2) { out.push([from, s.b, n, n]); from = s.b; return; } const m = left(e.d), p0 = [s.b[0] - s.d[0] * r, s.b[1] - s.d[1] * r], p1 = [s.b[0] + e.d[0] * r, s.b[1] + e.d[1] * r], h = Math.hypot(n[0] + m[0], n[1] + m[1]), nm = [(n[0] + m[0]) / h, (n[1] + m[1]) / h], c = [p0[0] - n[0] * r, p0[1] - n[1] * r], pm = [c[0] + nm[0] * r, c[1] + nm[1] * r]; out.push([from, p0, n, n], [p0, pm, n, nm], [pm, p1, nm, m]); from = p1; });
    const O = new THREE.Vector3(), pos = (p, w) => put(O, A, Q, p[0], p[1]).addScaledVector(W, w), nor = (n) => put(O, A, Q, n[0], n[1]); quads(out.map(([a, b, n, m]) => [pos(a, w0), pos(b, w0), pos(b, w1), pos(a, w1), nor(n), nor(m), nor(m), nor(n)]), pick);
  };
  const box = (pick, x0, x1, y0, y1, z0, z1, r = 0) => skin(r ? rounded(x1 - x0, y1 - y0, z1 - z0, r, 1) : new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), pick, at((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));

  /* ---- walls ---- */
  const O = new THREE.Vector3(), c = P.curb, foot = 0.012, q = P.q, sill = q.sill, hole = [-q.z1, -q.z0, sill, sill + q.h];
  flat(M.wall, new THREE.Vector3(L, 0, 0), neg(Z), Y, X, -F, -B + 0.05, c.h + 0.008, C, [hole]);
  flat(M.wall, new THREE.Vector3(R, 0, 0), Z, Y, neg(X), B - 0.05, F, c.h + 0.008, C);
  { const pts = []; for (const [x0, x1, z] of P.bands) pts.push([x0, z], [x1, z]); run(M.wall, X, Z, Y, pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1e-4), foot, C, 0.004); quads(P.bands.map(([x0, x1, z]) => [new THREE.Vector3(x0, 0, z - 0.012), new THREE.Vector3(x1, 0, z - 0.012), new THREE.Vector3(x1, foot + 0.004, z - 0.012), new THREE.Vector3(x0, foot + 0.004, z - 0.012), Z]), gap); }
  // front wall: both openings, their reveals a little behind the white jambs that belong to the house front
  { const e = 0.006, G = F + 0.03, o = [S.left, S.right].map((d) => [d.x0 - e, d.x1 + e]), top = H + e; flat(M.wall, new THREE.Vector3(0, 0, F), neg(X), Y, neg(Z), -R, -L, 0, C, o.map(([a, b]) => [-b, -a, 0, top])); flat(M.wall, new THREE.Vector3(0, 0, G), X, Y, Z, L - T, R + T, 0, C + T, o.map(([a, b]) => [a, b, 0, top]));
    for (const [a, b] of o) quads([[new THREE.Vector3(a, 0, F), new THREE.Vector3(a, 0, G), new THREE.Vector3(a, top, G), new THREE.Vector3(a, top, F), X], [new THREE.Vector3(b, 0, F), new THREE.Vector3(b, 0, G), new THREE.Vector3(b, top, G), new THREE.Vector3(b, top, F), neg(X)], [new THREE.Vector3(a, top, F), new THREE.Vector3(b, top, F), new THREE.Vector3(b, top, G), new THREE.Vector3(a, top, G), neg(Y)]], M.trim); }

  /* ---- ceiling and what hangs below it: stamped underneath, smooth on the sides ---- */
  flat(M.ceiling, new THREE.Vector3(0, C, 0), X, Z, neg(Y), L - 0.02, R + 0.02, B - 0.06, F + 0.02);
  const under = (n) => (n.y > 0.5 ? null : n.y < -0.72 ? M.ceiling : M.wall);
  for (const [x0, x1, z0, z1, y] of S.soffit) box(under, x0, x1, y, C + 0.01, z0, z1, 0.006);
  { const f = P.front, V = (x, y, z) => new THREE.Vector3(x, y, z), n = V(0, f.z0 - f.z1, f.y1 - f.y0).normalize(); quads([[V(L - 0.02, f.y0, f.z0 - 0.05), V(R + 0.02, f.y0, f.z0 - 0.05), V(R + 0.02, f.y1, F), V(L - 0.02, f.y1, F), n.y > 0 ? n.negate() : n]], M.ceiling); } // the lower ceiling between the beam and the doors

  /* ---- slab: flat at y = 0, cut by two sawn joints, a worn edge under the doors ---- */
  { const w = 0.0035, b = 0.0035, dep = 0.022, xs = [L - 0.02, P.J.x, R + 0.02], zs = [B - 0.05, P.J.z, 0], g = w + b, lip = 0.05;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x0 = xs[i] + (i ? g : 0), x1 = xs[i + 1] - (i ? 0 : g), z0 = zs[j] + (j ? g : 0), z1 = zs[j + 1] - (j ? 0.006 : g); flat(M.floor, O, X, neg(Z), Y, x0, x1, -z1, -z0); }
    const groove = (A, W, c0, w0, w1) => run((n) => M.floor, A, Y, W, [[c0 - g, 0], [c0 - w, -b], [c0 - w, -dep]], w0, w1, 0), other = (A, W, c0, w0, w1) => run((n) => M.floor, A, Y, W, [[c0 + w, -dep], [c0 + w, -b], [c0 + g, 0]], w0, w1, 0);
    for (const [A, W, c0, w0, w1] of [[X, Z, P.J.x, zs[0], -0.006], [Z, X, P.J.z, xs[0], xs[2]]]) { groove(A, W, c0, w0, w1); other(A, W, c0, w0, w1); quads([[put(O, A, W, c0 - w, w0).setY(-dep), put(O, A, W, c0 + w, w0).setY(-dep), put(O, A, W, c0 + w, w1).setY(-dep), put(O, A, W, c0 - w, w1).setY(-dep), Y]], gap); }
    run(M.floor, Z, Y, X, [[0, -0.10], [0, 0], [-0.006, 0]].reverse(), L - 0.02, R + 0.02, 0.006); }

  /* ---- footing along the side walls: cast concrete, its upper edge a little crooked ---- */
  for (const [x, s] of [[L, 1], [R, -1]]) {
    const n = 72, z = (i) => B + ((F - B) * i) / n, wob = Array.from({ length: n + 1 }, (_, i) => { const t = (z(i) * 2.3 + s) * 1.7; return { y: c.h + 0.004 * Math.sin(t) + 0.005 * (rand() - 0.5) - (rand() < 0.10 ? 0.012 * rand() : 0), d: c.d + 0.003 * Math.sin(t * 1.9 + 1) + 0.006 * (rand() - 0.5) }; }), list = [], N = (nx, ny) => new THREE.Vector3(s * nx, ny, 0).normalize();
    for (let i = 0; i < n; i++) { const a = wob[i], b = wob[i + 1], v = (d, y, j) => new THREE.Vector3(x + s * d, y, z(j)), r = 0.010; list.push([v(c.d + 0.004, 0, i), v(c.d + 0.004, 0, i + 1), v(b.d, b.y - r, i + 1), v(a.d, a.y - r, i), N(1, 0.04)], [v(a.d, a.y - r, i), v(b.d, b.y - r, i + 1), v(b.d - r, b.y, i + 1), v(a.d - r, a.y, i), N(1, 0.04), N(1, 0.04), N(0.04, 1), N(0.04, 1)], [v(a.d - r, a.y, i), v(b.d - r, b.y, i + 1), v(-0.02, c.h + 0.002, i + 1), v(-0.02, c.h + 0.002, i), N(0.04, 1), N(0.04, 1), N(0, 1), N(0, 1)]); }
    quads(list, M.curb); quads([[new THREE.Vector3(x - s * 0.013, c.h - 0.01, B), new THREE.Vector3(x - s * 0.013, c.h - 0.01, F), new THREE.Vector3(x - s * 0.013, c.h + 0.02, F), new THREE.Vector3(x - s * 0.013, c.h + 0.02, B), N(1, 0)]], gap);
  }

  /* ---- house door: six panels, set back in its frame ---- */
  houseDoor({ k, quads, flat, box, M, gap, L, q, B });

  /* ---- plates and what else is fixed to the walls ---- */
  const zAt = (x) => (P.bands.find((s) => x >= s[0] && x <= s[1]) || P.bands[P.bands.length - 1])[2], wallAt = (x, y) => at(x, y, zAt(x));
  plates({ k, M, P, wallAt, at });
  scuffs(k, P, zAt);
  lampHolder(k, M, S, P);
  return { group: k.group() };
}

/* a six-panel door in the left wall; it opens into the house, so from here one sees the depth of the frame, no hinges */
function houseDoor({ k, quads, flat, box, M, gap, L, q }) {
  const u0 = -q.z1, u1 = -q.z0, y0 = q.sill, y1 = q.sill + q.h, deep = 0.085, xd = L - deep, v = (x, u, y) => new THREE.Vector3(x, y, -u), N = X, U = neg(Z), at0 = (x) => new THREE.Vector3(x, 0, 0);
  // frame: sides and head, then the stop the door shuts against
  quads([[v(L, u0, y0), v(xd - 0.05, u0, y0), v(xd - 0.05, u0, y1), v(L, u0, y1), neg(Z)], [v(L, u1, y0), v(xd - 0.05, u1, y0), v(xd - 0.05, u1, y1), v(L, u1, y1), Z], [v(L, u0, y1), v(xd - 0.05, u0, y1), v(xd - 0.05, u1, y1), v(L, u1, y1), neg(Y)]], M.trim);
  const st = 0.012, sd = 0.034; for (const [a, b] of [[u0, u0 + st], [u1 - st, u1]]) box(M.trim, xd + 0.004, xd + 0.004 + sd, y0, y1, -b, -a); box(M.trim, xd + 0.004, xd + 0.004 + sd, y1 - st, y1, -u1, -u0);
  // the leaf, with a dark gap all round
  const g = 0.004, a0 = u0 + g, a1 = u1 - g, b0 = y0 + 0.012, b1 = y1 - g, w = a1 - a0, h = b1 - b0, stile = 0.118 * (w / 0.81), mid = 0.105 * (w / 0.81), pw = (w - 2 * stile - mid) / 2;
  quads([[v(xd - 0.03, u0, y0), v(xd - 0.03, u1, y0), v(xd - 0.03, u1, y1), v(xd - 0.03, u0, y1), N]], gap);
  const rows = [[0.235, 0.525], [0.945, 0.645], [1.690, 0.225]].map(([y, t]) => [b0 + (y / 2.03) * h, b0 + ((y + t) / 2.03) * h]), cols = [a0 + stile, a0 + stile + pw + mid].map((a) => [a, a + pw]), holes = rows.flatMap(([p0, p1]) => cols.map(([c0, c1]) => [c0, c1, p0, p1]));
  flat(M.trim, at0(xd), U, Y, N, a0, a1, b0, b1, holes);
  for (const [c0, c1, p0, p1] of holes) { const ring = [[0, 0], [0.010, -0.009], [0.022, -0.009], [0.052, -0.0015]], rc = (i, j) => { const [o, t] = ring[i]; return [[c0 + o, p0 + o], [c1 - o, p0 + o], [c1 - o, p1 - o], [c0 + o, p1 - o]][j % 4].concat(t); }, list = []; for (let i = 0; i + 1 < ring.length; i++) { const s = (ring[i + 1][1] - ring[i][1]) / (ring[i + 1][0] - ring[i][0]), l = Math.hypot(1, s), nx = 1 / l, nt = s / l; for (let j = 0; j < 4; j++) { const [a, b, c, d] = [rc(i, j), rc(i, j + 1), rc(i + 1, j + 1), rc(i + 1, j)], inw = [[0, 1], [-1, 0], [0, -1], [1, 0]][j]; list.push([a, b, c, d].map(([u, y, t]) => v(xd + t, u, y)).concat([new THREE.Vector3(nx, -nt * inw[1], nt * inw[0])])); } } const m = [0, 1, 2, 3].map((j) => rc(ring.length - 1, j)); list.push(m.map(([u, y, t]) => v(xd + t, u, y)).concat([N])); quads(list, M.trim); }
  // casing: a flat moulding with a thicker outer edge, mitred at the top
  const prof = [[0.004, 0], [0.004, 0.009], [0.010, 0.012], [0.036, 0.010], [0.044, 0.016], [0.058, 0.017], [0.060, 0.015], [0.060, 0]], way = (o) => [[u0 - o, y0 - 0.02], [u0 - o, y1 + o], [u1 + o, y1 + o], [u1 + o, y0 - 0.02]], list = [];
  for (let i = 0; i + 1 < prof.length; i++) { const [oa, ta] = prof[i], [ob, tb] = prof[i + 1], l = Math.hypot(ob - oa, tb - ta), no = -(tb - ta) / l, nt = (ob - oa) / l, A = way(oa), D = way(ob), out = [[-1, 0], [0, 1], [1, 0]]; for (let j = 0; j < 3; j++) list.push([v(L + ta, ...A[j]), v(L + ta, ...A[j + 1]), v(L + tb, ...D[j + 1]), v(L + tb, ...D[j]), new THREE.Vector3(nt, no * out[j][1], -no * out[j][0])]); } quads(list, M.trim);
  // sill
  box(M.steel, xd - 0.02, L + 0.03, y0 - 0.02, y0 + 0.012, -u1 - 0.0, -u0 + 0.0);
  // handle on the side of the back wall: a rose and a short lever, dark metal; the bolt above it
  const hu = a1 - 0.062, hy = b0 + 0.93; k.cyl(M.blackSteel, 0.031, 0.028, 0.010, xd + 0.005, hy, -hu, { rz: -Math.PI / 2, n: 20 }); k.cyl(M.blackSteel, 0.011, 0.011, 0.045, xd + 0.030, hy, -hu, { rz: -Math.PI / 2, n: 10 }); k.box(M.blackSteel, 0.014, 0.020, 0.105, xd + 0.052, hy, -hu + 0.040, { round: 0.006 });
}

/* plates: right size and place, no more detail than one can see */
function plates({ k, M, P, wallAt }) {
  const place = (m, dx, dy, dz) => m.clone().multiply(at(dx, dy, dz)), slab = (mat, m, w, h, d, dx, dy, dz, r = 0) => k.add(mat, r ? rounded(w, h, d, r, 1) : new THREE.BoxGeometry(w, h, d), place(m, dx, dy, dz + d / 2));
  const duplex = (m) => { slab(M.trim, m, 0.070, 0.115, 0.006, 0, 0, 0, 0.003); for (const s of [-1, 1]) { slab(M.trim, m, 0.034, 0.029, 0.0022, 0, s * 0.0195, 0.006, 0.002); for (const e of [-1, 1]) slab(M.black, m, 0.0022, 0.009, 0.0004, e * 0.0063, s * 0.0195 + 0.003, 0.0082); } };
  const { control, power, outlet, corner } = P.plates, sw = P.plates.switch;
  { const m = wallAt(...control); for (const s of [1, -1]) { slab(M.black, m, 0.040, 0.082, 0.016, 0, s * 0.043, 0, 0.006); slab(M.tint, m, 0.024, 0.026, 0.001, 0, s * 0.043 + 0.016, 0.0162); for (const e of [-1, 1]) slab(M.tint, m, 0.008, 0.010, 0.0025, e * 0.009, s * 0.043 - 0.018, 0.0155); } }
  { const m = wallAt(...sw); slab(M.trim, m, 0.116, 0.115, 0.006, 0, 0, 0, 0.003); for (const s of [-1, 1]) { slab(M.black, m, 0.011, 0.025, 0.0004, s * 0.023, 0, 0.006); slab(M.trim, m, 0.008, 0.011, 0.012, s * 0.023, 0.005, 0.006); } }
  { const m = wallAt(...power); slab(M.galv, m, 0.118, 0.118, 0.004, 0, 0, 0, 0.002); }
  duplex(wallAt(...outlet)); if (corner) duplex(wallAt(...corner));
  { const [z, y] = P.plates.left; duplex(at(P.L, y, z, { ry: Math.PI / 2 })); }
}

/* two pale lines on the back wall where a strip was once glued, and the scratches round them: drawn on a thin sheet just in front of it */
function scuffs(k, P, zAt) {
  const { x0, x1, y } = P.tape, w = x1 - x0, h = 0.34, z = zAt((x0 + x1) / 2), W = 1024, Hp = 176, r = rng(9);
  const t = canvas(W, Hp, (g) => { g.clearRect(0, 0, W, Hp); const px = W / w, line = (yy, a, b, dens, col) => { for (let i = 0; i < dens; i++) { const x = (a + (b - a) * r()) * W, l = (6 + 60 * r() * r()), hh = 0.8 + 2.2 * r() * r(); g.globalAlpha = 0.25 + 0.6 * r(); g.fillStyle = col; g.fillRect(x, yy + (r() - 0.5) * 5, l, hh); } }; line(Hp * 0.34, 0.02, 0.98, 130, '#f3efe8'); line(Hp * 0.34 + 4, 0.05, 0.9, 40, '#8b8278'); line(Hp * 0.56, 0.04, 0.72, 100, '#f3efe8'); line(Hp * 0.56 + 4, 0.06, 0.6, 26, '#8b8278'); for (let i = 0; i < 60; i++) { g.globalAlpha = 0.10 + 0.25 * r(); g.fillStyle = r() < 0.5 ? '#7d746a' : '#f0ece4'; g.fillRect(r() * W, Hp * (0.1 + 0.85 * r()), 2 + 10 * r(), 1 + 2 * r()); } g.globalAlpha = 1; void px; });
  const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.userData.noShadow = true;
  const g = new THREE.PlaneGeometry(w, h); k.add(m, g, at((x0 + x1) / 2, y - h * 0.10, z + 0.0012));
}

/* a bare lamp holder under the long box, with a spiral bulb that is off */
function lampHolder(k, M, S, P) {
  const [x, z] = P.lamp, s = S.soffit.find((b) => x > b[0] && x < b[1] && z > b[2] && z < b[3]), y = s ? s[4] : P.C;
  k.lathe(M.trim, [[0.0, -0.052], [0.021, -0.052], [0.024, -0.046], [0.026, -0.020], [0.050, -0.010], [0.056, 0.0]], x, y, z, { n: 24 });
  k.cyl(M.trim, 0.020, 0.024, 0.045, x, y - 0.074, z, { n: 16 }); const pts = []; for (let i = 0; i <= 44; i++) { const a = (i / 44) * Math.PI * 2 * 3.4, r = 0.024; pts.push([x + r * Math.cos(a), y - 0.098 - (i / 44) * 0.055, z + r * Math.sin(a)]); } k.tube(M.trim, pts, 0.0058, { seg: 88, n: 6 });
}
