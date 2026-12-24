// Prana's skin and fur, worked out strand by strand for every frame.
// three.js draws the scene; this small WebAssembly module (1) deforms her skin, (2) grows hair on it once,
// (3) works out how much light reaches into the coat, and (4) draws the strands, front to back, with true
// sub-pixel width. Build: npm run native  (needs clang + wasm-ld; the compiled copy is in src/furwasm.js)
#include <wasm_simd128.h>
typedef float f32; typedef unsigned int u32; typedef unsigned char u8; typedef signed char i8;
#define API __attribute__((visibility("default")))
#define IN static inline __attribute__((always_inline))
typedef struct { f32 x, y, z; } V3;

void *memset(void *d, int c, unsigned long n) { u8 *p = d; while (n--) *p++ = c; return d; }
void *memcpy(void *d, const void *s, unsigned long n) { u8 *p = d; const u8 *q = s; while (n--) *p++ = *q++; return d; }

/* ---------------------------------------------------------------- maths -- */
IN f32 mn(f32 a, f32 b) { return a < b ? a : b; }
IN f32 mx(f32 a, f32 b) { return a > b ? a : b; }
IN f32 cl(f32 x, f32 a, f32 b) { return x < a ? a : x > b ? b : x; }
IN f32 sat(f32 x) { return cl(x, 0.f, 1.f); }
IN f32 mix(f32 a, f32 b, f32 t) { return a + (b - a) * t; }
IN f32 ss(f32 a, f32 b, f32 x) { f32 t = sat((x - a) / (b - a)); return t * t * (3.f - 2.f * t); }
IN f32 sq(f32 x) { return __builtin_sqrtf(x); }
IN f32 fl(f32 x) { return __builtin_floorf(x); }
IN f32 ab(f32 x) { return __builtin_fabsf(x); }
IN V3 v3(f32 x, f32 y, f32 z) { V3 v = {x, y, z}; return v; }
IN V3 add(V3 a, V3 b) { return v3(a.x + b.x, a.y + b.y, a.z + b.z); }
IN V3 sub(V3 a, V3 b) { return v3(a.x - b.x, a.y - b.y, a.z - b.z); }
IN V3 mul(V3 a, f32 k) { return v3(a.x * k, a.y * k, a.z * k); }
IN V3 mad(V3 a, V3 b, f32 k) { return v3(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k); }
IN f32 dot(V3 a, V3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
IN V3 cross(V3 a, V3 b) { return v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
IN V3 norm(V3 a) { f32 l = dot(a, a); return l > 1e-20f ? mul(a, 1.f / sq(l)) : v3(0, 1, 0); }
IN V3 ld(const f32 *p, u32 i) { return v3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); }
IN f32 exp2_(f32 x) { if (x < -40.f) return 0.f; f32 f = fl(x), r = x - f; union { u32 i; f32 f; } u; u.i = (u32)((int)f + 127) << 23; return u.f * (1.f + r * (0.6931472f + r * (0.2402265f + r * (0.0555041f + r * 0.0096181f)))); }
IN f32 exp_(f32 x) { return exp2_(x * 1.4426950f); }
IN f32 log2_(f32 x) { union { f32 f; u32 i; } u; u.f = x; f32 e = (f32)((int)(u.i >> 23) - 127); u.i = (u.i & 0x7fffff) | 0x3f800000; f32 m = u.f; return e + (-2.153620718f + m * (3.047884161f + m * (-1.051875031f + m * 0.158248767f))) + 0.0004f; }
IN f32 pow_(f32 x, f32 p) { return x <= 1e-9f ? 0.f : exp2_(p * log2_(x)); }
IN f32 sin_(f32 x) { x *= 0.15915494f; x -= fl(x + 0.5f); f32 y = x * (8.f - 16.f * ab(x)); return y * (0.775f + 0.225f * ab(y)); } // any angle, within 0.1 %
IN f32 cos_(f32 x) { return sin_(x + 1.57079633f); }
IN u32 hs(u32 h) { h ^= h >> 16; h *= 0x7feb352du; h ^= h >> 15; h *= 0x846ca68bu; h ^= h >> 16; return h; }
IN f32 u01(u32 h) { return (f32)(h >> 8) * (1.f / 16777216.f); }
static u32 rs; IN f32 rnd(void) { rs = rs * 1664525u + 1013904223u; return u01(hs(rs)); }
IN u32 cell(int x, int y, int z) { return hs((u32)x * 73856093u ^ (u32)y * 19349663u ^ (u32)z * 83492791u); }
static f32 noise(f32 x, f32 y, f32 z) { // smooth value noise, -1 … 1
  f32 i = fl(x), j = fl(y), k = fl(z), u = x - i, v = y - j, w = z - k; int a = (int)i, b = (int)j, c = (int)k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
#define H(p, q, r) u01(cell(a + p, b + q, c + r))
  return mix(mix(mix(H(0, 0, 0), H(1, 0, 0), u), mix(H(0, 1, 0), H(1, 1, 0), u), v), mix(mix(H(0, 0, 1), H(1, 0, 1), u), mix(H(0, 1, 1), H(1, 1, 1), u), v), w) * 2.f - 1.f; }

/* --------------------------------------------------------------- memory -- */
extern u8 __heap_base; static u32 top;
API u32 alloc(u32 n) { if (!top) top = ((u32)&__heap_base + 63u) & ~63u; u32 p = top; top = (top + n + 63u) & ~63u; u32 need = (top + 65535u) >> 16, have = __builtin_wasm_memory_size(0); if (need > have && __builtin_wasm_memory_grow(0, need - have + 64) == (unsigned long)-1) return 0; return p; }
API u32 mark(void) { return top; }
API void release(u32 m) { top = m; }

/* ================================================================ skin -- */
typedef struct {
  int nv, nt; const f32 *rest, *fix; f32 *work; const u8 *si; const f32 *sw, *jaw, *lid; f32 *pos, *nor; const u32 *tri; const f32 *bones; const f32 *par;
} Skin; // par: jaw angle, hinge y z, eye centre xyz, eye axis xyz, lids: upper L R, lower L R
API u32 skin_size(void) { return sizeof(Skin); }
API void morph(f32 *w, int n, const u32 *id, const f32 *d, f32 k) { for (int i = 0; i < n; i++) { f32 *p = w + id[i] * 3; p[0] += d[i * 3] * k; p[1] += d[i * 3 + 1] * k; p[2] += d[i * 3 + 2] * k; } }
static void faces(const f32 *P, f32 *N, int nv, const u32 *T, int nt) {
  for (int i = 0; i < nv * 3; i++) N[i] = 0;
  for (int t = 0; t < nt; t++) { u32 a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; V3 p = ld(P, a), n = cross(sub(ld(P, b), p), sub(ld(P, c), p)); f32 l = dot(n, n); if (l < 1e-26f) continue; n = mul(n, 1.f / sq(sq(l))); f32 *q = N + a * 3; q[0] += n.x; q[1] += n.y; q[2] += n.z; q = N + b * 3; q[0] += n.x; q[1] += n.y; q[2] += n.z; q = N + c * 3; q[0] += n.x; q[1] += n.y; q[2] += n.z; }
  for (int i = 0; i < nv; i++) { V3 n = norm(ld(N, i)); N[i * 3] = n.x; N[i * 3 + 1] = n.y; N[i * 3 + 2] = n.z; }
}
API void mesh_normals(const f32 *P, f32 *N, int nv, const u32 *T, int nt) { faces(P, N, nv, T, nt); }
API void deform(const Skin *s) {
  const f32 *q = s->par, ja = q[0], hy = q[1], hz = q[2]; const V3 ec = v3(q[3], q[4], q[5]), ex = v3(q[6], q[7], q[8]); f32 *P = s->pos, *N = s->nor;
  for (int i = 0; i < s->nv; i++) {
    V3 p = ld(s->work, i); f32 l = s->lid[i];
    if (l != 0.f) { f32 S = s->rest[i * 3] > 0 ? 1.f : -1.f, a = l * (l > 0 ? (S > 0 ? q[9] : q[10]) : (S > 0 ? q[11] : q[12])); if (a != 0.f) { V3 c = v3(S * ec.x, ec.y, ec.z), k = v3(ex.x, S * ex.y, S * ex.z), v = sub(p, c); f32 co = cos_(a), si = sin_(a); V3 w = cross(k, v); f32 d = dot(k, v) * (1 - co); p = v3(c.x + v.x * co + w.x * si + k.x * d, c.y + v.y * co + w.y * si + k.y * d, c.z + v.z * co + w.z * si + k.z * d); } }
    f32 a = ja * s->jaw[i]; if (a != 0.f) { f32 c = cos_(a), n = sin_(a), y = p.y - hy, z = p.z - hz; p.y = hy + y * c - z * n; p.z = hz + y * n + z * c; }
    f32 x = 0, y = 0, z = 0; for (int k = 0; k < 4; k++) { f32 w = s->sw[i * 4 + k]; if (w <= 0) continue; const f32 *m = s->bones + s->si[i * 4 + k] * 12; x += w * (m[0] * p.x + m[1] * p.y + m[2] * p.z + m[3]); y += w * (m[4] * p.x + m[5] * p.y + m[6] * p.z + m[7]); z += w * (m[8] * p.x + m[9] * p.y + m[10] * p.z + m[11]); }
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
  }
  faces(P, N, s->nv, s->tri, s->nt);
  for (int i = 0; i < s->nv; i++) { // put back the fine detail of the sculpt that the mesh itself is too coarse to hold
    V3 d = ld(s->fix, i); if (dot(d, d) < 1e-8f) continue; f32 a = ja * s->jaw[i]; if (a != 0.f) { f32 c = cos_(a), n = sin_(a), y = d.y, z = d.z; d.y = y * c - z * n; d.z = y * n + z * c; }
    f32 x = 0, y = 0, z = 0; for (int k = 0; k < 4; k++) { f32 w = s->sw[i * 4 + k]; if (w <= 0) continue; const f32 *m = s->bones + s->si[i * 4 + k] * 12; x += w * (m[0] * d.x + m[1] * d.y + m[2] * d.z); y += w * (m[4] * d.x + m[5] * d.y + m[6] * d.z); z += w * (m[8] * d.x + m[9] * d.y + m[10] * d.z); }
    f32 l = 1.f / mx(1e-6f, q[13]); V3 n = norm(v3(N[i * 3] + x * l, N[i * 3 + 1] + y * l, N[i * 3 + 2] + z * l)); N[i * 3] = n.x; N[i * 3 + 1] = n.y; N[i * 3 + 2] = n.z;
  }
}

/* ============================================================= strands -- */
typedef struct {
  u32 v0, v1, v2; f32 b1, b2;     // where it is rooted: a triangle of skin and a place in it
  f32 ta, tb;                     // which way it is combed, in terms of that triangle's edges
  f32 len, wid, lift;             // length, half width (m), how far it stands off the skin
  f32 cs, ct;                     // pull toward the middle of its lock (m at the tip): sideways, along
  f32 ns, nt;                     // tilt of the lit normal, so each lock is shaded like a little rounded form
  f32 wa, wp;                     // waviness: amplitude (m), phase
  u8 root[4], tip[4];             // colours (square-rooted), opacity, gloss
  u8 seg, occ, reg, lag;          // segments, light lost near the skin, region and delay for follow-through
  f32 grav, flex;                 // droop (m at the tip), looseness
} Strand; // 88 bytes
API u32 strand_size(void) { return sizeof(Strand); }

// per-vertex coat description, 25 floats: tan3 white3 W len dens lift comb3 clump curl calm occ fly dark gloss reg flex wide mixw band (band: dark roots and pale tips, as on her back)
enum { F_TAN = 0, F_WHITE = 3, F_W = 6, F_LEN, F_DENS, F_LIFT, F_COMB, F_CLUMP = 13, F_CURL, F_CALM, F_OCC, F_FLY, F_DARK, F_GLOSS, F_REG, F_FLEX, F_WIDE, F_MIX, F_BAND, F_N };
API u32 coat_floats(void) { return F_N; }
API f32 grow_area(const f32 *P, const u32 *T, int nt, const u8 *own, const f32 *F, f32 *cdf) { double tot = 0; for (int t = 0; t < nt; t++) { if (own[t]) { u32 a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; V3 p = ld(P, a), n = cross(sub(ld(P, b), p), sub(ld(P, c), p)); tot += 0.5 * sq(dot(n, n)) * mn(F[a * F_N + F_DENS], mn(F[b * F_N + F_DENS], F[c * F_N + F_DENS])); } cdf[t] = (f32)tot; } return (f32)tot; }

typedef struct { V3 c; f32 d; u32 id; } Lock;
static Lock lock(V3 p, f32 s, u32 salt) { // nearest lock centre: jittered points on a grid
  f32 k = 1.f / s, x = p.x * k, y = p.y * k, z = p.z * k; int i = (int)fl(x), j = (int)fl(y), l = (int)fl(z); Lock b = {{0, 0, 0}, 99.f, 0};
  for (int c = -1; c < 2; c++) for (int a = -1; a < 2; a++) for (int e = -1; e < 2; e++) { u32 h = cell(i + e, j + a, l + c) + salt * 2654435761u; h = hs(h); f32 px = i + e + u01(h), py = j + a + u01(hs(h + 1)), pz = l + c + u01(hs(h + 2)), dx = px - x, dy = py - y, dz = pz - z, d = dx * dx + dy * dy + dz * dz; if (d < b.d) { b.d = d; b.c = v3(px * s, py * s, pz * s); b.id = h; } }
  b.d = sq(b.d); return b;
}
// Hairs that lie along one another share a tone: noise drawn out along the way the coat is combed gives fine streaks instead of round blotches. w: width, l: length of a streak (m)
static f32 streak(V3 p, V3 d, f32 w, f32 l) { f32 k = 1.f / w, s = 0; for (int i = -3; i <= 3; i++) { V3 q = mad(p, d, i * l * 0.2857f); s += noise(q.x * k, q.y * k, q.z * k); } return cl(s * 0.42f, -1.f, 1.f); }
IN u8 enc(f32 c) { return (u8)(sq(sat(c)) * 255.f + 0.5f); }
API int grow(const f32 *P, const f32 *N, const u32 *T, int nt, const f32 *F, const f32 *cdf, f32 tot, int K, u32 seed, f32 width, Strand *out) {
  rs = seed * 7919u + 17u; int t = 0, o = 0;
  for (int s = 0; s < K; s++) {
    f32 want = ((s + rnd()) / K) * tot; while (t < nt - 1 && cdf[t] < want) t++;
    f32 r1 = rnd(), r2 = rnd(); if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; } f32 r0 = 1 - r1 - r2; u32 a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; f32 f[F_N]; for (int k = 0; k < F_N; k++) f[k] = F[a * F_N + k] * r0 + F[b * F_N + k] * r1 + F[c * F_N + k] * r2;
    if (f[F_LEN] < 0.0004f) continue;
    V3 A = ld(P, a), e1 = sub(ld(P, b), A), e2 = sub(ld(P, c), A), p = mad(mad(A, e1, r1), e2, r2), n = norm(add(add(mul(ld(N, a), r0), mul(ld(N, b), r1)), mul(ld(N, c), r2)));
    Strand S; S.v0 = a; S.v1 = b; S.v2 = c; S.b1 = r1; S.b2 = r2;
    f32 base = f[F_LEN], fine = ss(0.030f, 0.010f, base), calm = f[F_CALM], pick = rnd(); int fly = pick < f[F_FLY];
    // locks within locks
    f32 s1 = mix(cl(0.30f * base + 0.0016f, 0.0021f, 0.0120f), 0.0022f, 0.f) * f[F_WIDE], s2 = s1 * 0.40f; Lock L1 = lock(p, s1, 1), L2 = lock(p, s2, 2);
    f32 lr = u01(hs(L1.id + 7)), lq = u01(hs(L1.id + 9)), sr = u01(hs(L2.id + 5));
    f32 lng = ss(0.018f, 0.032f, base), vary = mix(0.42f, 0.72f, lng); f32 len = base * (0.80f + 0.26f * rnd()) * mix(1.f, 1.01f - 0.5f * vary + vary * lr, 1.f - 0.6f * calm); // on long fur the tufts end at different heights, like shingles
    // comb direction with a slow drift, a turn shared by the lock and a little personal jitter
    V3 d = norm(v3(f[F_COMB], f[F_COMB + 1], f[F_COMB + 2])); f32 w = 0.15f * (1 - 0.7f * calm); d.x += w * noise(p.x * 24, p.y * 24, p.z * 24); d.y += w * noise(p.x * 24 + 7, p.y * 24, p.z * 24); d.z += w * noise(p.x * 24, p.y * 24 + 7, p.z * 24);
    d = norm(mad(d, n, -dot(d, n))); f32 sk = 0.60f * streak(p, d, mix(0.0017f, 0.0040f, lng), mix(0.013f, 0.034f, lng)) + 0.40f * streak(v3(p.x + 0.31f, p.y, p.z + 0.17f), d, mix(0.0009f, 0.0020f, lng), mix(0.010f, 0.024f, lng)); V3 sd = cross(n, d); f32 turn = (lq - 0.5f) * mix(0.42f, 0.95f, lng) * (1 - 0.6f * calm) + (sr - 0.5f) * 0.22f + (rnd() - 0.5f) * mix(0.22f, 0.16f, fine) + (fly ? (rnd() - 0.5f) * 1.0f : 0.f); d = norm(mad(d, sd, turn)); sd = cross(n, d);
    // combing in the triangle's own coordinates, so it follows every stretch and fold of the skin
    { f32 g11 = dot(e1, e1), g12 = dot(e1, e2), g22 = dot(e2, e2), h1 = dot(d, e1), h2 = dot(d, e2), D = g11 * g22 - g12 * g12; if (D < 1e-22f) continue; S.ta = (h1 * g22 - h2 * g12) / D; S.tb = (h2 * g11 - h1 * g12) / D; }
    V3 o1 = sub(L1.c, p), o2 = sub(L2.c, p); f32 k1 = f[F_CLUMP] * (fly ? 0.f : 1.f) * mix(0.45f, 1.f, ss(0.0035f, 0.0085f, base)), k2 = k1 * 0.75f;
    S.cs = dot(o1, sd) * k1 * 0.74f + dot(o2, sd) * k2 * 0.5f; f32 face = f[F_REG] < 0.5f ? 1.f - 0.6f * f[F_W] : 0.f; S.ct = dot(o1, d) * mix(k1 * 0.50f, mn(0.62f, k1 * 1.35f), face);
    f32 edge = sat(L1.d * 1.15f); { f32 tilt = mix(1.f, 0.60f, ss(0.020f, 0.010f, base)); S.ns = -dot(o1, sd) / s1 * 0.95f * k1 * tilt; S.nt = -dot(o1, d) / s1 * 0.45f * k1 * tilt; }
    if (fly) { len *= mix(1.10f + 0.36f * rnd(), 0.92f + 0.22f * rnd(), ss(0.012f, 0.030f, base)); } // single hairs outside the coat; on long fur they stay about as long as the rest
    S.len = len; S.lift = f[F_LIFT] * (0.74f + 0.40f * rnd()) * mix(1.01f, 0.80f + 0.42f * u01(hs(L1.id + 3)), 1.f - 0.7f * calm) * (fly ? 1.24f : 1.f) + (fly ? 0.06f : 0.f);
    S.wid = width * mix(1.f, 0.46f, fine) * mix(1.f, 0.74f, f[F_W] * (1.f - fine)) * mix(1.f, mix(0.86f, 0.70f, f[F_W]), f[F_REG] < 0.5f ? fine : 0.f) * (f[F_REG] > 6.5f ? 0.76f : 1.f) * (0.72f + 0.56f * rnd()) * (fly ? 0.62f : 1.f); // her white ruff is finer than the tan coat
    S.wa = f[F_CURL] * len * (0.5f + 0.7f * lr); S.wp = 6.283f * (lq + 0.12f * rnd());
    // colour: every hair is either tan or white near a marking, some fall in between; darker guard hairs and pale undercoat are mixed through
    f32 mixw = f[F_MIX] * ss(0.f, 0.09f, f[F_W]) * ss(1.f, 0.91f, f[F_W]), wq = f[F_W] + mixw * (rnd() - 0.5f) + 0.30f * mixw * noise(p.x * 160, p.y * 160, p.z * 160) + 0.16f * mixw * (lr - 0.5f), ww = ss(0.36f, 0.64f, wq); if (rnd() < 0.18f) ww = ss(0.05f, 0.95f, wq);
    f32 bd = f[F_BAND] * (1.f - ww), lt = f[F_REG] < 0.5f ? 0.42f + 0.16f * u01(hs(L1.id + 11)) : 0.30f + 0.40f * u01(hs(L1.id + 11)), tone = (1.f - 0.13f * (1 - 0.6f * calm) + 0.26f * (1 - 0.6f * calm) * rnd()) * mix(1.f, 0.90f + 0.20f * lt, 1 - 0.5f * calm) * mix(1.f, 0.78f + 0.44f * lt, bd * bd) * (f[F_REG] < 0.5f ? 0.89f + 0.22f * sr : 0.96f + 0.08f * sr), gu = rnd(), dark = f[F_DARK], cr[3], ct[3]; f32 sh = ss(0.0115f, 0.0065f, base) * (f[F_REG] < 0.5f ? 1.f : 0.f), wv = rnd(), wr = mix(0.97f, 0.66f + 0.24f * wv, sh), wt = mix(1.f, 0.80f + 0.24f * wv, sh); tone *= 1.f + sk * (f[F_REG] < 0.5f || f[F_REG] > 6.5f ? 0.20f : mix(0.26f, 0.37f, sat(f[F_BAND] * 1.6f)) + 0.30f * ww * lng); /* strongest along her back and in the long white ruff */ wt *= 1.f + mn(0.f, sk) * mix(0.10f, 0.20f, sh); const f32 dusk = mx(0.f, -sk);
    for (int k = 0; k < 3; k++) { f32 tn = f[F_TAN + k], wh = f[F_WHITE + k], rt = tn, tp = tn; static const f32 pale[3] = {0.88f, 0.66f, 0.41f}, deep[3] = {0.22f, 0.10f, 0.05f};
      if (gu < 0.16f * (1.f - calm) * sat(1.f - 2.2f * dark + 0.22f) * ss(0.09f, 0.22f, f[F_TAN + 1])) { rt = mix(tn, pale[k], 0.30f); tp = mix(tn, pale[k], 0.28f); } else if (gu > 1.f - dark * (1.f - ww)) { rt = tn * 0.72f; tp = mix(tn, deep[k], 0.62f); } else { rt = tn * mix(mix(0.90f, 0.62f, bd), 0.66f, face) * (k == 0 ? 1.02f : k == 1 ? 0.97f : 0.91f); tp = mix(mix(tn * 1.05f, pale[k], mix(0.08f, 0.50f * (0.55f + 0.60f * lt), bd)), mn(1.f, tn * (1.00f + 0.24f * lr)), face); }
      { f32 red = 1.f - dusk * (k == 0 ? 0.f : k == 1 ? 0.12f : 0.26f); rt *= red; tp *= red; } cr[k] = mix(rt, wh * wr, ww) * mix(tone, 1.f, 0.42f * ww); ct[k] = mix(tp, wh * wt, ww) * mix(tone, 1.f, 0.50f * ww); } // white hairs differ little from one another; short ones on the face let a little shade and skin show between them
    for (int k = 0; k < 3; k++) { S.root[k] = enc(cr[k]); S.tip[k] = enc(ct[k]); }
    S.root[3] = (u8)(255.f * (fly ? 0.62f : 0.94f)); { f32 q = rnd(); S.tip[3] = (u8)(255.f * sat(f[F_GLOSS] * (0.28f + 2.1f * q * q))); } // a few hairs catch the light, most hardly do
    S.seg = base < 0.0062f ? 2 : base < 0.019f ? 3 : 5; S.occ = (u8)(255.f * (fly ? 0.f : sat(f[F_OCC] * (0.80f + 0.42f * edge)))); S.reg = (u8)(f[F_REG] + 0.5f); { u32 v = r0 > r1 && r0 > r2 ? a : r1 > r2 ? b : c; S.reg = (u8)(F[v * F_N + F_REG] + 0.5f); }
    S.lag = (u8)(15.99f * sat(0.62f * lr + 0.38f * rnd())); S.grav = 3.1f * len * len * (1 - fine) * (0.7f + 0.6f * lr) * (fly ? 2.1f : 1.f); S.flex = f[F_FLEX] * (0.6f + 0.8f * lr) * (fly ? 1.12f : 1.f);
    out[o++] = S;
  }
  return o;
}

// An order in which hairs that stand side by side on the skin also lie side by side in store (first by the way the skin faces, then along a space-filling curve): shared light and speed both depend on it
IN u32 part3(u32 x) { x &= 511; x = (x | x << 16) & 0x30000ff; x = (x | x << 8) & 0x300f00f; x = (x | x << 4) & 0x30c30c3; return (x | x << 2) & 0x9249249; }
API void arrange(const Strand *S, int n, const f32 *P, const f32 *N, u32 *key, u32 *out, u32 *tmp) {
  for (int i = 0; i < n; i++) { const Strand *s = S + i; f32 r0 = 1.f - s->b1 - s->b2; V3 p = add(add(mul(ld(P, s->v0), r0), mul(ld(P, s->v1), s->b1)), mul(ld(P, s->v2), s->b2)), q = ld(N, s->v0); f32 x = ab(q.x), y = ab(q.y), z = ab(q.z); u32 f = x >= y && x >= z ? (q.x < 0) : y >= z ? 2 + (q.y < 0) : 4 + (q.z < 0);
    key[i] = f << 27 | part3((u32)((p.x + 0.6f) * 426.f)) | part3((u32)((p.y + 0.1f) * 426.f)) << 1 | part3((u32)((p.z + 0.8f) * 340.f)) << 2; out[i] = i; }
  for (int pass = 0; pass < 3; pass++) { static u32 c[1025]; int sh = pass * 10; for (int i = 0; i < 1025; i++) c[i] = 0; for (int i = 0; i < n; i++) c[(key[i] >> sh & 1023) + 1]++; for (int i = 0; i < 1024; i++) c[i + 1] += c[i]; for (int i = 0; i < n; i++) tmp[c[key[out[i]] >> sh & 1023]++] = out[i]; for (int i = 0; i < n; i++) out[i] = tmp[i]; }
}

/* =========================================================== the frame -- */
typedef struct { f32 type, px, py, pz, dx, dy, dz, r, g, b, dist, decay, cone, pen, deep, wrap; } Light; // type: 0 far away, 1 bulb, 2 spot;  deep: index of its depth map or -1
typedef struct {
  f32 vp[16]; f32 cam[3], pxscale; int W, H; f32 nearz, scale;            // camera; scale = size of the dog
  f32 sky[3], pad0, ground[3], pad1, up[3], pad2, rim[3], pad3;             // soft light from all round
  int nl, stride; f32 wmul, time;
  f32 lag[8 * 16 * 3];                                                     // follow-through offsets: region x delay
  f32 wind[3], gloss; f32 through, depthdark, soft, bias;
  f32 *floor; int fR; f32 fx, fz, fsize, fy;                                // how much soft light reaches the floor around her
  f32 tune[8];                                                             // looks: see furLook in fur.js
} Frame;
#define MAXL 48
static Frame Fr; static Light Li[MAXL];
API Frame *frame(void) { return &Fr; }
API Light *lights(void) { return Li; }
API u32 frame_size(void) { return sizeof(Frame); }

typedef struct { V3 p[8], t[8]; V3 N, T, S; int m; f32 L; } Curve;
IN int bend(const Strand *s, const f32 *P, const f32 *Nn, Curve *c) {
  V3 a = ld(P, s->v0), e1 = sub(ld(P, s->v1), a), e2 = sub(ld(P, s->v2), a); f32 r0 = 1.f - s->b1 - s->b2; V3 p = mad(mad(a, e1, s->b1), e2, s->b2), n = norm(add(add(mul(ld(Nn, s->v0), r0), mul(ld(Nn, s->v1), s->b1)), mul(ld(Nn, s->v2), s->b2)));
  V3 t = add(mul(e1, s->ta), mul(e2, s->tb)); f32 st = sq(dot(t, t)); t = mad(t, n, -dot(t, n)); t = norm(t); V3 b = cross(n, t); f32 k = Fr.scale, L = s->len * k; (void)st;
  const f32 *lg = Fr.lag + (s->reg * 16 + s->lag) * 3; f32 fx = s->flex * L * L * 816.f; V3 g = v3(lg[0] * fx, lg[1] * fx - s->grav * k, lg[2] * fx); f32 ph = s->wp + Fr.time * 1.7f, wv = s->flex * L * 0.055f; g.x += Fr.wind[0] * wv * sin_(ph); g.y += Fr.wind[1] * wv * sin_(ph * 1.31f + 1.f); g.z += Fr.wind[2] * wv * sin_(ph * 0.83f + 2.f);
  int m = s->seg; f32 q = 1.f / m; c->m = m; c->N = n; c->T = t; c->S = b; c->L = L;
  for (int j = 0; j <= m; j++) { f32 u = j * q, u2 = u * u, uq = u * (0.35f * u + 0.65f * u2) * 1.0f, h = L * s->lift * (1.16f * u - 0.62f * u2) - (j ? 0.f : L * 0.03f), f = L * (0.84f * u + 0.08f * u2) + s->ct * k * uq, sd = s->cs * k * uq + s->wa * k * sin_(s->wp + u * 5.2f) * u; c->p[j] = v3(p.x + n.x * h + t.x * f + b.x * sd + g.x * u2, p.y + n.y * h + t.y * f + b.y * sd + g.y * u2, p.z + n.z * h + t.z * f + b.z * sd + g.z * u2); }
  for (int j = 0; j <= m; j++) c->t[j] = norm(sub(c->p[j < m ? j + 1 : m], c->p[j ? j - 1 : 0]));
  return m;
}

/* ------------------------------------- how far light reaches into the coat -- */
#define NLAY 4
typedef struct { f32 x[4], y[4], w[4], z[4]; int R; f32 *body, *near, *lay; f32 mm, soft; } Deep; // rows map a point to pixels and to metres from the light; soft > 0: one of many directions that add up to soft light, its shadows blurred over that radius (m)
static Deep Dp[MAXL]; static const f32 LAYER[NLAY] = {0.0022f, 0.0055f, 0.0130f, 0.0300f};
API Deep *deep(int i) { return &Dp[i]; }
API u32 deep_bytes(int R) { return (u32)R * R * (2 + NLAY) * 4; }
IN int into(const Deep *d, V3 p, f32 *x, f32 *y, f32 *z) { f32 w = d->w[0] * p.x + d->w[1] * p.y + d->w[2] * p.z + d->w[3]; if (w < 1e-4f) return 0; w = 1.f / w; *x = (d->x[0] * p.x + d->x[1] * p.y + d->x[2] * p.z + d->x[3]) * w; *y = (d->y[0] * p.x + d->y[1] * p.y + d->y[2] * p.z + d->y[3]) * w; *z = d->z[0] * p.x + d->z[1] * p.y + d->z[2] * p.z + d->z[3]; return 1; }
IN void body_into(Deep *d, const f32 *P, int nv, const u32 *T, int nt, f32 *tmp) { // depth of the bare body from the light
  int R = d->R; for (int v = 0; v < nv; v++) if (!into(d, ld(P, v), tmp + v * 3, tmp + v * 3 + 1, tmp + v * 3 + 2)) tmp[v * 3] = -1e6f;
  if (d->soft > 0.f) { int r = (int)(0.0021f * Fr.scale / d->mm + 0.5f); r = r < 1 ? 1 : r > 3 ? 3 : r; for (int v = 0; v < nv; v++) { f32 x = tmp[v * 3], y = tmp[v * 3 + 1], z = tmp[v * 3 + 2]; if (x < r || y < r || x >= R - r || y >= R - r) continue; int u = (int)(x - 0.5f * (r - 1)), w = (int)(y - 0.5f * (r - 1)); for (int j = 0; j < r; j++) for (int k = 0; k < r; k++) { f32 *q = d->body + (w + j) * R + u + k; if (z < *q) *q = z; } } } // fine parts: every point fills a few pixels; nt then only counts the coarse triangles of the trunk
  for (int t = 0; t < nt; t++) {
    const f32 *a = tmp + T[t * 3] * 3, *b = tmp + T[t * 3 + 1] * 3, *c = tmp + T[t * 3 + 2] * 3; f32 x0 = mn(a[0], mn(b[0], c[0])), x1 = mx(a[0], mx(b[0], c[0])), y0 = mn(a[1], mn(b[1], c[1])), y1 = mx(a[1], mx(b[1], c[1])); if (x1 < 0 || y1 < 0 || x0 >= R || y0 >= R) continue;
    f32 D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); int i0 = (int)mx(0, fl(x0)), i1 = (int)mn(R - 1, fl(x1)), j0 = (int)mx(0, fl(y0)), j1 = (int)mn(R - 1, fl(y1)); f32 zm = mn(a[2], mn(b[2], c[2]));
    if (ab(D) < 1e-6f || (i1 - i0 < 2 && j1 - j0 < 2)) { for (int j = j0; j <= j1; j++) for (int k = i0; k <= i1; k++) { f32 *q = d->body + j * R + k; if (zm < *q) *q = zm; } continue; }
    f32 iD = 1.f / D; for (int j = j0; j <= j1; j++) for (int k = i0; k <= i1; k++) { f32 px = k + 0.5f - a[0], py = j + 0.5f - a[1], u = (px * (c[1] - a[1]) - (c[0] - a[0]) * py) * iD, v = ((b[0] - a[0]) * py - px * (b[1] - a[1])) * iD; if (u < -0.02f || v < -0.02f || u + v > 1.02f) continue; f32 z = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]); f32 *q = d->body + j * R + k; if (z < *q) *q = z; }
  }
}
API void deep_body(int i, const f32 *P, int nv, const u32 *T, int nt, f32 *tmp) { Deep *d = &Dp[i]; int R = d->R; for (int k = 0; k < R * R; k++) d->body[k] = 1e9f; body_into(d, P, nv, T, nt, tmp); }
API void deep_more(int i, const f32 *P, int nv, const u32 *T, int nt, f32 *tmp) { body_into(&Dp[i], P, nv, T, nt, tmp); } // another dog standing in the same light
// The same thinned-out set of hairs is drawn into the map of every light, so their shapes are worked out once: per hair [joints, opacity, half width, points …]
API int curves(const Strand *S, int K, const f32 *P, const f32 *N, int stride, f32 *out) {
  f32 *o = out; int n = 0; Curve c; for (int s = 0; s < K; s += stride) { const Strand *st = S + s; int m = bend(st, P, N, &c); *o++ = (f32)m; *o++ = 0.0039f * st->root[3] * stride; *o++ = st->wid * Fr.scale; for (int j = 0; j <= m; j++) { *o++ = c.p[j].x; *o++ = c.p[j].y; *o++ = c.p[j].z; } n++; } return n; }
API void deep_hair(int i, const f32 *Q, int n, int every) {
  Deep *d = &Dp[i]; int R = d->R; f32 k = Fr.scale; for (int q = 0; q < R * R; q++) d->near[q] = 1e9f; for (int q = 0; q < R * R * NLAY; q++) d->lay[q] = 0.f;
  for (int pass = 0; pass < 2; pass++) { const f32 *r = Q; for (int s = 0; s < n; s++) {
    int m = (int)r[0]; const f32 *h = r, *p = r + 3; r += 3 + 3 * (m + 1); if (s % every) continue; f32 x0, y0, z0; if (!into(d, v3(p[0], p[1], p[2]), &x0, &y0, &z0)) continue; if (x0 < 2 || y0 < 2 || x0 > R - 3 || y0 > R - 3) continue; { int q = (int)y0 * R + (int)x0; if (z0 > d->body[q] + 0.020f * k) continue; }
    f32 op = h[1] * every;
    for (int j = 1; j <= m; j++) {
      f32 x1, y1, z1; p += 3; into(d, v3(p[0], p[1], p[2]), &x1, &y1, &z1); f32 dx = x1 - x0, dy = y1 - y0, l = mx(ab(dx), ab(dy)); int e1 = (int)l + 1; if (e1 > 200) break; f32 q = 1.f / e1, u = (j - 0.5f) / m, wd = mn(1.f, 2.f * h[2] / d->mm * (1.f - 0.62f * u)) * op * mn(1.f, l * q + 0.15f);
      for (int e = 0; e < e1; e++) { f32 t = (e + 0.5f) * q, x = x0 + dx * t, y = y0 + dy * t, z = z0 + (z1 - z0) * t; if (x < 0 || y < 0 || x >= R || y >= R) continue; int g = (int)y * R + (int)x; if (!pass) { if (z < d->near[g]) d->near[g] = z; } else { f32 dz = z - d->near[g]; int b = dz < LAYER[0] ? 0 : dz < LAYER[1] ? 1 : dz < LAYER[2] ? 2 : 3; d->lay[g * NLAY + b] += wd; } }
      x0 = x1; y0 = y1; z0 = z1;
    } } }
}
IN f32 coat_od(const Deep *d, int g, f32 dz) { const f32 *l = d->lay + g * NLAY; f32 od = 0, a = 0; for (int k = 0; k < NLAY; k++) { if (dz >= LAYER[k]) { od += l[k]; a = LAYER[k]; } else return od + l[k] * (dz - a) / (LAYER[k] - a); } return od; }
IN f32 fall(const Light *q, V3 p, V3 *d) { // direction to a lamp and how much of it arrives, before any shadow
  if (q->type < 0.5f) { *d = v3(q->dx, q->dy, q->dz); return 1.f; } V3 v = v3(q->px - p.x, q->py - p.y, q->pz - p.z); f32 r2 = dot(v, v), r = sq(r2), a; v = mul(v, 1.f / r); a = 1.f / mx(pow_(r, q->decay), 0.01f); if (q->dist > 0) { f32 e = r / q->dist; e *= e; e = sat(1.f - e * e); a *= e * e; } if (q->type > 1.5f) a *= ss(q->cone, q->pen, -(v.x * q->dx + v.y * q->dy + v.z * q->dz)); *d = v; return a; }
// One sample of a soft light: (jx, jy) is this hair's own place inside the blur, so shadows between body parts fade softly; slope keeps a surface from shading itself
IN f32 reach1(const Deep *d, V3 p, f32 jx, f32 jy, f32 kap, f32 slack, f32 slope) {
  f32 x, y, z; if (!into(d, p, &x, &y, &z)) return 1.f; int R = d->R; f32 r = d->soft / d->mm; int i = (int)(x + jx * r), j = (int)(y + jy * r); f32 lit = 1.f;
  if (i >= 0 && j >= 0 && i < R && j < R) { f32 rl = sq(jx * jx + jy * jy) * d->soft; lit = sat(1.f - (z - d->body[j * R + i] - slack - (rl + 1.7f * d->mm) * slope) / (0.0040f * Fr.scale + 0.6f * rl)); if (lit <= 0.f) return 0.f; } // 1.7 pixels: the points of the skin are drawn that wide
  i = (int)(x + jx * 1.3f); j = (int)(y + jy * 1.3f); if (i < 0 || j < 0 || i >= R || j >= R) return lit; int g = j * R + i; f32 dz = z - d->near[g]; return dz <= 0.f || kap <= 0.f ? lit : lit * exp_(-kap * coat_od(d, g, dz));
}
// light coming up from the floor is dimmed where she keeps light from the floor
IN f32 from_floor(V3 p, V3 d) { if (!Fr.floor || d.y > -0.06f) return 1.f; f32 t = (p.y - Fr.fy) / -d.y, x = (p.x + d.x * t - Fr.fx) / Fr.fsize * Fr.fR, z = (p.z + d.z * t - Fr.fz) / Fr.fsize * Fr.fR; int i = (int)x, j = (int)z; return x < 0 || z < 0 || i >= Fr.fR || j >= Fr.fR ? 1.f : Fr.floor[j * Fr.fR + i]; }
static const f32 TAP[6][2] = {{0.18f, 0.30f}, {-0.62f, 0.12f}, {0.55f, -0.42f}, {-0.20f, -0.75f}, {0.86f, 0.28f}, {-0.42f, 0.80f}};
API void floor_light(f32 *ao, f32 *out, f32 *tmp) { // for every point of a square of floor: the share of soft light from above that gets past her, and the share of the large lamp; ao: the first one alone
  int R = Fr.fR; for (int j = 0; j < R; j++) for (int i = 0; i < R; i++) { V3 p = v3(Fr.fx + (i + 0.5f) * Fr.fsize / R, Fr.fy + 0.001f, Fr.fz + (j + 0.5f) * Fr.fsize / R); f32 a[2] = {1e-6f, 1e-6f}, b[2] = {1e-6f, 1e-6f}; u32 h = hs((u32)(j * R + i) + 91u); f32 c = cos_(6.283f * u01(h)), n = sin_(6.283f * u01(h));
    for (int l = 0; l < Fr.nl; l++) { const Light *q = Li + l; int e = (int)q->deep, g = q->type > 1.5f; if (e < 0 || Dp[e].soft <= 0.f || (q->type > 0.5f && !g)) continue; V3 d; f32 L = fall(q, p, &d); if (d.y < 0.05f || L <= 0.f) continue; f32 w = L * d.y * (0.35f * q->r + 0.5f * q->g + 0.15f * q->b), v = 0; for (int k = 0; k < 6; k++) v += reach1(&Dp[e], p, TAP[k][0] * c - TAP[k][1] * n, TAP[k][0] * n + TAP[k][1] * c, 0.35f, 0.f, 0.f); a[g] += w; b[g] += w * v * 0.16667f; }
    tmp[(j * R + i) * 2] = b[0] / a[0]; tmp[(j * R + i) * 2 + 1] = b[1] / a[1]; }
  for (int j = 0; j < R; j++) for (int i = 0; i < R; i++) for (int g = 0; g < 2; g++) { f32 a = 0; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { int u = i + x, v = j + y; u = u < 0 ? 0 : u >= R ? R - 1 : u; v = v < 0 ? 0 : v >= R ? R - 1 : v; a += tmp[(v * R + u) * 2 + g] * (x ? 1.f : 2.f) * (y ? 1.f : 2.f); } out[(j * R + i) * 2 + g] = a * 0.0625f; if (!g) ao[j * R + i] = a * 0.0625f; }
}
IN f32 reach(const Deep *d, V3 p, f32 jx, f32 jy, f32 kap, f32 slack, f32 sleek) { // share of the light that gets to a point; a long coat lying flat lets neighbouring hairs share it more evenly
  f32 x, y, z; if (!into(d, p, &x, &y, &z)) return 1.f; int R = d->R; f32 lit = 0; static const f32 ox[4] = {-0.5f, 0.6f, -0.35f, 0.4f}, oy[4] = {-0.4f, -0.55f, 0.6f, 0.45f}; f32 rad = 0.0060f * Fr.scale / d->mm;
  for (int k = 0; k < 4; k++) { int i = (int)(x + (ox[k] + jx * 0.6f) * rad), j = (int)(y + (oy[k] + jy * 0.6f) * rad); if (i < 0 || j < 0 || i >= R || j >= R) { lit += 1; continue; } lit += sat(1.f - (z - d->body[j * R + i] - slack) / (0.0030f * Fr.scale)); } lit *= 0.25f; if (lit <= 0.f) return 0.f;
  f32 tr = 0, sp = 1.1f + sleek * 0.0032f * Fr.scale / d->mm; for (int e = 0; e < 4; e++) { // average over a few neighbours, so light changes from lock to lock rather than from hair to hair
    int i = (int)(x + (ox[e] * 2.4f + jx) * sp), j = (int)(y + (oy[e] * 2.4f + jy) * sp); if (i < 0 || j < 0 || i >= R || j >= R) { tr += 1; continue; } int g = j * R + i; f32 dz = z - d->near[g]; if (dz <= 0) { tr += 1; continue; } const f32 *l = d->lay + g * NLAY; f32 od = 0, a = 0; for (int k = 0; k < NLAY; k++) { if (dz >= LAYER[k]) { od += l[k]; a = LAYER[k]; } else { od += l[k] * (dz - a) / (LAYER[k] - a); break; } } tr += exp_(-kap * od); }
  return lit * mix(tr * 0.25f, 1.f, 0.64f * sleek);
}

/* ------------------------------------------------------------- drawing -- */
static f32 *FB, *FZ, *F0; static const f32 *SZ; static f32 DARK, SOFT, BIAS; static int GW, GH;
IN void put(int g, f32 cov, f32 z, v128_t c) {
  v128_t q = wasm_v128_load(FB + g * 4); f32 A = wasm_f32x4_extract_lane(q, 3); if (A > 0.996f) return; f32 v = (SZ[g] - z) * SOFT + BIAS; if (v <= 0.f) return; if (v < 1.f) cov *= v;
  f32 a = cov * (1.f - A), dk = 1.f; if (A < 1e-5f) F0[g] = z; else { f32 e = z - F0[g]; if (e > 0 && e < 0.045f) dk = 1.f / (1.f + e * DARK * (1.f - e * 22.2f)); } // hair just behind other hair is a little darker; fur far behind is a different part of her
  FZ[g] += a * z; v128_t k = wasm_f32x4_make(a * dk, a * dk, a * dk, a); wasm_v128_store(FB + g * 4, wasm_f32x4_add(q, wasm_f32x4_mul(c, k)));
}
static void stroke(const f32 *a, const f32 *b, v128_t ca, v128_t cb) { // a, b: x, y, depth, half width, opacity
  int steep = ab(b[1] - a[1]) > ab(b[0] - a[0]); f32 m0 = steep ? a[1] : a[0], n0 = steep ? a[0] : a[1], m1 = steep ? b[1] : b[0], n1 = steep ? b[0] : b[1]; if (m1 < m0) { f32 t = m0; m0 = m1; m1 = t; t = n0; n0 = n1; n1 = t; const f32 *q = a; a = b; b = q; v128_t v = ca; ca = cb; cb = v; }
  int LM = steep ? GH : GW, LN = steep ? GW : GH, i0 = (int)__builtin_ceilf(mx(m0, 0.f) - 0.5f), i1 = (int)__builtin_ceilf(mn(m1, (f32)LM) - 0.5f) - 1; if (i1 < i0) return; f32 im = 1.f / (m1 - m0), sl = (n1 - n0) * im, hy = sq(1.f + sl * sl); v128_t dc = wasm_f32x4_sub(cb, ca);
  for (int i = i0; i <= i1; i++) {
    f32 t = (i + 0.5f - m0) * im, c = n0 + sl * (i + 0.5f - m0), hw = (a[3] + (b[3] - a[3]) * t) * hy, lo = c - hw, hi = c + hw; if (hi <= 0 || lo >= LN) continue; f32 z = a[2] + (b[2] - a[2]) * t, op = a[4] + (b[4] - a[4]) * t; v128_t col = wasm_f32x4_add(ca, wasm_f32x4_mul(dc, wasm_f32x4_splat(t))); int j0 = (int)mx(0.f, fl(lo)), j1 = (int)mn(LN - 1.f, fl(hi));
    for (int j = j0; j <= j1; j++) { f32 cov = mn(hi, j + 1.f) - mx(lo, (f32)j); if (cov > 0) put(steep ? i * GW + j : j * GW + i, mn(cov, 1.f) * op, z, col); }
  }
}
// the skin itself, lit exactly like the hair on it; thin parts (her ears) also let light through from the far side
API void light_skin(int n, const f32 *alb, const f32 *thin, const f32 *P, const f32 *N, f32 *out) {
  for (int i = 0; i < n; i++) { V3 p = ld(P, i), nn = ld(N, i); f32 h = 0.5f + 0.5f * (nn.x * Fr.up[0] + nn.y * Fr.up[1] + nn.z * Fr.up[2]), r = mix(Fr.ground[0], Fr.sky[0], h), g = mix(Fr.ground[1], Fr.sky[1], h), b = mix(Fr.ground[2], Fr.sky[2], h);
    for (int l = 0; l < Fr.nl; l++) { const Light *q = Li + l; V3 d; f32 a = fall(q, p, &d); if (a * (q->r + q->g) < 0.004f) continue; f32 md = dot(nn, d); int de = (int)q->deep;
      if (de >= 0 && Dp[de].soft > 0.f) { // soft light
        a *= from_floor(p, d); f32 up2 = mx(0.f, 1.f - md * md), tg = mn(3.f, sq(up2) / mx(0.12f, ab(md))); u32 h = hs((u32)i * 31u + (u32)l); f32 jx = u01(h) * 1.6f - 0.8f, jy = u01(hs(h)) * 1.6f - 0.8f; V3 pp = mad(p, nn, 0.0015f * Fr.scale);
        if (md > -0.10f) { f32 e = a * mx(0.f, (md + 0.10f) / 1.10f) * reach1(&Dp[de], pp, jx, jy, 0.24f, 0.003f * Fr.scale, tg); r += q->r * e; g += q->g * e; b += q->b * e; }
        if (thin[i] > 0.02f && md < 0.12f) { a *= sat(0.12f - md) * reach1(&Dp[de], p, 0, 0, 0.f, 0.017f * Fr.scale, 0.f) * thin[i] * 0.20f; r += q->r * a; g += q->g * a * 0.36f; b += q->b * a * 0.20f; }
        continue; }
      if (md > 0.f) { f32 e = a * md * (q->deep >= 0 ? 0.25f * reach(&Dp[(int)q->deep], mad(p, nn, 0.0015f * Fr.scale), 0, 0, 0.f, 0.004f * Fr.scale, 0.f) + 0.75f * reach(&Dp[(int)q->deep], mad(p, nn, 0.0015f * Fr.scale), 0, 0, 0.30f, 0.004f * Fr.scale, 0.f) : 1.f); r += q->r * e; g += q->g * e; b += q->b * e; }
      if (thin[i] > 0.02f && md < 0.12f) { a *= sat(0.12f - md) * (q->deep >= 0 ? reach(&Dp[(int)q->deep], p, 0, 0, 0.f, 0.017f * Fr.scale, 0.f) : 0.6f) * thin[i] * 0.20f; r += q->r * a; g += q->g * a * 0.36f; b += q->b * a * 0.20f; } }
    out[i * 3] = r * alb[i * 3] * 0.31831f; out[i * 3 + 1] = g * alb[i * 3 + 1] * 0.31831f; out[i * 3 + 2] = b * alb[i * 3 + 2] * 0.31831f; }
}
// Everything the soft lights give one hair: what reaches its root and its tip, and its sheen. Worked out in the order the hairs are stored, so neighbours find their part of the maps already loaded.
typedef struct { f32 a[3], b[3], s[3]; } Soft;
static void soften(const Strand *S, int i, const Curve *c, V3 cam, Soft *o) {
  const Strand *s = S + i; f32 k = Fr.scale; u32 h = hs((u32)i + 77u); f32 jx = u01(h) * 2.f - 1.f, jy = u01(hs(h)) * 2.f - 1.f; { f32 l = jx * jx + jy * jy; if (l > 1.f) { l = 1.f / sq(l); jx *= l; jy *= l; } }
  int m = c->m; V3 Nn = c->N, Nl = norm(mad(mad(Nn, c->S, s->ns), c->T, s->nt)), p0 = mad(c->p[0], Nn, 0.0010f * k), p1 = mad(c->p[m], Nn, 0.0010f * k), t0 = c->t[0], t1 = c->t[m], tm = c->t[(m + 1) / 2], V = norm(sub(cam, c->p[0])); f32 sl = 0.0030f * k + c->L * 0.08f, thin = s->reg == 7 ? 1.f : 0.f;
  f32 cr[3], ct[3]; for (int e = 0; e < 3; e++) { f32 a = s->root[e] * 0.00392157f, b = s->tip[e] * 0.00392157f; cr[e] = a * a; ct[e] = b * b; } f32 l0 = 0.4f * cr[0] + 0.5f * cr[1] + 0.1f * cr[2], l1 = 0.4f * ct[0] + 0.5f * ct[1] + 0.1f * ct[2], kf = thin > 0 ? 0.32f : 1.f, k0 = (mix(0.50f, 0.17f, sat(l0 * 1.4f)) - 0.055f * ss(0.55f, 0.80f, l0)) * kf, k1 = (mix(0.50f, 0.17f, sat(l1 * 1.4f)) - 0.055f * ss(0.55f, 0.80f, l1)) * kf;
  Soft r = {{0, 0, 0}, {0, 0, 0}, {0, 0, 0}}; f32 un0[3] = {0, 0, 0}, un1[3] = {0, 0, 0};
  for (int l = 0; l < Fr.nl; l++) {
    const Light *q = Li + l; int e = (int)q->deep; if (e < 0 || Dp[e].soft <= 0.f) continue; V3 d; f32 L = fall(q, c->p[0], &d); if (L * mx(q->r, mx(q->g, q->b)) < 0.003f) continue; const Deep *D = &Dp[e]; f32 md = dot(Nn, d); if (md < -0.80f && thin == 0.f) continue;
    f32 nd = dot(Nl, d), tg = mn(3.f, sq(mx(0.f, 1.f - md * md)) / mx(0.12f, ab(md))), x = l & 1 ? jx : jy, y = l & 1 ? -jy : jx; if (l & 2) { f32 z = x * 0.5f - y * 0.866f; y = x * 0.866f + y * 0.5f; x = z; } L *= from_floor(c->p[0], d);
    f32 v0 = reach1(D, p0, x, y, k0, sl, tg), v1 = reach1(D, p1, x, y, k1, sl, tg); if (L * mx(q->r, mx(q->g, q->b)) > Fr.tune[3]) { V3 pm = v3(mix(p0.x, p1.x, 0.40f), mix(p0.y, p1.y, 0.40f), mix(p0.z, p1.z, 0.40f)); f32 vm = 0, r = 0.0080f * k / D->soft; for (int e = 0; e < 5; e++) vm += reach1(D, pm, TAP[e][0] * r + x * 0.6f, TAP[e][1] * r + y * 0.6f, k1, sl, tg); vm *= 0.2f; f32 lg = ss(0.008f, 0.024f, s->len), dim = mix(ss(-0.16f, 0.34f, md), ss(-0.70f, 0.12f, md), lg); v0 = mix(v0, vm, 0.45f) * dim; v1 = mix(v1, vm, Fr.tune[4]) * dim; } // a strong lamp: each hair here stands for a small tuft, so it shares the light of the coat around it instead of glittering on its own
    if (thin > 0 && md < 0.12f) { f32 a = L * sat(0.12f - md) * reach1(D, p1, 0, 0, 0.f, 0.017f * k, 0.f) * 0.10f; r.a[0] += q->r * a; r.a[1] += q->g * a * 0.40f; r.a[2] += q->b * a * 0.24f; r.b[0] += q->r * a; r.b[1] += q->g * a * 0.40f; r.b[2] += q->b * a * 0.24f; }
    f32 df = L * sat((nd + q->wrap) / (1.f + q->wrap)), d0 = df * (0.56f + 0.44f * sq(mx(0.f, 1.f - dot(t0, d) * dot(t0, d)))), d1 = df * (0.56f + 0.44f * sq(mx(0.f, 1.f - dot(t1, d) * dot(t1, d)))), a0 = d0 * v0, a1 = d1 * v1; un0[0] += q->r * d0; un0[1] += q->g * d0; un0[2] += q->b * d0; un1[0] += q->r * d1; un1[1] += q->g * d1; un1[2] += q->b * d1;
    r.a[0] += q->r * a0; r.a[1] += q->g * a0; r.a[2] += q->b * a0; r.b[0] += q->r * a1; r.b[1] += q->g * a1; r.b[2] += q->b * a1;
    f32 fr = sat(md * 2.f + 0.5f) * L * v1; if (fr > 0.02f) { V3 H = norm(add(d, V)); f32 u = dot(tm, H) + 0.10f; u = mx(0.f, 1.f - u * u); u *= u; u *= u; u *= u; f32 w = u * (0.10f + 0.40f * u * u) * fr; r.s[0] += q->r * w; r.s[1] += q->g * w; r.s[2] += q->b * w; }
  }
  for (int e = 0; e < 3; e++) { f32 al = mn(0.92f, Fr.tune[0] * (0.35f * cr[e] + 0.65f * ct[e])), v = r.a[e] / mx(1e-6f, un0[e]); if (v < 1.f) r.a[e] /= 1.f - al * (1.f - v); v = r.b[e] / mx(1e-6f, un1[e]); if (v < 1.f) r.b[e] /= 1.f - al * (1.f - v); } // light bouncing from hair to hair fills the hollows: strongly in white fur, warmly in tan
  f32 pale = sat(l1 * 1.5f - 0.45f); for (int e = 0; e < 3; e++) if (r.b[e] > r.a[e]) r.a[e] += (r.b[e] - r.a[e]) * 0.76f * pale; // white hair carries light down to its roots
  *o = r;
}
// Light wanders sideways through a coat before it comes out again, far in white hair, less in tan: every tuft shares its light with those beside it (neighbours in store are neighbours on the skin).
static void spread(const Strand *S, const f32 *P, const f32 *N, const u32 *at, Soft *a, Soft *b, int n) {
  f32 r = 0.0110f * Fr.scale, ir = 1.f / (r * r); for (int i = 0; i < n; i++) { if (at[i] == 0xffffffffu) continue; const Strand *s = S + at[i]; V3 p = ld(P, s->v0), nn = ld(N, s->v0); f32 t = s->tip[1] * 0.00392157f, m = mix(0.16f, 0.86f, ss(0.30f, 0.75f, t * t)), w = 0; f32 q[6] = {0, 0, 0, 0, 0, 0};
    for (int j = i - 12; j <= i + 12; j++) { if (j < 0 || j >= n || at[j] == 0xffffffffu) continue; const Strand *e = S + at[j]; V3 d = sub(ld(P, e->v0), p); f32 g = dot(ld(N, e->v0), nn); if (g < 0.5f || e->reg != s->reg) continue; f32 k = exp_(-dot(d, d) * ir) * g; w += k; for (int c = 0; c < 3; c++) { q[c] += a[j].a[c] * k; q[c + 3] += a[j].b[c] * k; } }
    b[i] = a[i]; w = 1.f / w; for (int c = 0; c < 3; c++) { b[i].a[c] = mix(a[i].a[c], q[c] * w, m); b[i].b[c] = mix(a[i].b[c], q[c + 3] * w, m); } }
}
static u32 bucket[65537]; static int stray; API int strays(void) { return stray; }
// returns how many strands were drawn. key / order: scratch, one entry per strand
API u32 soft_size(void) { return sizeof(Soft); }
IN int beside(const Strand *a, const Strand *b, const f32 *P, const f32 *N) { V3 d = sub(ld(P, a->v0), ld(P, b->v0)); f32 r = 0.0075f * Fr.scale; return a->reg == b->reg && dot(d, d) < r * r && dot(ld(N, a->v0), ld(N, b->v0)) > 0.6f; }
API int draw(const Strand *S, int K, const f32 *P, const f32 *N, f32 *key, u32 *order, f32 *fb, f32 *fz, f32 *f0, const f32 *sz, Soft *sf, u32 *gid) {
  FB = fb; FZ = fz; F0 = f0; SZ = sz; GW = Fr.W; GH = Fr.H; SOFT = 1.f / Fr.soft; BIAS = Fr.bias / Fr.soft; DARK = Fr.depthdark; const f32 *M = Fr.vp; V3 cam = v3(Fr.cam[0], Fr.cam[1], Fr.cam[2]); f32 k = Fr.scale, lo = 1e9f, hi = 0; int n = 0;
  for (int i = 0; i < K; i += Fr.stride) { // which strands can be seen at all?
    const Strand *s = S + i; V3 a = ld(P, s->v0); f32 r0 = 1.f - s->b1 - s->b2; V3 p = add(add(mul(a, r0), mul(ld(P, s->v1), s->b1)), mul(ld(P, s->v2), s->b2)), nn = add(add(mul(ld(N, s->v0), r0), mul(ld(N, s->v1), s->b1)), mul(ld(N, s->v2), s->b2)); key[i] = -1.f;
    V3 v = sub(cam, p); f32 vl = sq(dot(v, v)); if (dot(nn, v) < -(0.30f + 0.45f * s->lift) * vl) continue; f32 w = M[3] * p.x + M[7] * p.y + M[11] * p.z + M[15]; if (w < Fr.nearz + 0.01f) continue; f32 x = M[0] * p.x + M[4] * p.y + M[8] * p.z + M[12], y = M[1] * p.x + M[5] * p.y + M[9] * p.z + M[13], g = w * 1.02f + s->len * k * 6.f; if (x < -g || x > g || y < -g || y > g) continue;
    if (s->seg > 6) { Curve q; bend(s, P, N, &q); for (int j = 1; j <= q.m; j++) w = mn(w, M[3] * q.p[j].x + M[7] * q.p[j].y + M[11] * q.p[j].z + M[15]); w = mx(w, Fr.nearz); } else w -= s->len * k * 0.35f; key[i] = w; lo = mn(lo, w); hi = mx(hi, w); n++;
  }
  int dome = 0; for (int l = 0; l < Fr.nl; l++) if (Li[l].deep >= 0 && Dp[(int)Li[l].deep].soft > 0.f) dome = 1; const int grp = Fr.stride * 3; if (dome) { // one evaluation serves three neighbouring hairs
    int ng = (K + grp - 1) / grp; for (int i = 0; i < K; i += grp) { int at = -1; for (int j = i; j < i + grp && j < K; j += Fr.stride) if (key[j] >= 0.f) { at = j; break; } order[i / grp] = (u32)at; if (at < 0) continue; Curve q; bend(S + at, P, N, &q); soften(S, at, &q, cam, sf + ng + i / grp); }
    spread(S, P, N, order, sf + ng, sf, ng); int ns = 2 * ng;
    for (int i = 0; i < K; i += Fr.stride) if (key[i] >= 0.f) { int g = i / grp; const Strand *s = S + i; if (beside(s, S + order[g], P, N)) gid[i] = g; else if (g + 1 < ng && order[g + 1] != 0xffffffffu && beside(s, S + order[g + 1], P, N)) gid[i] = g + 1; else if (g && order[g - 1] != 0xffffffffu && beside(s, S + order[g - 1], P, N)) gid[i] = g - 1; else { Curve q; bend(s, P, N, &q); soften(S, i, &q, cam, sf + ns); gid[i] = ns; if (ns < K - 1) ns++; } } // a hair with no such neighbour gets its own
    stray = ns - 2 * ng; }
  if (!n) return 0; f32 q = 65535.f / mx(1e-6f, hi - lo); for (int i = 0; i < 65537; i++) bucket[i] = 0; for (int i = 0; i < K; i += Fr.stride) if (key[i] >= 0) bucket[(int)((key[i] - lo) * q) + 1]++; for (int i = 0; i < 65536; i++) bucket[i + 1] += bucket[i]; for (int i = 0; i < K; i += Fr.stride) if (key[i] >= 0) order[bucket[(int)((key[i] - lo) * q)]++] = i;
  Curve c; const f32 ipi = 0.31830989f; V3 up = v3(Fr.up[0], Fr.up[1], Fr.up[2]);
  for (int o = 0; o < n; o++) {
    const Strand *s = S + order[o]; int m = bend(s, P, N, &c); f32 sp[8][5]; int vis = 0;
    for (int j = 0; j <= m; j++) { V3 p = c.p[j]; f32 w = M[3] * p.x + M[7] * p.y + M[11] * p.z + M[15]; w = mx(w, 0.02f); f32 iw = 1.f / w, x = (M[0] * p.x + M[4] * p.y + M[8] * p.z + M[12]) * iw, y = (M[1] * p.x + M[5] * p.y + M[9] * p.z + M[13]) * iw, u = (f32)j / m; sp[j][0] = (x * 0.5f + 0.5f) * GW; sp[j][1] = (y * 0.5f + 0.5f) * GH; sp[j][2] = w; sp[j][3] = s->wid * k * Fr.wmul * Fr.pxscale * iw * (1.f - 0.72f * u * u); sp[j][4] = s->root[3] * 0.00392157f * (1.f - 0.45f * u * u * u);
      if (!vis && sp[j][0] >= 0 && sp[j][1] >= 0 && sp[j][0] < GW && sp[j][1] < GH) { int g = (int)sp[j][1] * GW + (int)sp[j][0]; if (FB[g * 4 + 3] < 0.99f && SZ[g] > w - 0.004f) vis = 1; } }
    if (!vis) continue;
    // light it at each joint
    u32 h = hs(order[o] + 77u); f32 jx = u01(h) * 2.f - 1.f, jy = u01(hs(h)) * 2.f - 1.f; V3 V = norm(sub(cam, c.p[0])), Nn = c.N, Nl = norm(mad(mad(Nn, c.S, s->ns), c.T, s->nt)); f32 gl = s->tip[3] * 0.00392157f * Fr.gloss, oc = s->occ * 0.00392157f, cr[3], ct[3]; for (int e = 0; e < 3; e++) { f32 a = s->root[e] * 0.00392157f, b = s->tip[e] * 0.00392157f; cr[e] = a * a; ct[e] = b * b; }
    v128_t col[8]; f32 hh = 0.5f + 0.5f * dot(Nl, up);
    f32 sleek = mx(s->reg < 3 ? 0.50f : 0.f, ss(0.0100f, 0.0170f, s->len)); V3 Ld[MAXL]; f32 Lr[MAXL], Lm[MAXL], Sh[3][3], Kp[3]; int nl = Fr.nl; f32 l0 = 0.4f * cr[0] + 0.5f * cr[1] + 0.1f * cr[2], l1 = 0.4f * ct[0] + 0.5f * ct[1] + 0.1f * ct[2], kf = s->reg == 7 ? 0.32f : 1.f; for (int e = 0; e < 3; e++) Kp[e] = mix(0.50f, 0.24f, sat(mix(l0, l1, e * 0.5f) * 1.4f)) * kf;
    for (int l = 0; l < nl; l++) { const Light *q = Li + l; if (q->deep >= 0 && Dp[(int)q->deep].soft > 0.f) { Lr[l] = 0; continue; } Lr[l] = fall(q, c.p[0], &Ld[l]); Lm[l] = Lr[l] * mx(q->r, mx(q->g, q->b)); if (Lm[l] < 0.006f) { Lr[l] = 0; continue; } if (q->deep >= 0) for (int e = 0; e < 3; e++) Sh[(int)q->deep][e] = reach(&Dp[(int)q->deep], mad(c.p[e == 2 ? m : e ? (m + 1) / 2 : 0], Nn, 0.0015f * k), jx, jy, Kp[e], 0.0035f * k + c.L * 0.10f, sleek); }
    for (int j = 0; j <= m; j++) {
      f32 u = (f32)j / m, open = mix(1.f - oc, 1.f, sat(1.15f * u * (2.f - u))), r = 0, g = 0, b = 0, sr = 0, sg = 0, sb = 0, C0 = mix(cr[0], ct[0], u), C1 = mix(cr[1], ct[1], u), C2 = mix(cr[2], ct[2], u); V3 t = c.t[j]; { f32 M1 = 1.f / mx(0.02f, mx(C0, mx(C1, C2))), z = 0.28f * (1.f - open); C0 *= mix(1.f, C0 * M1, z); C1 *= mix(1.f, C1 * M1, z); C2 *= mix(1.f, C2 * M1, z); } // light that has bounced around deep in the coat comes out richer in colour
      f32 am = open * open; r = mix(Fr.ground[0], Fr.sky[0], hh) * am; g = mix(Fr.ground[1], Fr.sky[1], hh) * am; b = mix(Fr.ground[2], Fr.sky[2], hh) * am; f32 lum = 0.4f * C0 + 0.5f * C1 + 0.1f * C2; if (dome) { const Soft *q = sf + gid[order[o]]; f32 w = mix(1.f, open, Fr.tune[2]), z = u * (1.6f - 0.6f * u); r += mix(q->a[0], q->b[0], z) * w; g += mix(q->a[1], q->b[1], z) * w; b += mix(q->a[2], q->b[2], z) * w; f32 e = gl * u; sr += q->s[0] * e * (0.35f + 0.65f * sq(C0)); sg += q->s[1] * e * (0.35f + 0.65f * sq(C1)); sb += q->s[2] * e * (0.35f + 0.65f * sq(C2)); }
      for (int l = 0; l < nl; l++) {
        const Light *q = Li + l; if (Lr[l] < 1e-5f) continue; V3 d = Ld[l]; f32 nd = dot(Nl, d), md = dot(Nn, d), tl = dot(t, d), sn = sq(mx(0.f, 1.f - tl * tl)), sh, wr = q->wrap; if (md < -0.75f && q->deep < 0) continue;
        if (s->reg == 7 && md < 0.12f) { f32 a = Lr[l] * sat(0.12f - md) * (q->deep >= 0 ? reach(&Dp[(int)q->deep], c.p[j], jx, jy, 0.f, 0.017f * k, 0.f) : 0.6f) * 0.10f; r += q->r * a; g += q->g * a * 0.40f; b += q->b * a * 0.24f; } // through the ear
        if (q->deep >= 0) { const f32 *S3 = Sh[(int)q->deep]; int mj = (m + 1) / 2; sh = j <= mj ? mix(S3[0], S3[1], (f32)j / mj) : mix(S3[1], S3[2], (f32)(j - mj) / (m - mj)); if (sh <= 0.001f) continue; sh = mix(sh, sh * open, 0.55f); { f32 pass = Fr.tune[1]; sh = mix(sh, pass + (1.f - pass) * sh, 0.95f * sat(lum * 1.55f - 0.36f) * ss(-0.55f, 0.20f, md)); } /* pale fur passes light on from hair to hair */ } else sh = open * ss(-0.30f, 0.30f, md);
        f32 df = sat((nd + wr) / (1.f + wr)) * (0.56f + 0.44f * sn), vd = -dot(d, V), tt = vd > 0 ? vd * vd * vd * vd * sn * Fr.through : 0.f; f32 s1 = 0, s2 = 0, fr = sat(md * 2.f + 0.5f); if (fr > 0 && Lm[l] > 0.15f) { V3 H = norm(add(d, V)); f32 th = dot(t, H) + 0.10f, t2 = dot(t, H) - 0.12f; s1 = pow_(mx(0.f, 1.f - th * th), 46.f); s2 = pow_(mx(0.f, 1.f - t2 * t2), 9.f); } f32 E = Lr[l] * sh, a = df * E, w = (s1 * 0.32f) * gl * fr * E, x = (s2 * 0.42f * gl * fr + tt) * E;
        r += q->r * a; g += q->g * a; b += q->b * a; sr += q->r * (w + x * sq(C0)); sg += q->g * (w + x * sq(C1)); sb += q->b * (w + x * sq(C2));
      }
      // light bounces between pale hairs, which lifts the shadows inside white fur
      f32 mb = 1.f + 0.24f * lum * lum; col[j] = wasm_f32x4_make((r * C0 * mb + sr) * ipi, (g * C1 * mb + sg) * ipi, (b * C2 * mb + sb) * ipi, 1.f);
    }
    if (s->seg > 6) { // whiskers and other long single hairs: a smooth curve through the joints
      for (int j = 0; j < m; j++) { const f32 *a = sp[j ? j - 1 : 0], *b = sp[j], *d = sp[j + 1], *e = sp[j + 2 <= m ? j + 2 : m]; f32 A[5], B[5]; v128_t ca = col[j]; for (int q = 0; q < 5; q++) A[q] = b[q];
        for (int i = 1; i <= 4; i++) { f32 t = i * 0.25f, t2 = t * t, t3 = t2 * t; for (int q = 0; q < 5; q++) B[q] = q < 2 ? 0.5f * (2.f * b[q] + (d[q] - a[q]) * t + (2.f * a[q] - 5.f * b[q] + 4.f * d[q] - e[q]) * t2 + (3.f * (b[q] - d[q]) + e[q] - a[q]) * t3) : mix(b[q], d[q], t);
          v128_t cb = wasm_f32x4_add(wasm_f32x4_mul(col[j], wasm_f32x4_splat(1.f - t)), wasm_f32x4_mul(col[j + 1], wasm_f32x4_splat(t))); stroke(A, B, ca, cb); for (int q = 0; q < 5; q++) A[q] = B[q]; ca = cb; } }
    } else for (int j = 0; j < m; j++) stroke(sp[j], sp[j + 1], col[j], col[j + 1]);
  }
  return n;
}
API void clear(f32 *p, int n) { v128_t z = wasm_f32x4_splat(0); int i = 0; for (; i + 4 <= n; i += 4) wasm_v128_store(p + i, z); for (; i < n; i++) p[i] = 0; }
API void finish(f32 *fb, f32 *fz, int n) { for (int i = 0; i < n; i++) { f32 a = fb[i * 4 + 3]; fz[i] = a > 1e-4f ? fz[i] / a : 0.f; } } // average depth of what was drawn

/* ======================================================== long hair -- */
// Hair longer than a hand is wide does not stand on the skin, it falls: down the sides, over the shoulders, onto the floor. Nara has it; Prana and Koba do not, and nothing
// above this line knows about it. For every skin point with long hair one guide is laid out anew in every frame (drape): it starts the way the coat is combed, turns down
// under its own weight and is kept outside the posed body and above the floor. Every long strand then follows the three guides round its root (hang), drawn together into locks.
#define GJ 8                 // joints of a guide, after the root
#define LJ 12                // pieces of a long strand; this number in Strand.seg marks one
#define LD 24                // numbers per guide, see long.js: 0-2 combing direction, 3 length, 4 lift, 5 fall (how soon it turns down), 6 over (how far it lies off the body, per metre of hair), 7 flex, 8 region,
                             // 9 density, 10 clump, 11 size of its locks (class), 12 wave (share of the wave length), 13 wave length, 14 share of white, 15-17 tan, 18-20 white, 21 share of pale strands, 22 of dark ones, 23 thickness of the layer
typedef struct {
  int n; const u32 *id; const f32 *d; f32 *g; const int *at;            // guides: skin point, description, result (GJ x place relative to the root and way out), and for each skin point its guide or -1
  int nc; const u32 *cid; f32 *cp; u32 *cell, *cn; int cells;           // some points of the skin that hair may not pass through, sorted into a grid
  int links; const u32 *link; f32 *avg, *num;                          // neighbouring guides
  f32 gust[3], floor, stiff, spare[3];                                 // wind (1 = as strong as its weight), height of the floor
} Long;
API u32 long_size(void) { return sizeof(Long); }
API u32 long_floats(void) { return LD; }
API u32 long_joints(void) { return GJ; }

static struct { f32 x, y, z, ic, R, iR2; int nx, ny, nz; const f32 *p; const u32 *st; } Gr;
static void sort_body(const Long *L, const f32 *P, const f32 *N) {
  f32 R = 0.030f * Fr.scale; V3 lo = v3(1e9f, 1e9f, 1e9f), hi = v3(-1e9f, -1e9f, -1e9f); for (int i = 0; i < L->nc; i++) { V3 p = ld(P, L->cid[i]); lo = v3(mn(lo.x, p.x), mn(lo.y, p.y), mn(lo.z, p.z)); hi = v3(mx(hi.x, p.x), mx(hi.y, p.y), mx(hi.z, p.z)); }
  f32 c = R; for (;;) { Gr.nx = (int)((hi.x - lo.x) / c) + 1; Gr.ny = (int)((hi.y - lo.y) / c) + 1; Gr.nz = (int)((hi.z - lo.z) / c) + 1; if (Gr.nx * Gr.ny * Gr.nz < L->cells - 1) break; c *= 1.2f; }
  Gr.x = lo.x; Gr.y = lo.y; Gr.z = lo.z; Gr.ic = 1.f / c; Gr.R = R; Gr.iR2 = 1.f / (R * R); Gr.p = L->cp; Gr.st = L->cell; int C = Gr.nx * Gr.ny * Gr.nz; u32 *st = L->cell; for (int i = 0; i <= C; i++) st[i] = 0;
#define CELL(p) (((int)(((p).z - Gr.z) * Gr.ic) * Gr.ny + (int)(((p).y - Gr.y) * Gr.ic)) * Gr.nx + (int)(((p).x - Gr.x) * Gr.ic))
  for (int i = 0; i < L->nc; i++) { V3 p = ld(P, L->cid[i]); int k = CELL(p); L->cn[i] = k; st[k + 1]++; } for (int i = 0; i < C; i++) st[i + 1] += st[i];
  for (int i = L->nc - 1; i >= 0; i--) { int k = L->cn[i]; u32 q = --st[k + 1]; f32 *o = L->cp + q * 6; V3 p = ld(P, L->cid[i]), n = ld(N, L->cid[i]); o[0] = p.x; o[1] = p.y; o[2] = p.z; o[3] = n.x; o[4] = n.y; o[5] = n.z; }
  for (int i = 0; i < C; i++) st[i] = st[i + 1]; st[C] = L->nc; // st[k] … st[k + 1]: the points of cell k
}
static f32 outside(V3 p, V3 *n) { // how far outside the body a point lies, and which way is out; 9 where nothing is near
  int i = (int)fl((p.x - Gr.x) * Gr.ic), j = (int)fl((p.y - Gr.y) * Gr.ic), k = (int)fl((p.z - Gr.z) * Gr.ic); f32 w = 0, s = 0; V3 m = v3(0, 0, 0); int a0 = i - 1 < 0 ? 0 : i - 1, a1 = i + 1 >= Gr.nx ? Gr.nx - 1 : i + 1; if (a1 < a0) return 9.f;
  for (int c = k - 1; c <= k + 1; c++) { if (c < 0 || c >= Gr.nz) continue; for (int b = j - 1; b <= j + 1; b++) { if (b < 0 || b >= Gr.ny) continue; int row = (c * Gr.ny + b) * Gr.nx; const f32 *q = Gr.p + Gr.st[row + a0] * 6, *e = Gr.p + Gr.st[row + a1 + 1] * 6;
    for (; q < e; q += 6) { V3 d = v3(p.x - q[0], p.y - q[1], p.z - q[2]); f32 v = 1.f - dot(d, d) * Gr.iR2; if (v <= 0.f) continue; v *= v; w += v; s += v * (d.x * q[3] + d.y * q[4] + d.z * q[5]); m.x += v * q[3]; m.y += v * q[4]; m.z += v * q[5]; } } }
  if (w < 1e-5f) return 9.f; *n = norm(m); return s / w;
}
static V3 carried(const Skin *s, u32 i, V3 d) { // a direction on the resting dog, as it points now
  f32 a = s->par[0] * s->jaw[i]; if (a != 0.f) { f32 c = cos_(a), n = sin_(a), y = d.y, z = d.z; d.y = y * c - z * n; d.z = y * n + z * c; }
  f32 x = 0, y = 0, z = 0; for (int k = 0; k < 4; k++) { f32 w = s->sw[i * 4 + k]; if (w <= 0) continue; const f32 *m = s->bones + s->si[i * 4 + k] * 12; x += w * (m[0] * d.x + m[1] * d.y + m[2] * d.z); y += w * (m[4] * d.x + m[5] * d.y + m[6] * d.z); z += w * (m[8] * d.x + m[9] * d.y + m[10] * d.z); } return norm(v3(x, y, z)); }
API void drape(const Skin *s, const Long *L) {
  const f32 *P = s->pos, *N = s->nor; const f32 k = Fr.scale, fy = L->floor + 0.0045f * k; sort_body(L, P, N);
  for (int i = 0; i < L->n; i++) {
    u32 v = L->id[i]; const f32 *a = L->d + i * LD; f32 *o = L->g + i * GJ * 6; V3 p0 = ld(P, v), n = ld(N, v), c = carried(s, v, v3(a[0], a[1], a[2])); c = norm(mad(c, n, -dot(c, n))); const f32 len = a[3] * k, ds = len / GJ; V3 d = norm(mad(c, n, a[4])), p = p0, out = n, ol = v3(0, 0, 0); f32 run = 0;
    const f32 *lg = Fr.lag + ((int)(a[8] + 0.5f) & 7) * 48; const f32 sway = a[7] * mn(3.6f, a[3] * 29.f); f32 ph = p0.x * 9.f / k + p0.z * 7.f / k + Fr.time * 1.5f; V3 pull = v3(L->gust[0] + 0.05f * a[7] * Fr.wind[0] * sin_(ph), L->gust[1] - 1.f, L->gust[2] + 0.05f * a[7] * Fr.wind[2] * sin_(ph * 0.83f + 2.f));
    for (int j = 1; j <= GJ; j++) {
      f32 u = (f32)j / GJ; d = norm(mad(d, pull, a[5] * (0.06f + 0.50f * u))); /* light where it leaves the skin, heavier toward the tip */ run += ds; const f32 *l = lg + (int)(u * 14.9f) * 3; V3 oj = mul(v3(l[0], l[1], l[2]), sway * u * u), q = add(mad(p, d, ds), sub(oj, ol)); ol = oj;
      V3 m = out; f32 sd = outside(q, &m), need = 0.0050f * k + a[6] * run; if (sd < need) q = mad(q, m, need - sd); if (sd < 8.f) out = norm(add(out, m));
      if (q.y < fy) { V3 h = v3(out.x + 0.6f * d.x, 0.f, out.z + 0.6f * d.z); f32 hl = sq(h.x * h.x + h.z * h.z), left = ds * ds - (p.y - fy) * (p.y - fy); left = left > 0.f ? sq(left) : 0.f; if (hl > 1e-4f) q = v3(p.x + h.x / hl * left, fy, p.z + h.z / hl * left); else q.y = fy; } // on the floor it slides outward
      V3 e = sub(q, p); f32 el = sq(dot(e, e)); if (el > 1e-6f) { d = mul(e, 1.f / el); q = mad(p, d, ds); if (q.y < fy) q.y = fy; } p = q; o[0] = p.x - p0.x; o[1] = p.y - p0.y; o[2] = p.z - p0.z; o[3] = out.x; o[4] = out.y; o[5] = out.z; o += 6;
    }
  }
  const int W = GJ * 6; for (int pass = 0; pass < 3; pass++) { // neighbours agree with one another
    for (int i = 0; i < L->n * W; i++) L->avg[i] = L->g[i]; for (int i = 0; i < L->n; i++) L->num[i] = 1.f;
    for (int q = 0; q < L->links; q++) { u32 a = L->link[q * 2], b = L->link[q * 2 + 1]; f32 *A = L->avg + a * W, *B = L->avg + b * W; const f32 *x = L->g + a * W, *y = L->g + b * W; for (int e = 0; e < W; e++) { A[e] += y[e]; B[e] += x[e]; } L->num[a] += 1.f; L->num[b] += 1.f; }
    for (int i = 0; i < L->n; i++) { f32 z = 1.f / L->num[i]; f32 *g = L->g + i * W, *a = L->avg + i * W; for (int e = 0; e < W; e++) g[e] = 0.35f * g[e] + 0.65f * a[e] * z; } }
}

// long strands: rooted like the others, but with their own locks, lengths and colours
API f32 grow_long_area(const f32 *P, const u32 *T, int nt, const u8 *own, const int *at, const f32 *G, f32 *cdf) { double tot = 0; for (int t = 0; t < nt; t++) { if (own[t]) { int a = at[T[t * 3]], b = at[T[t * 3 + 1]], c = at[T[t * 3 + 2]]; if (a >= 0 && b >= 0 && c >= 0) { V3 p = ld(P, T[t * 3]), n = cross(sub(ld(P, T[t * 3 + 1]), p), sub(ld(P, T[t * 3 + 2]), p)); tot += 0.5 * sq(dot(n, n)) * (G[a * LD + 9] + G[b * LD + 9] + G[c * LD + 9]) * 0.33333f; } } cdf[t] = (f32)tot; } return (f32)tot; }
API int grow_long(const f32 *P, const f32 *N, const u32 *T, int nt, const int *at, const f32 *G, const f32 *cdf, f32 tot, int K, u32 seed, f32 width, Strand *out) {
  rs = seed * 7919u + 17u; int t = 0, o = 0; static const f32 SIZE[4] = {0.0260f, 0.0170f, 0.0105f, 0.0360f};
  for (int s = 0; s < K; s++) {
    f32 want = ((s + rnd()) / K) * tot; while (t < nt - 1 && cdf[t] < want) t++; int ga = at[T[t * 3]], gb = at[T[t * 3 + 1]], gc = at[T[t * 3 + 2]]; f32 r1 = rnd(), r2 = rnd(); if (ga < 0 || gb < 0 || gc < 0) continue; if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; } f32 r0 = 1 - r1 - r2, f[LD]; for (int k = 0; k < LD; k++) f[k] = G[ga * LD + k] * r0 + G[gb * LD + k] * r1 + G[gc * LD + k] * r2;
    u32 a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; V3 A = ld(P, a), e1 = sub(ld(P, b), A), e2 = sub(ld(P, c), A), p = mad(mad(A, e1, r1), e2, r2), n = norm(add(add(mul(ld(N, a), r0), mul(ld(N, b), r1)), mul(ld(N, c), r2)));
    int big = r0 > r1 && r0 > r2 ? ga : r1 > r2 ? gb : gc; f32 s1 = SIZE[(int)(G[big * LD + 11] + 0.5f) & 3], s2 = s1 * 0.42f, s3 = s1 * 0.16f; Lock L1 = lock(p, s1, 21), L2 = lock(p, s2, 22), L3 = lock(p, s3, 23); f32 lr = u01(hs(L1.id + 7)), lq = u01(hs(L1.id + 9)), lh = u01(hs(L1.id + 3)), lt = u01(hs(L1.id + 11)), mr = u01(hs(L2.id + 5)), mq = u01(hs(L2.id + 6)), mh = u01(hs(L2.id + 8)), sr = u01(hs(L3.id + 5)); int fly = rnd() < 0.030f;
    V3 d = norm(v3(f[0], f[1], f[2])); d = norm(mad(d, n, -dot(d, n))); V3 sd = cross(n, d); Strand S; S.v0 = a; S.v1 = b; S.v2 = c; S.b1 = r1; S.b2 = r2;
    { f32 g11 = dot(e1, e1), g12 = dot(e1, e2), g22 = dot(e2, e2), h1 = dot(d, e1), h2 = dot(d, e2), D = g11 * g22 - g12 * g12; if (D < 1e-22f) continue; S.ta = (h1 * g22 - h2 * g12) / D; S.tb = (h2 * g11 - h1 * g12) / D; }
    f32 edge = sat(L1.d * 1.1f), len = f[3] * (0.82f + 0.18f * lr) * (0.88f + 0.12f * mr) * (1.f - 0.20f * edge * edge) * (0.86f + 0.16f * rnd()) * (rnd() < 0.10f ? 0.55f + 0.4f * rnd() : 1.f); if (len < 0.012f) continue; // the middle of a lock is longest, so it ends in a point
    V3 o1 = sub(L1.c, p), o2 = sub(L2.c, p), o3 = sub(L3.c, p); f32 k = f[10] * (fly ? 0.f : 1.f), k1 = 0.52f * k, k2 = 0.62f * k * (1.f - 0.5f * k1), k3 = 0.60f * k; // locks in locks in locks
    f32 sweep = len * ((lq - 0.5f) * 0.46f + (mq - 0.5f) * 0.26f + (rnd() - 0.5f) * 0.07f + (fly ? (rnd() - 0.5f) * 0.9f : 0.f)); S.cs = dot(o1, sd) * k1 + dot(o2, sd) * k2 + dot(o3, sd) * k3 + sweep; S.ct = dot(o1, d) * k1 + dot(o2, d) * k2 + dot(o3, d) * k3;
    S.ns = -(dot(o1, sd) / s1 * 0.62f + dot(o2, sd) / s2 * 0.50f) * f[10]; S.nt = -(dot(o1, d) / s1 * 0.30f) * f[10]; S.len = len; f32 wl = mx(0.012f, f[13]) * (0.80f + 0.40f * mr); S.lift = 6.2832f * len / wl; S.wa = f[12] * wl * (0.55f + 0.75f * lt) * (0.75f + 0.5f * rnd()); S.wp = 6.283f * (lq * 3.f + 0.20f * mq + 0.07f * rnd()); // lift: here how far the wave runs along the strand
    S.grav = f[23] * (0.55f * lh + 0.30f * mh + 0.15f * rnd()) * (fly ? 1.7f : 1.f); /* here: how high in the coat it lies */ S.flex = f[7]; S.wid = width * (0.74f + 0.50f * rnd()) * (fly ? 0.60f : 1.f) * mix(1.f, 0.88f, f[14]);
    f32 ww = ss(0.36f, 0.64f, f[14] + (rnd() - 0.5f) * 0.55f * ss(0.f, 0.12f, f[14]) * ss(1.f, 0.88f, f[14]) + (mr - 0.5f) * 0.50f * ss(0.f, 0.12f, f[14]) * ss(1.f, 0.88f, f[14])), sk = 0.62f * streak(p, d, 0.0036f, 0.030f) + 0.38f * streak(v3(p.x + 0.31f, p.y, p.z + 0.17f), d, 0.0017f, 0.022f), tone = (0.86f + 0.28f * lt) * (0.90f + 0.20f * mr) * (0.93f + 0.14f * sr) * (0.94f + 0.12f * rnd()) * (1.f + 0.20f * sk), pick = 0.55f * mr + 0.45f * rnd(), gu = rnd();
    int pale = pick < f[21], dark = !pale && gu < f[22]; f32 cr[3], ct[3]; static const f32 gold[3] = {0.80f, 0.560f, 0.330f}, deep[3] = {0.150f, 0.062f, 0.030f};
    for (int e = 0; e < 3; e++) { f32 tn = f[15 + e], wh = f[18 + e], rt = tn * (e == 0 ? 0.84f : e == 1 ? 0.76f : 0.68f), tp = mix(tn, gold[e], 0.13f); if (pale) { rt = mix(tn, gold[e], 0.42f); tp = mix(tn, gold[e], 0.86f); } else if (dark) { rt = tn * 0.72f; tp = mix(tn, deep[e], 0.66f); } cr[e] = mix(rt * tone, wh * (0.90f + 0.10f * sr), ww); ct[e] = mix(tp * tone, wh * (0.92f + 0.10f * mr), ww); }
    for (int e = 0; e < 3; e++) { S.root[e] = enc(cr[e]); S.tip[e] = enc(ct[e]); } S.root[3] = (u8)(255.f * (fly ? 0.55f : 0.92f)); { f32 q = rnd(); S.tip[3] = (u8)(255.f * sat(mix(0.52f, 0.30f, ww) * (0.35f + 1.9f * q * q))); }
    S.seg = LJ; S.occ = (u8)(255.f * (fly ? 0.f : 0.55f * (1.f - 0.45f * ww))); S.reg = (u8)(G[big * LD + 8] + 0.5f); S.lag = (u8)(15.99f * sat(0.62f * lr + 0.38f * rnd())); out[o++] = S;
  }
  return o;
}

typedef struct { V3 p[LJ + 1], t[LJ + 1], n[LJ + 1], N, T, S; f32 L; } Hang;
static void hang(const Strand *s, const f32 *P, const f32 *Nn, const Long *L, Hang *c) {
  V3 a = ld(P, s->v0), e1 = sub(ld(P, s->v1), a), e2 = sub(ld(P, s->v2), a); f32 r0 = 1.f - s->b1 - s->b2; V3 p = mad(mad(a, e1, s->b1), e2, s->b2), n = norm(add(add(mul(ld(Nn, s->v0), r0), mul(ld(Nn, s->v1), s->b1)), mul(ld(Nn, s->v2), s->b2))), t = add(mul(e1, s->ta), mul(e2, s->tb)); t = norm(mad(t, n, -dot(t, n))); V3 b = cross(n, t); const f32 k = Fr.scale;
  const int ia = L->at[s->v0], ib = L->at[s->v1], ic = L->at[s->v2]; const f32 *A = L->g + ia * GJ * 6, *B = L->g + ib * GJ * 6, *C = L->g + ic * GJ * 6; f32 gl = r0 * L->d[ia * LD + 3] + s->b1 * L->d[ib * LD + 3] + s->b2 * L->d[ic * LD + 3], r = mn(1.15f, s->len / mx(1e-4f, gl)); V3 g[GJ + 1], m[GJ + 1]; g[0] = v3(0, 0, 0); m[0] = n;
  for (int j = 0; j < GJ; j++) { const f32 *x = A + j * 6, *y = B + j * 6, *z = C + j * 6; g[j + 1] = v3(r0 * x[0] + s->b1 * y[0] + s->b2 * z[0], r0 * x[1] + s->b1 * y[1] + s->b2 * z[1], r0 * x[2] + s->b1 * y[2] + s->b2 * z[2]); m[j + 1] = v3(r0 * x[3] + s->b1 * y[3] + s->b2 * z[3], r0 * x[4] + s->b1 * y[4] + s->b2 * z[4], r0 * x[5] + s->b1 * y[5] + s->b2 * z[5]); }
  c->N = n; c->T = t; c->S = b; c->L = s->len * k;
  for (int j = 0; j <= LJ; j++) {
    f32 u = (f32)j / LJ, x = u * r * GJ; int i = (int)x; if (i > GJ - 1) i = GJ - 1; f32 f = x - i, f2 = f * f, f3 = f2 * f; const V3 q0 = g[i ? i - 1 : 0], q1 = g[i], q2 = g[i + 1], q3 = g[i + 2 <= GJ ? i + 2 : GJ]; V3 q, dr;
#define CR(e) q.e = 0.5f * (2.f * q1.e + (q2.e - q0.e) * f + (2.f * q0.e - 5.f * q1.e + 4.f * q2.e - q3.e) * f2 + (3.f * (q1.e - q2.e) + q3.e - q0.e) * f3); dr.e = q2.e - q1.e;
    CR(x) CR(y) CR(z) V3 nn = norm(v3(mix(m[i].x, m[i + 1].x, f), mix(m[i].y, m[i + 1].y, f), mix(m[i].z, m[i + 1].z, f))); dr = norm(dr); V3 sj = norm(cross(nn, dr)); f32 uq = u * (0.42f + 0.58f * u), w = s->wa * k * mn(1.f, 2.6f * u), ph = s->wp + s->lift * u, side = w * sin_(ph), up = 0.45f * w * sin_(ph + 1.9f) + s->grav * k * (u * (2.60f - 2.05f * u)); /* its end lies down on the coat again */
    q = add(p, q); q = mad(mad(q, t, s->ct * k * uq), b, s->cs * k * uq); q = mad(mad(q, sj, side), nn, up); if (q.y < L->floor + 0.002f * k) q.y = L->floor + 0.002f * k; c->p[j] = q; c->n[j] = nn;
  }
  for (int j = 0; j <= LJ; j++) c->t[j] = norm(sub(c->p[j < LJ ? j + 1 : LJ], c->p[j ? j - 1 : 0]));
}
API int curves_long(const Strand *S, int K, const f32 *P, const f32 *N, int stride, f32 *out, const Long *L) { // as curves(), with the long strands in six pieces each
  f32 *o = out; int n = 0; Curve c; Hang h; for (int s = 0; s < K; s += stride) { const Strand *st = S + s; const f32 op = 0.0039f * st->root[3] * stride, w = st->wid * Fr.scale;
    if (st->seg == LJ) { hang(st, P, N, L, &h); *o++ = LJ / 2; *o++ = op; *o++ = w; for (int j = 0; j <= LJ; j += 2) { *o++ = h.p[j].x; *o++ = h.p[j].y; *o++ = h.p[j].z; } } else { int m = bend(st, P, N, &c); *o++ = (f32)m; *o++ = op; *o++ = w; for (int j = 0; j <= m; j++) { *o++ = c.p[j].x; *o++ = c.p[j].y; *o++ = c.p[j].z; } } n++; } return n; }
API void deep_hair_long(int i, const f32 *Q, int n, int every) { // as deep_hair(), but a long strand counts wherever it is in the light, even when its root is not
  Deep *d = &Dp[i]; int R = d->R; f32 k = Fr.scale; for (int q = 0; q < R * R; q++) d->near[q] = 1e9f; for (int q = 0; q < R * R * NLAY; q++) d->lay[q] = 0.f;
  for (int pass = 0; pass < 2; pass++) { const f32 *r = Q; for (int s = 0; s < n; s++) {
    int m = (int)r[0], lg = m == LJ / 2; const f32 *h = r, *p = r + 3; r += 3 + 3 * (m + 1); if (s % every) continue; f32 x0, y0, z0; if (!into(d, v3(p[0], p[1], p[2]), &x0, &y0, &z0)) continue; if (x0 < 2 || y0 < 2 || x0 > R - 3 || y0 > R - 3) continue; if (!lg) { int q = (int)y0 * R + (int)x0; if (z0 > d->body[q] + 0.020f * k) continue; }
    f32 op = h[1] * every; for (int j = 1; j <= m; j++) {
      f32 x1, y1, z1; p += 3; if (!into(d, v3(p[0], p[1], p[2]), &x1, &y1, &z1)) break; f32 dx = x1 - x0, dy = y1 - y0, l = mx(ab(dx), ab(dy)); int e1 = (int)l + 1; if (e1 > 200) break; f32 q = 1.f / e1, u = (j - 0.5f) / m, wd = mn(1.f, 2.f * h[2] / d->mm * (1.f - 0.62f * u)) * op * mn(1.f, l * q + 0.15f);
      for (int e = 0; e < e1; e++) { f32 t = (e + 0.5f) * q, x = x0 + dx * t, y = y0 + dy * t, z = z0 + (z1 - z0) * t; if (x < 0 || y < 0 || x >= R || y >= R) continue; int g = (int)y * R + (int)x; if (lg && z > d->body[g] + 0.020f * k) continue; if (!pass) { if (z < d->near[g]) d->near[g] = z; } else { f32 dz = z - d->near[g]; int b = dz < LAYER[0] ? 0 : dz < LAYER[1] ? 1 : dz < LAYER[2] ? 2 : 3; d->lay[g * NLAY + b] += wd; } }
      x0 = x1; y0 = y1; z0 = z1; } } }
}
// soft light at one place of a long strand; Nn: way out of the coat there, Nl: the same, tilted with the lock
static void lit_at(V3 p, V3 Nn, V3 Nl, V3 t, V3 V, const f32 *c, f32 jx, f32 jy, f32 slack, f32 share, f32 *o, f32 *sh) {
  const f32 k = Fr.scale, l0 = 0.4f * c[0] + 0.5f * c[1] + 0.1f * c[2], kap = mix(0.50f, 0.17f, sat(l0 * 1.4f)) - 0.055f * ss(0.55f, 0.80f, l0); f32 un[3] = {0, 0, 0}, a[3] = {0, 0, 0}, g[3] = {0, 0, 0}; const V3 pp = mad(p, Nn, 0.0010f * k);
  for (int l = 0; l < Fr.nl; l++) {
    const Light *q = Li + l; int e = (int)q->deep; if (e < 0 || Dp[e].soft <= 0.f) continue; V3 d; f32 L = fall(q, p, &d); if (L * mx(q->r, mx(q->g, q->b)) < 0.003f) continue; const Deep *D = &Dp[e]; f32 md = dot(Nn, d); if (md < -0.80f) continue; f32 nd = dot(Nl, d), tg = mn(3.f, sq(mx(0.f, 1.f - md * md)) / mx(0.12f, ab(md))), x = l & 1 ? jx : jy, y = l & 1 ? -jy : jx; if (l & 2) { f32 z = x * 0.5f - y * 0.866f; y = x * 0.866f + y * 0.5f; x = z; } L *= from_floor(p, d);
    f32 v = reach1(D, pp, x, y, kap, slack, tg); if (L * mx(q->r, mx(q->g, q->b)) > Fr.tune[3]) { f32 vm = 0, r = 0.0080f * k / D->soft; for (int e2 = 0; e2 < 5; e2++) vm += reach1(D, pp, TAP[e2][0] * r + x * 0.6f, TAP[e2][1] * r + y * 0.6f, kap, slack, tg); v = mix(v, vm * 0.2f, share) * ss(-0.62f, 0.16f, md); }
    f32 td = dot(t, d), df = L * sat((nd + q->wrap) / (1.f + q->wrap)) * (0.56f + 0.44f * sq(mx(0.f, 1.f - td * td))), b = df * v; un[0] += q->r * df; un[1] += q->g * df; un[2] += q->b * df; a[0] += q->r * b; a[1] += q->g * b; a[2] += q->b * b;
    if (sh) { f32 fr = sat(md * 2.f + 0.5f) * L * v; if (fr > 0.02f) { V3 H = norm(add(d, V)); f32 u = dot(t, H) + 0.10f, w2 = dot(t, H) - 0.14f; u = mx(0.f, 1.f - u * u); u *= u; u *= u; u *= u; w2 = mx(0.f, 1.f - w2 * w2); w2 *= w2; w2 *= w2; f32 w = (u * (0.10f + 0.42f * u * u) + 0.05f * w2) * fr; g[0] += q->r * w; g[1] += q->g * w; g[2] += q->b * w; } }
  }
  for (int e = 0; e < 3; e++) { f32 al = mn(0.92f, Fr.tune[0] * c[e]), v = a[e] / mx(1e-6f, un[e]); if (v < 1.f) a[e] /= 1.f - al * (1.f - v); o[e] = a[e]; if (sh) sh[e] = g[e]; }
}
static void soften_long(const Strand *S, int i, const Hang *c, V3 cam, Soft *o) { // at a quarter and at three quarters of its length
  const Strand *s = S + i; u32 h = hs((u32)i + 77u); f32 jx = u01(h) * 2.f - 1.f, jy = u01(hs(h)) * 2.f - 1.f; { f32 l = jx * jx + jy * jy; if (l > 1.f) { l = 1.f / sq(l); jx *= l; jy *= l; } } f32 ca[3], cb[3]; for (int e = 0; e < 3; e++) { f32 a = s->root[e] * 0.00392157f, b = s->tip[e] * 0.00392157f; a *= a; b *= b; ca[e] = mix(a, b, 0.25f); cb[e] = mix(a, b, 0.75f); }
  const int A = LJ / 4, B = LJ * 3 / 4; const f32 sl = 0.0045f * Fr.scale; V3 Va = norm(sub(cam, c->p[A])), Vb = norm(sub(cam, c->p[B])), sa = cross(c->n[A], c->t[A]), sb = cross(c->n[B], c->t[B]);
  lit_at(c->p[A], c->n[A], norm(mad(mad(c->n[A], sa, s->ns), c->t[A], s->nt)), c->t[A], Va, ca, jx, jy, sl, 0.55f, o->a, 0); lit_at(c->p[B], c->n[B], norm(mad(mad(c->n[B], sb, s->ns), c->t[B], s->nt)), c->t[B], Vb, cb, jx, jy, sl, 0.70f, o->b, o->s);
}
// as draw(), for a dog that has long strands among the short ones
API int draw_long(const Strand *S, int K, const f32 *P, const f32 *N, f32 *key, u32 *order, f32 *fb, f32 *fz, f32 *f0, const f32 *sz, Soft *sf, u32 *gid, const Long *L) {
  FB = fb; FZ = fz; F0 = f0; SZ = sz; GW = Fr.W; GH = Fr.H; SOFT = 1.f / Fr.soft; BIAS = Fr.bias / Fr.soft; DARK = Fr.depthdark; const f32 *M = Fr.vp; V3 cam = v3(Fr.cam[0], Fr.cam[1], Fr.cam[2]); f32 k = Fr.scale, lo = 1e9f, hi = 0; int n = 0;
  for (int i = 0; i < K; i += Fr.stride) {
    const Strand *s = S + i; const int lg = s->seg == LJ; V3 a = ld(P, s->v0); f32 r0 = 1.f - s->b1 - s->b2; V3 p = add(add(mul(a, r0), mul(ld(P, s->v1), s->b1)), mul(ld(P, s->v2), s->b2)), nn = add(add(mul(ld(N, s->v0), r0), mul(ld(N, s->v1), s->b1)), mul(ld(N, s->v2), s->b2)); key[i] = -1.f;
    V3 v = sub(cam, p); f32 vl = sq(dot(v, v)); if (!lg && dot(nn, v) < -(0.30f + 0.45f * s->lift) * vl) continue; f32 w = M[3] * p.x + M[7] * p.y + M[11] * p.z + M[15]; if (w < Fr.nearz + 0.01f) continue; f32 x = M[0] * p.x + M[4] * p.y + M[8] * p.z + M[12], y = M[1] * p.x + M[5] * p.y + M[9] * p.z + M[13], g = w * 1.02f + s->len * k * 6.f; if (x < -g || x > g || y < -g || y > g) continue;
    if (lg) { const f32 *q = L->g + (L->at[s->v0] * GJ + GJ / 2) * 6; const f32 up = s->grav * k; w += M[3] * (q[0] + q[3] * up) + M[7] * (q[1] + q[4] * up) + M[11] * (q[2] + q[5] * up); w = mx(w, Fr.nearz + 0.01f); } // sorted by where the middle of it hangs
    else if (s->seg > 6) { Curve q; bend(s, P, N, &q); for (int j = 1; j <= q.m; j++) w = mn(w, M[3] * q.p[j].x + M[7] * q.p[j].y + M[11] * q.p[j].z + M[15]); w = mx(w, Fr.nearz); } else w -= s->len * k * 0.35f; key[i] = w; lo = mn(lo, w); hi = mx(hi, w); n++;
  }
#define SOFTEN(I, O) do { if (S[I].seg == LJ) { Hang q; hang(S + (I), P, N, L, &q); soften_long(S, I, &q, cam, O); } else { Curve q; bend(S + (I), P, N, &q); soften(S, I, &q, cam, O); } } while (0)
#define ALIKE(A, B) (((A)->seg == LJ) == ((B)->seg == LJ) && beside(A, B, P, N))
  int dome = 0; for (int l = 0; l < Fr.nl; l++) if (Li[l].deep >= 0 && Dp[(int)Li[l].deep].soft > 0.f) dome = 1; const int grp = Fr.stride * 3; if (dome) {
    int ng = (K + grp - 1) / grp; for (int i = 0; i < K; i += grp) { int at = -1; for (int j = i; j < i + grp && j < K; j += Fr.stride) if (key[j] >= 0.f) { at = j; break; } order[i / grp] = (u32)at; if (at < 0) continue; SOFTEN(at, sf + ng + i / grp); }
    spread(S, P, N, order, sf + ng, sf, ng); int ns = 2 * ng;
    for (int i = 0; i < K; i += Fr.stride) if (key[i] >= 0.f) { int g = i / grp; const Strand *s = S + i; if (ALIKE(s, S + order[g])) gid[i] = g; else if (g + 1 < ng && order[g + 1] != 0xffffffffu && ALIKE(s, S + order[g + 1])) gid[i] = g + 1; else if (g && order[g - 1] != 0xffffffffu && ALIKE(s, S + order[g - 1])) gid[i] = g - 1; else { SOFTEN(i, sf + ns); gid[i] = ns; if (ns < K - 1) ns++; } }
    stray = ns - 2 * ng; }
  if (!n) return 0; f32 q = 65535.f / mx(1e-6f, hi - lo); for (int i = 0; i < 65537; i++) bucket[i] = 0; for (int i = 0; i < K; i += Fr.stride) if (key[i] >= 0) bucket[(int)((key[i] - lo) * q) + 1]++; for (int i = 0; i < 65536; i++) bucket[i + 1] += bucket[i]; for (int i = 0; i < K; i += Fr.stride) if (key[i] >= 0) order[bucket[(int)((key[i] - lo) * q)]++] = i;
  Curve c; Hang hg; const f32 ipi = 0.31830989f; V3 up = v3(Fr.up[0], Fr.up[1], Fr.up[2]);
  for (int o = 0; o < n; o++) {
    const Strand *s = S + order[o]; const int lg = s->seg == LJ; int m; const V3 *pt, *tt; if (lg) { hang(s, P, N, L, &hg); m = LJ; pt = hg.p; tt = hg.t; c.N = hg.N; c.T = hg.T; c.S = hg.S; c.L = hg.L; } else { m = bend(s, P, N, &c); pt = c.p; tt = c.t; } f32 sp[LJ + 1][5]; int vis = 0;
    for (int j = 0; j <= m; j++) { V3 p = pt[j]; f32 w = M[3] * p.x + M[7] * p.y + M[11] * p.z + M[15]; w = mx(w, 0.02f); f32 iw = 1.f / w, x = (M[0] * p.x + M[4] * p.y + M[8] * p.z + M[12]) * iw, y = (M[1] * p.x + M[5] * p.y + M[9] * p.z + M[13]) * iw, u = (f32)j / m; sp[j][0] = (x * 0.5f + 0.5f) * GW; sp[j][1] = (y * 0.5f + 0.5f) * GH; sp[j][2] = w; sp[j][3] = s->wid * k * Fr.wmul * Fr.pxscale * iw * (lg ? 1.f - 0.80f * u * u * u : 1.f - 0.72f * u * u); sp[j][4] = s->root[3] * 0.00392157f * (lg ? (1.f - 0.66f * u * u * u * u) * mn(1.f, 0.45f + 4.f * u) : 1.f - 0.45f * u * u * u);
      if (!vis && sp[j][0] >= 0 && sp[j][1] >= 0 && sp[j][0] < GW && sp[j][1] < GH) { int g = (int)sp[j][1] * GW + (int)sp[j][0]; if (FB[g * 4 + 3] < 0.99f && SZ[g] > w - 0.004f) vis = 1; } }
    if (!vis) continue;
    u32 h = hs(order[o] + 77u); f32 jx = u01(h) * 2.f - 1.f, jy = u01(hs(h)) * 2.f - 1.f; V3 V = norm(sub(cam, pt[m / 2])), Nn = c.N, Nl = norm(mad(mad(Nn, c.S, s->ns), c.T, s->nt)); f32 gl = s->tip[3] * 0.00392157f * Fr.gloss, oc = s->occ * 0.00392157f, cr[3], ct[3]; for (int e = 0; e < 3; e++) { f32 a = s->root[e] * 0.00392157f, b = s->tip[e] * 0.00392157f; cr[e] = a * a; ct[e] = b * b; }
    v128_t col[LJ + 1]; f32 hh = 0.5f + 0.5f * dot(Nl, up); f32 sleek = mx(s->reg < 3 ? 0.50f : 0.f, ss(0.0100f, 0.0170f, s->len)); V3 Ld[MAXL]; f32 Lr[MAXL], Lm[MAXL], Sh[3][3], Kp[3]; int nl = Fr.nl, mj = lg ? LJ / 2 : (m + 1) / 2; f32 l0 = 0.4f * cr[0] + 0.5f * cr[1] + 0.1f * cr[2], l1 = 0.4f * ct[0] + 0.5f * ct[1] + 0.1f * ct[2], kf = s->reg == 7 && !lg ? 0.32f : 1.f; for (int e = 0; e < 3; e++) Kp[e] = mix(0.50f, 0.24f, sat(mix(l0, l1, e * 0.5f) * 1.4f)) * kf;
    for (int l = 0; l < nl; l++) { const Light *q = Li + l; if (q->deep >= 0 && Dp[(int)q->deep].soft > 0.f) { Lr[l] = 0; continue; } Lr[l] = fall(q, pt[lg ? mj : 0], &Ld[l]); Lm[l] = Lr[l] * mx(q->r, mx(q->g, q->b)); if (Lm[l] < 0.006f) { Lr[l] = 0; continue; } if (q->deep >= 0) for (int e = 0; e < 3; e++) { int j = e == 2 ? m : e ? mj : lg ? 2 : 0; Sh[(int)q->deep][e] = reach(&Dp[(int)q->deep], mad(pt[j], lg ? hg.n[j] : Nn, 0.0015f * k), jx, jy, Kp[e], lg ? 0.0060f * k : 0.0035f * k + c.L * 0.10f, sleek); } }
    for (int j = 0; j <= m; j++) {
      f32 u = (f32)j / m, uc = lg ? u * u * (1.6f - 0.6f * u) : u, open = mix(1.f - oc, 1.f, sat(1.15f * u * (2.f - u))), r = 0, g = 0, b = 0, sr = 0, sg = 0, sb = 0, C0 = mix(cr[0], ct[0], uc), C1 = mix(cr[1], ct[1], uc), C2 = mix(cr[2], ct[2], uc); V3 t = tt[j]; { f32 M1 = 1.f / mx(0.02f, mx(C0, mx(C1, C2))), z = 0.28f * (1.f - open); C0 *= mix(1.f, C0 * M1, z); C1 *= mix(1.f, C1 * M1, z); C2 *= mix(1.f, C2 * M1, z); } if (lg) { Nn = hg.n[j]; V3 sj = cross(Nn, t); Nl = norm(mad(mad(Nn, sj, s->ns), t, s->nt)); hh = 0.5f + 0.5f * dot(Nl, up); }
      f32 am = open * open; r = mix(Fr.ground[0], Fr.sky[0], hh) * am; g = mix(Fr.ground[1], Fr.sky[1], hh) * am; b = mix(Fr.ground[2], Fr.sky[2], hh) * am; f32 lum = 0.4f * C0 + 0.5f * C1 + 0.1f * C2; if (dome) { const Soft *q = sf + gid[order[o]]; f32 w = mix(1.f, open, Fr.tune[2]), z = lg ? sat((u - 0.20f) * 1.7f) : u * (1.6f - 0.6f * u); r += mix(q->a[0], q->b[0], z) * w; g += mix(q->a[1], q->b[1], z) * w; b += mix(q->a[2], q->b[2], z) * w; f32 e = gl * (lg ? mn(1.f, 2.4f * u) * (1.f - 0.5f * u * u) : u); sr += q->s[0] * e * (0.35f + 0.65f * sq(C0)); sg += q->s[1] * e * (0.35f + 0.65f * sq(C1)); sb += q->s[2] * e * (0.35f + 0.65f * sq(C2)); }
      for (int l = 0; l < nl; l++) {
        const Light *q = Li + l; if (Lr[l] < 1e-5f) continue; V3 d = Ld[l]; f32 nd = dot(Nl, d), md = dot(Nn, d), tl = dot(t, d), sn = sq(mx(0.f, 1.f - tl * tl)), sh, wr = q->wrap; if (md < -0.75f && q->deep < 0) continue;
        if (s->reg == 7 && !lg && md < 0.12f) { f32 a = Lr[l] * sat(0.12f - md) * (q->deep >= 0 ? reach(&Dp[(int)q->deep], pt[j], jx, jy, 0.f, 0.017f * k, 0.f) : 0.6f) * 0.10f; r += q->r * a; g += q->g * a * 0.40f; b += q->b * a * 0.24f; }
        if (q->deep >= 0) { const f32 *S3 = Sh[(int)q->deep]; sh = j <= mj ? mix(S3[0], S3[1], (f32)j / mj) : mix(S3[1], S3[2], (f32)(j - mj) / (m - mj)); if (sh <= 0.001f) continue; sh = mix(sh, sh * open, 0.55f); { f32 pass = Fr.tune[1]; sh = mix(sh, pass + (1.f - pass) * sh, 0.95f * sat(lum * 1.55f - 0.36f) * ss(-0.55f, 0.20f, md)); } } else sh = open * ss(-0.30f, 0.30f, md);
        f32 df = sat((nd + wr) / (1.f + wr)) * (0.56f + 0.44f * sn), vd = -dot(d, V), tr = vd > 0 ? vd * vd * vd * vd * sn * Fr.through : 0.f; f32 s1 = 0, s2 = 0, fr = sat(md * 2.f + 0.5f); if (fr > 0 && Lm[l] > 0.15f) { V3 H = norm(add(d, V)); f32 th = dot(t, H) + 0.10f, t2 = dot(t, H) - 0.12f; s1 = pow_(mx(0.f, 1.f - th * th), 46.f); s2 = pow_(mx(0.f, 1.f - t2 * t2), 9.f); } f32 E = Lr[l] * sh, a = df * E, w = (s1 * 0.32f) * gl * fr * E, x = (s2 * 0.42f * gl * fr + tr) * E;
        r += q->r * a; g += q->g * a; b += q->b * a; sr += q->r * (w + x * sq(C0)); sg += q->g * (w + x * sq(C1)); sb += q->b * (w + x * sq(C2));
      }
      f32 mb = 1.f + 0.24f * lum * lum; col[j] = wasm_f32x4_make((r * C0 * mb + sr) * ipi, (g * C1 * mb + sg) * ipi, (b * C2 * mb + sb) * ipi, 1.f);
    }
    if (s->seg > 6 && !lg) {
      for (int j = 0; j < m; j++) { const f32 *a = sp[j ? j - 1 : 0], *b = sp[j], *d = sp[j + 1], *e = sp[j + 2 <= m ? j + 2 : m]; f32 A[5], B[5]; v128_t ca = col[j]; for (int q = 0; q < 5; q++) A[q] = b[q];
        for (int i = 1; i <= 4; i++) { f32 t = i * 0.25f, t2 = t * t, t3 = t2 * t; for (int q = 0; q < 5; q++) B[q] = q < 2 ? 0.5f * (2.f * b[q] + (d[q] - a[q]) * t + (2.f * a[q] - 5.f * b[q] + 4.f * d[q] - e[q]) * t2 + (3.f * (b[q] - d[q]) + e[q] - a[q]) * t3) : mix(b[q], d[q], t);
          v128_t cb = wasm_f32x4_add(wasm_f32x4_mul(col[j], wasm_f32x4_splat(1.f - t)), wasm_f32x4_mul(col[j + 1], wasm_f32x4_splat(t))); stroke(A, B, ca, cb); for (int q = 0; q < 5; q++) A[q] = B[q]; ca = cb; } }
    } else for (int j = 0; j < m; j++) stroke(sp[j], sp[j + 1], col[j], col[j + 1]);
  }
  return n;
}
