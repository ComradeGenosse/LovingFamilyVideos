// The dogs on the graphics card. A port of the film's engine (native/fur.c, native/long.c), with real motion added:
//   dog_bend     muscles, eyelids, jaw, skeleton                         every point of every dog
//   dog_smooth   normals of the bent surface, with the sculpt's fine detail put back
//   dog_swing    a small spring at every point: the coat lags behind the body, sways in the wind and settles
//   hair_guides  Nara's long hair: 10 559 simulated guides of 8 joints, kept outside the body and above the ground
//   hair_short, hair_long   lay out and light every strand that can be seen
//   hair_shade   a thinner coat for shadows
//   hair_fur     a second set of strands for the spiral around the star
export const DOG_STRIDE = 128;                      // numbers (vec4) per dog in `D`, see herd.js
const D = 'ptr<uniform, array<vec4<f32>, 384>>', V4 = 'ptr<storage, array<vec4<f32>>, read>', V4W = 'ptr<storage, array<vec4<f32>>, read_write>', U1 = 'ptr<storage, array<u32>, read>', U2 = 'ptr<storage, array<vec2<u32>>, read>', U4 = 'ptr<storage, array<vec4<u32>>, read>', U4W = 'ptr<storage, array<vec4<u32>>, read_write>', AT = 'ptr<storage, array<atomic<u32>>, read_write>';

// `skin` holds four vec4 per point: place (w: size relative to the full dog), normal, place in the last frame (w: which guide of long hair grows here), swing of the coat
export const RIG = `
// the ground under a dog: the land, or what she stands on in the block room: rows 119 (which way she looks, height under her front, under her back) and 120 (1: use them; how much sky she sees)
fn dog_ground(D: ${D}, b: u32, land: texture_2d<f32>, p: vec2<f32>) -> f32 { let o = (*D)[b + 120u]; if (o.x < 0.5) { return land_height(land, p); } let g = (*D)[b + 119u]; return mix(g.w, g.z, smoothstep(-0.12, 0.04, dot(p - (*D)[b + 113u].xz, g.xy))); }
fn rig_row(D: ${D}, b: u32, q: vec4<u32>, r: u32) -> vec4<f32> { let w = unpack4x8unorm(q.z); let j = unpack4xU8(q.y); return (*D)[b + j.x * 3u + r] * w.x + (*D)[b + j.y * 3u + r] * w.y + (*D)[b + j.z * 3u + r] * w.z + (*D)[b + j.w * 3u + r] * w.w; }
`;
export const BEND = `fn dog_bend(i: u32, f: FP, D: ${D}, rest: ${V4}, info: ${U4}, at: ${U1}, muscle: ${U2}, skin: ${V4W}, land: texture_2d<f32>) -> void {
  let q = (*info)[i]; let b = ((q.w >> 24u) & 3u) * 128u; let R = (*rest)[i]; var p = R.xyz; let P = (*D)[b + 114u];
  for (var k = (*at)[i]; k < (*at)[i + 1u]; k++) { let m = (*muscle)[k]; let c = m.x & 255u; let w = (*D)[b + 96u + (c >> 2u)][c & 3u]; if (abs(w) > 1e-4) { p += w * P.x * vec3<f32>(unpack2x16snorm(m.x).y, unpack2x16snorm(m.y)); } }
  let lid = unpack2x16snorm(q.w).x * P.y; let par = (*D)[b + 108u];
  if (abs(lid) > 1e-4) { let L = (*D)[b + 111u]; let e = (*D)[b + 109u].xyz; let x = (*D)[b + 110u].xyz; let S = select(-1.0, 1.0, R.x > 0.0); let a = lid * select(select(L.w, L.z, S > 0.0), select(L.y, L.x, S > 0.0), lid > 0.0); let c = vec3<f32>(S * e.x, e.y, e.z); p = c + turn(p - c, vec3<f32>(x.x, S * x.y, S * x.z), a); }
  let ja = par.x * R.w; if (abs(ja) > 1e-5) { let c = cos(ja); let s = sin(ja); let y = p.y - par.y; let z = p.z - par.z; p.y = par.y + y * c - z * s; p.z = par.z + y * s + z * c; }
  let h = vec4<f32>(p, 1.0); var w = vec3<f32>(dot(rig_row(D, b, q, 0u), h), dot(rig_row(D, b, q, 1u), h), dot(rig_row(D, b, q, 2u), h));
  // what touches the ground is pressed flat instead of sinking in
  let g = dog_ground(D, b, land, w.xz); let m = 0.0045; let y = w.y - g; if (y < m) { w.y = g + m * exp((y - m) / m); }
  // Move the skin once. The next passes derive normals, whiskers, shadows and motion from it.
  var size = 1.0; let A = (*D)[b + 121u];
  if (A.w > 0.5) {
    let v = w - A.xyz; size = fx_size(D, b, length(v), (*D)[b + 123u].x); w = A.xyz + v * size;
    // The spring can briefly take her past full size. Press the paws against the floor again, with no crease as she settles.
    if (size > 1.0) {
      let pad = min(0.012, (size - 1.0) * 0.12);
      if (w.y < g + pad) { w.y = g + pad * exp((w.y - g - pad) / pad); }
    }
  }
  let old = select((*skin)[i * 4u].xyz, w, (*D)[b + 110u].w > 0.5); (*skin)[i * 4u + 2u] = vec4<f32>(old, (*skin)[i * 4u + 2u].w); (*skin)[i * 4u] = vec4<f32>(w, size); }`;

export const SMOOTH = `fn dog_smooth(i: u32, f: FP, D: ${D}, rest: ${V4}, info: ${U4}, tri: ${U1}, at: ${U1}, of_: ${U1}, skin: ${V4W}) -> void {
  let q = (*info)[i]; let b = ((q.w >> 24u) & 3u) * 128u; var n = vec3<f32>(0.0);
  for (var k = (*at)[i]; k < (*at)[i + 1u]; k++) { let t = (*of_)[k] * 3u; let p0 = (*skin)[(*tri)[t] * 4u].xyz; let c = cross((*skin)[(*tri)[t + 1u] * 4u].xyz - p0, (*skin)[(*tri)[t + 2u] * 4u].xyz - p0); let l = dot(c, c); if (l > 1e-26) { n += c / sqrt(sqrt(l)); } }
  n = n / max(length(n), 1e-12); let e = vec3<i32>(vec3<u32>(q.x, q.x >> 10u, q.x >> 20u) << vec3<u32>(22u)) >> vec3<u32>(22u); var d = vec3<f32>(e) / 511.0; let par = (*D)[b + 108u];
  if (dot(d, d) > 1e-6) { let ja = par.x * (*rest)[i].w; if (abs(ja) > 1e-5) { let c = cos(ja); let s = sin(ja); d = vec3<f32>(d.x, d.y * c - d.z * s, d.y * s + d.z * c); } let r = vec3<f32>(dot(rig_row(D, b, q, 0u).xyz, d), dot(rig_row(D, b, q, 1u).xyz, d), dot(rig_row(D, b, q, 2u).xyz, d)); n = normalize(n + r / max(1e-6, par.w)); }
  (*skin)[i * 4u + 1u] = vec4<f32>(n, 1.0); }`;

// The coat as springs. reg: part of the body; its own speed and looseness, as in the film (src/follow.js)
export const SWING = `fn dog_swing(i: u32, f: FP, D: ${D}, info: ${U4}, tint: ${U2}, skin: ${V4W}, state: ${V4W}) -> void {
  let dog = ((*info)[i].w >> 24u) & 3u; let b = dog * 128u; let t = (*tint)[i].y; let reg = (t >> 16u) & 7u; let P = (*skin)[i * 4u].xyz; let O = (*skin)[i * 4u + 2u].xyz; let n = (*skin)[i * 4u + 1u].xyz; let dt = clamp(F.sun.w, 0.004, 0.034);
  let K = array<vec3<f32>, 8>(vec3<f32>(34.0, 0.42, 0.35), vec3<f32>(15.0, 0.20, 1.0), vec3<f32>(14.2, 0.20, 1.0), vec3<f32>(13.4, 0.18, 1.0), vec3<f32>(22.0, 0.32, 0.6), vec3<f32>(14.6, 0.19, 1.1), vec3<f32>(18.0, 0.28, 0.7), vec3<f32>(30.0, 0.35, 0.4))[reg];
  var x = (*state)[i * 3u].xyz; var u = (*state)[i * 3u + 1u].xyz; let v0 = (*state)[i * 3u + 2u].xyz; let v1 = (P - O) / dt; let quiet = (*D)[b + 110u].w > 0.5;
  let a = clamp((v1 - v0) / dt, vec3<f32>(-26.0), vec3<f32>(26.0)); let W = wind_at(f, P, 0.35); let push = vec3<f32>(W.x, 0.0, W.y) * (0.9 + 0.5 * W.z);
  for (var s = 0; s < 3; s++) { let h = dt / 3.0; u += (-K.x * K.x * x - 2.0 * K.y * K.x * u - a * K.z + push * K.x * 0.075) * h; x += u * h; } let l = length(x); if (l > 0.020) { x *= 0.020 / l; u *= 0.6; }
  if (quiet) { x = vec3<f32>(0.0); u = vec3<f32>(0.0); } (*state)[i * 3u] = vec4<f32>(x, 0.0); (*state)[i * 3u + 1u] = vec4<f32>(u, 0.0); (*state)[i * 3u + 2u] = vec4<f32>(select(v1, vec3<f32>(0.0), quiet), 0.0); (*skin)[i * 4u + 3u] = vec4<f32>(x, 0.0); }`;

// Guides of long hair. shape: how the film drapes them for each posture, in the frame of the skin; state: 9 joints of [place], [place before], [way out of the coat; w of joint 0: length]
export const GUIDES = `fn hair_guides(i: u32, f: FP, D: ${D}, info: ${U4}, root: ${U1}, shape: ${V4}, skin: ${V4}, state: ${V4W}, land: texture_2d<f32>, n: u32) -> void {
  let v = (*root)[i]; let q = (*info)[v]; let b = ((q.w >> 24u) & 3u) * 128u; let r0 = rig_row(D, b, q, 0u).xyz; let r1 = rig_row(D, b, q, 1u).xyz; let r2 = rig_row(D, b, q, 2u).xyz; let X = normalize(vec3<f32>(r0.x, r1.x, r2.x)); let y0 = vec3<f32>(r0.y, r1.y, r2.y); let Y = normalize(y0 - X * dot(X, y0)); let Z = cross(X, Y);
  let P = (*skin)[v * 4u].xyz; let O = (*skin)[v * 4u + 2u].xyz; let w = (*D)[b + 112u]; let quiet = (*D)[b + 110u].w > 0.5; let dt = clamp(F.sun.w, 0.004, 0.034); let fr = dt * 60.0; let o = i * 27u; let flex = (*state)[o + 5u].w; let size = (*skin)[v * 4u].w; let k = (*D)[b + 108u].w / 0.66 * size;
  var prevT = P; var prev = P; (*state)[o + 1u] = vec4<f32>(select((*state)[o].xyz, P, quiet), 0.0); (*state)[o] = vec4<f32>(P, (*state)[o].w); (*state)[o + 2u] = vec4<f32>((*skin)[v * 4u + 1u].xyz, (*state)[o + 2u].w);
  let W = wind_at(f, P, 0.35);
  for (var j = 0u; j < 8u; j++) {
    var l = vec3<f32>(0.0); var u = vec3<f32>(0.0); for (var s = 0u; s < 4u; s++) { if (w[s] > 0.001) { let a = ((s * n + i) * 8u + j) * 2u; l += w[s] * (*shape)[a].xyz; u += w[s] * (*shape)[a + 1u].xyz; } }
    let T = P + (X * l.x + Y * l.y + Z * l.z) * k; let out = normalize(X * u.x + Y * u.y + Z * u.z); let e = o + 3u + j * 3u; let s = f32(j + 1u) / 8.0; var x = (*state)[e].xyz; let was = (*state)[e + 1u].xyz;
    if (quiet) { x = T; } else {
      let vel = (x - was) * pow(0.945, fr); let gust = vec3<f32>(W.x, 0.18 * W.z, W.y) * (0.6 + 0.8 * sin(F.cam.w * (3.1 + s) + P.x * 21.0 + P.z * 17.0 + s * 2.6)) * 1.05 * s;
      var y = x + vel + gust * dt * dt; let hold = 1.0 - pow(1.0 - mix(0.45, 0.085, sqrt(s)), fr); y = mix(y, T, hold);            // drawn back to how it hangs at rest, firmly at the root, loosely at the end
      let L = max(1e-4, distance(T, prevT)); y = prev + normalize(y - prev + vec3<f32>(0.0, 1e-7, 0.0)) * L;                       // hair does not stretch
      let under = dot(y - T, out) + 0.0025 * size + 0.006 * s * size; if (under < 0.0) { y -= out * under; }                                        // nor does it sink into her
      let g = dog_ground(D, b, land, y.xz) + 0.004; if (y.y < g) { y.y = g; } let far = y - T; let d = length(far); let most = (0.020 + 0.075 * s) * size; if (d > most) { y = T + far * (most / d); } x = y; }
    (*state)[e + 1u] = vec4<f32>(select((*state)[e].xyz, x, quiet), (*state)[e + 1u].w); (*state)[e] = vec4<f32>(x, 1.0); (*state)[e + 2u] = vec4<f32>(out, (*state)[e + 2u].w); prev = x; prevT = T; } }`;

/* ------------------------------------------------------------ strands -- */
// Light on one place of a strand: the film's formula (draw() in fur.c), with one sun and the light of the whole sky.
//   C colour, t direction, Nn way out of the coat, Nl the same tilted with the lock, V to the eye, sun how much sunlight arrives, open how far out of the coat (0 root … 1 tip)
export const HAIR_LIT = `
fn hair_tone(c: vec3<f32>) -> f32 { return dot(c, vec3<f32>(0.4, 0.5, 0.1)); }
fn hair_kap(lum: f32) -> f32 { return mix(0.50, 0.24, sat(lum * 1.4)); }
fn hair_lit(f: FP, C0: vec3<f32>, t: vec3<f32>, Nn: vec3<f32>, Nl: vec3<f32>, V: vec3<f32>, sun0: f32, open: f32, gl: f32, sky0: vec3<f32>, fil: f32, long: f32, thin: f32) -> vec3<f32> {
  let sky = calm(sky0, 0.45); let qf = calm(F.fillCol.rgb, 0.45);
  var C = C0; { let M = 1.0 / max(0.02, max(C.x, max(C.y, C.z))); let z = 0.28 * (1.0 - open); C *= mix(vec3<f32>(1.0), C * M, z); } let lum = hair_tone(C); let d = F.sun.xyz; let q = F.sunCol.rgb;
  let nd = dot(Nl, d); let md = dot(Nn, d); let tl = dot(t, d); let sn = sqrt(max(0.0, 1.0 - tl * tl)); let soft = sat(lum * 1.55 - 0.36);
  var sh = mix(sun0, sun0 * open, 0.55); sh = mix(sh, 0.62 * smoothstep(0.0, 0.25, sun0) + 0.38 * sh, 0.90 * soft * smoothstep(-0.55, 0.20, md) * sun0);
  let df = sat((nd + 0.30) / 1.30) * (0.56 + 0.44 * sn); let vd = -dot(d, V); let H = normalize(d + V); let th = dot(t, H); let fr = sat(md * 2.0 + 0.5); let s1 = pow(sat(1.0 - (th + 0.10) * (th + 0.10)), 46.0) * mix(0.32, 0.17, long); let s2 = pow(sat(1.0 - (th - 0.12) * (th - 0.12)), 9.0) * mix(0.42, 1.60, long);
  let tr = sn * (1.15 * pow(sat(vd), 5.0) + 0.45 * pow(sat(vd), 24.0)) * F.tune0.x; let E = sh; let cs = mix(sqrt(C), C, long);
  var col = q * (df * E) * C + q * E * (vec3<f32>(s1 * gl * fr) + cs * (s2 * gl * fr + tr));
  col += thin * q * sun0 * sat(0.12 - md) * 0.55 * vec3<f32>(1.0, 0.40, 0.24) * C;                         // through the ear
  // the open sky away from the sun is a wide light with shadows of its own; the rest of the sky fills in evenly
  { let e = F.fill.xyz; let ne = dot(Nl, e); let te = dot(t, e); let se = sqrt(max(0.0, 1.0 - te * te)); let deep = mix(fil * mix(0.45, 1.0, open), fil, 0.4 * soft); let He = normalize(e + V); let ue = dot(t, He); let fe = sat(dot(Nn, e) * 1.6 + 0.65); let s3 = pow(sat(1.0 - (ue + 0.08) * (ue + 0.08)), 20.0) * mix(0.30, 0.20, long); let s4 = pow(sat(1.0 - (ue - 0.10) * (ue - 0.10)), 6.0) * mix(0.34, 1.05, long);
    col += qf * deep * (sat((ne + 0.45) / 1.45) * (0.56 + 0.44 * se) * C * mix(1.0, 1.12, soft) + (vec3<f32>(s3) + cs * s4) * gl * fe * open); }
  let Lf = mix(1.0, open, 0.55 * (1.0 - 0.30 * soft)) * mix(0.42, 1.0, fil); col += sky * Lf * C * mix(1.0, 1.10, soft); col += sky * gl * 0.05 * open * (0.35 + 0.65 * sqrt(C)) * (1.0 - long * 0.3);
  return col * (1.0 + 0.24 * lum * lum) / PI; }
`;
const PACK = `
fn put_joint(o: ${U4W}, at: u32, p: vec3<f32>, w: f32, c: vec3<f32>, a: f32, d: vec3<f32>) { (*o)[at * 2u] = bitcast<vec4<u32>>(vec4<f32>(p, w)); (*o)[at * 2u + 1u] = vec4<u32>(pack2x16float(min(c.rg, vec2<f32>(6e4))), pack2x16float(vec2<f32>(min(c.b, 6e4), a)), pack2x16float(d.xy * 256.0), pack2x16float(vec2<f32>(d.z * 256.0, 0.0))); }
`;
export const STRANDS = PACK;

/* T: which strands to look at: (first item, first strand, how many, thickness) for each of the three dogs' coats and their whiskers;  out: joints, 4 per strand for short hair and 7 for longer */
// which strands can be seen, and with how many joints: 0 hidden, 1 four joints, 2 seven
export const SEEN = `
fn strand_seen(f: FP, p: vec3<f32>, nn: vec3<f32>, L: f32, lift: f32, seg: u32) -> u32 { let eye = F.cam.xyz - p; if (dot(nn, eye) < -(0.30 + 0.45 * lift) * length(eye)) { return 0u; } let cp = F.vp * vec4<f32>(p, 1.0); if (cp.w < 0.02) { return 0u; } let room = cp.w * 1.02 + L * 6.0; if (abs(cp.x) > room || abs(cp.y) > room) { return 0u; } let px = L * F.lens.x / cp.w; return select(1u, 2u, (seg > 5u && px > 9.0) || (px > 21.0 && seg > 2u)); }
`;
// one strand in sixteen is looked at first, to know how many there will be; if they are more than the lists hold, all three dogs get the same smaller share of slightly wider hairs
export const COUNT = `fn hair_count(i: u32, f: FP, T: ptr<uniform, array<vec4<f32>, 12>>, strand: ${U1}, tri: ${U1}, skin: ${V4}, est: ${AT}, D: ${D}) -> void { let q = i & 3u; let n = i >> 2u; let S = (*T)[select(q, 8u, q == 3u)]; if (f32(n) * 16.0 >= S.z) { return; } let o = (u32(S.y) + n) * 12u; let w0 = (*strand)[o]; let dog = (w0 >> 24u) & 3u; let t0 = (u32((*D)[dog * 128u + 114u].z) + (w0 & 0x1fffffu)) * 3u; let v0 = (*tri)[t0] * 4u; let k = (*D)[dog * 128u + 108u].w * (*skin)[v0].w; let L = unpack2x16float((*strand)[o + 3u]).x * k; let p = (*skin)[v0].xyz;
  if (q == 3u) { let cp = F.vp * vec4<f32>(p, 1.0); let room = max(cp.w, 0.0) * 1.02 + (L + 0.02) * 5.0; if (cp.w > -L && abs(cp.x) < room && abs(cp.y) < room && dot((*skin)[v0 + 1u].xyz, normalize(F.cam.xyz - p)) > -0.7) { atomicAdd(&(*est)[2], 1u); } return; }
  let c = strand_seen(f, p, (*skin)[v0 + 1u].xyz, L, unpack2x16float((*strand)[o + 4u]).x, (*strand)[o + 11u]); if (c > 0u) { atomicAdd(&(*est)[c - 1u], 1u); } }`;
export const FIT = `fn hair_fit(i: u32, f: FP, est: ${AT}, fit: ${V4W}, most: vec3<f32>) -> void { let n = vec3<f32>(f32(atomicExchange(&(*est)[0], 0u)), f32(atomicExchange(&(*est)[1], 0u)), f32(atomicExchange(&(*est)[2], 0u))) * 16.0; let a = 1.0 / max(1.0, max(n.x / (most.x * 0.96), n.y / (most.y * 0.96))); let b = 1.0 / max(1.0, n.z / (most.z * 0.96)); (*fit)[0] = vec4<f32>(a, 1.0 / sqrt(a), b, 1.0 / sqrt(b)); (*fit)[1] = vec4<f32>(n, 0.0); }`;
export const SHORT = (A, B) => `fn hair_short(i: u32, f: FP, T: ptr<uniform, array<vec4<f32>, 12>>, strand: ${U1}, tri: ${U1}, tint: ${U2}, skin: ${V4}, out: ${U4W}, cnt: ${AT}, fit: ${V4}, D: ${D}, sm: texture_depth_2d, ss: sampler_comparison, tb: texture_depth_2d, tn: texture_depth_2d, tl: texture_2d<f32>) -> void {
  var s = 0u; let fi = f32(i); loop { if (s > 5u) { return; } if (fi < (*T)[s].x + (*T)[s].z) { break; } s++; } if (fi < (*T)[s].x || (s < 3u && fi - (*T)[s].x >= (*T)[s].z * (*fit)[0].x)) { return; } let id = u32((*T)[s].y) + i - u32((*T)[s].x); let o = id * 12u; let w0 = (*strand)[o]; let ti = (w0 & 0x1fffffu); let dog = (w0 >> 24u) & 3u; let reg = (w0 >> 21u) & 7u;
  let t0 = (u32((*D)[dog * 128u + 114u].z) + ti) * 3u; let v0 = (*tri)[t0] * 4u; let k = (*D)[dog * 128u + 108u].w * (*skin)[v0].w; let v1 = (*tri)[t0 + 1u] * 4u; let v2 = (*tri)[t0 + 2u] * 4u; let B = unpack2x16unorm((*strand)[o + 1u]); let r0 = 1.0 - B.x - B.y; let a = (*skin)[v0].xyz; let e1 = (*skin)[v1].xyz - a; let e2 = (*skin)[v2].xyz - a; let p = a + e1 * B.x + e2 * B.y; let nn = (*skin)[v0 + 1u].xyz * r0 + (*skin)[v1 + 1u].xyz * B.x + (*skin)[v2 + 1u].xyz * B.y;
  let LW = unpack2x16float((*strand)[o + 3u]); let LG = unpack2x16float((*strand)[o + 4u]); let len = LW.x; let lift = LG.x; let L = len * k; let seg = (*strand)[o + 11u]; let fb = dog * 128u; let mode = (*D)[fb + 121u].w;
  let see = strand_seen(f, p, nn, L, lift, seg); if (see == 0u) { return; }
  let n = normalize(nn); let tab = unpack2x16float((*strand)[o + 2u]); var t = e1 * tab.x + e2 * tab.y; t = normalize(t - n * dot(t, n)); let b = cross(n, t); let cst = unpack2x16float((*strand)[o + 5u]) * 0.01; let nst = unpack2x16float((*strand)[o + 6u]); let wv = unpack2x16float((*strand)[o + 7u]); let wa = wv.x * 0.01; let ex = (*strand)[o + 10u]; let flex = unpack2x16float(ex).x; let occ = f32((ex >> 16u) & 255u) / 255.0; let lag = f32(ex >> 24u) / 15.0;
  // the springs of the skin around it bend the strand; how far depends on its own length and looseness
  let sw = (*skin)[v0 + 3u].xyz * r0 + (*skin)[v1 + 3u].xyz * B.x + (*skin)[v2 + 3u].xyz * B.y; let fxx = flex * L * L * 816.0; let ph = wv.y + F.cam.w * 2.3; let W = wind_at(f, p, 0.35); let fl = flex * L * (0.030 + 0.13 * W.z); var g = sw * fxx * (0.75 + 0.5 * lag) + vec3<f32>(sin(ph), 0.5 * sin(ph * 1.31 + 1.0), sin(ph * 0.83 + 2.0)) * fl; g.y -= LG.y * 0.01 * k;
  if (mode == 1.0) {
    let to = (*D)[fb + 121u].xyz - p;
    let lean = to - n * min(0.0, dot(to, n)); // comb toward the star without pressing the tips through the skin
    let r = h4(id * 5u + 3u);
    g += lean / max(length(to), 0.02) * (L * (*D)[fb + 125u].z * (0.52 + 0.16 * sin(F.cam.w * 70.0 + r.x * 40.0)));
  }
  let gm = length(g); let gx = 0.62 * L; if (gm > gx) { g *= gx / gm; }
  let more = see == 2u; let m = select(3u, 6u, more); var pt = array<vec3<f32>, 7>();
  for (var j = 0u; j <= m; j++) { let u = f32(j) / f32(m); let u2 = u * u; let uq = u * (0.35 * u + 0.65 * u2); let h = L * lift * (1.16 * u - 0.62 * u2) - select(0.0, L * 0.03, j == 0u); let fw = L * (0.84 * u + 0.08 * u2) + cst.y * k * uq; let sd = cst.x * k * uq + wa * k * sin(wv.y + u * 5.2) * u; pt[j] = p + n * h + t * fw + b * sd + g * u2; }
  let slotN = atomicAdd(&(*cnt)[select(1u, 6u, more)], 1u); if (slotN >= select(${A}u, ${B}u, more)) { return; } let base = select(slotN * 4u, ${A * 4}u + slotN * 7u, more);
  // light
  let rc = unpack4x8unorm((*strand)[o + 8u]); let tc = unpack4x8unorm((*strand)[o + 9u]); let cr = rc.xyz * rc.xyz; let ct = tc.xyz * tc.xyz; let Nl = normalize(n + b * nst.x + t * nst.y); let j2 = h2(id * 3u + 77u) * 2.0 - 1.0; let long = smoothstep(0.024, 0.045, len); let thin = select(0.0, 1.0, reg == 7u); let kf = select(mix(0.34, 1.0, smoothstep(0.005, 0.024, L)), 0.32, reg == 7u); /* a short coat lies flat: its hairs hardly stand in each other's light, or white muzzles turn grey in full sun */
  let scene = near_sun(f, p) * sun_quick(f, sm, ss, p + F.sun.xyz * 1.35, j2.x, 0.01); let s0 = scene * coat_sun(f, tb, tn, tl, dog, p + n * 0.0010, j2, hair_kap(hair_tone(cr)) * kf, 0.0022 + 0.0015 * L); let s2 = scene * coat_sun(f, tb, tn, tl, dog, pt[m] + n * 0.0010, j2, hair_kap(hair_tone(ct)) * kf, 0.0022 + 0.10 * L);
  let bare = mix(0.10, 1.0, sky_open(f, tb, dog, p + n * 0.006, j2.x)); let k0 = bare * coat_sky(f, tn, tl, dog, p + n * 0.0014, j2, hair_kap(hair_tone(cr)) * kf); let k2 = bare * coat_sky(f, tn, tl, dog, pt[m] + n * 0.0010, j2, hair_kap(hair_tone(ct)) * kf); let sky = sky_light(f, normalize(Nl + vec3<f32>(0.0, 0.12, 0.0))) * F.fillCol.w * dog_shelter(f, D, dog, p, Nl); let gl = tc.w; let root = (*skin)[v0 + 2u].xyz * r0 + (*skin)[v1 + 2u].xyz * B.x + (*skin)[v2 + 2u].xyz * B.y; let mv = p - root; let wid = LW.y * 0.001 * k * (*T)[s].w * select(1.0, (*fit)[0].y, s < 3u); let op = rc.w;
  for (var j = 0u; j <= m; j++) { let u = f32(j) / f32(m); let td = normalize(pt[min(m, j + 1u)] - pt[select(j - 1u, 0u, j == 0u)]); let open = mix(1.0 - occ, 1.0, sat(1.15 * u * (2.0 - u))); let c = hair_lit(f, mix(cr, ct, u), td, n, Nl, normalize(F.cam.xyz - pt[j]), mix(s0, s2, u * (1.6 - 0.6 * u)), open, gl, sky, mix(k0, k2, u * (1.6 - 0.6 * u)), 0.35 * long, thin);
    put_joint(out, base + j, pt[j], wid * (1.0 - 0.72 * u * u), c, op * (1.0 - 0.45 * u * u * u), mv); } }`;

/* Long strands follow the three guides at the corners of their triangle, gathered into locks, waving together, thin and see-through at the end (hang() in long.c) */
export const LONG = (first, C) => `fn hair_long(i: u32, f: FP, T: ptr<uniform, array<vec4<f32>, 12>>, strand: ${U1}, tri: ${U1}, skin: ${V4}, guide: ${V4}, out: ${U4W}, cnt: ${AT}, fit: ${V4}, D: ${D}, sm: texture_depth_2d, ss: sampler_comparison, tb: texture_depth_2d, tn: texture_depth_2d, tl: texture_2d<f32>) -> void {
  let fi = f32(i); if (fi >= (*T)[8].z * (*fit)[0].z) { return; } let id = u32((*T)[8].y) + i; let o = id * 12u; let w0 = (*strand)[o]; let ti = w0 & 0x1fffffu; let dog = (w0 >> 24u) & 3u; let t0 = (u32((*D)[dog * 128u + 114u].z) + ti) * 3u; let v0 = (*tri)[t0] * 4u; let k = (*D)[dog * 128u + 108u].w * (*skin)[v0].w; let v1 = (*tri)[t0 + 1u] * 4u; let v2 = (*tri)[t0 + 2u] * 4u; let B = unpack2x16unorm((*strand)[o + 1u]); let r0 = 1.0 - B.x - B.y;
  let p = (*skin)[v0].xyz * r0 + (*skin)[v1].xyz * B.x + (*skin)[v2].xyz * B.y; let LW = unpack2x16float((*strand)[o + 3u]); let L = LW.x * k;
  { let cp = F.vp * vec4<f32>(p, 1.0); if (cp.w < -L) { return; } let room = max(cp.w, 0.0) * 1.02 + (L + 0.02) * 5.0; if (abs(cp.x) > room || abs(cp.y) > room) { return; } }
  let N0 = normalize((*skin)[v0 + 1u].xyz * r0 + (*skin)[v1 + 1u].xyz * B.x + (*skin)[v2 + 1u].xyz * B.y); let gi = vec3<f32>((*skin)[v0 + 2u].w, (*skin)[v1 + 2u].w, (*skin)[v2 + 2u].w); if (min(gi.x, min(gi.y, gi.z)) < 0.5) { return; } let ga = (u32(gi.x) - 1u) * 27u; let gb = (u32(gi.y) - 1u) * 27u; let gc = (u32(gi.z) - 1u) * 27u;
  var g = array<vec3<f32>, 9>(); var gm = array<vec3<f32>, 9>(); var gd = array<vec3<f32>, 9>(); let Ra = (*guide)[ga].xyz; let Rb = (*guide)[gb].xyz; let Rc = (*guide)[gc].xyz;
  for (var j = 0u; j < 9u; j++) { let e = j * 3u; g[j] = ((*guide)[ga + e].xyz - Ra) * r0 + ((*guide)[gb + e].xyz - Rb) * B.x + ((*guide)[gc + e].xyz - Rc) * B.y; gm[j] = (*guide)[ga + e + 2u].xyz * r0 + (*guide)[gb + e + 2u].xyz * B.x + (*guide)[gc + e + 2u].xyz * B.y; gd[j] = ((*guide)[ga + e].xyz - (*guide)[ga + e + 1u].xyz) * r0 + ((*guide)[gb + e].xyz - (*guide)[gb + e + 1u].xyz) * B.x + ((*guide)[gc + e].xyz - (*guide)[gc + e + 1u].xyz) * B.y; } gm[0] = N0;
  { let V = normalize(F.cam.xyz - (p + g[5])); if (dot(gm[5], V) < -0.62 && dot(gm[2], V) < -0.62) { return; } } // hidden behind her
  let gl0 = (*guide)[ga + 2u].w * r0 + (*guide)[gb + 2u].w * B.x + (*guide)[gc + 2u].w * B.y; let reach = min(1.0, LW.x / max(1e-4, gl0)) * 8.0;
  let sw = unpack2x16float((*strand)[o + 2u]); let tr = unpack2x16float((*strand)[o + 4u]); let ins = unpack2x16float((*strand)[o + 5u]) * 0.01; let nst = unpack2x16float((*strand)[o + 6u]); let wv = unpack2x16float((*strand)[o + 7u]); let wa = wv.x * 0.01; let ex = (*strand)[o + 10u]; let sub2 = unpack2x16float(ex).x; let occ = f32((ex >> 16u) & 255u) / 255.0; let crimp = f32(ex >> 24u); let rise = tr.y * 0.01; let turns = tr.x;
  let slotN = atomicAdd(&(*cnt)[11], 1u); if (slotN >= ${C}u) { return; } let base = ${first}u + slotN * 13u; var pt = array<vec3<f32>, 13>(); var no = array<vec3<f32>, 13>(); var mv = array<vec3<f32>, 13>();
  for (var j = 0u; j < 13u; j++) { let u = f32(j) / 12.0; let x = u * reach; let c = min(7u, u32(x)); let q = x - f32(c); let q2 = q * q; let q3 = q2 * q; let A = g[select(c - 1u, 0u, c == 0u)]; let B1 = g[c]; let C1 = g[c + 1u]; let D1 = g[min(8u, c + 2u)];
    let at = A * (-0.5 * q + q2 - 0.5 * q3) + B1 * (1.0 - 2.5 * q2 + 1.5 * q3) + C1 * (0.5 * q + 2.0 * q2 - 1.5 * q3) + D1 * (-0.5 * q2 + 0.5 * q3); let dir = normalize(A * (-0.5 + 2.0 * q - 1.5 * q2) + B1 * (-5.0 * q + 4.5 * q2) + C1 * (0.5 + 4.0 * q - 4.5 * q2) + D1 * (-q + 1.5 * q2) + vec3<f32>(0.0, 1e-7, 0.0));
    var m = mix(gm[c], gm[c + 1u], q); m = normalize(m - dir * dot(m, dir)); let sj = cross(m, dir); let s62 = smoothstep(0.0, 0.62, u); let inA = 0.70 * s62 + 0.30 * u * u; let inB = 0.85 * smoothstep(0.0, 0.34, u) + 0.15 * u; let env = min(1.0, 2.4 * u); let ph = wv.y + turns * u; let wave = wa * k * env;
    pt[j] = p + at + sj * ((ins.x * inA + sw.y * inB + sw.x * u * (0.35 + 0.65 * u)) * k + wave * sin(ph)) + dir * ((ins.y * inA + sub2 * inB) * k) + m * (rise * k * u * (3.0 - 2.62 * u) + 0.01 * crimp * wave * sin(ph + 1.9)); no[j] = m; mv[j] = mix(gd[c], gd[c + 1u], q); }
  let rc = unpack4x8unorm((*strand)[o + 8u]); let tc = unpack4x8unorm((*strand)[o + 9u]); let cr = rc.xyz * rc.xyz; let ct = tc.xyz * tc.xyz; let j2 = h2(id * 3u + 77u) * 2.0 - 1.0; let scene = near_sun(f, p) * sun_quick(f, sm, ss, p + F.sun.xyz * 1.35, j2.x, 0.01); let kp = hair_kap(hair_tone(mix(cr, ct, 0.5)));
  let sa = scene * coat_sun(f, tb, tn, tl, dog, pt[3] + no[3] * 0.0010, j2, kp, 0.0045); let sb = scene * coat_sun(f, tb, tn, tl, dog, pt[7] + no[7] * 0.0010, j2, kp, 0.0045); let sc = scene * coat_sun(f, tb, tn, tl, dog, pt[11] + no[11] * 0.0010, j2, kp, 0.0045); let wid = LW.y * 0.001 * k * (*T)[8].w * (*fit)[0].w; let bare = mix(0.10, 1.0, sky_open(f, tb, dog, pt[6] + no[6] * 0.006, j2.x)); let ka = bare * coat_sky(f, tn, tl, dog, pt[3] + no[3] * 0.0010, j2, kp); let kb = bare * coat_sky(f, tn, tl, dog, pt[7] + no[7] * 0.0010, j2, kp); let kc = bare * coat_sky(f, tn, tl, dog, pt[11] + no[11] * 0.0010, j2, kp);
  for (var j = 0u; j < 13u; j++) { let u = f32(j) / 12.0; let td = normalize(pt[min(12u, j + 1u)] - pt[select(j - 1u, 0u, j == 0u)]); let m = normalize(no[j] - td * dot(no[j], td)); let Nl = normalize(m + cross(m, td) * nst.x + td * nst.y); let open = mix(1.0 - occ, 1.0, sat(1.15 * u * (2.0 - u))); let end = smoothstep(0.55, 1.06, u); let sun = select(mix(sb, sc, sat((u - 0.58) * 3.0)), mix(sa, sb, sat((u - 0.25) * 3.0)), u < 0.58);
    let ripple = 1.0 + 0.42 * 0.01 * max(0.0, crimp - 40.0) * sin(wv.y + turns * u + 1.9) * min(1.0, 2.4 * u); let sky = sky_light(f, normalize(Nl + vec3<f32>(0.0, 0.12, 0.0))) * F.fillCol.w * dog_shelter(f, D, dog, pt[j], Nl); let fil = select(mix(kb, kc, sat((u - 0.58) * 3.0)), mix(ka, kb, sat((u - 0.25) * 3.0)), u < 0.58); let c = hair_lit(f, mix(cr, ct, smoothstep(0.12, 1.0, u)), td, m, Nl, normalize(F.cam.xyz - pt[j]), sun, open, tc.w * min(1.0, 2.6 * u), sky, fil, 1.0, 0.0) * ripple;
    put_joint(out, base + j, pt[j], wid * (1.0 - 0.72 * end), c, rc.w * (1.0 - 0.85 * end) * min(1.0, 0.45 + 5.0 * u), mv[j]); } }`;

/* The disc is made of extra strands. T[9]: shadow budget, number of copies, width factor, dog.
   The list of roots is already mixed. Every third copy for Nara is one of her long hairs. */
export const FUR = (first, most) => `fn hair_fur(i: u32, f: FP, T: ptr<uniform, array<vec4<f32>, 12>>, strand: ${U1}, tri: ${U1}, skin: ${V4}, out: ${U4W}, cnt: ${AT}, D: ${D}) -> void {
  let sample = (*T)[9]; if (f32(i) >= sample.y) { return; }
  let dog = u32(sample.w); let b = dog * 128u; let C = (*D)[b + 121u].xyz; let W = (*D)[b + 123u]; let G = (*D)[b + 125u];
  if (W.x <= W.y || (*D)[b + 124u].w >= 1.0) { return; }
  let long = dog == 2u && i % 3u == 2u;
  let id = select(u32((*T)[dog].y) + i - select(0u, i / 3u, dog == 2u), u32((*T)[8].y) + i / 3u, long);
  // A few fly off first. Let the disc fill in as the star covers her, otherwise its near side hides her face.
  let gulp = (*D)[b + 127u]; let progress = (W.x - gulp.x) / gulp.z;
  let lot = h01(id * 7u + 1u); let when = 0.40 + 0.44 * pow(lot, 1.0 / 3.0);
  let show = select(smoothstep(when, when + 0.12, progress), mix(0.35, 1.0, smoothstep(0.4, 0.8, progress)), lot * sample.y < 320.0);
  if (show <= 0.0) { return; }
  let o = id * 12u; let t0 = (u32((*D)[b + 114u].z) + ((*strand)[o] & 0x1fffffu)) * 3u;
  let v0 = (*tri)[t0] * 4u; let v1 = (*tri)[t0 + 1u] * 4u; let v2 = (*tri)[t0 + 2u] * 4u;
  // Undo each corner's size before finding the root. Its turn must not change as she shrinks.
  let a = (*skin)[v0]; let b1 = (*skin)[v1]; let b2 = (*skin)[v2]; let p = (a.xyz - C) / a.w;
  let e1 = (b1.xyz - C) / b1.w - p; let e2 = (b2.xyz - C) / b2.w - p;
  let B = unpack2x16unorm((*strand)[o + 1u]); let root = p + e1 * B.x + e2 * B.y;
  let r = h4(id * 5u + 3u); let go = W.y + W.z * fx_turn(D, b, C + root, r.y); if (W.x <= go) { return; }
  let start = C + root * fx_size(D, b, length(root), go);
  let mid = fx_path(D, b, start, go, r, W.x);
  let away = distance(mid.xyz, C); let cp = F.vp * vec4<f32>(mid.xyz, 1.0);
  let fade = show * smoothstep(0.0, 0.03, (W.x - go) * G.w) * smoothstep(0.70, 1.10, away / max(F.star.w, 1e-4)) * smoothstep(0.35, 1.10, cp.w);
  if (fade <= 0.0) { return; }
  let slotN = atomicAdd(&(*cnt)[16], 1u); if (slotN >= ${most}u) { return; } let base = ${first}u + slotN * 7u;
  // Keep some of the original combing at takeoff. In orbit the line follows the path of the root.
  let tab = unpack2x16float((*strand)[o + 2u]); let LW = unpack2x16float((*strand)[o + 3u]); let k = (*D)[b + 108u].w;
  let axis = select(e1 * tab.x + e2 * tab.y, vec3<f32>(0.0, -1.0, 0.0), long);
  let tip = axis / max(length(axis), 1e-6) * min(0.05, LW.x * k) * mix(1.0, 0.15, mid.w);
  let eddy = fx_flow(mid.xyz - C, W.x * G.w * 1.5) * 0.28 * mid.w * (1.0 - mid.w) * min(1.0, 3.0 * away);
  let rc = unpack4x8unorm((*strand)[o + 8u]); let tc = unpack4x8unorm((*strand)[o + 9u]);
  let wide = LW.y * 0.001 * k * sample.z; let day = F.sunCol.rgb * 0.16 + F.fillCol.rgb * 0.25;
  var pt = array<vec4<f32>, 7>();
  for (var j = 0u; j < 7u; j++) {
    let u = f32(j) / 6.0; let P = fx_path(D, b, start, go, r, W.x + G.y * (u - 1.0));
    pt[j] = vec4<f32>(fx_bend(f, P.xyz + tip * u + eddy), P.w);
  }
  let v = pt[6].xyz - pt[0].xyz; let toward = dot(v / max(length(v), 1e-6), normalize(F.cam.xyz - pt[3].xyz));
  for (var j = 0u; j < 7u; j++) {
    let u = f32(j) / 6.0; let h = pt[j].w; let own = mix(rc.xyz * rc.xyz, tc.xyz * tc.xyz, u);
    let glow = G.x * pow(1.0 + 0.42 * toward * h, 3.0);
    let q = fx_colour(own * day, rc.w * (1.0 - 0.45 * u * u * u), own, (*D)[b + 126u].rgb, h, r, glow) * fade;
    put_joint(out, base + j, pt[j].xyz, wide * (1.0 - 0.5 * u * u), q.rgb, q.a, vec3<f32>(0.0));
  }
}`;

// How open the sky is above a dog: the ground and the grass take light from below, a dog standing close takes it from the side
export const SHELTER = `
fn dog_shelter(f: FP, D: ${D}, dog: u32, p: vec3<f32>, n: vec3<f32>) -> f32 { let h = p.y - (*D)[dog * 128u + 113u].y; var v = (*D)[dog * 128u + 120u].y * mix(0.42, 1.0, smoothstep(-0.02, 0.24, h)) * mix(1.0, 0.72, sat(-n.y) * smoothstep(0.35, 0.05, h));
  for (var e = 0u; e < 3u; e++) { if (e == dog || (*D)[e * 128u + 121u].w > 0.5) { continue; } let o = (*D)[e * 128u + 113u].xyz + vec3<f32>(0.0, 0.20, 0.0) - p; let l = length(o); v *= 1.0 - 0.55 * sat(0.045 / max(0.045, l * l)) * sat(dot(n, o / l) * 0.6 + 0.5) * smoothstep(0.75, 0.25, l); } return v; }
`;

// A thinner, wider coat, the same from every side, for the shadow pictures: 5 joints a strand
export const SHADE = `fn hair_shade(i: u32, f: FP, T: ptr<uniform, array<vec4<f32>, 12>>, strand: ${U1}, tri: ${U1}, skin: ${V4}, guide: ${V4}, out: ${V4W}, D: ${D}) -> void {
  let s = i / u32((*T)[9].x); let n = i % u32((*T)[9].x); let S = (*T)[select(s, 8u, s == 3u)]; let R = (*T)[10][s]; let o5 = i * 5u; if (f32(n) >= R) { for (var j = 0u; j < 5u; j++) { (*out)[o5 + j] = vec4<f32>(0.0); } return; } let o = (u32(S.y) + n) * 12u; let w0 = (*strand)[o]; let dog = (w0 >> 24u) & 3u; let t0 = (u32((*D)[dog * 128u + 114u].z) + (w0 & 0x1fffffu)) * 3u; let v0 = (*tri)[t0] * 4u; let k = (*D)[dog * 128u + 108u].w * (*skin)[v0].w; let v1 = (*tri)[t0 + 1u] * 4u; let v2 = (*tri)[t0 + 2u] * 4u; let B = unpack2x16unorm((*strand)[o + 1u]); let r0 = 1.0 - B.x - B.y; let a = (*skin)[v0].xyz; let e1 = (*skin)[v1].xyz - a; let e2 = (*skin)[v2].xyz - a; let p = a + e1 * B.x + e2 * B.y; let LW = unpack2x16float((*strand)[o + 3u]); let L = LW.x * k; let wide = LW.y * 0.001 * k * (*T)[11][s];
  if (s == 3u) { let gi = vec3<f32>((*skin)[v0 + 2u].w, (*skin)[v1 + 2u].w, (*skin)[v2 + 2u].w); if (min(gi.x, min(gi.y, gi.z)) < 0.5) { for (var j = 0u; j < 5u; j++) { (*out)[o5 + j] = vec4<f32>(0.0); } return; } let ga = (u32(gi.x) - 1u) * 27u; let gb = (u32(gi.y) - 1u) * 27u; let gc = (u32(gi.z) - 1u) * 27u; let gl0 = (*guide)[ga + 2u].w * r0 + (*guide)[gb + 2u].w * B.x + (*guide)[gc + 2u].w * B.y; let reach = min(1.0, LW.x / max(1e-4, gl0)) * 8.0; let rise = unpack2x16float((*strand)[o + 4u]).y * 0.01 * k;
    for (var j = 0u; j < 5u; j++) { let u = f32(j) / 4.0; let x = u * reach; let c = min(7u, u32(x)); let q = x - f32(c); let e = c * 3u; let A = ((*guide)[ga + e].xyz - (*guide)[ga].xyz) * r0 + ((*guide)[gb + e].xyz - (*guide)[gb].xyz) * B.x + ((*guide)[gc + e].xyz - (*guide)[gc].xyz) * B.y; let C = ((*guide)[ga + e + 3u].xyz - (*guide)[ga].xyz) * r0 + ((*guide)[gb + e + 3u].xyz - (*guide)[gb].xyz) * B.x + ((*guide)[gc + e + 3u].xyz - (*guide)[gc].xyz) * B.y; let m = (*guide)[ga + e + 2u].xyz; (*out)[o5 + j] = vec4<f32>(p + mix(A, C, q) + m * rise * u * (3.0 - 2.62 * u), wide * (1.0 - 0.6 * u)); } return; }
  let nn = normalize((*skin)[v0 + 1u].xyz * r0 + (*skin)[v1 + 1u].xyz * B.x + (*skin)[v2 + 1u].xyz * B.y); let tab = unpack2x16float((*strand)[o + 2u]); var t = e1 * tab.x + e2 * tab.y; t = normalize(t - nn * dot(t, nn)); let b = cross(nn, t); let LG = unpack2x16float((*strand)[o + 4u]); let cst = unpack2x16float((*strand)[o + 5u]) * 0.01; let flex = unpack2x16float((*strand)[o + 10u]).x; let sw = (*skin)[v0 + 3u].xyz; var g = sw * flex * L * L * 816.0; g.y -= LG.y * 0.01 * k;
  for (var j = 0u; j < 5u; j++) { let u = f32(j) / 4.0; let u2 = u * u; let uq = u * (0.35 * u + 0.65 * u2); (*out)[o5 + j] = vec4<f32>(p + nn * (L * LG.x * (1.16 * u - 0.62 * u2)) + t * (L * (0.84 * u + 0.08 * u2) + cst.y * k * uq) + b * (cst.x * k * uq) + g * u2, wide * (1.0 - 0.6 * u)); } }`;

/* ------------------------------------------------------------ drawing -- */
// one strand as a ribbon that faces the eye. Thinner than a pixel, it is drawn a pixel wide and lets the background through instead
export const HAIR_VS = (first, joints) => `fn hair_vs_${joints}(v: u32, i: u32, f: FP, J: ${U4}) -> mat4x4<f32> {
  let j = v >> 1u; let side = f32(v & 1u) * 2.0 - 1.0; let base = (${first}u + i * ${joints}u) * 2u; let e = base + j * 2u; let q = bitcast<vec4<f32>>((*J)[e]); let c = (*J)[e + 1u]; let pa = bitcast<vec4<f32>>((*J)[base + min(${joints - 1}u, j + 1u) * 2u]).xyz; let pb = bitcast<vec4<f32>>((*J)[base + select(j - 1u, 0u, j == 0u) * 2u]).xyz;
  var clip = F.vj * vec4<f32>(q.xyz, 1.0); let ca = F.vj * vec4<f32>(pa, 1.0); let cb = F.vj * vec4<f32>(pb, 1.0); var d = (ca.xy / max(ca.w, 0.01) - cb.xy / max(cb.w, 0.01)) * F.res.xy; d = d / max(length(d), 1e-4); let nrm = vec2<f32>(-d.y, d.x); let hw = q.w * F.lens.x / max(clip.w, 0.01); let w = max(hw, F.tune0.y); let al = unpack2x16float(c.y); let alpha = al.y * min(1.0, hw / w);
  let now = F.vp * vec4<f32>(q.xyz, 1.0); let mv = vec3<f32>(unpack2x16float(c.z), unpack2x16float(c.w).x) / 256.0 * F.tune0.z; let was = F.pv * vec4<f32>(q.xyz - mv, 1.0); clip = vec4<f32>(clip.xy + nrm * side * w * 2.0 / F.res.xy * clip.w, clip.zw);
  return mat4x4<f32>(clip, vec4<f32>(unpack2x16float(c.x), al.x, alpha), vec4<f32>(now.xy / now.w - was.xy / was.w, side, hw), vec4<f32>(h01(i * 1597u + ${first}u), 0.0, clip.w, f32(j) / ${joints - 1}.0)); }`;
export const HAIR_FS = `fn hair_fs(a: vec4<f32>, b: vec4<f32>, c: vec4<f32>, f: FP, px: vec4<f32>) -> mat4x4<f32> {
  let h = fract(ign(px.xy) + c.x * 7.0 + F.lens.y * 0.61803399 + F.rnd.x * F.tune0.w); if (a.w < h * 0.985 + 0.004) { discard; } // every hair throws its own dice, otherwise many thin ones behind each other never add up to a dense coat
  let round = 1.0 - 0.30 * b.z * b.z * smoothstep(0.6, 2.0, b.w); return mat4x4<f32>(vec4<f32>(a.rgb * round, 1.0), vec4<f32>(b.xy, 0.0, 1.0), vec4<f32>(0.5, 0.5, 0.0, 0.75), vec4<f32>(0.0)); }`;

export const SHADE_VS = `fn shade_vs(v: u32, i: u32, f: FP, J: ${V4}, per: f32) -> mat4x4<f32> { // seen from the sun, into the tile of its dog
  let j = v >> 1u; let side = f32(v & 1u) * 2.0 - 1.0; let all = u32(per) * 4u; let row = i / all; let base = (i % all) * 5u; let q = (*J)[base + j]; let s = (i % all) / u32(per); let col = select(s, 2u, s >= 2u); let dog = col + row * 3u; let pa = (*J)[base + min(4u, j + 1u)].xyz; let pb = (*J)[base + select(j - 1u, 0u, j == 0u)].xyz; let a = coat_at(f, dog, q.xyz); let d0 = coat_at(f, dog, pa).xy - coat_at(f, dog, pb).xy; let d = d0 / max(length(d0), 1e-6); let half = 0.5 * F.dInfo.z; let hw = q.w / F.dInfo.x; let w = max(hw, 0.6); let xy = a.xy + vec2<f32>(-d.y, d.x) * side * w * F.dInfo.w; let bad = q.w <= 0.0;
  let x = (xy.x * 0.5 + 0.5 + f32(col)) / 3.0 * 2.0 - 1.0; let y = xy.y * 0.5 + 0.5 - f32(row); return mat4x4<f32>(select(vec4<f32>(x, y, a.z / F.dInfo.y, 1.0), vec4<f32>(2.0, 2.0, 2.0, 1.0), bad), vec4<f32>(xy, a.z, min(1.0, hw / w)), vec4<f32>(f32(dog), h01(i * 1597u), 0.0, 0.0), vec4<f32>(0.0)); }`;
export const SHADE_NEAR = `fn shade_near(a: vec4<f32>, b: vec4<f32>, c: vec4<f32>, f: FP, px: vec4<f32>) -> mat4x4<f32> { if (max(abs(a.x), abs(a.y)) > 0.995 || a.w < fract(ign(px.xy) + b.y * 7.0)) { discard; } return mat4x4<f32>(); }`;
export const SHADE_LAYERS = `fn shade_layers(a: vec4<f32>, b: vec4<f32>, c: vec4<f32>, f: FP, px: vec4<f32>, tn: texture_depth_2d) -> mat4x4<f32> { if (max(abs(a.x), abs(a.y)) > 0.995) { discard; } let dz = a.z - textureLoad(tn, vec2<i32>(px.xy), 0) * F.dInfo.y; let w = a.w * 0.92; if (dz < 0.0022) { return mat4x4<f32>(vec4<f32>(w, 0.0, 0.0, 0.0), vec4<f32>(0.0), vec4<f32>(0.0), vec4<f32>(0.0)); } if (dz < 0.0055) { return mat4x4<f32>(vec4<f32>(0.0, w, 0.0, 0.0), vec4<f32>(0.0), vec4<f32>(0.0), vec4<f32>(0.0)); } if (dz < 0.013) { return mat4x4<f32>(vec4<f32>(0.0, 0.0, w, 0.0), vec4<f32>(0.0), vec4<f32>(0.0), vec4<f32>(0.0)); } return mat4x4<f32>(vec4<f32>(0.0, 0.0, 0.0, w), vec4<f32>(0.0), vec4<f32>(0.0), vec4<f32>(0.0)); }`;
// the bare body, into the tile of every dog (instance = tile), so that they shade each other
export const BODY_VS = `fn body_vs(v: u32, i: u32, f: FP, skin: ${V4}) -> mat4x4<f32> { let p = (*skin)[v * 4u].xyz; let a = coat_at(f, i, p); return mat4x4<f32>(vec4<f32>((a.x * 0.5 + 0.5 + f32(i % 3u)) / 3.0 * 2.0 - 1.0, a.y * 0.5 + 0.5 - f32(i / 3u), a.z / F.dInfo.y, 1.0), vec4<f32>(a, 0.0), vec4<f32>(0.0), vec4<f32>(0.0)); }`;
export const BODY_FS = `fn body_fs(a: vec4<f32>, b: vec4<f32>, c: vec4<f32>, f: FP) -> mat4x4<f32> { if (max(abs(a.x), abs(a.y)) > 1.0) { discard; } return mat4x4<f32>(); }`;
// into a square of the sun's own shadow picture: body and coat. `which`: the square
export const CAST_BODY = `fn cast_body(v: u32, i: u32, f: FP, skin: ${V4}, which: f32) -> mat4x4<f32> { let q = cas(f, i32(which), (*skin)[v * 4u].xyz); return mat4x4<f32>(vec4<f32>(q, 1.0), vec4<f32>(0.0), vec4<f32>(0.0), vec4<f32>(0.0)); }`;
export const CAST_HAIR = `fn cast_hair(v: u32, i: u32, f: FP, J: ${V4}, which: f32) -> mat4x4<f32> { let j = v >> 1u; let side = f32(v & 1u) * 2.0 - 1.0; let base = i * 5u; let q = (*J)[base + j]; let c = i32(which); let a = cas(f, c, q.xyz); let d0 = cas(f, c, (*J)[base + min(4u, j + 1u)].xyz).xy - cas(f, c, (*J)[base + select(j - 1u, 0u, j == 0u)].xyz).xy; let d = d0 / max(length(d0), 1e-6); let w = max(q.w * 1.5 / F.cTexel[c], 0.55) / 1024.0; return mat4x4<f32>(select(vec4<f32>(a.xy + vec2<f32>(-d.y, d.x) * side * w, a.z, 1.0), vec4<f32>(2.0, 2.0, 2.0, 1.0), q.w <= 0.0), vec4<f32>(0.0), vec4<f32>(0.0), vec4<f32>(0.0)); }`;
