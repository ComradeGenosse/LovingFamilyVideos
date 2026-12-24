// Works out, for every point of skin, what grows there and which bones it follows.
// scripts/bake.mjs stores the result in dist/sculpt.js so that pages open quickly.
import { clamp, mix } from './sdf.js';
import { coat, weights, lerp3 } from './coat.js';
import { lidAngle, jawWeight, toEU } from './head.js';
import { bodySdf } from './body.js';
export const FN = 25; // numbers per point handed to the fur engine, see native/fur.c
export const LN = 24; // and for points where long hair grows as well (coat() returns them as `long`; only Nara has it), see "long hair" there
const occlusion = (p, n) => { let o = 0, w = 1; for (const d of [0.010, 0.024, 0.050, 0.090]) { o += w * clamp((d - bodySdf(p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d)) / d); w *= 0.72; } return clamp(1 - 0.42 * o, 0.22, 1); };
export function dressPart({ position: P, normal: N, index: I }, own, NAMES, nearCollar, underBand = () => 1) {
  const n = P.length / 3, F = new Float32Array(n * FN), color = new Float32Array(n * 3), wet = new Float32Array(n), thin = new Float32Array(n), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), jaw = new Float32Array(n), lid = new Float32Array(n), mine = new Uint8Array(I.length / 3), gi = [], G = [];
  for (let i = 0; i < n; i++) {
    const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], nn = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], q = coat(...p, nn), ub = underBand(p, nn), ao = mix(occlusion(p, nn), 1, Math.min(0.85, 0.24 * q.soft + 0.16 * q.calm + 0.55 * q.lit)), base = q.skin || lerp3(q.tan, q.white, q.W), o = i * FN, h = toEU(...p), ax = Math.abs(h[0]);
    for (let c = 0; c < 3; c++) { color[i * 3 + c] = ub * base[c] * mix(ao, 1, 0.22) * (q.skin ? 1 : mix(0.80, 1.50, q.W)); /* light travels far through white hair, so its depths stay pale */ F[o + c] = ub * q.tan[c] * mix(ao, 1, 0.80); F[o + 3 + c] = ub * q.white[c] * mix(ao, 1, 0.80); F[o + 10 + c] = q.comb[c]; }
    F[o + 6] = q.W; F[o + 7] = q.len * nearCollar(p, nn); F[o + 8] = q.dens; F[o + 9] = q.lift; F[o + 13] = q.clump; F[o + 14] = q.curl; F[o + 15] = q.calm; F[o + 16] = q.occ; F[o + 17] = q.fly; F[o + 18] = q.dark; F[o + 19] = q.gloss; F[o + 20] = q.reg; F[o + 21] = q.flex; F[o + 22] = q.wide; F[o + 23] = q.mixw; F[o + 24] = q.band || 0; if (q.long) { gi.push(i); for (let c = 0; c < LN; c++) G.push(c >= 15 && c < 21 ? ub * q.long[c] * mix(ao, 1, 0.80) : q.long[c]); }
    wet[i] = q.wet || 0; thin[i] = q.thin || 0; jaw[i] = jawWeight(ax, h[1], h[2]); lid[i] = lidAngle(ax, h[1], h[2]); weights(...p, NAMES).forEach(([b, w], e) => { si[i * 4 + e] = b; sw[i * 4 + e] = w; });
  }
  for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; mine[t / 3] = own((P[a] + P[b] + P[c]) / 3, (P[a + 1] + P[b + 1] + P[c + 1]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3) ? 1 : 0; }
  return { position: P, normal: N, index: I, F, color, wet, thin, si, sw, jaw, lid, own: mine, ...(gi.length ? { gi: Uint32Array.from(gi), G: Float32Array.from(G) } : {}) };
}
/* compact storage: numbers are kept to 1/65535 of the range they use, column by column */
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
export function pack(d) {
  const o = {}; for (const [k, a] of Object.entries(d)) {
    if (a instanceof Uint8Array) { o[k] = ['u8', b64(a)]; continue; } if (a instanceof Uint32Array) { o[k] = ['u32', b64(a)]; continue; } if (k === 'position') { o[k] = ['f32', b64(a)]; continue; }
    const w = k === 'F' ? FN : k === 'G' ? LN : k === 'sw' ? 4 : k === 'normal' || k === 'color' ? 3 : 1, lo = Array(w).fill(1e9), hi = Array(w).fill(-1e9), q = new Uint16Array(a.length); a.forEach((v, i) => { const c = i % w; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; }); a.forEach((v, i) => { const c = i % w; q[i] = hi[c] > lo[c] ? Math.round(((v - lo[c]) / (hi[c] - lo[c])) * 65535) : 0; }); o[k] = ['q', b64(q), lo, hi];
  } return o;
}
export function unpack(o) {
  const raw = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }, d = {};
  for (const [k, [t, s, lo, hi]] of Object.entries(o)) { const r = raw(s); if (t === 'u8') d[k] = new Uint8Array(r); else if (t === 'u32') d[k] = new Uint32Array(r); else if (t === 'f32') d[k] = new Float32Array(r); else { const q = new Uint16Array(r), a = new Float32Array(q.length), w = lo.length; for (let i = 0; i < a.length; i++) { const c = i % w; a[i] = lo[c] + (q[i] / 65535) * (hi[c] - lo[c]); } d[k] = a; } }
  return d;
}
