// The ground: one picture of heights, used by the graphics card and by the walking code alike, so paws and grass agree about where the ground is.
import * as THREE from 'three/webgpu'; import { texture } from 'three/tsl';
export const LAND = { size: 256, res: 1024 };        // metres, points along one side

/* smooth noise with the same lattice everywhere */
const hash = (x, y) => { let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663); h ^= h >>> 16; h = Math.imul(h, 0x7feb352d); h ^= h >>> 15; h = Math.imul(h, 0x846ca68b); h ^= h >>> 16; return (h >>> 8) / 16777216; };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10); const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
export const fbm = (x, y, n = 4) => { let a = 0.5, s = 0; for (let i = 0; i < n; i++) { s += a * noise(x, y); [x, y] = [1.6 * x + 1.2 * y + 7.13, -1.2 * x + 1.6 * y + 7.13]; a *= 0.5; } return s; };
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// the path that winds through the clearing: distance from its middle line, in metres
export const pathMid = (z) => 0.9 * Math.sin(z * 0.17 + 0.4) + 1.6 * Math.sin(z * 0.061 - 0.5) + 0.75;
export const pathDistance = (x, z) => Math.abs(x - pathMid(z)) / Math.hypot(1, 0.153 * Math.cos(z * 0.17 + 0.4) + 0.0976 * Math.cos(z * 0.061 - 0.5));
export function shape(x, z) {
  const r = Math.hypot(x * 0.92, z * 0.78), rim = ss(17, 60, r), far = ss(48, 120, r);
  let h = 1.15 * (fbm(x * 0.026 + 3.1, z * 0.026 + 8.7, 4) - 0.47) + 0.22 * (fbm(x * 0.16 + 11, z * 0.16 + 5, 3) - 0.44) + 0.035 * (noise(x * 1.3, z * 1.3) - 0.5) * 1.4;
  h += rim * (2.2 * fbm(x * 0.021 + 40, z * 0.021 + 17, 3) + 0.9) + far * 9 * fbm(x * 0.012 + 9, z * 0.012 + 77, 3);     // the clearing lies in a shallow bowl
  h -= 0.085 * ss(0.75, 0.18, pathDistance(x, z)) * ss(46, 30, Math.abs(z)); return h * ss(0, 3.4, Math.hypot(x, z) + 0.9); // level where the dogs first stand
}
export class Land {
  constructor(shape_ = shape) {
    const { size, res } = LAND, H = (this.H = new Float32Array(res * res)); for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) H[j * res + i] = shape_((i / (res - 1) - 0.5) * size, (j / (res - 1) - 0.5) * size);
    this.map = new THREE.DataTexture(H, res, res, THREE.RedFormat, THREE.FloatType); this.map.minFilter = this.map.magFilter = THREE.NearestFilter; this.map.needsUpdate = true; this.node = texture(this.map);
  }
  height(x, z) { // the same reckoning as land_height() below
    const { size, res } = LAND, u = Math.min(res - 1.001, Math.max(0, (x / size + 0.5) * (res - 1))), v = Math.min(res - 1.001, Math.max(0, (z / size + 0.5) * (res - 1))), i = u | 0, j = v | 0, a = u - i, b = v - j, H = this.H, k = j * res + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + res] * (1 - a) + H[k + res + 1] * a) * b;
  }
  normal(x, z, e = 0.12) { const dx = (this.height(x + e, z) - this.height(x - e, z)) / (2 * e), dz = (this.height(x, z + e) - this.height(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz); return [-dx / l, 1 / l, -dz / l]; }
}
export const LAND_WGSL = `
fn land_height(t: texture_2d<f32>, p: vec2<f32>) -> f32 { let u = clamp((p / ${LAND.size}.0 + 0.5) * ${LAND.res - 1}.0, vec2<f32>(0.0), vec2<f32>(${LAND.res - 1}.0 - 0.001)); let i = vec2<i32>(u); let q = fract(u); return mix(mix(textureLoad(t, i, 0).x, textureLoad(t, i + vec2<i32>(1, 0), 0).x, q.x), mix(textureLoad(t, i + vec2<i32>(0, 1), 0).x, textureLoad(t, i + vec2<i32>(1, 1), 0).x, q.x), q.y); }
fn land_normal(t: texture_2d<f32>, p: vec2<f32>) -> vec3<f32> { let e = 0.25; return normalize(vec3<f32>(land_height(t, p - vec2<f32>(e, 0.0)) - land_height(t, p + vec2<f32>(e, 0.0)), 2.0 * e, land_height(t, p - vec2<f32>(0.0, e)) - land_height(t, p + vec2<f32>(0.0, e)))); }
`;
// gusts that travel across the meadow: x z how hard and which way it blows, z 0 … 1 how gusty this place is right now
export const WIND_WGSL = `
fn wind_field(f: FP, p: vec3<f32>, way: vec2<f32>) -> vec3<f32> { let q = p.xz * 0.21 - way * 0.21; let g = smoothstep(0.30, 0.78, noise2(q) * 0.65 + noise2(q * 2.7 + 4.0) * 0.35); let a = (noise2(p.xz * 0.5 - way * 0.4) - 0.5) * 1.1; let d = F.wind.xy; let c = cos(a); let s = sin(a); return vec3<f32>(vec2<f32>(d.x * c - d.y * s, d.x * s + d.y * c) * F.wind.z * mix(0.22, 1.0, g), g); }
fn wind_at(f: FP, p: vec3<f32>, h: f32) -> vec3<f32> { return wind_field(f, p, F.wind2.xy); }
`;
