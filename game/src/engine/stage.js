// The renderer, the pictures it works on, the camera's numbers and the sun's shadow squares.
import * as THREE from 'three/webgpu'; import { uniform } from 'three/tsl';
import { F, set, get, setMatrix, slot } from './frame.js'; import { shaded, mesh, blank } from './gpu.js';
export const OUTPUTS = ['output', 'motion', 'normal', 'indirect'];
const V3 = THREE.Vector3;

export async function makeRenderer(canvas) {
  if (!navigator.gpu) throw new Error('nogpu'); const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }); if (!adapter) throw new Error('nogpu');
  const L = adapter.limits, most = (k, v) => Math.min(L[k], v), r = new THREE.WebGPURenderer({ canvas, antialias: false, powerPreference: 'high-performance', requiredLimits: { maxStorageBuffersPerShaderStage: most('maxStorageBuffersPerShaderStage', 10), maxStorageBufferBindingSize: most('maxStorageBufferBindingSize', 1073741824), maxBufferSize: most('maxBufferSize', 1073741824), maxColorAttachmentBytesPerSample: most('maxColorAttachmentBytesPerSample', 64) } });
  await r.init(); { const b = r.backend, own = b.hasCompatibility.bind(b); b.hasCompatibility = (n) => n === THREE.Compatibility.TEXTURE_COMPARE || own(n); } /* three.js turns the shadow lookup off on every Android phone; our shaders are written for it */ r.autoClear = false; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.sortObjects = true; r.info.autoReset = true; r.adapterInfo = adapter.info || {}; return r;
}
const depthTexture = (w, h, compare) => { const t = new THREE.DepthTexture(w, h, THREE.FloatType); t.format = THREE.DepthFormat; if (compare) t.compareFunction = THREE.LessEqualCompare; t.minFilter = t.magFilter = compare ? THREE.LinearFilter : THREE.NearestFilter; return t; };
const target = (w, h, o = {}) => { const { depth, ...rest } = o, t = new THREE.RenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: !!depth, generateMipmaps: false, ...rest }); if (depth) t.depthTexture = depth; return t; };
export { target, depthTexture };

export class Stage {
  constructor(renderer, q) {
    this.r = renderer; this.q = q; const c = (this.castRes = q.shadowRes); this.which = uniform(0);
    this.csm = target(c * 2, c * 2, { count: 0, depth: depthTexture(c * 2, c * 2, true) }); const k = (this.coatRes = q.coatRes);
    this.coatBody = target(k * 3, k * 2, { count: 0, depth: depthTexture(k * 3, k * 2) }); this.coatNear = target(k * 3, k * 2, { count: 0, depth: depthTexture(k * 3, k * 2) }); this.coatLayers = target(k * 3, k * 2);
    this.sun = new V3(); this.wide = q.cascades; this.pv = new THREE.Matrix4(); this.frame = 0; this.jitter = new THREE.Vector2(); this.fresh = true;
    this.wipe = new THREE.Scene(); this.wipe.add(mesh(blank(3), shaded({ vertex: 'fn wipe_vs(v: u32, i: u32, f: FP) -> mat4x4<f32> { let p = vec2<f32>(f32((v << 1u) & 2u), f32(v & 2u)) * 2.0 - 1.0; return mat4x4<f32>(vec4<f32>(p, 1.0, 1.0), vec4<f32>(0.0), vec4<f32>(0.0), vec4<f32>(0.0)); }', depthFunc: THREE.AlwaysDepth, side: THREE.DoubleSide }))); // empties one square
  }
  size(w, h) {
    if (this.w === w && this.h === h) return; this.w = w; this.h = h; this.main?.dispose(); const depth = depthTexture(w, h);
    this.main = new THREE.RenderTarget(w, h, { count: 4, type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, generateMipmaps: false }); this.main.depthTexture = depth;
    this.main.textures.forEach((t, i) => { t.name = OUTPUTS[i]; }); Object.assign(this.main.textures[1], { format: THREE.RGFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); Object.assign(this.main.textures[2], { type: THREE.UnsignedByteType }); this.fresh = true;
    this.over = new THREE.RenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: true, generateMipmaps: false }); this.over.textures[0] = this.main.textures[0]; this.over.depthTexture = depth; this.r.initRenderTarget(this.main); this.r.initRenderTarget(this.over); // the same picture and depth again, for things one can see through
  }
  /* everything the shaders want to know about the camera */
  camera(cam, jx = 0, jy = 0, sx = 0, sy = 0) { // j: which part of a pixel is looked at, s: slant of the picture when the eye moves across the lens (both in pixels)
    const { w, h } = this; cam.aspect = w / h; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); const P = cam.projectionMatrix.clone(), vp = new THREE.Matrix4().multiplyMatrices(P, cam.matrixWorldInverse), J = P.clone(); J.elements[8] += (2 * (jx + sx)) / w; J.elements[9] += (2 * (jy + sy)) / h; const vj = new THREE.Matrix4().multiplyMatrices(J, cam.matrixWorldInverse);
    const e = cam.matrixWorld.elements, t = Math.tan((cam.fov * Math.PI) / 360), p = cam.position; F[slot.cam].x = p.x; F[slot.cam].y = p.y; F[slot.cam].z = p.z; set('res', w, h, 1 / w, 1 / h); set('jit', (2 * jx) / w, (2 * jy) / h, this.jitter.x, this.jitter.y); this.jitter.set((2 * jx) / w, (2 * jy) / h);
    setMatrix('pv', this.fresh ? vp : this.pv); this.pv.copy(vp); setMatrix('vp', vp); setMatrix('vj', vj); setMatrix('iv', vj.clone().invert()); set('fwd', -e[8], -e[9], -e[10], 0); set('right', e[0] * t * (w / h), e[1] * t * (w / h), e[2] * t * (w / h), 0); set('up', e[4] * t, e[5] * t, e[6] * t, 0); set('lens', P.elements[5] * h * 0.5, this.frame % 4096, cam.near, cam.far); set('rnd', Math.random(), Math.random(), Math.random(), Math.random()); this.fresh = false;
  }
  /* four squares seen from the sun, laid around what the camera looks at */
  cascades(cam, focus, only = [0, 1, 2, 3]) {
    const s = this.sun, right = new V3().crossVectors(new V3(0, 1, 0), s).normalize(), top = new V3().crossVectors(s, right), fwd = new V3(-cam.matrixWorld.elements[8], 0, -cam.matrixWorld.elements[10]).normalize(), c = this.castRes, T = get('cTexel'), D = get('cFar');
    for (const i of only) { const R = this.wide[i], back = [70, 80, 110, 150][i], depth = back + [14, 26, 60, 110][i], C = i === 0 ? focus.clone() : i === 1 ? focus.clone().lerp(cam.position, Math.min(1, Math.max(0, (focus.distanceTo(cam.position) - 3) / 6))).addScaledVector(fwd, 1.2) : cam.position.clone().addScaledVector(fwd, R * (i === 3 ? 0.40 : 0.66)); const t = (2 * R) / c, x = Math.round(C.dot(right) / t) * t, y = Math.round(C.dot(top) / t) * t, z = C.dot(s); F[slot[`c${i}x`]].set(right.x / R, right.y / R, right.z / R, -x / R); F[slot[`c${i}y`]].set(top.x / R, top.y / R, top.z / R, -y / R); F[slot[`c${i}z`]].set(-s.x / depth, -s.y / depth, -s.z / depth, (z + back) / depth); T.setComponent(i, t); D.setComponent(i, depth); }
  }
  draw(scene, cam, rt, clear = false) { const r = this.r; r.setRenderTarget(rt); if (clear) r.clear(true, true, false); r.render(scene, cam); }
  castAll(scene, cam, only = [0, 1, 2, 3]) { const { csm, castRes: c, r } = this; r.setRenderTarget(csm); csm.viewport.set(0, 0, 2 * c, 2 * c); for (const i of only) { this.which.value = i; scene.traverse((o) => { if (o.isMesh) o.visible = !o.userData.off && (!o.userData.squares || o.userData.squares.includes(i)); }); const x = (i % 2) * c, y = (i >> 1) * c; csm.viewport.set(x, y, c, c); csm.scissor.set(x, y, c, c); csm.scissorTest = true; r.render(this.wipe, cam); r.render(scene, cam); } csm.scissorTest = false; }
}
void get;
