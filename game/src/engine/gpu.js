// Small helpers between three.js and hand-written WGSL.
import * as THREE from 'three/webgpu';
import { wgslFn, wgsl, storage, instanceIndex, vertexIndex, varyingProperty, Fn, mrt, vec4, globalId } from 'three/tsl';
import { fx, frameNode } from './frame.js';

export const SIZE = { uint: 1, float: 1, vec2: 2, uvec2: 2, vec4: 4, uvec4: 4 };
const ARRAY = { uint: Uint32Array, uvec2: Uint32Array, uvec4: Uint32Array, float: Float32Array, vec2: Float32Array, vec4: Float32Array };
// a list of numbers on the graphics card. from: a typed array, or how many entries it should have
export class Buf {
  constructor(type, from, { indirect = false } = {}) {
    const a = typeof from === 'number' ? new ARRAY[type](Math.ceil(from) * SIZE[type]) : from; this.type = type; this.count = a.length / SIZE[type]; this.bytes = a.byteLength;
    this.attr = indirect ? new THREE.IndirectStorageBufferAttribute(a, SIZE[type]) : new THREE.StorageBufferAttribute(a, SIZE[type]);
  }
  get rw() { return (this._rw ??= storage(this.attr, this.type, this.count)); }
  get ro() { return (this._ro ??= storage(this.attr, this.type, this.count).toReadOnly()); }
  get atomic() { return (this._at ??= storage(this.attr, this.type, this.count).toAtomic()); }
  touch() { this.attr.needsUpdate = true; }
}
const WG = { uint: 'u32', float: 'f32', vec2: 'vec2<f32>', uvec2: 'vec2<u32>', vec4: 'vec4<f32>', uvec4: 'vec4<u32>' };
export const RO = (t) => `ptr<storage, array<${WG[t]}>, read>`, RW = (t) => `ptr<storage, array<${WG[t]}>, read_write>`, AT = `ptr<storage, array<atomic<u32>>, read_write>`;

const libs = new Map(); // shared pieces of shader code, each turned into a node only once
export const lib = (code) => { if (!libs.has(code)) libs.set(code, wgsl(fx(code))); return libs.get(code); };
export const fn = (code, uses = []) => wgslFn(fx(code), uses.map(lib));

// a compute shader: `code` is one WGSL function whose first inputs are i (which item) and f (frame numbers)
export function kernel(code, inputs, count, { uses = [], size = 64 } = {}) {
  const k = fn(code, uses)({ i: instanceIndex, f: frameNode, ...inputs }).compute(count, [size]); k.name = /fn\s+(\w+)/.exec(code)[1]; return k;
}
/* a drawn thing made of WGSL: vertex() returns a mat4x4 whose first column is the place on screen; the other three arrive in fragment() as a, b, c.
   `more` is a second vertex function for four more: d, e, g, h. fragment() returns a mat4x4 as well: one column for every picture that is being drawn (see TARGETS in renderer.js) */
let serial = 0;
export function shaded({ vertex, more = null, vin = {}, vuses = [], fragment = null, fin = {}, fuses = [], outputs = ['output'], ...props }) {
  const m = new THREE.NodeMaterial(), n = serial++, A = ['a', 'b', 'c'].map((k) => varyingProperty('vec4', `v${k}${n}`)), vf = fn(vertex, vuses), M = more ? ['d', 'e', 'g', 'h'].map((k) => varyingProperty('vec4', `v${k}${n}`)) : [], mf = more && fn(more, vuses);
  m.vertexNode = Fn(() => { const I = { v: vertexIndex, i: instanceIndex, f: frameNode, ...vin }, r = vf(I).toVar(); A.forEach((q, k) => q.assign(r.element(k + 1))); if (mf) { const s = mf(I).toVar(); M.forEach((q, k) => q.assign(s.element(k))); } return r.element(0); })();
  if (fragment) { const ff = fn(fragment, fuses); const r = ff({ a: A[0], b: A[1], c: A[2], ...(more ? { d: M[0], e: M[1], g: M[2], h: M[3] } : {}), f: frameNode, ...fin }); m.fragmentNode = outputs.length > 1 ? mrt(Object.fromEntries(outputs.map((o, k) => [o, r.element(k)]))) : r.element(0); } else m.fragmentNode = vec4(0, 0, 0, 1);
  m.lights = false; m.fog = false; Object.assign(m, props); return m;
}
// geometry without corners of its own: the vertex shader makes them up. args: Buf with the numbers of an indirect draw
export function blank(vertices, instances = 1, args = null, offset = 0) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * vertices), 3)); /* never read, but three.js draws no more corners than this list has */ g.setDrawRange(0, vertices); g.instanceCount = instances; if (args) g.setIndirect(args.attr, offset); return g;
}
export function mesh(geometry, material, order = 0) { const m = new THREE.Mesh(geometry, material); m.frustumCulled = false; m.renderOrder = order; m.matrixAutoUpdate = false; return m; }
