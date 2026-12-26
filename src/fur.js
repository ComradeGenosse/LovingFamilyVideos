// The living surface: skin that deforms, and hair that grows on it. The heavy lifting is in native/fur.c
// (compiled to WebAssembly); this file prepares its data and hands the results to three.js.
import * as THREE from 'three';
import WASM from './furwasm.js';
import { weights } from './coat.js';
import { lidAngle, jawWeight, toEU, hp, EU, EYE, EYE_AXES, TMJ } from './head.js';
import { bodySdf } from './body.js';
import { FUR } from './config.js';
import { shadeGround } from './ambient.js';
const LONG = 33, LONGWIDE = FUR.long || 0.00024; // numbers per point with long hair (LN in dress.js), half width of a long strand (m)

// one engine and one memory for every dog in the picture, whichever copy of this file made her (scripts/dogs.mjs)
const SHARED = (globalThis.furShared ??= { E: { ...new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(WASM), (c) => c.charCodeAt(0))), {}).exports }, pool: { n: 0, nv: 0, deep: [], floors: [], floor: 0, curves: 0 } }), E = SHARED.E; if (typeof window !== 'undefined') { window.furE = E; window.furWrap = (w) => { for (const k of ['curves', 'deep_body', 'deep_more', 'deep_hair', 'floor_light', 'light_skin', 'draw', 'clear', 'finish', 'deform']) E[k] = w(k); }; } // furWrap: for timing
const f32 = (p, n) => new Float32Array(E.memory.buffer, p, n), i32 = (p, n) => new Int32Array(E.memory.buffer, p, n), u32 = (p, n) => new Uint32Array(E.memory.buffer, p, n), u8 = (p, n) => new Uint8Array(E.memory.buffer, p, n);
const put = (a) => { const p = E.alloc(a.byteLength); if (!p) throw new Error('out of memory for fur'); new Uint8Array(E.memory.buffer, p, a.byteLength).set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); return p; };

/* One pool of points holds everything that bends with her face and body: skin, lids, lips, gums, teeth, nose.
   Every piece says how it follows the skeleton; the facial controls are added as offsets (see face.js). */
export class Surface {
  constructor(NAMES) { this.names = NAMES; this.pieces = []; this.nv = this.nt = 0; }
  // skin parts from the sculpt, with what grows on them (dress.js)
  addSkin(parts) {
    const cat = (T, k, off) => { const o = new T(parts.reduce((s, p) => s + p[k].length, 0)); let n = 0, v = 0; for (const p of parts) { if (off) for (let i = 0; i < p[k].length; i++) o[n + i] = p[k][i] + v; else o.set(p[k], n); n += p[k].length; v += p.position.length / 3; } return o; };
    this.trunk = parts[0].index.length / 3; this.coatF = cat(Float32Array, 'F'); this.own = cat(Uint8Array, 'own'); this.wetV = cat(Float32Array, 'wet'); this.thinV = cat(Float32Array, 'thin'); const col = cat(Float32Array, 'color'); this.albedo = col;
    if (parts.some((p) => p.gi)) { let v = 0, n = 0; const L = parts.reduce((s, p) => s + (p.gi ? p.gi.length : 0), 0), id = new Uint32Array(L), d = new Float32Array(L * LONG); for (const p of parts) { if (p.gi) { for (let i = 0; i < p.gi.length; i++) id[n + i] = p.gi[i] + v; d.set(p.G, n * LONG); n += p.gi.length; } v += p.position.length / 3; } this.longV = { id, d }; } // where long hair grows (Nara)
    return this.add({ name: 'skin', position: cat(Float32Array, 'position'), normal: cat(Float32Array, 'normal'), index: cat(Uint32Array, 'index', true), color: col.slice(), extra: { aAlb: [col, 3] }, si: cat(Uint8Array, 'si'), sw: cat(Float32Array, 'sw'), jaws: cat(Float32Array, 'jaw'), lids: cat(Float32Array, 'lid') });
  }
  // any other piece; bone: follows that bone only, jaw / lid: constant or function of the point (defaults follow the skin)
  add(o) { o.first = this.nv; o.tfirst = this.nt; o.n = o.position.length / 3; o.tn = o.index.length / 3; this.nv += o.n; this.nt += o.tn; this.pieces.push(o); return o; }
  build(controls) {
    const nv = this.nv, nt = this.nt, P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), I = new Uint32Array(nt * 3), si = new Uint8Array(nv * 4), sw = new Float32Array(nv * 4), jaw = new Float32Array(nv), lid = new Float32Array(nv);
    for (const g of this.pieces) {
      P.set(g.position, g.first * 3); N.set(g.normal, g.first * 3); for (let k = 0; k < g.index.length; k++) I[g.tfirst * 3 + k] = g.index[k] + g.first;
      if (g.si) { si.set(g.si, g.first * 4); sw.set(g.sw, g.first * 4); jaw.set(g.jaws, g.first); lid.set(g.lids, g.first); continue; }
      for (let i = 0; i < g.n; i++) {
        const k = g.first + i, p = [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]], h = toEU(...p), ax = Math.abs(h[0]);
        if (g.bone) { si[k * 4] = this.names.indexOf(g.bone); sw[k * 4] = 1; } else weights(...p, this.names).forEach(([b, w], e) => { si[k * 4 + e] = b; sw[k * 4 + e] = w; });
        jaw[k] = g.jaw === undefined ? jawWeight(ax, h[1], h[2]) : typeof g.jaw === 'function' ? g.jaw(ax, h[1], h[2], i) : g.jaw; lid[k] = g.lid === undefined ? lidAngle(ax, h[1], h[2]) : typeof g.lid === 'function' ? g.lid(ax, h[1], h[2], i) : g.lid;
      }
    }
    this.rest = P; const M = new Float32Array(nv * 3), a = E.mark(), pp = put(P), pn = E.alloc(nv * 12), pt = put(I); E.mesh_normals(pp, pn, nv, pt, nt); M.set(f32(pn, nv * 3)); E.release(a);
    const fix = new Float32Array(nv * 3); for (let i = 0; i < nv * 3; i += 3) { const d = [N[i] - M[i], N[i + 1] - M[i + 1], N[i + 2] - M[i + 2]], l = Math.hypot(...d), k = l > 0.9 ? 0 : 1; for (let c = 0; c < 3; c++) fix[i + c] = d[c] * k; }
    const w = (this.p = { rest: put(P), fix: put(fix), work: E.alloc(nv * 12), si: put(si), sw: put(sw), jaw: put(jaw), lid: put(lid), pos: E.alloc(nv * 12), nor: E.alloc(nv * 12), tri: put(I), bones: E.alloc(this.names.length * 48), par: E.alloc(64), nrest: put(N) });
    this.head = E.alloc(E.skin_size()); i32(this.head, 14).set([nv, nt, w.rest, w.fix, w.work, w.si, w.sw, w.jaw, w.lid, w.pos, w.nor, w.tri, w.bones, w.par]);
    this.jaw = jaw; this.lid = lid; this.gl = { n: this.thinV.length, alb: put(this.albedo), thin: put(this.thinV), out: E.alloc(this.thinV.length * 12) };
    // facial controls: only the points they move are stored
    this.controls = {}; for (const [name, fn] of Object.entries(controls || {})) { const id = [], d = []; for (const g of this.pieces) if (!g.stiff || fn.hard) for (let i = 0; i < g.n; i++) { const k = g.first + i, h = toEU(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]), q = fn(h[0], h[1], h[2], jaw[k], g.name); if (q && Math.abs(q[0]) + Math.abs(q[1]) + Math.abs(q[2]) > 2e-5) { id.push(k); d.push(q[0] * EU, q[1] * EU, q[2] * EU); } } this.controls[name] = { n: id.length, id: put(Uint32Array.from(id)), d: put(Float32Array.from(d)) }; }
    this.meshes = this.pieces.map((g) => { const b = new THREE.BufferGeometry(), at = (n, a, k) => b.setAttribute(n, new THREE.BufferAttribute(a, k)); at('position', g.position.slice(), 3); at('normal', g.normal.slice(), 3); if (g.color) at('color', g.color, 3); for (const k in g.extra || {}) at(k, g.extra[k][0], g.extra[k][1]); at('rest', g.position, 3); b.setIndex(new THREE.BufferAttribute(Uint32Array.from(g.index), 1)); b.attributes.position.setUsage(THREE.DynamicDrawUsage); b.attributes.normal.setUsage(THREE.DynamicDrawUsage); const m = new THREE.Mesh(b, g.material); m.name = g.name; m.frustumCulled = false; m.matrixWorldAutoUpdate = false; m.matrixAutoUpdate = false; m.castShadow = !!g.cast; m.receiveShadow = g.receive !== false; if (g.order) m.renderOrder = g.order; g.mesh = m; return m; }); // already in world space
  }
  splitWet(g, m) { // lips and the lining of the mouth get a moist material of their own
    const b = g.mesh.geometry, I = b.index.array, w = this.wetV, dry = [], wet = []; for (let t = 0; t < I.length; t += 3) (w[I[t]] + w[I[t + 1]] + w[I[t + 2]] > 1.4 ? wet : dry).push(I[t], I[t + 1], I[t + 2]);
    { const A = b.attributes.aAlb.array; for (let t = 0; t < wet.length; t += 3) { const v = [wet[t], wet[t + 1], wet[t + 2]], on = v.filter((i) => w[i] > 0.5); for (const i of v) if (w[i] <= 0.5) for (let k = 0; k < 3; k++) A[i * 3 + k] = on.reduce((s, j) => s + A[j * 3 + k], 0) / on.length; } } // no pale slivers along the edge of the lips
    b.setIndex(new THREE.BufferAttribute(Uint32Array.from([...[dry, wet].flatMap((x) => [x])].reduce((a, x) => { for (const i of x) a.push(i); return a; }, [])), 1)); b.addGroup(0, dry.length, 0); b.addGroup(dry.length, wet.length, 1); g.mesh.material = [m.dry, m.moist];
  }
  growHair(density, extra) { // extra: hand-placed long hairs (whiskers, lashes)
    const g = this.pieces[0], a = E.mark(), F = put(this.coatF), own = put(this.own), cdf = E.alloc(g.tn * 4), tri = this.p.tri, tot = E.grow_area(this.p.rest, tri, g.tn, own, F, cdf), K = Math.round(tot * density), S = E.strand_size(), tmp = E.alloc(K * S), n = E.grow(this.p.rest, this.p.nrest, tri, g.tn, F, cdf, tot, K, 11, FUR.width, tmp), sorted = E.alloc(n * 4); E.arrange(tmp, n, this.p.rest, this.p.nrest, E.alloc(n * 4), sorted, E.alloc(n * 4)); const from = new Uint32Array(E.memory.buffer, tmp, n * S / 4).slice(), at = u32(sorted, n).slice(), w = S / 4; E.release(a);
    const y = this.longV ? this.growLong(density) : new Uint32Array(0), n2 = y.length / w;
    const x = extra ? extra(this) : new Uint8Array(0); this.K = n + n2 + x.length / S; this.S = E.alloc(this.K * S); { const to = u32(this.S, n * w); for (let i = 0, o = 0; i < n; i++) for (let k = at[i] * w, e = k + w; k < e;) to[o++] = from[k++]; } if (n2) u32(this.S + n * S, y.length).set(y); if (x.length) u8(this.S + (n + n2) * S, x.length).set(x); this.n1 = x.length / S; { const M = this.K + n2 * (E.long_parts() - 1); this.key = E.alloc(M * 4); this.softAt = E.alloc(this.K * (n2 ? E.glow_size() : E.soft_size())); this.order = E.alloc(M * 4); this.gid = E.alloc(this.K * 4); this.item = n2 ? E.alloc(M * 4) : 0; } this.coatF = null; return n;
  }
  /* long, hanging hair (native/long.c): the guides, the points of the body it may not pass through, and the strands */
  growLong(density) {
    const g = this.pieces[0], { id, d } = this.longV, n = id.length, S = E.strand_size(), at = new Int32Array(this.nv).fill(-1), P = this.rest, N = f32(this.p.nrest, this.nv * 3).slice(), I = u32(this.p.tri, g.tn * 3).slice(); id.forEach((v, i) => { at[v] = i; });
    const cid = [], cell = new Set(); for (let i = 0; i < g.n; i++) { if (this.thinV[i] > 0.05 || this.wetV[i] > 0.05) continue; const q = `${Math.floor(P[i * 3] / 0.010)},${Math.floor(P[i * 3 + 1] / 0.010)},${Math.floor(P[i * 3 + 2] / 0.010)}`; if (!cell.has(q)) { cell.add(q); cid.push(i); } }
    // one guide serves the places within a few millimetres of it that face the same way
    const near = 0.0085, rep = [], gu = new Int32Array(n), box = new Map(), key = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512; for (let i = 0; i < n; i++) { const v = id[i] * 3, x = P[v], y = P[v + 1], z = P[v + 2], a = Math.floor(x / near), b = Math.floor(y / near), c = Math.floor(z / near); let best = near * near, k = -1; for (let e = -1; e < 2; e++) for (let f = -1; f < 2; f++) for (let h = -1; h < 2; h++) for (const r of box.get(key(a + e, b + f, c + h)) || []) { const w = id[rep[r]] * 3, q = (P[w] - x) ** 2 + (P[w + 1] - y) ** 2 + (P[w + 2] - z) ** 2; if (q < best && N[w] * N[v] + N[w + 1] * N[v + 1] + N[w + 2] * N[v + 2] > 0.5) { best = q; k = r; } } if (k < 0) { k = rep.push(i) - 1; const m = key(a, b, c); box.has(m) ? box.get(m).push(k) : box.set(m, [k]); } gu[i] = k; }
    const m = rep.length, pair = new Set(); for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = at[I[t + k]], b = at[I[t + ((k + 1) % 3)]]; if (a >= 0 && b >= 0 && gu[a] !== gu[b]) pair.add(Math.min(gu[a], gu[b]) * m + Math.max(gu[a], gu[b])); } const link = new Uint32Array(pair.size * 2); { let o = 0; for (const q of pair) { link[o++] = Math.floor(q / m); link[o++] = q % m; } }
    const cells = 260000, W = E.long_joints() * 4, L = [n, put(id), put(d), put(at), m, put(Uint32Array.from(rep)), put(gu), E.alloc(m * W), cid.length, put(Uint32Array.from(cid)), E.alloc(cid.length * 24), E.alloc((cells + 2) * 4), E.alloc(cid.length * 4), cells, pair.size, put(link), E.alloc(m * W), E.alloc(m * 4)];
    this.long = E.alloc(E.long_size()); u32(this.long, E.long_size() >> 2).fill(0); i32(this.long, L.length).set(L); this.longAt = L.length; this.gust = [0, 0, 0];
    const a = E.mark(), own = put(this.own), cdf = E.alloc(g.tn * 4), tot = E.grow_long_area(this.p.rest, this.p.tri, g.tn, own, L[3], L[2], cdf), K = Math.round(tot * density), tmp = E.alloc(K * S), k = E.grow_long(this.p.rest, this.p.nrest, this.p.tri, g.tn, L[3], L[2], cdf, tot, K, 12, LONGWIDE, tmp), sorted = E.alloc(k * 4); E.arrange(tmp, k, this.p.rest, this.p.nrest, E.alloc(k * 4), sorted, E.alloc(k * 4));
    const w = S / 4, from = u32(tmp, k * w), order = u32(sorted, k), out = new Uint32Array(k * w); for (let i = 0; i < k; i++) out.set(from.subarray(order[i] * w, order[i] * w + w), i * w); E.release(a); this.longInfo = { places: n, guides: m, body: cid.length, links: pair.size, strands: k }; return out;
  }
  fall(gust, floor) { f32(this.long, this.longAt + 4).set([...(gust || this.gust), floor], this.longAt); E.drape(this.head, this.long); } // lays the long hair over the body as it stands now; the frame (scale, wind, swing) has to be set before
  point(i) { return f32(this.p.pos + i * 12, 3); } // where a point of skin is now
  // bones: three.js skeleton; face: {control: weight}; jaw: radians the lower jaw turns down from where it was sculpted; lids: 0 open … 1 shut
  pose(skeleton, face, jaw, lids, scale) {
    const nb = skeleton.bones.length, B = f32(this.p.bones, nb * 12), m = new THREE.Matrix4(); for (let b = 0; b < nb; b++) { m.multiplyMatrices(skeleton.bones[b].matrixWorld, skeleton.boneInverses[b]); const e = m.elements; B.set([e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]], b * 12); }
    const w = f32(this.p.work, this.nv * 3); w.set(this.rest); for (const k in face) { const c = this.controls[k]; if (c && c.n && Math.abs(face[k]) > 1e-4) E.morph(this.p.work, c.n, c.id, c.d, face[k]); }
    const ec = hp(EYE.c), hinge = hp(TMJ); f32(this.p.par, 14).set([jaw, hinge[1], hinge[2], ...ec, ...EYE_AXES[0], ...lids, scale]); E.deform(this.head);
    const P = f32(this.p.pos, this.nv * 3), N = f32(this.p.nor, this.nv * 3); for (const g of this.pieces) { const a = g.mesh.geometry.attributes; a.position.array.set(P.subarray(g.first * 3, (g.first + g.n) * 3)); a.normal.array.set(N.subarray(g.first * 3, (g.first + g.n) * 3)); a.position.needsUpdate = a.normal.needsUpdate = true; }
  }
}
// hand-placed long hairs: whiskers, lashes, the few long hairs over the eyes
export function longHairs(sf, L) {
  const P = sf.rest, I = u32(sf.p.tri, sf.pieces[0].tn * 3), S = E.strand_size(), out = new Uint8Array(L.length * S), d = new DataView(out.buffer), v = (i) => new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), N = f32(sf.p.nrest, sf.nv * 3);
  L.forEach((h, k) => {
    let best = 9, t = 0; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, e = (P[a] + P[b] + P[c]) / 3 - h.p[0]; if (e > 0.004 || e < -0.004) continue; const f = (P[a + 1] + P[b + 1] + P[c + 1]) / 3 - h.p[1], g = (P[a + 2] + P[b + 2] + P[c + 2]) / 3 - h.p[2], q = e * e + f * f + g * g; if (q < best) { best = q; t = i; } }
    const A = v(I[t]), e1 = v(I[t + 1]).sub(A), e2 = v(I[t + 2]).sub(A), n = new THREE.Vector3(N[I[t] * 3], N[I[t] * 3 + 1], N[I[t] * 3 + 2]).normalize(), w = new THREE.Vector3(...h.dir).normalize(), up = Math.max(0.05, w.dot(n)), T = w.clone().addScaledVector(n, -w.dot(n)), run = Math.max(0.12, T.length()); T.normalize();
    const g11 = e1.dot(e1), g12 = e1.dot(e2), g22 = e2.dot(e2), h1 = T.dot(e1), h2 = T.dot(e2), D = g11 * g22 - g12 * g12, lift = Math.min(4, (up / run) * 0.72), len = h.len / Math.hypot(0.92, 0.54 * lift), o = k * S, f = (a, x) => d.setFloat32(o + a, x, true);
    [0, 1, 2].forEach((i) => d.setUint32(o + i * 4, I[t + i], true)); f(12, 0.33); f(16, 0.33); f(20, (h1 * g22 - h2 * g12) / D); f(24, (h2 * g11 - h1 * g12) / D); f(28, len); f(32, h.wid); f(36, lift); f(56, h.len * 0.02); f(60, k * 1.7); f(76, h.len * (h.droop || 0) * 0.5); f(80, h.near ? 0.02 : 0.10);
    for (let c = 0; c < 3; c++) { d.setUint8(o + 64 + c, Math.sqrt(h.col[c]) * 255); d.setUint8(o + 68 + c, Math.sqrt(h.col[c]) * 255); } d.setUint8(o + 67, 235 * (h.a || 1)); d.setUint8(o + 71, h.gl ?? 150); d.setUint8(o + 72, h.near ? 4 : 7); d.setUint8(o + 73, 20); d.setUint8(o + 74, 0); d.setUint8(o + 75, k % 16);
  });
  return out;
}

/* ------------------------------------------------------ skin materials -- */
export const skinLook = { uRim: { value: 0.0 }, uRimColor: { value: new THREE.Color(1.0, 0.72, 0.42) } };
// inside the mouth only lights that can be blocked by the lips count fully; the small lamps cast no shadows and would shine through the cheeks
export const sheltered = (m, k = 0.10) => { const f = m.onBeforeCompile, id = `sheltered ${k} ${f || ''}`, at = 'getPointLightInfo( pointLight, geometryPosition, directLight );'; m.onBeforeCompile = (s, r) => { if (f) f.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(at, `${at} directLight.color *= ${k.toFixed(3)};`)); }; m.customProgramCacheKey = () => id; return m; };
export function skinMaterials() {
  const dry = new THREE.MeshBasicMaterial({ vertexColors: true, shadowSide: THREE.FrontSide }); dry.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = clamp(diffuseColor.rgb, 0.0, 2.0);'); }; const  moist = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.60, specularIntensity: 0.45, clearcoat: 0.16, clearcoatRoughness: 0.34, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }); // dry skin arrives already lit (light_skin in fur.c)
  moist.onBeforeCompile = (s) => { s.vertexShader = 'attribute vec3 aAlb;\n' + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor = vec4(aAlb, 1.0);'); };
  return { dry, moist: sheltered(moist) };
}

/* -------------------------------------------------- drawing the strands -- */
const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
export const furLook = { rim: 0, gloss: 1, through: 0.55, wind: [1, 0.5, 1], pass: [1.03, 0.70, 0.36, 0.20, 0.85] }; // pass: how much light hair hands on to its neighbours, in soft and in direct light; how dark the roots stay in soft light; from which brightness on a lamp is sampled more finely, and how much single hairs then share the light of the coat
const pool = SHARED.pool, FLOOR = 160, MAPS = 48; // working memory, shared by every picture size and every dog
// the shaded squares of floor under several dogs, laid into one: where they overlap, the darker one counts, because each already knows about the other dog
function joinGround(L) {
  const x0 = Math.min(...L.map((g) => g.x)), z0 = Math.min(...L.map((g) => g.z)), wide = Math.max(Math.max(...L.map((g) => g.x + g.size)) - x0, Math.max(...L.map((g) => g.z + g.size)) - z0), pad = 0.08 * wide, size = wide + 2 * pad, n = Math.min(640, Math.ceil((size / L[0].size) * FLOOR)), out = new Float32Array(n * n * 2).fill(1), step = size / n;
  for (const g of L) { const k = FLOOR / g.size, a = (v, o) => Math.max(0, Math.floor((v - o) / step)), i0 = a(g.x, x0 - pad), i1 = Math.min(n - 1, a(g.x + g.size, x0 - pad)), j0 = a(g.z, z0 - pad), j1 = Math.min(n - 1, a(g.z + g.size, z0 - pad));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const u = (x0 - pad + (i + 0.5) * step - g.x) * k - 0.5, v = (z0 - pad + (j + 0.5) * step - g.z) * k - 0.5; if (u < 0 || v < 0 || u > FLOOR - 1.001 || v > FLOOR - 1.001) continue; const p = u | 0, q = v | 0, fu = u - p, fv = v - q, o = (q * FLOOR + p) * 2, e = Math.min(1, Math.min(u, v, FLOOR - 1 - u, FLOOR - 1 - v) / (0.06 * FLOOR)), w = e * e * (3 - 2 * e);
      for (let c = 0; c < 2; c++) { const s = (g.data[o + c] * (1 - fu) + g.data[o + 2 + c] * fu) * (1 - fv) + (g.data[o + FLOOR * 2 + c] * (1 - fu) + g.data[o + FLOOR * 2 + 2 + c] * fu) * fv, t = (j * n + i) * 2 + c, d = 1 + (s - 1) * w; if (d < out[t]) out[t] = d; } } }
  shadeGround(out, n, x0 - pad, z0 - pad, size);
}
export class FurPass { // lays the drawn hair over what three.js rendered: rgb = light, a = distance from the camera (used for focus)
  constructor(renderer, W, H, target) {
    Object.assign(this, { r: renderer, W, H, target }); const hf = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.zt = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }); this.out = new THREE.WebGLRenderTarget(W, H, hf); this.zb = new Float32Array(W * H * 4);
    this.et = new THREE.WebGLRenderTarget(W, H, { samples: 4 }); this.em = [new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })];
    this.sc = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc.add(this.quad);
    const mat = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + fs, uniforms: Object.fromEntries(Object.entries(u).map(([k, x]) => [k, { value: x }])), depthTest: false, depthWrite: false });
    const LIN = 'uniform float near,far; float lin(float d){ return near*far/(far-d*(far-near)); }\n';
    this.mz = mat(LIN + 'uniform highp sampler2D tD; void main(){ gl_FragColor=vec4(lin(texture2D(tD,v).x),0.,0.,1.); }', { tD: target.depthTexture, near: 0.1, far: 100 });
    const T = (f) => { const t = new THREE.DataTexture(new Float32Array(4), 1, 1, f, THREE.FloatType); t.needsUpdate = true; return t; }; this.tH = T(THREE.RGBAFormat); this.tZ = T(THREE.RedFormat);
    this.mc = mat('uniform highp sampler2D tC,tZ,tH,tHZ; uniform float on; void main(){ vec4 c=texture2D(tC,v); c.rgb=c.r+c.g+c.b<1e5? max(c.rgb,0.) : vec3(0.); float z=texture2D(tZ,v).x; if(on>.5){ vec4 h=texture2D(tH,v); float hz=texture2D(tHZ,v).x; c.rgb=c.rgb*(1.-h.a)+h.rgb; if(h.a>.3) z=min(z,hz); } gl_FragColor=vec4(c.rgb,z); }', { tC: target.texture, tZ: this.zt.texture, tH: this.tH, tHZ: this.tZ, on: 1 });
  }
  dispose() { for (const t of [this.zt, this.out, this.et, this.tH, this.tZ]) t.dispose(); }
  pass(m, rt) { this.quad.material = m; this.r.setRenderTarget(rt); this.r.render(this.sc, this.cam); }
  // before three.js renders: work out how light reaches the coat and shines through the ears.
  // dome: soft light from all round, [{ d: direction it comes from, c: colour x solid angle }] (ambient.js); every direction casts its own shadows.
  // A lamp with userData.soft = radius in metres is treated as a glowing disc of that size.
  // dogs: one dog, or a list of them. With several, options.each[i] holds what differs from dog to dog (stride, lag, focusAt, focusR, dome).
  // Every dog has light maps of its own, as fine as if it were alone; the bodies of the others are drawn into them too, so dogs shade each other.
  prepare(scene, cam, dogs, options = {}) {
    const { W, H } = this, list = [].concat(dogs).map((dog, i) => ({ dog, o: { ...options, ...(options.each || [])[i] } })).filter(({ dog }) => dog && dog.root.visible && dog.surface.K); this.sets = []; this.on = list.length > 0; if (!this.on) return; scene.updateMatrixWorld(); cam.updateMatrixWorld();
    if (W * H > pool.n) Object.assign(pool, { n: W * H, fb: E.alloc(W * H * 16), fz: E.alloc(W * H * 4), f0: E.alloc(W * H * 4), sz: E.alloc(W * H * 4) }); const most = Math.max(...list.map(({ dog }) => dog.surface.nv)); if (most > pool.nv) Object.assign(pool, { nv: most, tmp: E.alloc(most * 12) });
    const ground = list.map(({ dog, o }, i) => this.lightDog(scene, cam, dog, o, i, list.filter((q) => q.dog !== dog && q.dog.root.position.distanceTo(dog.root.position) < 2.5).map((q) => q.dog.surface), list.length > 1)).filter(Boolean);
    if (ground.length === 1) shadeGround(ground[0].data, FLOOR, ground[0].x, ground[0].z, ground[0].size); else if (ground.length) joinGround(ground);
  }
  lightDog(scene, cam, dog, { stride = 1, time = 0, lag = null, deepRes = 1536, softRes = 560, focusAt = null, focusR = 0.62, dome = null, gust = null }, who, others, many) {
    const { W, H } = this, S = dog.surface;
    const sc = dog.root.scale.x, c = focusAt || new THREE.Vector3(0, 0.36, dog.middle || 0).applyMatrix4(dog.root.matrixWorld), R = (dog.reach || focusR) * sc, sky = new THREE.Color(0, 0, 0), gnd = new THREE.Color(0, 0, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), lights = [], maps = [], soft = (d, r) => maps.push({ d, soft: r }) - 1;
    scene.traverseVisible((l) => {
      if (!l.isLight || l.intensity <= 0) return; const q = l.color.clone().multiplyScalar(l.intensity);
      if (l.isHemisphereLight) { if (!dome) { sky.add(q); gnd.add(l.groundColor.clone().multiplyScalar(l.intensity)); } return; } if (l.isAmbientLight) { if (!dome) { sky.add(q); gnd.add(q); } return; }
      a.setFromMatrixPosition(l.matrixWorld); if (l.target) b.setFromMatrixPosition(l.target.matrixWorld); const d = a.clone().sub(b).normalize(), at = (p, k, deep) => lights.push(l.isDirectionalLight ? [0, 0, 0, 0, p.x, p.y, p.z, q.r * k, q.g * k, q.b * k, 0, 0, 0, 0, deep, 0.30] : [l.isSpotLight ? 2 : 1, p.x, p.y, p.z, -d.x, -d.y, -d.z, q.r * k, q.g * k, q.b * k, l.distance, l.decay, l.isSpotLight ? Math.cos(l.angle) : 0, l.isSpotLight ? Math.cos(l.angle * (1 - l.penumbra)) : 0, deep, 0.30]);
      if (l.userData.soft) { // several points spread over a disc
        const from = l.isDirectionalLight ? d : a.clone().sub(c).normalize(), far = l.isDirectionalLight ? 3 : a.distanceTo(c), n = l.userData.n || 5, u = new THREE.Vector3(0, 1, 0).cross(from).normalize(), v = from.clone().cross(u); for (let i = 0; i < n; i++) { const r = l.userData.soft * Math.sqrt((i + 0.5) / n), t = i * 2.39996 + 0.5, p = c.clone().addScaledVector(from, far).addScaledVector(u, r * Math.cos(t)).addScaledVector(v, r * Math.sin(t)), e = p.clone().sub(c).normalize(); at(l.isDirectionalLight ? e : p, 1 / n, soft(e, 0.010 * sc)); } return; }
      let deep = -1; if ((l.isSpotLight || l.isDirectionalLight) && l.castShadow) deep = maps.push({ l, p: a.clone(), d }) - 1; at(l.isDirectionalLight ? d : a, 1, deep);
    });
    if (dome) for (const { d, c: q } of dome) { const e = new THREE.Vector3(...d); lights.push([0, 0, 0, 0, ...d, ...q, 0, 0, 0, 0, soft(e, 0.022 * sc), 0.30]); }
    // reserve first: growing the memory would detach every view of it
    maps.forEach((m, i) => { const res = m.soft ? softRes : deepRes, o = pool.deep[who * MAPS + i]; if (!o || o.res < res) pool.deep[who * MAPS + i] = { res, at: E.alloc(E.deep_bytes(res)) }; m.res = res; }); const every = stride * (S.K > 7e5 ? 3 : 1), need = Math.ceil(S.K / every) * (S.long ? 88 : 84) + S.n1 * 64; if (need > pool.curves) { pool.curves = need; pool.cv = E.alloc(need); } if (!pool.floors[who]) pool.floors[who] = E.alloc(FLOOR * FLOOR * 4); if (!pool.floorT) { pool.floorT = E.alloc(FLOOR * FLOOR * 8); pool.floor2 = E.alloc(FLOOR * FLOOR * 8); } const floor = pool.floors[who]; let ground = null;
    const f = f32(E.frame(), E.frame_size() >> 2), fi = i32(E.frame(), E.frame_size() >> 2), vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cp = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
    f.set(vp.elements, 0); f.set([cp.x, cp.y, cp.z, cam.projectionMatrix.elements[5] * H * 0.5], 16); fi[20] = W; fi[21] = H; f[22] = cam.near; f[23] = sc; f32(E.lights(), 48 * 16).set(lights.slice(0, 48).flat());
    f.set([sky.r, sky.g, sky.b, 0, gnd.r, gnd.g, gnd.b, 0, 0, 1, 0, 0, 0, 0, 0, 0], 24); fi[40] = Math.min(48, lights.length); fi[41] = stride; f[42] = Math.sqrt(stride); f[43] = time; f.fill(0, 44, 428); if (lag) f.set(lag, 44); f.set(furLook.wind, 428); f[431] = furLook.gloss; f[432] = furLook.through; f[433] = 17 / sc; f[434] = 0.0012 * sc; f[435] = 0.0009 * sc;
    const fs = 2.1 * sc, g0 = dog.root.position; fi[436] = 0; fi[437] = FLOOR; f.set([g0.x - fs / 2, g0.z - fs / 2 - 0.05 * sc, fs, g0.y], 438); f.set(furLook.pass, 442);
    if (S.long) S.fall(gust, g0.y); const nc = S.long ? E.curves_long(S.S, S.K, S.p.pos, S.p.nor, every, pool.cv, S.long) : E.curves(S.S, S.K, S.p.pos, S.p.nor, every, pool.cv); maps.forEach((m, i) => this.deep(i, m, c, R, S, nc, who, others)); if (dome) { E.floor_light(floor, pool.floor2, pool.floorT); fi[436] = floor; ground = { data: f32(pool.floor2, FLOOR * FLOOR * 2), x: f[438], z: f[439], size: fs }; if (many) ground.data = ground.data.slice(); }
    const g = S.gl, at = S.pieces[0].mesh.geometry.attributes.color; E.light_skin(g.n, g.alb, g.thin, S.p.pos, S.p.nor, g.out); at.array.set(f32(g.out, g.n * 3)); at.needsUpdate = true;
    this.sets.push({ dog, S, far: c.distanceTo(cp), state: many && [[E.frame(), E.frame_size() >> 2], [E.lights(), MAPS * 16], ...maps.map((_, i) => [E.deep(i), 24])].map(([p, n]) => [p, u32(p, n).slice()]) }); return ground;
  }
  // how much of every pixel the collar, tag, nose, claws and eyes fill; post.js uses it to draw their outlines smoothly against the coat
  outlines(cam, dog, first = true) {
    const r = this.r, skin = dog.surface.pieces[0].mesh, back = [], hide = [], old = r.getClearColor(new THREE.Color()), oa = r.getClearAlpha(); dog.root.traverse((o) => { if (!o.isMesh || !o.visible) return; if (o !== skin && [].concat(o.material)[0].transparent) { hide.push(o); o.visible = false; return; } back.push([o, o.material]); o.material = this.em[o === skin ? 0 : 1]; });
    r.setRenderTarget(this.et); r.setClearColor(0x000000, 1); if (first) r.clear(); r.render(dog.root, cam); r.setClearColor(old, oa); for (const [o, m] of back) o.material = m; for (const o of hide) o.visible = true;
  }
  render(cam) { // after three.js has rendered into the target
    const { W, H, r } = this; this.mz.uniforms.near.value = cam.near; this.mz.uniforms.far.value = cam.far; this.pass(this.mz, this.zt);
    if (this.on) {
      if (this.edges) this.sets.forEach(({ dog }, i) => this.outlines(cam, dog, !i)); const m = pool; r.readRenderTargetPixels(this.zt, 0, 0, W, H, this.zb); { const z = f32(m.sz, W * H), b = this.zb; for (let i = 0, j = 0; i < z.length; i++, j += 4) z[i] = b[j]; } E.clear(m.fb, W * H * 4); E.clear(m.fz, W * H);
      this.count = 0; for (const { S, state } of [...this.sets].sort((a, b) => a.far - b.far)) { if (state) for (const [p, d] of state) u32(p, d.length).set(d); this.count += S.long ? E.draw_long(S.S, S.K, S.p.pos, S.p.nor, S.key, S.order, S.item, m.fb, m.fz, m.f0, m.sz, S.softAt, S.gid, S.long) : E.draw(S.S, S.K, S.p.pos, S.p.nor, S.key, S.order, m.fb, m.fz, m.f0, m.sz, S.softAt, S.gid); } /* the nearest dog first */ E.finish(m.fb, m.fz, W * H);
      const up = (t, d, fm) => { if (t.image.width !== W || t.image.height !== H) { t.dispose(); t.image = { data: d, width: W, height: H }; } else t.image.data = d; t.format = fm; t.needsUpdate = true; }; up(this.tH, f32(m.fb, W * H * 4), THREE.RGBAFormat); up(this.tZ, f32(m.fz, W * H), THREE.RedFormat);
    }
    this.mc.uniforms.on.value = this.on ? 1 : 0; this.pass(this.mc, this.out); return this.out;
  }
  deep(i, { l, p, d, res, soft = 0 }, c, R, S, nc, who = 0, others = []) { // a depth map of body and coat as the light sees them
    const m = pool, t = Math.abs(d.y) > 0.95 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), D = E.deep(i), q = f32(D, 24), qi = i32(D, 24); let ax, mm, X, Y, Z, Wr;
    if (soft || l.isDirectionalLight) { ax = d.clone().negate(); const u = t.clone().cross(ax).normalize(), v = ax.clone().cross(u), k = res / (2 * R); X = [u.x * k, u.y * k, u.z * k, -u.dot(c) * k + res / 2]; Y = [v.x * k, v.y * k, v.z * k, -v.dot(c) * k + res / 2]; Wr = [0, 0, 0, 1]; Z = [ax.x, ax.y, ax.z, -ax.dot(c) + 4 * R]; mm = 1 / k; }
    else { ax = c.clone().sub(p); const dist = ax.length(); ax.normalize(); const u = t.clone().cross(ax).normalize(), v = ax.clone().cross(u), k = (res / 2) / Math.tan(Math.asin(Math.min(0.95, R / dist))), row = (e) => { const w = e.clone().multiplyScalar(k).addScaledVector(ax, res / 2); return [w.x, w.y, w.z, -w.dot(p)]; }; X = row(u); Y = row(v); Wr = Z = [ax.x, ax.y, ax.z, -ax.dot(p)]; mm = dist / k; }
    q.set([...X, ...Y, ...Wr, ...Z], 0); qi[16] = res; const n = res * res, b = m.deep[who * MAPS + i].at; qi[17] = b; qi[18] = b + n * 4; qi[19] = b + n * 8; q[20] = mm; q[21] = soft; E.deep_body(i, S.p.pos, soft ? S.pieces[0].n : S.nv, S.p.tri, soft ? S.trunk : S.pieces[0].tn, m.tmp); for (const o of others) E.deep_more(i, o.p.pos, soft ? o.pieces[0].n : o.nv, o.p.tri, soft ? o.trunk : o.pieces[0].tn, m.tmp); (S.long ? E.deep_hair_long : E.deep_hair)(i, m.cv, nc, soft ? 4 : 1);
  }
}
