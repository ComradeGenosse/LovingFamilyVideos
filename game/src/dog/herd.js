// Prana, Koba and Nara as things the game can draw: loads them, puts all three into shared lists on the graphics card, poses them and runs their shaders.
import * as THREE from 'three/webgpu';
import { uniformArray, uniform, texture, sampler, samplerComparison, vec4, vec3, attribute, screenCoordinate, positionLocal, normalLocal, instanceIndex, vertexIndex, uvec3, uvec4 } from 'three/tsl';
import { Buf, kernel, shaded, blank, mesh, fn, lib } from '../engine/gpu.js';
import { F, get, set, setRows, frameNode, fx } from '../engine/frame.js';
import { MATH, SKYLIGHT, SUN, COAT_SHADE } from '../engine/light.wgsl.js';
import { LAND_WGSL, WIND_WGSL } from '../world/land.js';
import { SCALE } from './size.js'; import { growDog } from './grow.js'; import * as W from './dogs.wgsl.js'; import * as Q from './parts.wgsl.js'; import * as X from '../fx/magic.wgsl.js';
import * as prana from './film/prana.js'; import * as koba from './film/koba.js'; import * as nara from './film/nara.js';

export const STRAYS = 4000; // loose hairs per burst, at most
export const DOGS = ['prana', 'koba', 'nara'], FILM = { prana, koba, nara }, STRIDE = 128; export { SCALE };
const EYE = 0.146; // the distance between the outer corners of her eyes: the measure the film's heads are built in
const V3 = THREE.Vector3, M4 = THREE.Matrix4, clamp = THREE.MathUtils.clamp, SEG = [3, 6, 12];

/* one dog as the film's movement code knows her: bones, eyes, tongue, collar tag */
class Dog {
  constructor(name, head, meshes) {
    const film = FILM[name]; Object.assign(this, { name, film, head, meshes, legs: film.LEG, root: new THREE.Group(), place: new THREE.Group(), bones: {}, list: [] }); this.place.add(this.root); this.root.scale.setScalar(SCALE);
    for (const k of film.NAMES) { const b = new THREE.Bone(); b.name = k; this.bones[k] = b; this.list.push(b); }
    const v = (a) => new V3(...a); for (const k of film.NAMES) { const [pa, p] = film.JOINTS[k], q = v(p); if (pa) { q.sub(v(film.JOINTS[pa][1])); this.bones[pa].add(this.bones[k]); } else this.root.add(this.bones[k]); this.bones[k].position.copy(q); this.bones[k].userData.rest = q.clone(); }
    this.root.scale.setScalar(1); this.place.updateMatrixWorld(true); this.inverse = this.list.map((b) => b.matrixWorld.clone().invert()); this.root.scale.setScalar(SCALE);
    this.eyes = { L: { ball: { rotation: new THREE.Euler() } }, R: { ball: { rotation: new THREE.Euler() } } }; this.shut = { L: { value: 0 }, R: { value: 0 } }; this.pupil = { value: 0.56 }; this.tag = new THREE.Object3D(); if (head.tagHome) this.tag.position.fromArray(head.tagHome); this.tag.userData.home = this.tag.position.clone();
    const spot = () => ({ position: new V3(), scale: new V3(1, 1, 1), rotation: {}, material: { opacity: 0 }, userData: {} }); this.root.userData.contact = { FL: spot(), FR: spot(), HL: spot(), HR: spot(), body: spot() };
    const T = film.makeTongue(this.bones.jaw, v(film.JOINTS.jaw[1])); this.bones.jaw.remove(T.mesh); this.tongue = T.mesh.geometry;
    { // the film shapes the tongue anew for every picture, which keeps the processor busy for up to 2 ms. Here it is shaped 13 times while loading, from resting to a full lick over the nose, and the graphics card blends between those
      const out = [0, 0.04, 0.08, 0.13, 0.18, 0.24, 0.32], P = this.tongue.attributes.position, n = P.count, S = (this.tongueShapes = new Float32Array(13 * n * 8)); for (let k = 0; k < 13; k++) { const l = Math.max(0, k - 6) / 6; T.set(k < 7 ? out[k] : l * 1.55, 0, k < 7 ? 0.62 : 0.55, l, 0); const N = this.tongue.attributes.normal; for (let i = 0; i < n; i++) { const o = (k * n + i) * 8; S[o] = P.getX(i); S[o + 1] = P.getY(i); S[o + 2] = P.getZ(i); S[o + 4] = N.getX(i); S[o + 5] = N.getY(i); S[o + 6] = N.getZ(i); } }
      this.tongueNow = [0, 0]; this.setTongue = (t = 0, sway = 0, open = 0, lick = 0) => { let k = 6; for (let i = 1; i < 7; i++) if (t < out[i]) { k = i - 1 + Math.max(0, t - out[i - 1]) / (out[i] - out[i - 1]); break; } if (lick > 0) k += (12 - k) * lick; this.tongueNow = [Math.min(11.999, Math.max(0, k)), (sway || 0) * 5 * Math.min(1.2, t) * EYE]; };
    } this.tongueScale = head.meshes.tongue.scale || 1; this.mouthOpen = true;
    this.state = { ...film.NEUTRAL }; this.fresh = true; this.world = this.list.map(() => new M4()); this.posture = [1, 0, 0, 0]; this.eyeNow = [new M4(), new M4()]; this.eyeWas = [new M4(), new M4()];
  }
}

export class Herd {
  constructor(renderer, world, quality) { Object.assign(this, { renderer, world, quality }); this.D = Array.from({ length: 3 * STRIDE }, () => new THREE.Vector4(0, 0, 0, 0)); /* row 121.w must start idle even in the meadow, which never calls Magic.write */ this.T = Array.from({ length: 12 }, () => new THREE.Vector4()); this.E = Array.from({ length: 48 }, () => new THREE.Vector4()); this.B = Array.from({ length: 12 }, () => new THREE.Vector4()); /* loose hairs, see fx/magic.js */ this.uB = uniformArray(this.B, 'vec4'); this.fx = null; this.uD = uniformArray(this.D, 'vec4'); this.uT = uniformArray(this.T, 'vec4'); this.uE = uniformArray(this.E, 'vec4'); }

  async load(base, say = () => {}) {
    const share = this.quality.hairShare, get = async (u) => { const r = await fetch(base + u); if (!r.ok) throw new Error(`${u} could not be loaded (${r.status})`); return r; }, code = await (await get('grow.worker.js')).text(), url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })), wasm = await (await get('data/fur.wasm')).arrayBuffer(); let done = 0;
    // inside Claude a page may not load files of an unknown kind, so there the dogs come as text (scripts/for-claude.mjs)
    const dogFile = async (dog) => { const plain = async () => (await get(`data/${dog}.bin`)).arrayBuffer(), text = async () => { const t = await (await get(`data/${dog}.txt`)).text(); return (Uint8Array.fromBase64 ? Uint8Array.fromBase64(t) : Uint8Array.from(atob(t), (c) => c.charCodeAt(0))).buffer; }; return globalThis.claude ? text().catch(plain) : plain().catch(text); };
    const parts = await Promise.all(DOGS.map(async (dog) => { const file = await dogFile(dog), grown = await new Promise((ok, no) => { const w = new Worker(url); w.onmessage = ({ data }) => { w.terminate(); data.error ? no(new Error(data.error)) : ok(data.done); }; w.onerror = (e) => { w.terminate(); no(new Error(e.message || 'no worker')); }; w.postMessage({ dog: file, wasm, share }); }).catch((e) => { console.warn('growing without a worker:', e.message); return growDog(file, wasm, { share }); }); say(++done / 3, dog); return grown; })); URL.revokeObjectURL(url);
    this.merge(parts); this.dogs = parts.map((p, i) => new Dog(DOGS[i], p.head, p.meshes)); this.dogs.forEach((d, i) => { d.reach = parts[i].reach; d.lidMax = parts[i].lidMax; d.triBase = this.base[i].t; d.full = parts[i].full; d.count = { short: parts[i].short.length / 12, long: parts[i].long.length / 12, extra: parts[i].extra.length / 12 }; }); this.build(); return this;
  }

  merge(P) { // three dogs into one list of everything
    const nv = P.reduce((s, p) => s + p.head.nv, 0), nt = P.reduce((s, p) => s + p.head.nt, 0), cat = (T, k, w, add) => { const o = new T(P.reduce((s, p) => s + p[k].length, 0)); let at = 0; P.forEach((p, d) => { o.set(p[k], at); if (add) for (let i = at + (add.from || 0), e = at + p[k].length; i < e; i += w) o[i] = add.f(o[i], d); at += p[k].length; }); return o; };
    this.base = []; let v = 0, t = 0; for (const p of P) { this.base.push({ v, t }); v += p.head.nv; t += p.head.nt; } this.nv = nv; this.nt = nt; const B = this.base;
    const starts = (k, items) => { const o = new Uint32Array(nv + 1); let at = 0, sum = 0; P.forEach((p) => { for (let i = 0; i < p.head.nv; i++) o[at + i] = p[k][i] + sum; at += p.head.nv; sum += items(p); }); o[nv] = sum; return o; };
    this.rest = new Buf('vec4', cat(Float32Array, 'rest', 4)); this.info = new Buf('uvec4', cat(Uint32Array, 'info', 4, { from: 3, f: (x, d) => (x | (d << 24)) >>> 0 })); this.tint = new Buf('uvec2', cat(Uint32Array, 'tint', 2));
    this.triArray = cat(Uint32Array, 'tri', 1, { f: (x, d) => x + B[d].v }); this.tri = new Buf('uint', this.triArray); this.triAt = new Buf('uint', starts('triAt', (p) => p.head.nt * 3)); this.triOf = new Buf('uint', cat(Uint32Array, 'triOf', 1, { f: (x, d) => x + B[d].t })); this.muscleAt = new Buf('uint', starts('muscleAt', (p) => p.muscle.length / 2)); this.muscle = new Buf('uvec2', cat(Uint32Array, 'muscle', 2));
    const skin = new Float32Array(nv * 16), g = P[2].guides; if (g) for (let i = 0; i < g.of.length; i++) skin[(B[2].v + i) * 16 + 11] = g.of[i]; this.skin = new Buf('vec4', skin); this.swing = new Buf('vec4', nv * 3);
    /* strands: the coats, then whiskers and lashes, then Nara's long hair */
    const L = [...P.map((p) => p.short), ...P.map((p) => p.extra), ...P.map((p) => p.long)], S = new Uint32Array(L.reduce((s, a) => s + a.length, 0)); this.first = []; let at = 0; L.forEach((a, k) => { this.first.push(at / 12); S.set(a, at); for (let i = at; i < at + a.length; i += 12) S[i] = (S[i] | ((k % 3) << 24)) >>> 0; at += a.length; }); this.strand = new Buf('uint', S);
    /* guides of the long hair */
    const n = (this.ng = g.at.length), root = new Uint32Array(n), shape = new Float32Array(n * 8 * 4 * 2 * 4), state = new Float32Array(n * 27 * 4); for (let i = 0; i < n; i++) { root[i] = g.at[i] + B[2].v; state[(i * 27 + 2) * 4 + 3] = g.len[i]; state[(i * 27 + 5) * 4 + 3] = g.flex[i]; } for (let i = 0, e = n * 32; i < e; i++) for (let c = 0; c < 3; c++) { shape[i * 8 + c] = g.shape[i * 6 + c]; shape[i * 8 + 4 + c] = g.shape[i * 6 + 3 + c]; }
    this.guideRoot = new Buf('uint', root); this.guideShape = new Buf('vec4', shape); this.guide = new Buf('vec4', state);
    /* which triangles are drawn how */
    const opaque = [], film = [], light = []; P.forEach((p, d) => { const I = this.triArray, o = B[d].t * 3, n0 = p.head.skin.tn; for (let t = 0; t < n0; t++) opaque.push(I[o + t * 3], I[o + t * 3 + 1], I[o + t * 3 + 2]); for (const g of p.head.pieces.slice(1)) { const to = /^(tear|lidshade)/.test(g.name) ? film : opaque; for (let k = g.tfirst * 3; k < (g.tfirst + g.tn) * 3; k++) to.push(I[o + k]); } for (const i of p.proxy) light.push(i + B[d].v); });
    this.index = { opaque: Uint32Array.from(opaque), film: Uint32Array.from(film), light: Uint32Array.from(light) };
  }

  build() {
    const { quality: q, world: w } = this, A = q.hairShort, B = q.hairFine, C = q.hairLong, G = (this.most = q.hairFly), first = [0, A * 4, A * 4 + B * 7, A * 4 + B * 7 + C * 13]; this.cap = [A, B, C]; this.joints = new Buf('uvec4', (first[3] + G * 7) * 2); /* short, longer, Nara's long ones, and hairs in flight */
    this.args = new Buf('uint', Uint32Array.from([...[...SEG, 6].flatMap((m) => [m * 6, 0, 0, 0, 0]), 0]), { indirect: true }); const per = (this.per = q.shadeHairs); this.shadeJoints = new Buf('vec4', per * 4 * 5); this.T[9].x = per;
    const D = this.uD, FX = [MATH, X.STAR, X.SQUISH, X.FLIGHT, W.STRANDS], base = [MATH, LAND_WGSL, WIND_WGSL, W.RIG, W.SHELTER], light = [...base, SKYLIGHT, SUN, COAT_SHADE, W.HAIR_LIT, W.STRANDS, W.SEEN], land = w.land.node, K = (this.k = {});
    K.bend = kernel(W.BEND, { D, rest: this.rest.ro, info: this.info.ro, at: this.muscleAt.ro, muscle: this.muscle.ro, skin: this.skin.rw, land }, this.nv, { uses: [...base, X.SQUISH] });
    K.smooth = kernel(W.SMOOTH, { D, rest: this.rest.ro, info: this.info.ro, tri: this.tri.ro, at: this.triAt.ro, of_: this.triOf.ro, skin: this.skin.rw }, this.nv, { uses: base });
    K.swing = kernel(W.SWING, { D, info: this.info.ro, tint: this.tint.ro, skin: this.skin.rw, state: this.swing.rw }, this.nv, { uses: base });
    K.guides = kernel(W.GUIDES, { D, info: this.info.ro, root: this.guideRoot.ro, shape: this.guideShape.ro, skin: this.skin.ro, state: this.guide.rw, land, n: uniform(this.ng, 'uint') }, this.ng, { uses: base });
    const shade = { sm: texture(w.csm), ss: samplerComparison(w.csm), tb: texture(w.coatBody), tn: texture(w.coatNear), tl: texture(w.coatLayers) }, T = this.uT; this.shadeInputs = shade;
    K.reset = fn(`fn hair_reset(i: u32, f: FP, a: ptr<storage, array<atomic<u32>>, read_write>) -> void { atomicStore(&(*a)[i * 5u + 1u], 0u); }`)({ i: instanceIndex, f: frameNode, a: this.args.atomic }).compute(4, [1]);
    K.limit = fn(`fn hair_limit(i: u32, f: FP, a: ptr<storage, array<atomic<u32>>, read_write>, most: vec4<u32>) -> void { let n = atomicLoad(&(*a)[i * 5u + 1u]); atomicStore(&(*a)[i * 5u + 1u], min(n, most[i])); }`)({ i: instanceIndex, f: frameNode, a: this.args.atomic, most: uvec4(A, B, C, G) }).compute(4, [1]);
    this.est = new Buf('uint', 4); this.fit = new Buf('vec4', Float32Array.from([1, 1, 1, 1, 0, 0, 0, 0])); K.count = fn(W.COUNT, [MATH, W.SEEN])({ i: instanceIndex, f: frameNode, T, strand: this.strand.ro, tri: this.tri.ro, skin: this.skin.ro, est: this.est.atomic, D }).computeKernel([64]); K.fit = fn(W.FIT, [MATH])({ i: instanceIndex, f: frameNode, est: this.est.atomic, fit: this.fit.rw, most: vec3(A, B, C) }).compute(1, [1]);
    K.short = fn(W.SHORT(A, B), light)({ i: instanceIndex, f: frameNode, T, strand: this.strand.ro, tri: this.tri.ro, tint: this.tint.ro, skin: this.skin.ro, out: this.joints.rw, cnt: this.args.atomic, fit: this.fit.ro, D, ...shade }).computeKernel([64]);
    K.long = fn(W.LONG(first[2], C), light)({ i: instanceIndex, f: frameNode, T, strand: this.strand.ro, tri: this.tri.ro, skin: this.skin.ro, guide: this.guide.ro, out: this.joints.rw, cnt: this.args.atomic, fit: this.fit.ro, D, ...shade }).computeKernel([64]);
    K.shade = kernel(W.SHADE, { T, strand: this.strand.ro, tri: this.tri.ro, skin: this.skin.ro, guide: this.guide.ro, out: this.shadeJoints.rw, D }, per * 4, { uses: base });
    K.fur = fn(W.FUR(first[3], G), FX)({ i: instanceIndex, f: frameNode, T, strand: this.strand.ro, tri: this.tri.ro, skin: this.skin.ro, out: this.joints.rw, cnt: this.args.atomic, D }).computeKernel([64]);
    K.strays = kernel(X.STRAYS(first[3], G), { B: this.uB, strand: this.strand.ro, out: this.joints.rw, cnt: this.args.atomic, per: uniform(STRAYS, 'uint') }, STRAYS * 3, { uses: FX });

    /* what the eye sees */
    const out = w.outputs, px = vec4(screenCoordinate, 0, 0), all = [MATH, LAND_WGSL, WIND_WGSL, W.SHELTER, SKYLIGHT, SUN, COAT_SHADE, Q.SPEC], env = { env: texture(w.env), es: sampler(w.env) }; this.group = new THREE.Group(); this.meshes = {};
    const strip = (m) => { const i = []; for (let j = 0; j < m; j++) i.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2); return i; }; this.strip = strip;
    SEG.forEach((m, c) => { const g = blank(m * 6, 1, this.args, c * 20); g.setIndex(strip(m)); const o = mesh(g, shaded({ vertex: W.HAIR_VS(first[c], m + 1), vin: { J: this.joints.ro }, vuses: [MATH], fragment: W.HAIR_FS, fin: { px }, fuses: [MATH], outputs: out, side: THREE.DoubleSide }), 5); this.group.add(o); this.meshes['hair' + c] = o; });
    this.flyOut = uniform(new THREE.Vector2(1, 1)); this.flying = new THREE.Scene(); this.flyFirst = first[3]; this.makeFlying(w.depth, w.normals);
    const vin = { D, skin: this.skin.ro, rest: this.rest.ro, info: this.info.ro, tint: this.tint.ro }, indexed = (a) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)); g.setIndex(new THREE.BufferAttribute(a, 1)); return g; }; this.indexed = indexed;
    this.group.add((this.meshes.parts = mesh(indexed(this.index.opaque), shaded({ vertex: Q.PART_VS, more: Q.PART_MORE, vin, vuses: [MATH], fragment: Q.PART_FS, fin: { D, px, ...shade, ...env }, fuses: [...all, Q.NOSE], outputs: out, side: THREE.DoubleSide }), 1)));
    this.glass = new THREE.Group(); this.glass.add((this.meshes.film = mesh(indexed(this.index.film), shaded({ vertex: Q.PART_VS, vin, vuses: [MATH], fragment: Q.FILM_FS, fin: env, fuses: [MATH, Q.SPEC], transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }), 8)));
    { const e = this.dogs[0].meshes.eyeL, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(e.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(e.normal, 3)); g.setIndex(new THREE.BufferAttribute(e.index, 1)); g.instanceCount = 6; const I = { E: this.uE, pos: attribute('position', 'vec3'), nor: attribute('normal', 'vec3') }; this.group.add((this.meshes.eyes = mesh(g, shaded({ vertex: Q.EYE_VS, more: Q.EYE_MORE, vin: I, fragment: Q.EYE_FS, fin: { E: this.uE, px, ...shade, ...env }, fuses: [...all, Q.EYE_NOISE], outputs: out }), 2))); }
    this.solids = []; const solid = (g, dog, look, matrix) => { if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 4).fill(1), 4)); else if (g.attributes.color.itemSize === 3) { const a = g.attributes.color.array, n = a.length / 3, o = new Float32Array(n * 4); for (let i = 0; i < n; i++) o.set([a[i * 3], a[i * 3 + 1], a[i * 3 + 2], 1], i * 4); g.setAttribute('color', new THREE.BufferAttribute(o, 4)); } const M = Array.from({ length: 9 }, () => new THREE.Vector4()), u = uniformArray(M, 'vec4'), c = new THREE.Color(look.color), at = look.shapes ? { S: new Buf('vec4', look.shapes).ro, n: uniform(g.attributes.position.count, 'uint') } : { pos: attribute('position', 'vec3'), nor: attribute('normal', 'vec3') }; M[6].set(c.r, c.g, c.b, dog); M[7].set(look.rough, look.metal || 0, look.coat || 0, look.hide ?? 1); const o = mesh(g, shaded({ vertex: look.shapes ? Q.TONGUE_VS : Q.SOLID_VS, more: look.shapes ? Q.TONGUE_MORE : Q.SOLID_MORE, vuses: look.shapes ? [Q.TONGUE] : [], vin: { M: u, ...at, col: attribute('color', 'vec4') }, fragment: Q.SOLID_FS, fin: { M: u, D, px, ...shade, ...env }, fuses: all, outputs: out, side: THREE.DoubleSide }), 2); this.group.add(o); const s = { o, M, i: dog, dog: this.dogs[dog], matrix, now: new M4(), was: new M4(), fresh: true }; this.solids.push(s); return s; };
    this.dogs.forEach((d, i) => { d.tongueMesh = solid(d.tongue, i, { color: '#c07a80', rough: 0.42, coat: 0.6, hide: 0.55, shapes: d.tongueShapes }, (m) => m.makeScale(d.tongueScale, 1, 1).premultiply(d.bones.jaw.matrixWorld)); for (const k in d.meshes) if (/^(collar|tag)/.test(k)) { const e = d.meshes[k], h = d.head.meshes[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(e.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(e.normal, 3)); if (e.index) g.setIndex(new THREE.BufferAttribute(e.index, 1)); const rest = new M4().fromArray(h.matrix), tag = k.startsWith('tag'), home = new M4().makeTranslation(d.tag.userData.home.x, d.tag.userData.home.y, d.tag.userData.home.z).invert(); solid(g, i, tag ? { color: '#c8ccd2', rough: 0.24, metal: 1 } : { color: '#7d1418', rough: 0.62, coat: 0.12 }, (m) => { m.copy(rest); if (tag) { d.tag.updateMatrix(); m.premultiply(home).premultiply(d.tag.matrix); } m.premultiply(d.bones.neck.matrixWorld); }); } });

    /* what the sun sees */
    const one = (vertex, vin, fragment, fin, g, more = {}) => mesh(g, shaded({ vertex, vin, vuses: [MATH, COAT_SHADE, SUN], fragment, fin, fuses: [MATH], side: THREE.DoubleSide, ...more })); const bodies = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)); g.setIndex(new THREE.BufferAttribute(this.index.light, 1)); return g; }, hairs = (rows = 1) => { const g = blank(24, per * 4 * rows); g.setIndex(strip(4)); return g; }, J = this.shadeJoints.ro, n = uniform(per);
    this.shadeScenes = { body: new THREE.Scene(), near: new THREE.Scene(), layers: new THREE.Scene() }; { const g = bodies(); g.instanceCount = 6; this.shadeScenes.body.add(one(W.BODY_VS, { skin: this.skin.ro }, W.BODY_FS, {}, g)); } this.shadeScenes.near.add(one(W.SHADE_VS, { J, per: n }, W.SHADE_NEAR, { px }, hairs(2))); this.shadeScenes.layers.add(one(W.SHADE_VS, { J, per: n }, W.SHADE_LAYERS, { px, tn: texture(w.coatNear) }, hairs(2), { depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }));
    this.casters = new THREE.Group(); { const g = bodies(); g.instanceCount = 1; this.casters.add(one(W.CAST_BODY, { skin: this.skin.ro, which: w.which }, null, {}, g)); } this.casters.add(one(W.CAST_HAIR, { J, which: w.which }, null, {}, hairs()));
  }

  /* poses one dog. s: an acting state, exactly as the film writes them (NEUTRAL in src/dog/film/<dog>.js lists the fields). at: where she is; ground: heights under her front and back paws if she is not on the land, open: how much of the sky she sees */
  pose(i, s, at = {}) {
    const { x, z, y, yaw, tilt } = at, d = this.dogs[i], b = i * STRIDE, D = this.D, film = d.film, m = new M4(); d.place.position.set(x, y, z); d.place.quaternion.setFromEuler(new THREE.Euler(tilt?.[0] || 0, yaw, tilt?.[1] || 0, 'YXZ')); d.mouthOpen = (s.jaw || 0) > 0.03;
    const { s: full, jaw, lids } = film.poseBones(d, { ...s, x: 0, z: 0, yaw: 0 }), face = film.muscles(full); if (s.face) for (const k in s.face) face[k] = (face[k] || 0) + s.face[k]; d.place.updateMatrixWorld(true); d.state = full;
    d.list.forEach((q, k) => { m.multiplyMatrices(q.matrixWorld, d.inverse[k]); const e = m.elements; D[b + k * 3].set(e[0], e[4], e[8], e[12]); D[b + k * 3 + 1].set(e[1], e[5], e[9], e[13]); D[b + k * 3 + 2].set(e[2], e[6], e[10], e[14]); });
    const names = d.head.controls; for (let k = 0; k < 48; k++) { const v = D[b + 96 + (k >> 2)]; v.setComponent(k & 3, k < names.length ? face[names[k][0]] || 0 : 0); } const h = d.head;
    D[b + 108].set(jaw, h.hinge[1], h.hinge[2], SCALE); D[b + 109].set(...h.eye.c, 0); D[b + 110].set(...h.eye.axis, d.fresh ? 1 : 0); D[b + 111].set(...lids); const P = d.posture; { const c = (k) => clamp(full[k] || 0, 0, 1), si = c('sit'), li = Math.max(c('lie'), c('splat'), c('curl')), bo = c('bow'), t = Math.max(1, si + li + bo); D[b + 112].set(Math.max(0, 1 - (si + li + bo) / t * Math.min(1, si + li + bo)), si / t, li / t, i === 2 ? bo / t : 0); }
    D[b + 113].set(x, y, z, 0.42); D[b + 114].set(d.reach, d.lidMax, d.triBase, 0); D[b + 115].set((s.jaw || 0) < 0.05 ? 1 : 0, 0, 0, 0); m.multiplyMatrices(d.bones.head.matrixWorld, d.inverse[d.film.NAMES.indexOf('head')]).invert(); { const e = m.elements; for (let r = 0; r < 3; r++) D[b + 116 + r].set(e[r], e[r + 4], e[r + 8], e[r + 12]); }
    for (const [k, e] of [['L', 0], ['R', 1]]) { const o = (i * 2 + e) * 8, now = d.eyeNow[e], was = d.eyeWas[e]; was.copy(now); now.makeRotationFromEuler(d.eyes[k].ball.rotation).premultiply(new M4().fromArray(h.meshes['eye' + k].matrix)).premultiply(d.bones.head.matrixWorld); const s = this.shrink(i, now); if (d.fresh) was.copy(now); for (const [n, a] of [[now, 0], [was, 3]]) { const q = n.elements; for (let r = 0; r < 3; r++) this.E[o + a + r].set(q[r], q[r + 4], q[r + 8], q[r + 12]); } this.E[o + 6].set(h.eye.r, h.eye.iris, d.pupil.value, 0); this.E[o + 7].set(SCALE * s, 0, 0, 0); }
    if (at.ground) { D[b + 119].set(Math.sin(yaw), Math.cos(yaw), at.ground[0], at.ground[1]); D[b + 120].set(1, at.open ?? 1, 0, 0); } else D[b + 120].set(0, 1, 0, 0);
    set('dog' + i, x, y, z, 0.42); d.fresh = false;
  }
  // hairs in flight look at the depth of the picture, which is a new one after every change of size
  makeFlying(depth, normals) { const g = blank(36, 1, this.args, 60); g.setIndex(this.strip(6)); this.flying.clear(); this.flying.add(mesh(g, shaded({ vertex: X.FLY_VS(this.flyFirst), vin: { J: this.joints.ro, out: this.flyOut }, vuses: [MATH], fragment: X.FLY_FS, fin: { px: vec4(screenCoordinate, 0, 0), td: texture(depth), tn: texture(normals), out: this.flyOut }, fuses: [MATH, X.STAR, X.MAGIC_FAR], transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }), 1)); }
  // where something small on dog i goes while she leaves or arrives: m is moved and made smaller; mid: its middle, if that is not where m has its origin
  shrink(i, m, mid = null) { const fx = this.fx?.[i]; if (!fx) return 1; const e = m.elements, c = mid ? new V3().copy(mid).applyMatrix4(m) : new V3(e[12], e[13], e[14]), { at, k } = fx.skin([c.x, c.y, c.z]), s = Math.max(0.001, 1 - k); for (let q = 0; q < 12; q++) if (q % 4 < 3) e[q] *= s; e[12] = at[0] + s * (e[12] - c.x); e[13] = at[1] + s * (e[13] - c.y); e[14] = at[2] + s * (e[14] - c.z); return s; }
  after() { for (const s of this.solids) { s.was.copy(s.now); s.matrix(s.now); if (this.fx?.[s.i]) { if (!s.mid) { s.o.geometry.computeBoundingSphere(); s.mid = s.o.geometry.boundingSphere.center.clone(); } this.shrink(s.i, s.now, s.mid); } if (s.fresh) { s.was.copy(s.now); s.fresh = false; } for (const [n, a] of [[s.now, 0], [s.was, 3]]) { const q = n.elements; for (let r = 0; r < 3; r++) s.M[a + r].set(q[r], q[r + 4], q[r + 8], q[r + 12]); } } this.dogs.forEach((d) => { const t = d.tongueMesh; t.o.visible = d.mouthOpen; const [k, w] = d.tongueNow, q = t.M[8]; q.set(k, w, d.licked ? d.licked[0] : k, d.licked ? d.licked[1] : w); d.licked = [k, w]; }); }

  /* how many strands each dog needs at this distance */
  choose(camera) {
    const px = get('lens').x, q = this.quality, eye = camera.position, vp = new M4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), c = new V3(); let n = 0, most = 0; this.nLong = 0;
    this.dogs.forEach((d, i) => {
      const m = d.place.position, r = Math.max(0.10, eye.distanceTo(c.set(m.x, m.y + 0.2, m.z)) - 0.30), want = clamp((px / r / 2850) * q.hairDensity, 0.012, 1), share = Math.min(1, (want * d.full) / d.count.short); let inside = false; for (let k = 0; k < 27 && !inside; k++) { c.set(m.x + ((k % 3) - 1) * 0.3, m.y + 0.02 + (Math.floor(k / 3) % 3) * 0.23, m.z + (Math.floor(k / 9) - 1) * 0.3).applyMatrix4(vp); inside = c.z < 1 && Math.abs(c.x) < 1.15 && Math.abs(c.y) < 1.15; } inside ||= r < 0.7;
      const k = inside ? Math.ceil(d.count.short * share) : 0; this.T[i].set(n, this.first[i], k, Math.min(Math.sqrt(d.full / Math.max(1, k)), 7) * q.hairWidth); n += k; most = Math.max(most, k); d.r = r; d.inside = inside;
      if (d.count.long) { const cl = inside ? Math.ceil(d.count.long * share) : 0; this.T[8].set(0, this.first[6 + i], cl, Math.min(Math.sqrt(d.count.long / q.hairShare / Math.max(1, cl)), 7) * q.hairWidth * 1.12); this.nLong = cl; most = Math.max(most, cl); }
    });
    this.dogs.forEach((d, i) => { const k = d.r < 7 && d.inside ? d.count.extra : 0; this.T[3 + i].set(n, this.first[3 + i], k, d.r < 1.9 ? 1 : 1.3); n += k; }); this.nShort = n; this.nCount = Math.ceil(most / 16) * 4;
    // Keep a steady sample in the disc even while the camera moves. Leave room in the same list for the loose hairs.
    const from = this.fx?.findIndex((x) => x?.leaving) ?? -1;
    this.nFur = 0;
    if (from >= 0) {
      const d = this.dogs[from], { short, long } = d.count;
      const limit = long ? 3 * Math.min(Math.floor(short / 2), long) : short;
      this.nFur = Math.min(limit, Math.floor(this.most / 3));
      const width = Math.min(7, Math.sqrt((d.full + long / q.hairShare) / Math.max(1, this.nFur))) * q.hairWidth;
      this.T[9].set(this.per, this.nFur, width, from);
    } else this.T[9].y = 0;
    const per = this.per, cs = this.dogs.map((d) => Math.min(per, d.count.short)); this.T[10].set(cs[0], cs[1], cs[2], Math.min(per, this.dogs[2].count.long)); this.T[11].set(...this.dogs.map((d, i) => Math.sqrt(d.full / cs[i])), Math.sqrt((this.dogs[2].count.long / q.hairShare) / this.T[10].w));
  }
  /* the picture of each coat from the sun */
  aim(sun) {
    const up = new V3(0, 1, 0), side = new V3(-sun.x, 0, -sun.z).normalize(), open = new V3(side.x * 0.60, 0.80, side.z * 0.60), R = 0.56, deep = 4.2; set('fill', open.x, open.y, open.z, 0);
    { const [x, y, z] = open.toArray(), S = Array.from({ length: 9 }, (_, k) => get('sh' + k)), k = [1, y, z, x, x * y, y * z, 3 * z * z - 1, x * z, x * x - y * y], at = (c) => Math.max(0, S.reduce((s, v, i) => s + v.getComponent(c) * k[i], 0)); set('fillCol', at(0) * 0.62, at(1) * 0.62, at(2) * 0.62, 0.62); }
    [sun.clone().normalize(), open].forEach((s, row) => { const right = new V3().crossVectors(up, s).normalize(), top = new V3().crossVectors(s, right); this.dogs.forEach((d, i) => { const c = d.place.position.clone().add(new V3(0, 0.20, 0)), line = (v, k, o) => [v.x * k, v.y * k, v.z * k, -v.dot(c) * k + o], o = slot.d0x + (row * 3 + i) * 3; F[o].set(...line(right, 1 / R, 0)); F[o + 1].set(...line(top, 1 / R, 0)); F[o + 2].set(...line(s, -1, deep - 0.7)); }); }); set('dInfo', (2 * R) / this.world.coatRes, deep, this.world.coatRes, 2 / this.world.coatRes);
  }
  moveKernels() { return [this.k.bend, this.k.smooth, this.k.swing, this.k.guides, this.k.shade]; }
  light(renderer) { if (this.nCount) renderer.compute(this.k.count, this.nCount); renderer.compute(this.k.fit); renderer.compute(this.k.reset); if (this.nShort) renderer.compute(this.k.short, this.nShort); if (this.nLong) renderer.compute(this.k.long, this.nLong);
    // Compile with one inactive strand on the first warm-up frame, behind the loading screen.
    if (this.nFur || (this.loose && !this.furReady)) { renderer.compute(this.k.fur, this.nFur || 1); this.furReady = true; }
    if (this.loose) renderer.compute(this.k.strays); renderer.compute(this.k.limit);
  }
}
import { slot } from '../engine/frame.js';
void vec3; void uvec3; void positionLocal; void normalLocal; void vertexIndex; void fx; void lib; void setRows;
