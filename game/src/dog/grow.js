// Turns play/data/<dog>.bin into the arrays the graphics card works with. The hair is grown by the film's own engine
// (native/fur.c and native/long.c of the film project, compiled to data/fur.wasm), so every dog wears exactly her approved coat.
import { open, unzip } from './decode.js';

export const STRAND_WORDS = 12;                      // 32-bit words per strand on the graphics card, see hair.wgsl.js
export const GUIDE_JOINTS = 8;
const LONG_HALF_WIDTH = 0.00024;

const f16buf = new Float32Array(1), f16int = new Uint32Array(f16buf.buffer);
function half(v) {                                   // number -> 16-bit float
  f16buf[0] = v; const x = f16int[0], s = (x >>> 16) & 0x8000, e = ((x >>> 23) & 255) - 112, m = x & 0x7fffff;
  if (e <= 0) { if (e < -10) return s; const k = (m | 0x800000) >> (1 - e); return s | ((k + 0x1000) >> 13); }
  if (e >= 31) return s | 0x7bff; return (s | (e << 10) | (m >> 13)) + ((m >> 12) & 1);
}
const pair = (a, b) => (half(a) | (half(b) << 16)) >>> 0, snorm10 = (v) => Math.max(-511, Math.min(511, Math.round(v * 511))) & 1023, snorm16 = (v) => Math.max(-32767, Math.min(32767, Math.round(v * 32767))) & 65535;

/* share: how much of the film's full coat to grow, 0 … 1 */
export async function growDog(buffer, wasm, { share = 0.5 } = {}) {
  const { head, get } = open(await unzip(buffer)), nv = head.nv, nt = head.nt, skin = head.skin;
  const P = get('rest'), N = get('nrest'), I = get('tri'), F = get('coat'), own = get('own'), jaw = get('jaw'), lid = get('lid'), si = get('si'), sw = get('sw'), col = get('col'), aux = get('aux');
  const E = new WebAssembly.Instance(await WebAssembly.compile(wasm), {}).exports, mem = (T, p, n) => new T(E.memory.buffer, p, n);
  const put = (a) => { const p = E.alloc(a.byteLength); if (!p) throw new Error('out of memory'); mem(Uint8Array, p, a.byteLength).set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); return p; };

  /* ---- points: how each follows the skeleton, and the fine detail of the sculpt that the mesh alone is too coarse to hold */
  const pP = put(P), pN = put(N), pI = put(I), pM = E.alloc(nv * 12); E.mesh_normals(pP, pM, nv, pI, nt); const M = mem(Float32Array, pM, nv * 3).slice();
  const rest = new Float32Array(nv * 4), info = new Uint32Array(nv * 4), tint = new Uint32Array(nv * 2), piece = new Uint8Array(nv); head.pieces.forEach((g, k) => piece.fill(k, g.first, g.first + g.n));
  let lidMax = 0; for (let i = 0; i < nv; i++) lidMax = Math.max(lidMax, Math.abs(lid[i])); lidMax = Math.max(1e-6, lidMax);
  for (let i = 0; i < nv; i++) {
    rest[i * 4] = P[i * 3]; rest[i * 4 + 1] = P[i * 3 + 1]; rest[i * 4 + 2] = P[i * 3 + 2]; rest[i * 4 + 3] = jaw[i];
    const dx = N[i * 3] - M[i * 3], dy = N[i * 3 + 1] - M[i * 3 + 1], dz = N[i * 3 + 2] - M[i * 3 + 2], k = Math.hypot(dx, dy, dz) > 0.9 ? 0 : 1;
    info[i * 4] = (snorm10(dx * k) | (snorm10(dy * k) << 10) | (snorm10(dz * k) << 20)) >>> 0;
    info[i * 4 + 1] = (si[i * 4] | (si[i * 4 + 1] << 8) | (si[i * 4 + 2] << 16) | (si[i * 4 + 3] << 24)) >>> 0; info[i * 4 + 2] = (sw[i * 4] | (sw[i * 4 + 1] << 8) | (sw[i * 4 + 2] << 16) | (sw[i * 4 + 3] << 24)) >>> 0;
    info[i * 4 + 3] = (snorm16(lid[i] / lidMax) | (piece[i] << 16)) >>> 0;               // bits 24, 25: which dog (added when the dogs are put together)
    const c = (v) => Math.max(0, Math.min(255, Math.round(v * 255))); tint[i * 2] = (c(col[i * 3]) | (c(col[i * 3 + 1]) << 8) | (c(col[i * 3 + 2]) << 16)) >>> 0; tint[i * 2 + 1] = (c(aux[i * 2]) | (c(aux[i * 2 + 1] * 0.5 + 0.5) << 8) | ((i < skin.n ? Math.min(7, Math.round(F[i * 25 + 20])) : 0) << 16) | ((i < skin.n ? Math.min(255, Math.round(F[i * 25 + 7] * 2550)) : 0) << 19)) >>> 0;   // thinness, moisture, part of the body, length of the coat
  }
  /* which triangles meet at a point */
  const triAt = new Uint32Array(nv + 1), triOf = new Uint32Array(nt * 3); for (let i = 0; i < nt * 3; i++) triAt[I[i] + 1]++; for (let i = 0; i < nv; i++) triAt[i + 1] += triAt[i];
  { const at = triAt.slice(); for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) triOf[at[I[t * 3 + k]]++] = t; }
  /* facial muscles, sorted by the point they move */
  const id = get('ctlId'), d = get('ctlD'), muscleAt = new Uint32Array(nv + 1); let reach = 0; for (let i = 0; i < d.length; i++) reach = Math.max(reach, Math.abs(d[i])); for (let i = 0; i < id.length; i++) muscleAt[id[i] + 1]++; for (let i = 0; i < nv; i++) muscleAt[i + 1] += muscleAt[i];
  const muscle = new Uint32Array(id.length * 2); { const at = muscleAt.slice(); head.controls.forEach(([, first, n], c) => { for (let i = first; i < first + n; i++) { const o = at[id[i]]++ * 2; muscle[o] = (c | (snorm16(d[i * 3] / reach) << 16)) >>> 0; muscle[o + 1] = (snorm16(d[i * 3 + 1] / reach) | (snorm16(d[i * 3 + 2] / reach) << 16)) >>> 0; } }); }

  /* a lighter skin for shadows and for a dog far away: the points of every 7 mm cube become one */
  const cell = 0.0105, seen = new Map(), rep = new Uint32Array(skin.n); for (let i = 0; i < skin.n; i++) { const k = `${Math.floor(P[i * 3] / cell)},${Math.floor(P[i * 3 + 1] / cell)},${Math.floor(P[i * 3 + 2] / cell)},${(N[i * 3] > 0) * 4 + (N[i * 3 + 1] > 0) * 2 + (N[i * 3 + 2] > 0)}`; let r = seen.get(k); if (r === undefined) seen.set(k, (r = i)); rep[i] = r; }
  const light = []; for (let t = 0; t < skin.tn; t++) { const a = rep[I[t * 3]], b = rep[I[t * 3 + 1]], c = rep[I[t * 3 + 2]]; if (a !== b && b !== c && a !== c) light.push(a, b, c); } const proxy = Uint32Array.from(light);

  /* ---- the coat */
  const Z = E.strand_size(), W = Z / 4, K0 = head.strandSize; if (Z !== K0) throw new Error('the engine and the data do not match');
  const pF = put(F), pO = put(own), cdf = E.alloc(skin.tn * 4), area = E.grow_area(pP, pI, skin.tn, pO, pF, cdf), want = Math.max(1000, Math.round(area * head.fur.density * share)), pS = E.alloc(want * Z);
  // the same drawing of lots as in the film, thinned: every strand keeps its place, colour and shape
  const n1 = E.grow(pP, pN, pI, skin.tn, pF, cdf, area, want, 11, head.fur.width, pS), order = (n, at) => { const o = E.alloc(n * 4); E.arrange(at, n, pP, pN, E.alloc(n * 4), o, E.alloc(n * 4)); return mem(Uint32Array, o, n).slice(); };
  // any first part of the list is spread evenly over the body, so a dog further away can simply use fewer strands
  const spread = (sorted) => { const n = sorted.length, bits = Math.max(1, Math.ceil(Math.log2(n))), o = new Uint32Array(n); let k = 0; for (let i = 0; i < 2 ** bits; i++) { let r = 0, v = i; for (let b = 0; b < bits; b++) { r = (r << 1) | (v & 1); v >>= 1; } r >>>= 0; if (r < n) o[k++] = sorted[r]; } return o; };
  const triIndexOf = new Map();                      // strands know their three points; the card looks them up through the triangle
  const key = (a, b, c) => (a * 67108864 + b) * 1024 + (c & 1023); for (let t = 0; t < skin.tn; t++) triIndexOf.set(key(I[t * 3], I[t * 3 + 1], I[t * 3 + 2]), t);
  const packAll = (from, list, kind) => {
    const n = list ? list.length : from.byteLength / Z, f = new Float32Array(from.buffer, from.byteOffset, from.byteLength / 4), u = new Uint32Array(from.buffer, from.byteOffset, from.byteLength / 4), b = new Uint8Array(from.buffer, from.byteOffset, from.byteLength), o = new Uint32Array(n * STRAND_WORDS);
    for (let i = 0; i < n; i++) {
      const s = list ? list[i] : i, p = s * W, q = i * STRAND_WORDS, B = s * Z, t = triIndexOf.get(key(u[p], u[p + 1], u[p + 2])); if (t === undefined) continue;
      const seg = b[B + 72], occ = b[B + 73], reg = b[B + 74], lag = b[B + 75];
      o[q] = (t | (Math.min(7, reg) << 21) | (kind << 26)) >>> 0;                        // bits 24, 25: which dog
      o[q + 1] = (Math.round(f[p + 3] * 65535) | (Math.round(f[p + 4] * 65535) << 16)) >>> 0; o[q + 2] = pair(f[p + 5], f[p + 6]); o[q + 3] = pair(f[p + 7], f[p + 8] * 1000); o[q + 4] = pair(f[p + 9], f[p + 19] * 100);
      o[q + 5] = pair(f[p + 10] * 100, f[p + 11] * 100); o[q + 6] = pair(f[p + 12], f[p + 13]); o[q + 7] = pair(f[p + 14] * 100, f[p + 15] % 6.2831853); o[q + 8] = u[p + 16]; o[q + 9] = u[p + 17]; o[q + 10] = (half(f[p + 20]) | (occ << 16) | (lag << 24)) >>> 0; o[q + 11] = seg;
    } return o;
  };
  const s1 = spread(order(n1, pS)), short = packAll(mem(Uint8Array, pS, n1 * Z), s1, 0), ex = get('extra'), extra = packAll(new Uint8Array(ex.buffer.slice(ex.byteOffset, ex.byteOffset + ex.byteLength)), null, 1);
  let long = new Uint32Array(0), guides = null;
  if (head.guides) {
    const at = new Int32Array(nv).fill(-1), lid2 = get('longId'); lid2.forEach((v, i) => { at[v] = i; }); const pA = put(at), pG = put(get('longD')), cdf2 = E.alloc(skin.tn * 4), a2 = E.grow_long_area(pP, pI, skin.tn, pO, pA, pG, cdf2), w2 = Math.round(a2 * head.fur.density * share), pL = E.alloc(w2 * Z), n2 = E.grow_long(pP, pN, pI, skin.tn, pA, pG, cdf2, a2, w2, 12, LONG_HALF_WIDTH, pL);
    const s2 = spread(order(n2, pL)); /* first: it can make the memory grow, which would detach a view of it */ long = packAll(mem(Uint8Array, pL, n2 * Z), s2, 2); guides = { of: get('guideOf'), at: get('guideAt'), shape: get('guides'), len: get('guideLen'), flex: get('guideFlex') };
    // SUB1 and SUB2 of long strands are metres, not shares: they were packed as the two combing numbers and the looseness
  }
  const meshes = {}; for (const k in head.meshes) meshes[k] = { position: get(k + '.p'), normal: get(k + '.n'), uv: get(k + '.uv'), color: get(k + '.c'), index: get(k + '.i') };
  return { head, lidMax, reach, rest, info, tint, tri: I, triAt, triOf, muscleAt, muscle, proxy, wetTri: get('wetTri'), own, short, extra, long, guides, meshes, full: Math.round(area * head.fur.density) };
}
export const transfers = (d) => { const L = new Set(), walk = (o) => { if (!o) return; if (ArrayBuffer.isView(o)) L.add(o.buffer); else if (typeof o === 'object') Object.values(o).forEach(walk); }; walk(d); return [...L]; };
