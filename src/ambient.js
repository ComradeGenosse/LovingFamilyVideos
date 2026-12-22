// Soft light from all round. The set itself, seen from where she stands, is boiled down to a few directions that each
// light her coat with their own shadows (fur.js), so she picks up the colours of the walls, the floor and the evening sky.
import * as THREE from 'three';
const TURN = Math.PI * (3 - Math.sqrt(5)), M = 24;
export const directions = (n) => Array.from({ length: n }, (_, i) => { const y = 1 - (2 * i + 1) / n, r = Math.sqrt(1 - y * y), a = i * TURN + 0.4; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
const SIDE = [[[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, 1]], [[0, 0, 1], [0, 1, 0]], [[0, 0, -1], [0, 1, 0]]].map(([f, u]) => ({ f, u, r: [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]] })); // six cube sides: forward, up, right
const tables = {}; const table = (n) => tables[n] || (tables[n] = (() => { // for every pixel of the cube: its direction, how much of the sphere it fills and which directions share it
  const D = directions(n), T = []; for (const s of SIDE) for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const a = ((i + 0.5) / M) * 2 - 1, b = ((j + 0.5) / M) * 2 - 1, l = Math.sqrt(1 + a * a + b * b), d = [0, 1, 2].map((k) => (s.f[k] + a * s.r[k] + b * s.u[k]) / l), w = D.map((e) => Math.exp(8 * (e[0] * d[0] + e[1] * d[1] + e[2] * d[2] - 1))), t = w.reduce((x, y) => x + y, 0); T.push({ d, o: 4 / (M * M) / l ** 3, w: w.map((v) => v / t) }); }
  return { D, T }; })());
function gather(at, n) { const { D, T } = table(n), out = D.map((d) => ({ d, c: [0, 0, 0] })); T.forEach((t, i) => { const L = at(i, t.d); for (let k = 0; k < n; k++) for (let c = 0; c < 3; c++) out[k].c[c] += L[c] * t.o * t.w[k]; }); return out; }
export const domeFrom = (fn, n = 16) => gather((i, d) => fn(d), n);
// looks round the set from a point (without her in it)
export class Ambient {
  constructor(renderer, scene, n = 14) { Object.assign(this, { r: renderer, scene, n }); this.rt = new THREE.WebGLRenderTarget(M, M, { type: THREE.FloatType }); this.cam = new THREE.PerspectiveCamera(90, 1, 0.12, 90); this.px = new Float32Array(M * M * 4); this.store = {}; }
  look(p, limit = 4) { const all = new Float32Array(6 * M * M * 3), v = new THREE.Vector3(), { r, cam } = this, auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true; cam.position.set(...p); SIDE.forEach((s, k) => { cam.up.set(...s.u); cam.lookAt(v.set(p[0] + s.f[0], p[1] + s.f[1], p[2] + s.f[2])); cam.updateMatrixWorld(true); r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, cam); r.readRenderTargetPixels(this.rt, 0, 0, M, M, this.px); for (let i = 0; i < M * M; i++) for (let c = 0; c < 3; c++) all[(k * M * M + i) * 3 + c] = Math.min(limit, this.px[i * 4 + c]); }); r.setRenderTarget(null); r.shadowMap.autoUpdate = auto; return gather((i) => [all[i * 3], all[i * 3 + 1], all[i * 3 + 2]], this.n); }
}
export const blend = (A, B, t) => A.map((a, i) => ({ d: a.d, c: a.c.map((v, k) => v + (B[i].c[k] - v) * t) }));

/* The floor she stands on: under and beside her it gets less of the light from all round, and the large lamp throws a soft shadow.
   Both are worked out with her coat (floor_light in fur.c) and laid over materials made with grounded(). */
const blank = new THREE.DataTexture(new Float32Array([1, 1]), 1, 1, THREE.RGFormat, THREE.FloatType); blank.needsUpdate = true;
const uGround = { value: blank }, uBox = { value: new THREE.Vector4(0, 0, 1, 0) };
export function shadeGround(data, n, x, z, size) { let t = uGround.value; if (t.image.width !== n) { t = uGround.value = new THREE.DataTexture(new Float32Array(n * n * 2), n, n, THREE.RGFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.LinearFilter; } t.image.data.set(data); t.needsUpdate = true; uBox.value.set(x, z, size, 1); }
export const clearGround = () => { uBox.value.w = 0; };
export function grounded(m, lamp = 1) { // lamp: which spot light is the large lamp (its ordinary hard shadow is left out)
  const f = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; m.onBeforeCompile = (s, r) => {
    if (f) f.call(m, s, r); s.uniforms.uGround = uGround; s.uniforms.uGroundBox = uBox; s.vertexShader = 'varying vec3 vGr;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vGr = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    const L = THREE.ShaderChunk.lights_fragment_begin, a = L.indexOf('NUM_SPOT_LIGHTS'), b = L.indexOf('RE_Direct( directLight', L.indexOf('getSpotLightInfo', a)), begin = L.slice(0, b) + `#if UNROLLED_LOOP_INDEX == ${lamp}\n getSpotLightInfo( spotLight, geometryPosition, directLight ); directLight.color *= gLight.y;\n #endif\n ` + L.slice(b);
    s.fragmentShader = 'varying vec3 vGr; uniform highp sampler2D uGround; uniform vec4 uGroundBox;\n' + s.fragmentShader.replace('#include <lights_fragment_begin>', 'vec2 gUv = (vGr.xz - uGroundBox.xy) / uGroundBox.z, gLight = vec2(1.0); { vec2 e = min(gUv, 1.0 - gUv); if (uGroundBox.w > 0.5 && min(e.x, e.y) > 0.0) gLight = mix(vec2(1.0), texture2D(uGround, gUv).xy, smoothstep(0.0, 0.06, min(e.x, e.y))); }\n' + begin).replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= gLight.x; reflectedLight.indirectSpecular *= gLight.x;');
  }; m.customProgramCacheKey = () => `${key} grounded ${lamp}`; return m;
}
