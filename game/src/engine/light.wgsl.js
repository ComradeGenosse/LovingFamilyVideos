// Shader pieces shared by everything that is lit.
import { slot } from './frame.js';
export const MATH = `
const PI: f32 = 3.14159265;
fn sat(x: f32) -> f32 { return clamp(x, 0.0, 1.0); }
fn sat3(x: vec3<f32>) -> vec3<f32> { return clamp(x, vec3<f32>(0.0), vec3<f32>(1.0)); }
fn hu(x: u32) -> u32 { var h = x; h ^= h >> 16u; h *= 0x7feb352du; h ^= h >> 15u; h *= 0x846ca68bu; h ^= h >> 16u; return h; }
fn h01(x: u32) -> f32 { return f32(hu(x) >> 8u) / 16777216.0; }
fn h2(x: u32) -> vec2<f32> { let a = hu(x); return vec2<f32>(f32(a & 65535u), f32(a >> 16u)) / 65536.0; }
fn h4(x: u32) -> vec4<f32> { return vec4<f32>(h2(x), h2(x + 0x9e3779b9u)); }
fn cell2(p: vec2<i32>) -> u32 { return hu((u32(p.x) * 73856093u) ^ (u32(p.y) * 19349663u)); }
fn ign(p: vec2<f32>) -> f32 { return fract(52.9829189 * fract(dot(p, vec2<f32>(0.06711056, 0.00583715)))); }
fn noise2(p: vec2<f32>) -> f32 { let i = vec2<i32>(floor(p)); let q = fract(p); let u = q * q * q * (q * (q * 6.0 - 15.0) + 10.0); return mix(mix(h01(cell2(i)), h01(cell2(i + vec2<i32>(1, 0))), u.x), mix(h01(cell2(i + vec2<i32>(0, 1))), h01(cell2(i + vec2<i32>(1, 1))), u.x), u.y); }
fn fbm2(p0: vec2<f32>, n: i32) -> f32 { var p = p0; var a = 0.5; var s = 0.0; for (var i = 0; i < n; i++) { s += a * noise2(p); p = mat2x2<f32>(1.6, 1.2, -1.2, 1.6) * p + 7.13; a *= 0.5; } return s; }
fn cell3(p: vec3<i32>) -> u32 { return hu((u32(p.x) * 73856093u) ^ (u32(p.y) * 19349663u) ^ (u32(p.z) * 83492791u)); }
fn noise3(p: vec3<f32>) -> f32 { let i = vec3<i32>(floor(p)); let q = fract(p); let u = q * q * (3.0 - 2.0 * q); let e = vec2<i32>(0, 1);
  return mix(mix(mix(h01(cell3(i)), h01(cell3(i + e.yxx)), u.x), mix(h01(cell3(i + e.xyx)), h01(cell3(i + e.yyx)), u.x), u.y), mix(mix(h01(cell3(i + e.xxy)), h01(cell3(i + e.yxy)), u.x), mix(h01(cell3(i + e.xyy)), h01(cell3(i + e.yyy)), u.x), u.y), u.z); }
fn turn(v: vec3<f32>, k: vec3<f32>, a: f32) -> vec3<f32> { let c = cos(a); let s = sin(a); return v * c + cross(k, v) * s + k * (dot(k, v) * (1.0 - c)); }
fn vogel(i: f32, n: f32, r: f32) -> vec2<f32> { let a = i * 2.39996323 + r; return vec2<f32>(cos(a), sin(a)) * sqrt((i + 0.5) / n); }
`;

export const SKYLIGHT = `
fn calm(c: vec3<f32>, k: f32) -> vec3<f32> { return mix(vec3<f32>(dot(c, vec3<f32>(0.30, 0.55, 0.15))) * vec3<f32>(1.03, 1.0, 0.96), c, k); } // less blue in the blue shade, so that the dogs keep the colours their owner approved
fn sky_light(f: FP, n: vec3<f32>) -> vec3<f32> { // light from the whole sky and the ground that falls on a surface (irradiance)
  return max(F.sh0.rgb + F.sh1.rgb * n.y + F.sh2.rgb * n.z + F.sh3.rgb * n.x + F.sh4.rgb * (n.x * n.y) + F.sh5.rgb * (n.y * n.z) + F.sh6.rgb * (3.0 * n.z * n.z - 1.0) + F.sh7.rgb * (n.x * n.z) + F.sh8.rgb * (n.x * n.x - n.y * n.y), vec3<f32>(0.0)); }
`;

// The sun's shadow: four squares of ground, each twice to four times as wide as the one before, side by side in one depth picture.
export const SUN = `
fn cas(f: FP, c: i32, p: vec3<f32>) -> vec3<f32> { let q = vec4<f32>(p, 1.0);
  if (c == 0) { return vec3<f32>(dot(F.c0x, q), dot(F.c0y, q), dot(F.c0z, q)); } if (c == 1) { return vec3<f32>(dot(F.c1x, q), dot(F.c1y, q), dot(F.c1z, q)); }
  if (c == 2) { return vec3<f32>(dot(F.c2x, q), dot(F.c2y, q), dot(F.c2z, q)); } return vec3<f32>(dot(F.c3x, q), dot(F.c3y, q), dot(F.c3z, q)); } // -1 … 1 across the square, depth 0 … 1
fn cas_pick(f: FP, p: vec3<f32>, edge: f32) -> vec4<f32> { for (var c = 0; c < 4; c++) { let q = cas(f, c, p); if (max(abs(q.x), abs(q.y)) < 1.0 - edge && q.z < 1.0) { return vec4<f32>(q, f32(c)); } } return vec4<f32>(0.0, 0.0, 0.0, -1.0); }
fn cas_uv(xy: vec2<f32>, c: f32) -> vec2<f32> { let t = vec2<f32>(c % 2.0, floor(c * 0.5)); return (vec2<f32>(xy.x, -xy.y) * 0.5 + 0.5 + t) * 0.5; }
// quick: four soft samples. For grass, hair and leaves, where every blade gets one answer
fn sun_quick(f: FP, sm: texture_depth_2d, ss: sampler_comparison, p: vec3<f32>, r: f32, bias: f32) -> f32 {
  let q = cas_pick(f, p, 0.02); if (q.w < 0.0) { return 1.0; } let tx = F.cTexel[i32(q.w)]; let px = 1.6 / 2048.0; var s = 0.0; let z = q.z - (bias + 1.6 * tx) / F.cFar[i32(q.w)]; /* the coarser the shadow picture, the further off it a thing has to be, or it shades itself */
  for (var i = 0.0; i < 4.0; i += 1.0) { s += textureSampleCompareLevel(sm, ss, cas_uv(q.xy + vogel(i, 4.0, r * 6.283) * px * 2.0, q.w), z); } return s * 0.25; }
// A dog asks for the shadow of the world 1.35 m closer to the sun than she is, so that she does not find her own there (her coat has a finer picture of that). Blocks that stand nearer are asked one by one
fn near_sun(f: FP, p: vec3<f32>) -> f32 { var lit = 1.0; let d = F.sun.xyz; for (var k = 0u; k < 8u; k++) { let a = (*f)[${slot.wall_0}u + k * 2u]; if (a.w < 0.5) { break; } let u = (a.xyz - p) / d; let v = ((*f)[${slot.wall_0}u + 1u + k * 2u].xyz - p) / d; let lo = min(u, v); let hi = max(u, v); let t0 = max(max(lo.x, max(lo.y, lo.z)), 0.0); let t1 = min(hi.x, min(hi.y, hi.z)); lit *= 1.0 - smoothstep(0.0, 0.012 + 0.022 * t0, t1 - t0) * step(t0, 1.35); } return lit; }
// fine: first looks how far away the thing is that casts the shadow, then blurs accordingly, as the size of the sun demands
fn sun_soft(f: FP, sm: texture_depth_2d, ss: sampler_comparison, p0: vec3<f32>, n: vec3<f32>, r: f32) -> f32 {
  var q = cas_pick(f, p0, 0.03); if (q.w < 0.0) { return 1.0; } let c = i32(q.w); let tx = F.cTexel[c]; let nl = sat(dot(n, F.sun.xyz)); let p = p0 + n * tx * (1.4 + 1.6 * (1.0 - nl)); q = vec4<f32>(cas(f, c, p), q.w);
  let depth = F.cFar[c]; let world = 2048.0 * tx * 0.5; let size = 0.011; let look = min(0.20, 26.0 * tx) / world; let dim = vec2<f32>(textureDimensions(sm)); var near = 0.0; var hits = 0.0; let z = q.z - 0.6 * tx / depth;
  for (var i = 0.0; i < 10.0; i += 1.0) { let u = cas_uv(q.xy + vogel(i, 10.0, r * 6.283) * look, q.w); let d = textureLoad(sm, vec2<i32>(u * dim), 0); if (d < z) { near += d; hits += 1.0; } }
  if (hits < 0.5) { return 1.0; } let gap = (z - near / hits) * depth; let wide = clamp(gap * size, 1.3 * tx, 30.0 * tx) / world; var s = 0.0;
  for (var i = 0.0; i < 14.0; i += 1.0) { s += textureSampleCompareLevel(sm, ss, cas_uv(q.xy + vogel(i, 14.0, r * 6.283 + 1.3) * wide, q.w), z); } return s / 14.0; }
`;

// What the coat of a dog does to sunlight: three pictures seen from the sun, one tile per dog: her bare body, her nearest hair, and how much hair lies in the first 2, 5, 13 and 30 mm behind it.
export const COAT_SHADE = `
fn coat_at(f: FP, d: u32, p: vec3<f32>) -> vec3<f32> { let q = vec4<f32>(p, 1.0); let b = ${slot.d0x}u + d * 3u; return vec3<f32>(dot((*f)[b], q), dot((*f)[b + 1u], q), dot((*f)[b + 2u], q)); } // -1 … 1, depth in metres. d: 0 1 2 the dogs from the sun, 3 4 5 the same from the open sky
fn coat_px(xy: vec2<f32>, d: u32, R: f32) -> vec2<f32> { return vec2<f32>((xy.x * 0.5 + 0.5 + f32(d % 3u)) * R, (0.5 - xy.y * 0.5 + f32(d / 3u)) * R); }
fn coat_od(l: vec4<f32>, dz: f32) -> f32 { if (dz <= 0.0) { return 0.0; } let e = vec4<f32>(0.0022, 0.0055, 0.0130, 0.0300); let s = vec4<f32>(0.0, 0.0022, 0.0055, 0.0130); return dot(l, clamp((vec4<f32>(dz) - s) / (e - s), vec4<f32>(0.0), vec4<f32>(1.0))); }
// share of the sun that gets to a place in the coat of dog d. kap: how much each hair takes away; slack: how far it may lie behind the skin before it counts as hidden
fn coat_sun(f: FP, tb: texture_depth_2d, tn: texture_depth_2d, tl: texture_2d<f32>, d: u32, p: vec3<f32>, j: vec2<f32>, kap: f32, slack: f32) -> f32 {
  let q = coat_at(f, d, p); if (max(abs(q.x), abs(q.y)) > 0.985) { return 1.0; } let R = f32(textureDimensions(tb).y) * 0.5; let mm = F.dInfo.x; let depth = F.dInfo.y; let c = coat_px(q.xy, d, R); var lit = 0.0; var tr = 0.0; let rb = 0.0040 / mm; let rh = 1.6 + 0.0011 / mm;
  for (var e = 0; e < 4; e++) { let o = array<vec2<f32>, 4>(vec2<f32>(-0.5, -0.4), vec2<f32>(0.6, -0.55), vec2<f32>(-0.35, 0.6), vec2<f32>(0.4, 0.45))[e];
    let a = vec2<i32>(c + (o + j * 0.6) * rb); lit += sat(1.0 - (q.z - textureLoad(tb, a, 0) * depth - slack) / 0.0025);
    let b = vec2<i32>(c + (o * 2.0 + j) * rh); let dz = q.z - textureLoad(tn, b, 0) * depth; tr += exp(-kap * coat_od(textureLoad(tl, b, 0), dz)); }
  return lit * tr * 0.0625; }
// how much of the open sky a place in the coat sees. First the body: eight directions around the middle of the light, each followed a little and a long way up; then the hair in between
fn sky_open(f: FP, tb: texture_depth_2d, d: u32, p: vec3<f32>, r: f32) -> f32 { let t = d + 3u; let q = coat_at(f, t, p); if (max(abs(q.x), abs(q.y)) > 0.80) { return 1.0; } let R = f32(textureDimensions(tb).y) * 0.5; let depth = F.dInfo.y; let c = coat_px(q.xy, t, R); var s = 0.0;
  for (var i = 0.0; i < 8.0; i += 1.0) { let o = vogel(i, 8.0, r * 6.283) * 1.05 / F.dInfo.x; var stop = 0.0; for (var k = 0; k < 2; k++) { let h = select(0.024, 0.100, k == 1); let z = textureLoad(tb, vec2<i32>(c + o * h), 0) * depth; stop = max(stop, sat((q.z - h - z) / (0.30 * h) + 0.25)); } s += 1.0 - stop; } return s * 0.125; }
fn coat_sky(f: FP, tn: texture_depth_2d, tl: texture_2d<f32>, d: u32, p: vec3<f32>, j: vec2<f32>, kap: f32) -> f32 { let t = d + 3u; let q = coat_at(f, t, p); if (max(abs(q.x), abs(q.y)) > 0.96) { return 1.0; } let R = f32(textureDimensions(tn).y) * 0.5; let depth = F.dInfo.y; let c = coat_px(q.xy, t, R); var tr = 0.0; let rh = 1.5 + 0.0013 / F.dInfo.x;
  for (var e = 0; e < 4; e++) { let o = array<vec2<f32>, 4>(vec2<f32>(-0.55, -0.35), vec2<f32>(0.40, -0.60), vec2<f32>(-0.45, 0.60), vec2<f32>(0.62, 0.38))[e]; let b = vec2<i32>(c + (o * 1.6 + j * 0.5) * rh); tr += exp(-kap * coat_od(textureLoad(tl, b, 0), q.z - textureLoad(tn, b, 0) * depth)); } return tr * 0.25; }
`;
