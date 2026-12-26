// Reads one approved dog out of the film project and writes everything the game needs to play/data/<dog>.bin:
// the sculpt, what grows on it, how it follows the skeleton, the facial muscles, eyes, mouth, collar.
//   node bake/extract.mjs <film project folder> prana|koba|nara
// Nothing about a dog is re-modelled here: every number comes from the film's own code (src/dog.js, src/dogs/<dog>/).
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import { createRequire } from 'module'; import { pathToFileURL } from 'url';
const [film, DOG] = [path.resolve(process.argv[2]), process.argv[3]], here = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.join(here, 'play/data'), tmp = path.join(here, '.cache'); fs.mkdirSync(tmp, { recursive: true }); fs.mkdirSync(out, { recursive: true });
const esbuild = createRequire(path.join(film, 'package.json'))('esbuild'), { dogs } = await import(pathToFileURL(path.join(film, 'scripts/dogs.mjs')));
const T0 = Date.now(), say = (...a) => console.log(`[${DOG}] ${((Date.now() - T0) / 1000).toFixed(1)}s`, ...a);
/* a page that is not there: the film draws small textures on canvases while it builds a dog; the game draws its own */
const nothing = new Proxy(function () {}, { get: (_, k) => (k === 'width' ? 100 : k === Symbol.toPrimitive ? () => 0 : nothing), apply: () => nothing, set: () => true });
const ctx2d = new Proxy({}, { get: (_, k) => (k === 'createImageData' || k === 'getImageData' ? (...a) => { const [w, h] = a.slice(-2); return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; } : k === 'measureText' ? () => ({ width: 100 }) : /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => ctx2d }), createElementNS: () => ({ style: {}, addEventListener() {} }) };
const from = DOG === 'prana' ? './src/' : `dog:${DOG}/`, file = path.join(tmp, `film_${DOG}.mjs`);
await esbuild.build({ stdin: { contents: `export { buildDog } from '${from}dog.js'; export { poseDog, poseBones, NEUTRAL } from '${from}pose.js'; export { EU, HO, EYE, EYE_AXES, TMJ, hp } from '${from}head.js'; export { JOINTS, NAMES, COLLAR } from '${from}frame.js'; export { LEG } from '${from}body.js'; export { FUR } from '${from}config.js'; export * as THREE from 'three';`, resolveDir: film, loader: 'js' }, bundle: true, platform: 'node', format: 'esm', outfile: file, plugins: [dogs], logLevel: 'error' });
/* keep the coat description, which the film throws away once the hair has grown */
let code = fs.readFileSync(file, 'utf8'); if (!code.includes('this.coatF = null')) throw new Error('fur.js has changed: coatF'); code = code.replace('this.coatF = null', 'this.coatKept = this.coatF'); fs.writeFileSync(file, code);
const M = await import(pathToFileURL(file) + '?' + Date.now()); (0, eval)(fs.readFileSync(path.join(film, DOG === 'prana' ? 'dist/sculpt.js' : `dist/${DOG}/sculpt.js`), 'utf8'));
const dog = M.buildDog({ quality: 1, fur: 0.02 }), S = dog.surface, E = globalThis.furShared.E; say('built:', S.nv, 'points,', S.nt, 'triangles,', S.pieces.length, 'pieces');
const f32 = (p, n) => new Float32Array(E.memory.buffer, p, n), u32 = (p, n) => new Uint32Array(E.memory.buffer, p, n), u8 = (p, n) => new Uint8Array(E.memory.buffer, p, n);
/* ---- writing: named arrays, quantised, put in order for zlib */
const head = { dog: DOG, nv: S.nv, nt: S.nt, arrays: {} }, chunks = []; let off = 0;
const add = (name, buf, meta) => { const b = Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength); head.arrays[name] = { off, len: b.length, ...meta }; chunks.push(b); off += b.length; const pad = (4 - (off & 3)) & 3; if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; } };
// q16 / q8: numbers kept to 1/65535 or 1/255 of the range of their column, stored column by column as differences from the point before (neighbours are alike, so this packs well)
// lev: how many steps the range is cut into (one number, or one per column): fewer steps pack better
function quant(name, a, w, bits = 16, lev = bits === 16 ? 65535 : 255) {
  const n = a.length / w, mask = bits === 16 ? 65535 : 255, max = (c) => (Array.isArray(lev) ? lev[c] : lev), lo = Array(w).fill(Infinity), hi = Array(w).fill(-Infinity); for (let i = 0; i < a.length; i++) { const c = i % w; if (a[i] < lo[c]) lo[c] = a[i]; if (a[i] > hi[c]) hi[c] = a[i]; }
  const o = bits === 16 ? new Uint8Array(n * w * 2) : new Uint8Array(n * w); for (let c = 0; c < w; c++) { const k = hi[c] > lo[c] ? max(c) / (hi[c] - lo[c]) : 0; let p = 0; for (let i = 0; i < n; i++) { const q = Math.round((a[i * w + c] - lo[c]) * k), d = (q - p) & mask; p = q; if (bits === 16) { o[c * n * 2 + i] = d & 255; o[c * n * 2 + n + i] = d >> 8; } else o[c * n + i] = d; } }
  add(name, o, { t: bits === 16 ? 'q16' : 'q8', w, n, lo, hi, lev: Array.from({ length: w }, (_, c) => max(c)) });
}
function indices(name, a) { const n = a.length, o = new Uint8Array(n * 4); let p = 0; for (let i = 0; i < n; i++) { const d = (a[i] - p) | 0, z = ((d << 1) ^ (d >> 31)) >>> 0; p = a[i]; for (let b = 0; b < 4; b++) o[b * n + i] = (z >>> (8 * b)) & 255; } add(name, o, { t: 'idx', n }); }
const bytes = (name, a, w = 1) => { const n = a.length / w, o = new Uint8Array(a.length); for (let c = 0; c < w; c++) for (let i = 0; i < n; i++) o[c * n + i] = a[i * w + c]; add(name, o, { t: 'u8', w, n }); };
const raw = (name, a, t) => add(name, a, { t, n: a.length });
/* ---- the surface: skin first, then everything that bends with it */
const skin = S.pieces[0]; head.skin = { n: skin.n, tn: skin.tn }; head.pieces = S.pieces.map((g) => ({ name: g.name, first: g.first, n: g.n, tfirst: g.tfirst, tn: g.tn }));
{ const P = S.rest, N = f32(S.p.nrest, S.nv * 3).slice(), I = u32(S.p.tri, S.nt * 3).slice(), w8 = new Uint8Array(S.nv * 4), sw = f32(S.p.sw, S.nv * 4), si = u8(S.p.si, S.nv * 4).slice();
  for (let i = 0; i < S.nv; i++) { let rest = 255, m = 0; for (let k = 0; k < 4; k++) { const q = Math.round(Math.max(0, sw[i * 4 + k]) * 255); w8[i * 4 + k] = q; rest -= q; if (sw[i * 4 + k] > sw[i * 4 + m]) m = k; if (!q) si[i * 4 + k] = 0; } w8[i * 4 + m] += rest; }
  quant('rest', P, 3); quant('nrest', N, 3, 16, 4095); indices('tri', I); bytes('si', si, 4); bytes('sw', w8, 4); quant('jaw', S.jaw, 1, 16, 4095); quant('lid', S.lid, 1, 16, 4095); }
{ // colour of every point (linear, stored as its square root) and what kind of surface it is
  const col = new Float32Array(S.nv * 3), aux = new Float32Array(S.nv * 2); for (const g of S.pieces) { const a = g === skin ? S.albedo : g.color; for (let i = 0; i < g.n; i++) { const o = (g.first + i) * 3; for (let c = 0; c < 3; c++) col[o + c] = Math.sqrt(Math.max(0, a ? a[i * 3 + c] : 0)); if (g === skin) { aux[(g.first + i) * 2] = S.thinV[i]; aux[(g.first + i) * 2 + 1] = S.wetV[i]; } else if (g.extra?.aWet) aux[(g.first + i) * 2 + 1] = g.extra.aWet[0][i]; else if (g.extra?.color) aux[(g.first + i) * 2] = g.extra.color[0][i * 4 + 3]; } }
  quant('col', col, 3, 16, 1023); quant('aux', aux, 2, 8); }
/* wet part of the skin (lips, lining of the mouth): the film gives these triangles a material of their own */
{ const w = S.wetV, I = u32(S.p.tri, skin.tn * 3), o = new Uint8Array(skin.tn); for (let t = 0; t < skin.tn; t++) o[t] = w[I[t * 3]] + w[I[t * 3 + 1]] + w[I[t * 3 + 2]] > 1.4 ? 1 : 0; bytes('wetTri', o); bytes('own', S.own); }
/* ---- facial muscles: only the points they move */
{ const names = Object.keys(S.controls), ids = [], d = [], at = []; for (const k of names) { const c = S.controls[k]; at.push([k, ids.length, c.n]); const id = u32(c.id, c.n), v = f32(c.d, c.n * 3); for (let i = 0; i < c.n; i++) { ids.push(id[i]); d.push(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]); } } head.controls = at; indices('ctlId', Uint32Array.from(ids)); quant('ctlD', Float32Array.from(d), 3, 16, 4095); say('muscles:', names.length, 'moving', ids.length, 'offsets'); }
/* ---- the coat: 25 numbers for every point of skin (native/fur.c), and 33 more where Nara's long hair grows (native/long.c) */
quant('coat', S.coatKept, 25, 16, Array.from({ length: 25 }, (_, c) => (c === 7 ? 4095 : c < 6 ? 511 : c === 10 || c === 11 || c === 12 ? 511 : 255))); if (S.longV) { indices('longId', S.longV.id); quant('longD', S.longV.d, 33, 16, 1023); }
/* Nara's long hair hangs from guides that the film lays over the posed body (native/long.c, drape). Their shapes are taken over for every posture she has in the game, each joint
   written down in the frame of the skin it grows from, so that it moves with her; the game adds the swing */
if (S.longV) {
  const L = new Int32Array(E.memory.buffer, S.long, 18).slice(), ng = L[4], GJ = 8, GF = 8, id = S.longV.id, rep = u32(L[5], ng).slice(), gu = new Int32Array(E.memory.buffer, L[6], id.length).slice(), vg = new Uint32Array(skin.n).fill(0); id.forEach((v, i) => { vg[v] = gu[i] + 1; });
  const sc = 0.66, F0 = f32(E.frame(), E.frame_size() >> 2); F0.fill(0); F0[23] = sc; dog.root.scale.setScalar(sc); const POSE = { stand: {}, sit: { sit: 1 }, lie: { lie: 1 }, bow: { bow: 1 } }, all = new Float32Array(ng * GJ * 6 * 4), si = u8(S.p.si, S.nv * 4), sw = f32(S.p.sw, S.nv * 4); let most = 0;
  Object.entries(POSE).forEach(([k, st], q) => {
    M.poseDog(dog, { ...M.NEUTRAL, smile: 0.24, ...st }); S.fall([0, 0, 0], 0); const g = f32(L[7], ng * GJ * GF).slice(), B = dog.skeleton.bones.map((b, i) => { const m = b.matrixWorld.clone().multiply(dog.skeleton.boneInverses[i]).elements; return [m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10]]; });
    for (let i = 0; i < ng; i++) { const v = id[rep[i]], R = Array(9).fill(0); for (let k = 0; k < 4; k++) { const w = sw[v * 4 + k]; if (w > 0) for (let e = 0; e < 9; e++) R[e] += w * B[si[v * 4 + k]][e]; }
      // the same frame as in the game's shader: rows of the blended matrix, made upright again
      const n = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], X = n([R[0], R[3], R[6]]), y0 = [R[1], R[4], R[7]], yd = dot(y0, X), Y = n(y0.map((c, e) => c - X[e] * yd)), Z = cr(X, Y);
      for (let j = 0; j < GJ; j++) { const o = (i * GJ + j) * GF, d = [g[o], g[o + 1], g[o + 2]], u = [g[o + 4], g[o + 5], g[o + 6]], w = ((q * ng + i) * GJ + j) * 6; [X, Y, Z].forEach((a, e) => { all[w + e] = dot(a, d); all[w + 3 + e] = dot(a, u); most = Math.max(most, Math.abs(all[w + e])); }); } }
  });
  head.guides = { n: ng, joints: GJ, postures: Object.keys(POSE), scale: sc }; indices('guideOf', vg); indices('guideAt', Uint32Array.from(rep, (r) => id[r])); quant('guides', all, 6, 16, 2047); { const len = new Float32Array(ng), flex = new Float32Array(ng); for (let i = 0; i < ng; i++) { len[i] = S.longV.d[rep[i] * 33 + 3]; flex[i] = S.longV.d[rep[i] * 33 + 7]; } quant('guideLen', len, 1); quant('guideFlex', flex, 1); } say('guides:', ng, 'longest', most.toFixed(3), 'm');
}
/* whiskers, lashes and feelers were placed one by one: the finished strands are taken over as they are */
{ const Z = E.strand_size(), n = S.n1; raw('extra', u8(S.S + (S.K - n) * Z, n * Z).slice(), 'raw'); head.extra = n; head.strandSize = Z; }
/* ---- skeleton and the numbers pose() needs */
{ const { EU, HO, EYE, EYE_AXES, TMJ, hp } = M; head.names = M.NAMES; head.joints = M.JOINTS; head.legs = M.LEG; head.eye = { c: hp(EYE.c), axis: EYE_AXES[0], r: EYE.r * EU, yaw: EYE.yaw, iris: EYE.iris / EYE.r }; head.hinge = hp(TMJ); head.EU = EU; head.HO = HO; head.fur = M.FUR; head.collar = M.COLLAR; }
/* ---- things with a shape of their own: eyeballs, tongue, collar, tag */
const mesh = (name, m) => { const g = m.geometry; quant(name + '.p', g.attributes.position.array, 3); if (!g.attributes.normal) g.computeVertexNormals(); quant(name + '.n', g.attributes.normal.array, 3, 16); if (g.attributes.uv) quant(name + '.uv', g.attributes.uv.array, 2); if (g.attributes.color) quant(name + '.c', g.attributes.color.array, g.attributes.color.itemSize, 8); if (g.index) indices(name + '.i', Uint32Array.from(g.index.array)); };
dog.root.updateMatrixWorld(true); head.meshes = {}; const boneOf = (o) => { let q = o.parent; while (q && !q.isBone) q = q.parent; return q && q.name; };
const put = (name, o, extra = {}) => { let bone = o.parent; while (bone && !bone.isBone) bone = bone.parent; const m = bone.matrixWorld.clone().invert().multiply(o.matrixWorld); head.meshes[name] = { bone: bone.name, matrix: m.elements.map((v) => +v.toFixed(7)), ...extra }; mesh(name, o); };
for (const s of ['L', 'R']) put('eye' + s, dog.eyes[s].ball); put('tongue', dog.tongue, { scale: dog.tongue.scale.x });
{ const c = dog.root.userData.collar, on = c.visible !== false; head.hasCollar = on; if (on) { let k = 0; c.traverse((o) => { if (o.isMesh) put('collar' + k++, o, { mat: [].concat(o.material).map((m) => ({ color: m.color?.getHex?.(), rough: m.roughness, metal: m.metalness, clear: m.clearcoat })) }); }); dog.tag.traverse((o) => { if (o.isMesh) put('tag' + k++, o, { mat: [].concat(o.material).map((m) => ({ color: m.color?.getHex?.(), rough: m.roughness, metal: m.metalness, clear: m.clearcoat })) }); }); head.tagHome = dog.tag.position.toArray(); head.band = { id: dog.band.id, r: dog.band.r.map((q) => q.map((v) => +v.toFixed(6))), u: dog.band.u.map((q) => q.toArray().map((v) => +v.toFixed(5))), room: dog.band.room.map((v) => +v.toFixed(6)) }; head.collarHome = dog.root.userData.collarHome.toArray(); } }
const H = Buffer.from(JSON.stringify(head)), L = Buffer.alloc(8); L.write('DOG1', 0); L.writeUInt32LE(H.length, 4); const all = Buffer.concat([L, H, Buffer.alloc((4 - (H.length & 3)) & 3, 32), ...chunks]), z = zlib.gzipSync(all, { level: 9 }); fs.writeFileSync(path.join(out, DOG + '.bin'), z);
say('meshes:', Object.keys(head.meshes).join(' '), '| raw', (all.length / 1e6).toFixed(1), 'MB, packed', (z.length / 1e6).toFixed(1), 'MB'); say(Object.entries(head.arrays).map(([k, a]) => `${k} ${(zlib.gzipSync(all.subarray(all.length - off + a.off, all.length - off + a.off + a.len), { level: 6 }).length / 1e6).toFixed(2)}`).join('  '));
