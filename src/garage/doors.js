// The two sectional garage doors: sections, hinges, rollers, tracks, hangers, springs, openers with their cords, the timber round the openings. OWNER OF THIS FILE: doors.
// build() returns { group, door, lamps }. door(open, shake, which): 0 closed … 1 open as in the photographs; shake in metres; which 'left' | 'right' | 'both'.
// Every section hangs with its rollers on one line, straight up, round the curve and back under the ceiling, and keeps its length there: no joint opens on the inside.
import * as THREE from 'three';
import { Kit, at, rounded, canvas } from './kit.js';
import { grain } from '../house.js';
import { rng } from '../sdf.js';
import { FILM } from './spec.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
/* ------------------------------------------------ sheet metal: surfaces between lines */
const flat = (tri) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); g.computeVertexNormals(); return g; };
const quad = (out, a, b, c, d) => out.push(...a, ...b, ...c, ...a, ...c, ...d);
// an outline in y and z drawn out along x (the look is to the right of its direction, seen from +x), or in x and z drawn out along y
const alongX = (pts, x0, x1) => { const t = []; for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]]; quad(t, [x0, ...a], [x1, ...a], [x1, ...b], [x0, ...b]); } return flat(t); };
const alongY = (pts, y0, y1) => { const t = []; for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]]; quad(t, [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], [b[0], y0, b[1]]); } return flat(t); };
// rectangles one inside the other, each at its own depth: a pressed panel, seen from behind
const pressed = (x0, x1, y0, y1, steps) => { const t = [], R = ([i, z]) => [[x0 + i, y0 + i, z], [x0 + i, y1 - i, z], [x1 - i, y1 - i, z], [x1 - i, y0 + i, z]]; for (let k = 0; k + 1 < steps.length; k++) { const A = R(steps[k]), B = R(steps[k + 1]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(t, A[i], A[j], B[j], B[i]); } } const L = R(steps.at(-1)); quad(t, ...L); return flat(t); };
// a bent sheet (outline across, given as [sideways, inward]) that follows the track; frames: [y, z, angle], the angle turns from straight up (0) to straight back (90 degrees)
function bent(outline, frames, side, thick = 0.0022) {
  const n = outline.length, off = outline.map((p, i) => { const a = outline[Math.max(0, i - 1)], b = outline[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [p[0] - (dy / l) * thick, p[1] + (dx / l) * thick]; });
  const loop = [...outline, ...off.reverse()], P = [], N = [], at3 = ([u, v], [y, z, a]) => [side * u, y - v * Math.sin(a), z - v * Math.cos(a)];
  for (let i = 0; i < loop.length; i++) { const p = loop[i], q = loop[(i + 1) % loop.length], du = q[0] - p[0], dv = q[1] - p[1], l = Math.hypot(du, dv) || 1; let nu = dv / l, nv = -du / l; for (let k = 0; k + 1 < frames.length; k++) { const [f, g] = [frames[k], frames[k + 1]], v = [at3(p, f), at3(p, g), at3(q, g), at3(q, f)], w = [[nu, nv, f[2]], [nu, nv, g[2]], [nu, nv, g[2]], [nu, nv, f[2]]].map(([a, b, r]) => [side * a, -b * Math.sin(r), -b * Math.cos(r)]); for (const j of side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { P.push(...v[j]); N.push(...w[j]); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}

export function build({ M, S }) {
  const G = new THREE.Group(), DW = S.opening.w, DH = S.opening.h, SH = DH / 4, W = DW - 0.012 / FILM, f = (v) => v / FILM; // f: a length of the film's house front, in real metres
  /* ---------------------------------------------- places. Measured in the photographs with the survey's cameras; see the report */
  const Z = { back: 0.030, skin: 0.076, front: 0.086 }; // the door across its thickness, from the line of the rollers outward: rear edges, sheet, outer face
  const T = { y: 2.365, r: 0.36, z: f(-0.10 + 0.0225) - Z.front, end: -2.46, x: 0.036, ...(S.track || {}) }; // rollers: height under the ceiling, radius of the curve, distance behind the opening, rear end of the track, how far outside the door
  const FOOT = 0.06, HEAD = 0.075, LIFT = 2.14; // rollers above the lower and below the upper edge; how far the door travels

  /* ---------------------------------------------- materials */
  const outside = grain(new THREE.MeshStandardMaterial({ color: '#9c9387', roughness: 0.62, shadowSide: THREE.DoubleSide }), 9, 0.08); // as in house.js: the owner has approved it
  const inside = M.doorInside, zinc = M.galv.clone(); zinc.vertexColors = true; zinc.color.set('#ffffff'); zinc.name = 'doors: zinc'; // one material for all fittings: every part has its own shade
  const GALV = '#6d7578', DULL = '#565d60', TRACK = '#5f6669', BRIGHT = '#b9bec0', RUBBER = '#0e0d0c', RED = '#a01c16';
  const timber = grain(new THREE.MeshStandardMaterial({ color: '#a0673a', roughness: 0.8 }), 5, 0.22, [7, 0.7, 7]);
  const knot = new THREE.MeshStandardMaterial({ color: '#4a2412', roughness: 0.8 }), strip = new THREE.MeshStandardMaterial({ color: '#8b877e', roughness: 0.7 });
  const holes = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.5, side: THREE.DoubleSide, alphaTest: 0.5, map: canvas(64, 48, (k, w, h) => { k.fillStyle = '#8f9699'; k.fillRect(0, 0, w, h); k.globalCompositeOperation = 'destination-out'; k.beginPath(); k.arc(w / 2, h / 2, 10.5, 0, 7); k.fill(); }, { repeat: [1, 1] }) });

  /* ---------------------------------------------- one section */
  const pw = f(0.50), ph = f(0.35), step = f(0.65), cxs = [-1.5, -0.5, 0.5, 1.5].map((i) => i * step), CS = 0.038, ES = 0.080; // panels of the outside; half the centre stile, the end stile
  const xi = W / 2 - ES, IP = { w: 0.482, h: 0.352 }; // pressed panels as they show inside
  const outer = (() => { const k = new Kit(), w = W / 2, h = SH - f(0.006), y0 = f(0.003), y1 = y0 + h, zb = Z.back + 0.004; const t = [];
    quad(t, [-w, y0, Z.front], [w, y0, Z.front], [w, y1, Z.front], [-w, y1, Z.front]); quad(t, [-w, y0, zb], [w, y0, zb], [w, y0, Z.front], [-w, y0, Z.front]); quad(t, [-w, y1, Z.front], [w, y1, Z.front], [w, y1, zb], [-w, y1, zb]); quad(t, [w, y0, zb], [w, y1, zb], [w, y1, Z.front], [w, y0, Z.front]); quad(t, [-w, y1, zb], [-w, y0, zb], [-w, y0, Z.front], [-w, y1, Z.front]);
    const bx = pw * 0.13, by = ph * 0.13, z1 = Z.front + f(0.013); for (const c of cxs) { const a = [c - pw / 2, SH / 2 - ph / 2], b = [c + pw / 2, SH / 2 + ph / 2], z0 = Z.front, A = [[a[0], a[1], z0], [b[0], a[1], z0], [b[0], b[1], z0], [a[0], b[1], z0]], B = [[a[0] + bx, a[1] + by, z1], [b[0] - bx, a[1] + by, z1], [b[0] - bx, b[1] - by, z1], [a[0] + bx, b[1] - by, z1]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(t, A[i], A[j], B[j], B[i]); } quad(t, ...B); }
    return k.add(outside, flat(t)); })();
  const inner = (() => { const k = new Kit(), s = Z.skin, b = Z.back, h = SH; // the sheet with its folded rails, from the upper lip down to the lower one
    const up = [[h - 0.013, b + 0.004], [h - 0.013, b], [h - 0.001, b], [h - 0.001, b + 0.009], [h - 0.007, b + 0.011], [h - 0.007, b + 0.014], [h - 0.011, b + 0.028], [h - 0.017, b + 0.029], [h - 0.023, b + 0.043], [h - 0.030, s]];
    const lo = [[0.024, s], [0.016, b + 0.043], [0.011, b + 0.028], [0.006, b + 0.027], [0.001, b + 0.010], [0.001, b], [0.020, b], [0.020, b + 0.006]];
    k.add(inside, alongX(up, -W / 2, W / 2)); k.add(inside, alongX(lo, -W / 2, W / 2));
    const py = [SH / 2 - IP.h / 2, SH / 2 + IP.h / 2], ys = [0.024, ...py, h - 0.030], xs = [-W / 2, ...cxs.flatMap((c) => [c - IP.w / 2, c + IP.w / 2]), W / 2], t = [];
    for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j < 3; j++) if (!(j === 1 && i % 2 === 1)) quad(t, [xs[i], ys[j], s], [xs[i], ys[j + 1], s], [xs[i + 1], ys[j + 1], s], [xs[i + 1], ys[j], s]);
    k.add(inside, flat(t)); for (const c of cxs) k.add(inside, pressed(c - IP.w / 2, c + IP.w / 2, py[0], py[1], [[0, s], [0.006, s - 0.006], [0.030, s - 0.007], [0.034, s - 0.005], [0.054, s + 0.007], [0.058, s + 0.0075]])); return k; })();
  const bolt = (k, x, y, z, c = BRIGHT, r = 0.0062) => { k.cyl(zinc, r, r, 0.006, x, y, z - 0.003, { rx: PI / 2, n: 6, colour: c }); k.cyl(zinc, 0.0036, 0.0036, 0.007, x, y, z - 0.009, { rx: PI / 2, n: 6, colour: c }); };
  const stile = (k, x0, x1, y0, y1, face, colour, open = 0) => { const s = Z.skin, m = (face + s) / 2 + 0.003, L = open === -1 ? [[x0, s], [x0, face]] : [[x0 - 0.007, s], [x0 - 0.005, m + 0.004], [x0 - 0.001, m], [x0, face]], R = open === 1 ? [[x1, face], [x1, s]] : [[x1, face], [x1 + 0.001, m], [x1 + 0.005, m + 0.004], [x1 + 0.007, s]]; k.add(zinc, alongY([...L, ...R], y0, y1), null, colour); const t = []; quad(t, [x0, y1, face], [x0, y1, s], [x1, y1, s], [x1, y1, face]); quad(t, [x0, y0, face], [x1, y0, face], [x1, y0, s], [x0, y0, s]); k.add(zinc, flat(t), null, colour); }; // a channel of galvanised sheet from rail to rail
  const roller = (k, side, y, z = 0) => { const x = side * (W / 2 + T.x), a = side * (W / 2 - 0.115), b = x + side * 0.004; k.rod(zinc, [a, y, z], [b, y, z], 0.0055, { n: 8, colour: BRIGHT }); k.cyl(zinc, 0.0225, 0.0225, 0.013, x, y, z, { rz: PI / 2, n: 14, colour: '#6b7073' }); k.cyl(zinc, 0.012, 0.012, 0.022, x - side * 0.003, y, z, { rz: PI / 2, n: 10, colour: BRIGHT }); };
  // a hinge over the joint at the lower edge of a section: this section's leaf; the neighbour below carries the other one
  const barrel = (k, x, w) => { k.cyl(zinc, 0.0085, 0.0085, w, x, 0, 0, { rz: PI / 2, n: 10, colour: '#9aa1a4' }); for (const s of [-1, 1]) k.box(zinc, 0.003, 0.034, 0.036, x + s * (w / 2 + 0.0015), -0.004, 0.012, { colour: DULL }); };
  const fittings = [0, 1, 2, 3].map((i) => { const k = new Kit(), face = Z.back - 0.003, top = i === 3, y0 = 0.004, y1 = SH - 0.004;
    stile(k, -(top ? 0.055 : CS), top ? 0.055 : CS, y0, y1, face, DULL); for (const s of [-1, 1]) { const a = s * (W / 2 - ES), b = s * W / 2; stile(k, Math.min(a, b), Math.max(a, b), y0, y1, face, GALV, s); }
    for (const s of [-1, 0, 1]) for (const [y, r] of (s ? [[0.10, 0.006], [0.15, 0.003], [0.36, 0.003], [0.40, 0.006], [0.43, 0.004]] : [[0.13, 0.005], [0.16, 0.003], [0.18, 0.005], [0.27, 0.004]])) if (!(top && !s)) k.cyl(zinc, r, r, 0.001, s * (W / 2 - 0.042), y, face - 0.0004, { rx: PI / 2, n: 8, colour: '#101112' }); // punched holes
    if (!top) for (const s of [-1, 0, 1]) { const x = s * (W / 2 - 0.042), w = 0.062; k.box(zinc, w, 0.058, 0.003, x, SH - 0.027, face - 0.0015, { colour: DULL }); for (const y of [0.018, 0.044]) bolt(k, x + (y > 0.03 ? 0.006 : -0.008), SH - y, face - 0.003); } // upper end: two bolts
    if (i) for (const s of [-1, 0, 1]) { const x = s * (W / 2 - 0.042); barrel(k, x, 0.060); k.box(zinc, 0.040, 0.050, 0.003, x, 0.040, face - 0.0015, { colour: DULL }); bolt(k, x + 0.004, 0.050, face - 0.003); if (s) roller(k, s, 0); }
    if (i === 0) { const w = W / 2; k.box(zinc, W, 0.034, Z.front - Z.back - 0.002, 0, 0.017, (Z.front + Z.back) / 2 - 0.004, { colour: '#8f979a' }); k.cyl(zinc, 0.010, 0.010, W, 0, 0.034, Z.back - 0.002, { rz: PI / 2, n: 8, colour: '#a9b0b2' }); // aluminium rail with the rubber lip under it
      k.box(zinc, W, f(0.03), f(0.05), 0, 0, (Z.front + Z.back) / 2 + 0.004, { colour: RUBBER });
      for (const s of [-1, 1]) { k.box(zinc, ES - 0.006, 0.105, 0.004, s * (w - ES / 2), 0.085, face - 0.002, { colour: '#8a9194' }); k.box(zinc, 0.004, 0.075, 0.042, s * (w - ES + 0.004), 0.075, 0.008, { colour: '#8a9194' }); roller(k, s, FOOT); k.cyl(zinc, 0.012, 0.012, 0.018, s * (w - 0.030), FOOT + 0.045, face - 0.012, { rx: PI / 2, n: 8, colour: RED }); k.cyl(zinc, 0.012, 0.012, 0.018, s * (w - 0.052), FOOT - 0.034, face - 0.012, { rx: PI / 2, n: 8, colour: RED }); } // bottom brackets; their bolts are painted red: hands off
      k.prism(zinc, [[-0.013, 0], [0.013, 0], [0.010, 0.012], [0.006, 0.075], [-0.006, 0.075], [-0.010, 0.012]], 0.003, 0.004, 0.10, face - 0.020, { rx: 0.35, colour: BRIGHT }); k.cyl(zinc, 0.013, 0.008, 0.03, 0.004, 0.178, face - 0.030, { rx: 0.9, n: 10, open: true, colour: BRIGHT }); bolt(k, 0.004, 0.105, face - 0.018); k.box(zinc, 0.030, 0.045, 0.008, -0.018, 0.17, face - 0.004, { colour: BRIGHT }); } // lift handle
    else k.box(zinc, W, f(0.034), f(0.012), 0, 0, Z.front - f(0.0225 - 0.0135) , { colour: RUBBER }); // a tongue closes the joint
    if (top) { for (const s of [-1, 1]) { const x = s * (W / 2 - 0.046); k.box(zinc, 0.066, 0.10, 0.003, x, SH - 0.055, face - 0.0015, { colour: DULL }); // top fixtures: a bright bracket that stands out, with the last roller at its end
        const y = SH - HEAD, q = 0.45; k.box(zinc, 0.064, 0.080, 0.003, x, y + 0.024, face - 0.020, { rx: -q, colour: BRIGHT }); k.box(zinc, 0.006, 0.080, 0.006, x, y + 0.024, face - 0.023, { rx: -q, colour: '#e2e5e6' }); for (const e of [-1, 1]) k.box(zinc, 0.003, 0.070, 0.030, x + e * 0.032, y + 0.018, face - 0.012, { colour: '#a5abad' }); roller(k, s, y); }
      const ax = 0, ay = SH - 0.070; for (const e of [-1, 1]) { k.box(zinc, 0.004, 0.075, 0.060, ax + e * 0.008, ay, face - 0.030, { colour: '#9c9880' }); k.box(zinc, 0.026, 0.024, 0.004, ax + e * 0.022, ay + 0.004, face - 0.002, { colour: '#9c9880' }); bolt(k, ax + e * 0.024, ay + 0.004, face - 0.004, '#bdb898', 0.007); } k.rod(zinc, [-0.024, ay + 0.024, face - 0.050], [0.034, ay + 0.024, face - 0.050], 0.0055, { colour: '#bdb898' }); for (const x of [-0.045, 0.045]) for (const y of [0.05, 0.40]) bolt(k, x, y, face); }
    return k; });

  /* ---------------------------------------------- the way of the rollers */
  const Y0 = T.y - T.r, arc = T.r * PI / 2, way = (s) => (s < Y0 ? [s, T.z] : s < Y0 + arc ? [Y0 + T.r * Math.sin((s - Y0) / T.r), T.z - T.r * (1 - Math.cos((s - Y0) / T.r))] : [T.y, T.z - T.r - (s - Y0 - arc)]);
  const on = (s, d) => { const p = way(s); let a = s + d * 0.9, b = s + d * 1.6; for (let i = 0; i < 40; i++) { const m = (a + b) / 2, q = way(m); if (Math.hypot(q[0] - p[0], q[1] - p[1]) < d) a = m; else b = m; } return (a + b) / 2; }; // the next roller, d away in a straight line
  const pose = (m, a, b, back) => { const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d); m.position.set(0, a[0] - (d[0] / l) * back, a[1] - (d[1] / l) * back); m.rotation.x = Math.atan2(d[1], d[0]); };

  const doors = {}, meshes = [outer, inner, ...fittings].map((k) => k.group().children[0]);
  for (const [name, o] of [['left', S.left], ['right', S.right]]) {
    const D = new THREE.Group(); D.position.x = (o.x0 + o.x1) / 2; D.name = name; G.add(D); const secs = [0, 1, 2, 3].map((i) => { const s = new THREE.Group(); for (const m of [meshes[0], meshes[1], meshes[2 + i]]) { const c = new THREE.Mesh(m.geometry, m.material); c.castShadow = c.receiveShadow = true; s.add(c); } D.add(s); return s; });
    doors[name] = { D, secs };
  }
  const place = (d, open, shake) => { const s0 = FOOT + open * LIFT, s1 = on(s0, SH - FOOT), s2 = on(s1, SH), s3 = on(s2, SH), s4 = on(s3, SH - HEAD), P = [s0, s1, s2, s3, s4].map(way); d.secs.forEach((m, i) => { pose(m, P[i], P[i + 1], i ? 0 : FOOT); m.position.y += shake * (0.75 + 0.25 * Math.sin(i * 2.1)); m.position.z += shake * 0.3 * Math.sin(i * 1.3); }); d.after?.(open, shake); };
  const door = (open, shake = 0, which = 'both') => { for (const n in doors) if (which === 'both' || which === n) place(doors[n], Math.min(1, Math.max(0, open)), shake); };

  /* ---------------------------------------------- tracks and what they hang from */
  const k = new Kit(), frames = [[0.04, T.z, 0], [Y0, T.z, 0]]; for (let i = 1; i <= 14; i++) { const a = (i / 14) * PI / 2; frames.push([Y0 + T.r * Math.sin(a), T.z - T.r * (1 - Math.cos(a)), a]); } frames.push([T.y, T.end, PI / 2]);
  const lip = Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * PI * 0.95; return [0.001 + 0.011 * Math.cos(a), 0.0225 + 0.0105 * Math.sin(a)]; }).reverse(); // the rolled lip the wheel runs in
  const shape = [...lip, [0.0125, 0.0225], [0.021, 0.004], [0.021, -0.024], [0.004, -0.027], [0.003, -0.022]];
  const over = (x, z) => { let y = S.ceiling; for (const [x0, x1, z0, z1, h] of S.soffit) if (x > x0 && x < x1 && z > z0 && z < z1) y = Math.min(y, h); return y; }; // what hangs lowest above a place
  const strut = (a, b, e1, e2, w = 0.032) => { const A = V(...a), B = V(...b), L = A.distanceTo(B), v1 = L / 0.025, P = [], U = []; for (const e of [e1, e2]) { const E = V(...e).multiplyScalar(w), q = [A, B, B.clone().add(E), A.clone().add(E)], uv = [[0, 0], [0, v1], [1, v1], [1, 0]]; for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...q[i].toArray()); U.push(...uv[i]); } } const g = flat(P); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); k.add(holes, g); }; // perforated steel angle
  const sides = []; for (const o of [S.left, S.right]) for (const s of [-1, 1]) { const cx = (o.x0 + o.x1) / 2, xt = cx + s * (W / 2 + T.x), e = new THREE.Matrix4().makeTranslation(xt, 0, 0); k.add(M.galv, bent(shape, frames, s), e); sides.push([xt, s]);
    const x = xt + s * 0.024; k.box(M.galv, 0.003, 0.046, 1.30, x, T.y + 0.030, T.z - T.r - 0.62); k.box(M.galv, 0.030, 0.003, 1.30, x + s * 0.015, T.y + 0.052, T.z - T.r - 0.62); } // the angle that stiffens it
  // the rear ends hang from the ceiling: one angle straight up, one leaning, both bolted to a piece along the ceiling
  const zh = T.end + 0.05, hang = (x, s, lean) => { const y = over(x, zh) - 0.004, xs = x + s * 0.030; strut([xs, T.y - 0.045, zh], [xs, y, zh], [s, 0, 0], [0, 0, -1]); strut([xs, T.y - 0.030, zh + 0.004], [xs + lean, y, zh + 0.004], [s * 0.96, 0, 0], [0, 0, 1]); k.cyl(M.galv, 0.008, 0.008, 0.012, xs, T.y - 0.02, zh, { rx: PI / 2, n: 6 }); return y; };
  const rail = (x0, x1, y, z) => strut([x0, y, z], [x1, y, z], [0, -1, 0], [0, 0, -1]); // along the ceiling
  { const [a, b, c, d] = sides.map(([x]) => x), L = 0.42; rail(a - 0.12, a + L + 0.60, hang(a, -1, L), zh + 0.006); const y = Math.min(hang(b, 1, L), hang(c, -1, L)); rail(b - 0.10, c + L + 0.10, y, zh + 0.006); rail(d - 0.85, Math.min(S.wallR - 0.02, d + 0.2), hang(d, 1, -L), zh + 0.006); }

  /* ---------------------------------------------- springs, drums and ropes over the openings, timber round them */
  const wood = new Kit(), R = rng(77), F = S.frontWall?.z1 ?? -0.12, FC = (S.frontCeiling?.y1 ?? S.ceiling) - 0.05, B0 = 0.032, BW = 0.135, zs = T.z - 0.035, ys = T.y - 0.01;
  const post = (x0, x1, y0, y1, n) => { wood.box(timber, x1 - x0, y1 - y0, 0.012, (x0 + x1) / 2, (y0 + y1) / 2, F - 0.006); for (let i = 0; i < n; i++) { const r = 0.004 + 0.007 * R(); wood.cyl(knot, r, r * 0.9, 0.001, x0 + 0.02 + (x1 - x0 - 0.04) * R(), y0 + 0.1 + (y1 - y0 - 0.2) * R(), F - 0.0122, { rx: PI / 2, n: 8, s: [1, 1, 1.5] }); } };
  for (const o of [S.left, S.right]) { const cx = (o.x0 + o.x1) / 2; for (const s of [-1, 1]) { const e = s < 0 ? o.x0 : o.x1, a = e + s * B0, b = e + s * (B0 + BW); post(Math.min(a, b), Math.max(a, b), 0.02, FC, 9);
      wood.box(strip, 0.030, DH + 0.02, 0.034, e + s * 0.0115, DH / 2, -0.092); // vinyl strip beside the door: no light past its edge
      const xt = cx + s * (W / 2 + T.x + 0.030); k.box(M.galv, 0.080, 0.21, 0.004, xt + s * 0.030, Y0 + 0.02, F - 0.016); for (const y of [0.25, 0.95, 1.55]) k.box(M.galv, 0.045, 0.040, 0.004, xt + s * 0.020, y, F - 0.016); // plates that hold the upright track
      const xd = cx + s * (W / 2 + T.x - 0.010); k.cyl(M.steel, 0.052, 0.048, 0.050, xd, ys + 0.10, zs, { rz: PI / 2, n: 18 }); k.box(M.galv, 0.004, 0.10, 0.11, xd + s * 0.060, ys + 0.10, (zs + F) / 2 - 0.02); k.cyl(M.galv, 0.022, 0.022, 0.012, xd + s * 0.064, ys + 0.10, zs, { rz: PI / 2, n: 14 }); }
    k.cyl(M.galv, 0.0125, 0.0125, W + 2 * T.x + 0.20, cx, ys + 0.10, zs, { rz: PI / 2, n: 10 }); // the shaft
    for (const s of [-1, 1]) { k.cyl(M.steel, 0.026, 0.026, 0.62, cx + s * 0.36, ys + 0.10, zs, { rz: PI / 2, n: 12 }); for (let i = 0; i < 20; i++) k.cyl(M.steel, 0.0285, 0.0285, 0.012, cx + s * (0.07 + i * 0.030), ys + 0.10, zs, { rz: PI / 2, n: 10 }); k.cyl(M.galv, 0.030, 0.034, 0.05, cx + s * 0.69, ys + 0.10, zs, { rz: PI / 2, n: 12 }); }
    k.box(M.galv, 0.05, 0.14, 0.004, cx, ys + 0.10, F - 0.016); k.box(M.galv, 0.006, 0.05, Math.abs(zs - F) + 0.02, cx, ys + 0.10, (zs + F) / 2); post(cx - 0.07, cx + 0.07, T.y + 0.02, FC, 3); }

  /* ---------------------------------------------- openers */
  const plastic = new Kit(), lens = new Kit(), BLACK = '#0b0b0d', lamps = [], bodies = {};
  for (const [name, o] of [['left', S.left], ['right', S.right]]) {
    const p = S.opener[name], c = [p.x, p.y, p.z]; lamps.push(c); const zf = p.z + 0.205, yt = p.y + 0.080, hw = 0.121; // front and top of the housing, half its width
    lens.add(M.lamp, rounded(0.258, 0.172, 0.160, 0.030, 3), at(p.x, p.y, p.z)); for (let i = 0; i < 10; i++) plastic.box(M.gloss, 0.004, 0.022, 0.002, p.x - 0.065 + i * 0.0145, p.y - 0.045, p.z - 0.0805, { colour: '#4a3a26' });
    { // the housing: its face stands upright above and runs back below, with a scoop between two shoulders
      const nu = 14, nv = 20, P = [], prof = (t) => (t < 0.35 ? [-(t / 0.35) * 0.050, 0] : (() => { const a = ((t - 0.35) / 0.65) * PI * 0.46; return [-0.050 - 0.104 * Math.sin(a), -0.105 * (1 - Math.cos(a))]; })()), pt = (i, j) => { const u = (i / nu) * 2 - 1, [y, z] = prof(j / nv), w = hw * (1 - 0.10 * Math.max(0, (-y - 0.06) / 0.09) ** 2), vee = -0.082 + 0.040 * Math.min(1, Math.abs(u) / 0.78), d = Math.min(1, Math.max(0, (y - vee) / 0.012)) * Math.min(1, Math.max(0, (0.86 - Math.abs(u)) / 0.10)); return [p.x + u * w, yt + y, zf + z - 0.013 * d - 0.012 * Math.max(0, Math.abs(u) - 0.86) ** 2 * 51]; };
      const v = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) v.push(...pt(i, j)); const ix = []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c1 = a + nu + 1, d = c1 + 1; ix.push(a, c1, b, b, c1, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); plastic.add(M.gloss, g, null, BLACK);
      const t = [], zb = p.z + 0.075; for (const i of [0, nu]) for (let j = 0; j < nv; j++) { const a = pt(i, j), b = pt(i, j + 1), a2 = [a[0], a[1], zb], b2 = [b[0], b[1], zb]; if (i) quad(t, a, b, b2, a2); else quad(t, a, a2, b2, b); } for (let i = 0; i < nu; i++) { const a = pt(i, 0), b = pt(i + 1, 0), e = pt(i, nv), h = pt(i + 1, nv); quad(t, a, b, [b[0], b[1], zb], [a[0], a[1], zb]); quad(t, h, e, [e[0], e[1], zb], [h[0], h[1], zb]); } plastic.add(M.gloss, flat(t), null, BLACK); }
    const yr = (z) => yt + 0.012 + 0.018 * (z - zf), z1 = F - 0.03, rw = 0.036, A = [yr(zf - 0.02), zf - 0.02], B = [yr(z1), z1]; bodies[name] = { yr, x: p.x, zf };
    { const t = [], u = [[-rw + 0.014, 0.014], [-rw + 0.014, 0], [-rw, 0], [-rw, 0.046], [rw, 0.046], [rw, 0], [rw - 0.014, 0], [rw - 0.014, 0.014]]; for (let i = 0; i + 1 < u.length; i++) quad(t, [p.x + u[i][0], A[0] + u[i][1], A[1]], [p.x + u[i + 1][0], A[0] + u[i + 1][1], A[1]], [p.x + u[i + 1][0], B[0] + u[i + 1][1], B[1]], [p.x + u[i][0], B[0] + u[i][1], B[1]]); k.add(M.galv, flat(t));
      const d = []; quad(d, [p.x + rw - 0.014, A[0] + 0.012, A[1]], [p.x - rw + 0.014, A[0] + 0.012, A[1]], [p.x - rw + 0.014, B[0] + 0.012, B[1]], [p.x + rw - 0.014, B[0] + 0.012, B[1]]); plastic.add(M.gloss, flat(d), null, '#08080a'); } // the rail: a channel open below, black inside
    k.box(M.galv, 0.115, 0.006, 0.060, p.x, yt + 0.004, zf - 0.022, { round: 0.003 }); k.box(M.galv, 0.05, 0.10, 0.05, p.x, B[0] + 0.03, z1 + 0.005); // foot of the rail on the motor, bracket on the wall
    const zg = zf - 0.060, yc = over(p.x - 0.2, zg) - 0.004; for (const s of [-1, 1]) { const x = p.x + s * (hw + 0.004); strut([x, yt - 0.02, zg], [x, yc, zg], [-s, 0, 0], [0, 0, -1]); strut([x, yt - 0.030, zg], [x, yt - 0.030, zg - 0.13], [0, 1, 0], [-s, 0, 0]); k.cyl(M.galv, 0.006, 0.006, 0.030, x + s * 0.01, yt - 0.012, zg - 0.015, { rz: PI / 2, n: 6 }); } // it hangs from two angles …
    const xr = p.x + 0.50; strut([p.x - hw, yt + 0.30, zg + 0.004], [xr - 0.12, yc, zg + 0.004], [0.8, -0.6, 0], [0, 0, 1]); rail(xr - 1.25, xr, yc, zg + 0.006); // … and a third one across them keeps it from swinging
    // power cord up to its socket in the ceiling, bell wire, aerial
    const cx = p.x - 0.13, wire = (pts, r, colour, seg = 40) => plastic.tube(M.gloss, pts, r, { seg, n: 5, colour }); wire([[p.x - 0.02, yt + 0.02, p.z - 0.02], [cx + 0.05, yt + 0.10, zg - 0.03], [cx - 0.01, yt + 0.25, zg - 0.05], [cx, yt + 0.45, zg - 0.05], [cx - 0.01, yt + 0.55, zg - 0.05], [cx - 0.06, yt + 0.58, zg - 0.05], [cx - 0.055, yt + 0.52, zg - 0.045], [cx + 0.0, yt + 0.60, zg - 0.045], [cx + 0.01, yc - 0.05, zg - 0.045]], 0.0034, '#0d0d0f', 70); plastic.box(M.gloss, 0.018, 0.045, 0.018, cx + 0.01, yc - 0.025, zg - 0.045, { colour: '#0d0d0f' });
    wire([[p.x - 0.09, yt + 0.02, zg - 0.05], [cx + 0.01, yt + 0.30, zg - 0.03], [cx - 0.015, yt + 0.55, zg - 0.035], [cx - 0.05, yc - 0.01, zg - 0.02]], 0.0012, '#8a4a38'); plastic.box(M.gloss, 0.075, 0.095, 0.001, cx + 0.045, yc - 0.20, zg - 0.052, { colour: '#d8b21c' });
    const xa = p.x - 0.055, ya = p.y - 0.085, za = p.z + 0.07; wire(name === 'left' ? [[xa, ya, za], [xa - 0.030, ya - 0.045, za], [xa - 0.035, ya - 0.095, za], [xa - 0.010, ya - 0.125, za], [xa + 0.030, ya - 0.118, za]] : [[xa, ya, za], [xa - 0.005, ya - 0.050, za], [xa + 0.030, ya - 0.090, za], [xa + 0.028, ya - 0.130, za], [xa + 0.018, ya - 0.145, za]], 0.0011, '#1a1a1c', 24);
  }

  /* ---------------------------------------------- what runs on the rail: trolley with the emergency cord, and the arm to the door */
  const PIN = [SH - 0.046, Z.back - 0.053], ARM = 0.469, BEND = [-0.142, -0.072], END = [0.071, -0.464]; // pin on the door (along the section, across); the arm in the open position, measured from the pin: its bend and its far end [y, z]
  const trolley = (() => { const q = new Kit(); q.box(M.gloss, 0.040, 0.022, 0.200, 0, 0.006, -0.07, { colour: '#0a0a0c' }); q.box(M.gloss, 0.022, 0.030, 0.050, 0, -0.010, 0, { colour: '#0a0a0c' }); q.box(M.gloss, 0.012, 0.030, 0.020, 0.008, -0.016, -0.160, { colour: '#0a0a0c' });
    q.tube(M.gloss, [[0.008, -0.02, -0.165], [0.010, -0.30, -0.165], [0.013, -0.60, -0.164], [0.012, -0.775, -0.164]], 0.0024, { seg: 10, n: 6, colour: '#c0584e' }); q.prism(M.gloss, [[-0.031, -0.016], [0.031, -0.016], [0.031, -0.004], [0.010, 0.012], [-0.010, 0.012], [-0.031, -0.004]], 0.007, 0.012, -0.786, -0.164, { bevel: 0.0015, colour: '#c4161c' }); q.ball(M.gloss, 0.006, 0.012, -0.780, -0.160, { n: 8, colour: '#cf7a70' }); return q.group().children[0]; })();
  const arm = (() => { const q = new Kit(), bar = (a, b, w, x, t = 0.004) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); q.box(M.gloss, t, l, w, x, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { rx: Math.atan2(b[1] - a[1], b[0] - a[0]), colour: '#19191b' }); }, mid = [BEND[0] + (END[0] - BEND[0]) * 0.42, BEND[1] + (END[1] - BEND[1]) * 0.42]; bar([0.006, 0.004], BEND, 0.024, 0); bar(BEND, mid, 0.026, 0); q.cyl(M.gloss, 0.013, 0.013, 0.004, 0, ...BEND, { rz: PI / 2, n: 12, colour: '#19191b' }); bar([BEND[0] + (END[0] - BEND[0]) * 0.18, BEND[1] + (END[1] - BEND[1]) * 0.18], END, 0.026, 0.005); for (const u of [0.24, 0.40]) q.cyl(M.gloss, 0.007, 0.007, 0.020, 0.004, BEND[0] + (END[0] - BEND[0]) * u, BEND[1] + (END[1] - BEND[1]) * u, { rz: PI / 2, n: 6, colour: '#b9bdbf' }); return q.group().children[0]; })();
  const rope = (() => { const q = new Kit(); for (const s of [-1, 1]) q.cyl(M.galv, 0.0016, 0.0016, 1, s * (W / 2 + T.x - 0.020), 0.5, zs + 0.045, { n: 5, open: true }); return q.group().children[0]; })();
  const twin = (m) => { const c = new THREE.Mesh(m.geometry, m.material); c.castShadow = c.receiveShadow = true; return c; };
  for (const n in doors) { const d = doors[n], b = bodies[n], cx = d.D.position.x, t = twin(trolley), a = twin(arm), w = twin(rope), v = V(0, 0, 0), a0 = Math.atan2(END[1], END[0]); G.add(t, a, w); w.position.x = cx;
    d.after = (open, shake) => { const m = d.secs[3]; m.updateMatrix(); v.set(0, PIN[0], PIN[1]).applyMatrix4(m.matrix); let z = v.z - 0.4; for (let i = 0; i < 6; i++) z = v.z - Math.sqrt(Math.max(1e-4, ARM ** 2 - (b.yr(z) - 0.012 - v.y) ** 2)); const y = b.yr(z) - 0.012; t.position.set(b.x, y + 0.012, z); a.position.set(cx + 0.012, v.y, v.z); a.rotation.x = Math.atan2(z - v.z, y - v.y) - a0;
      const y0 = d.secs[0].position.y + FOOT; w.position.y = y0; w.scale.y = Math.max(0.01, ys + 0.10 - y0); }; }
  G.add(k.group(), wood.group(), plastic.group(), lens.group()); for (const n in doors) place(doors[n], 0, 0);
  return { group: G, door, lamps };
}
