/* ======================================================== long hair -- */
// Long, silky, hanging hair. Nara has it; Prana and Koba do not. This file is included at the end of fur.c: it uses the tools from there, and nothing in fur.c knows about it,
// so the two finished dogs come out bit for bit as before.
// Hair longer than a hand is wide does not stand on the skin, it falls: down the sides, over the shoulders, onto the floor. For the places with long hair a number of guides
// is laid out anew in every frame (drape): each starts the way the coat is combed, turns down under its own weight and is kept outside the posed body and above the floor.
// Every long strand follows the guides at the three corners of its triangle (hang), gathered into locks, waving together with its neighbours, thin and see-through at its end.
#define GJ 8                 // joints of a guide, after the root
#define GF 8                 // floats per joint: place relative to the root, 0, the way out of the coat there, 0
#define LJ 16                // pieces of a long strand; this number in Strand.seg marks one
#define PARTS 4              // it is sorted and drawn in so many parts, because one end can be far in front of the other
#define PJ (LJ / PARTS)
// what is known about a place where long hair grows (LN in dress.js, written by long.js)
enum { D_COMB = 0, D_LEN = 3, D_LIFT, D_FALL, D_OVER, D_FLEX, D_REG, D_DENS, D_CLUMP, D_SIZE, D_WAVE, D_WL, D_W, D_TAN, D_WHITE = 18, D_PALE = 21, D_DARK, D_HIGH, D_PHASE, D_FLOW, D_TIP, D_SHEEN, D_STEP, D_CRIMP, D_FLY, D_FINE, D_RAG, LD };
// a long strand uses the fields of Strand in its own way
#define SWEEP ta             // how far its end swings to the side with the flow of the coat (m)
#define IN1 cs               // way to the middle of its lock: sideways and along
#define IN2 ct
#define SUB1 tb              // the same for the smaller lock inside it
#define SUB2 flex
#define RISES(u) ((u) * (3.00f - 2.62f * (u))) // a strand rises in the coat and dives with its tip under the hair beside it
#define TURNS lift           // how far the wave runs along the strand (radians)
#define RISE grav            // how high in the coat it lies (m)
#define CRIMP lag            // height of its wave out of the coat, in hundredths of the wave to the side: 40, on her back more, where neighbours wave together and every crest catches the light
typedef struct {
  int n; const u32 *id; const f32 *d; const int *at;                    // places: skin point, description; for each skin point its place or -1
  int ng; const u32 *rep; const int *gu; f32 *g;                        // guides: the place each stands for; for each place its guide; result (GJ x GF)
  int nc; const u32 *cid; f32 *cp; u32 *cell, *cn; int cells;           // some points of the skin that hair may not pass through, sorted into a grid
  int links; const u32 *link; f32 *avg, *num;                          // neighbouring guides
  f32 gust[3], floor;                                                  // wind (1 = as strong as its weight), height of the floor
} Long;
API u32 long_size(void) { return sizeof(Long); }
API u32 long_floats(void) { return LD; }
API u32 long_joints(void) { return GJ * GF; }
API u32 long_parts(void) { return PARTS; }
// numbers for trying things out (lab/hairlab.mjs); the values here are the ones in use
static f32 TN[64] = {
  /* 0 */ 0.62f, 0.72f, 0.55f, 0.30f,     // gathering: into the lock, into the small lock, into single wisps; how much of it lengthwise
  /* 4 */ 0.72f, 0.0050f, 0.060f, 0.f,    // shade between the locks: strength, at which depth (m) it is half as strong, how deep it reaches
  /* 8 */ 0.17f, 1.60f, 0.022f, 0.70f,     // sheen: of the lamp, of the lamp in the colour of the hair, of the sky, of the sky in the colour of the hair
  /* 12 */ 0.55f, 0.35f, 0.025f, 0.35f,    // how much the locks and small locks differ in direction (share of the flow), single hairs (radians); how evenly the lamp reaches into the coat
  /* 16 */ 0.55f, 0.85f, 0.f, 0.f,        // where along the strand it starts to thin out, and how much
  /* 20 */ 0.62f, 0.46f, 0.30f, 0.62f,    // roundness of the locks in the light: across the lock, across the small lock, lengthwise; how far neighbouring locks are out of step in the wave
  /* 24 */ 0.34f, 0.26f, 0.68f, 0.24f,    // difference in brightness from small lock to small lock, from wisp to wisp; how much darker tan and white hair is that lies deep in the coat
  /* 28 */ 3.2f, 0.42f, 0.85f, 0.60f,     // how long a lock is, as a multiple of its width; light and shade of waves in step, how far their crests wander; how much of its length hair covers on the floor
};
API f32 *tune(void) { return TN; }

static struct { f32 x, y, z, ic, iR2; int nx, ny, nz; const f32 *p; const u32 *st; } Gr;
static void sort_body(const Long *L, const f32 *P, const f32 *N) {
  f32 R = 0.055f * Fr.scale; V3 lo = v3(1e9f, 1e9f, 1e9f), hi = v3(-1e9f, -1e9f, -1e9f); for (int i = 0; i < L->nc; i++) { V3 p = ld(P, L->cid[i]); lo = v3(mn(lo.x, p.x), mn(lo.y, p.y), mn(lo.z, p.z)); hi = v3(mx(hi.x, p.x), mx(hi.y, p.y), mx(hi.z, p.z)); }
  f32 c = R; for (;;) { Gr.nx = (int)((hi.x - lo.x) / c) + 1; Gr.ny = (int)((hi.y - lo.y) / c) + 1; Gr.nz = (int)((hi.z - lo.z) / c) + 1; if (Gr.nx * Gr.ny * Gr.nz < L->cells - 1) break; c *= 1.2f; }
  Gr.x = lo.x; Gr.y = lo.y; Gr.z = lo.z; Gr.ic = 1.f / c; Gr.iR2 = 1.f / (R * R); Gr.p = L->cp; Gr.st = L->cell; int C = Gr.nx * Gr.ny * Gr.nz; u32 *st = L->cell; for (int i = 0; i <= C; i++) st[i] = 0;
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
  for (int i = 0; i < L->ng; i++) {
    u32 v = L->id[L->rep[i]]; const f32 *a = L->d + L->rep[i] * LD; f32 *o = L->g + i * GJ * GF; V3 p0 = ld(P, v), n = ld(N, v), c0 = norm(v3(a[0], a[1], a[2])), c = carried(s, v, c0); const f32 len = a[D_LEN] * k;
    f32 fold = ss(0.12f, 0.75f, c.y - c0.y) * sat(a[D_LEN] * 14.f); c = norm(mad(c, n, -dot(c, n))); if (fold > 0.f) c = norm(add(mul(c, 1.f - 0.85f * fold), mul(v3(n.y * n.x, n.y * n.y - 1.f, n.y * n.z), 1.6f * fold))); /* a limb that is folded turns its hair up; so long it does not stay there but falls */
    f32 ds = len / GJ * (1.f - 0.60f * mx(ss(0.15f, 0.70f, -n.y) * ss(0.110f, 0.040f, (p0.y - fy) / k), 0.8f * ss(0.085f, 0.025f, (p0.y - fy) / k))), heap = 0.f; /* what grows on the side she sits on is pressed under her */ V3 d = norm(mad(c, n, a[D_LIFT] * (1.f - 0.55f * fold))), p = p0, out = n, ol = v3(0, 0, 0);
    const f32 *lg = Fr.lag + ((int)(a[D_REG] + 0.5f) & 7) * 48; const f32 sway = a[D_FLEX] * mn(3.6f, a[D_LEN] * 29.f); f32 ph = p0.x * 9.f / k + p0.z * 7.f / k + Fr.time * 1.5f; V3 pull = v3(L->gust[0] + 0.05f * a[D_FLEX] * Fr.wind[0] * sin_(ph), L->gust[1] - 1.f, L->gust[2] + 0.05f * a[D_FLEX] * Fr.wind[2] * sin_(ph * 0.83f + 2.f));
    for (int j = 1; j <= GJ; j++) {
      f32 u = (f32)j / GJ; d = norm(mad(d, pull, a[D_FALL] * (0.06f + 0.50f * u))); /* stiff where it leaves the skin, heavier toward the tip */ const f32 *l = lg + (int)(u * 14.9f) * 3; V3 oj = mul(v3(l[0], l[1], l[2]), sway * u * u), q = add(mad(p, d, ds), sub(oj, ol)); ol = oj;
      V3 m = out; f32 sd = outside(q, &m), need = 0.0050f * k + a[D_OVER] * len * (1.f - exp2_(-4.f * u)); /* the coat is soon as thick as it gets: then a strand stays in sight along its length, not only at its tip */ if (sd < need) q = mad(q, m, need - sd); if (sd < 8.f) out = norm(add(out, m));
      if (q.y < fy) { V3 h = v3(out.x + 0.6f * d.x, 0.f, out.z + 0.6f * d.z); f32 hl = sq(h.x * h.x + h.z * h.z), left = ds * ds - (p.y - fy) * (p.y - fy); left = left > 0.f ? sq(left) : 0.f; if (hl > 1e-4f) q = v3(p.x + h.x / hl * left, fy, p.z + h.z / hl * left); else q.y = fy; if (heap == 0.f) ds *= TN[31]; heap += 1.f; out = norm(v3(0.35f * out.x, 1.f, 0.35f * out.z)); } // on the floor it slides outward, in soft bends, so it covers less ground than it is long, and lies loosely on itself
      V3 e = sub(q, p); f32 el = sq(dot(e, e)); if (el > 1e-6f) { d = mul(e, 1.f / el); q = mad(p, d, ds); if (q.y < fy) q.y = fy; } p = q; o[0] = p.x - p0.x; o[1] = p.y - p0.y; o[2] = p.z - p0.z; o[3] = 0; o[4] = out.x; o[5] = out.y; o[6] = out.z; o[7] = 0; o += GF;
    }
  }
  const int W = GJ * GF; for (int pass = 0; pass < 3; pass++) { // neighbours agree with one another
    for (int i = 0; i < L->ng * W; i++) L->avg[i] = L->g[i]; for (int i = 0; i < L->ng; i++) L->num[i] = 1.f;
    for (int q = 0; q < L->links; q++) { u32 a = L->link[q * 2], b = L->link[q * 2 + 1]; f32 *A = L->avg + a * W, *B = L->avg + b * W; const f32 *x = L->g + a * W, *y = L->g + b * W; const V3 ex = v3(x[W - GF], x[W - GF + 1], x[W - GF + 2]), ey = v3(y[W - GF], y[W - GF + 1], y[W - GF + 2]); const f32 w = ss(-0.10f, 0.72f, dot(norm(ex), norm(ey))); if (w <= 0.f) continue; /* hair that hangs does not follow hair that lies on the floor below it */ for (int e = 0; e < W; e++) { A[e] += w * y[e]; B[e] += w * x[e]; } L->num[a] += w; L->num[b] += w; }
    for (int i = 0; i < L->ng; i++) { f32 z = 1.f / L->num[i]; f32 *g = L->g + i * W, *a = L->avg + i * W; for (int e = 0; e < W; e++) g[e] = 0.35f * g[e] + 0.65f * a[e] * z; } }
}

// long strands: rooted like the others, but with their own locks, lengths and colours
API f32 grow_long_area(const f32 *P, const u32 *T, int nt, const u8 *own, const int *at, const f32 *G, f32 *cdf) { double tot = 0; for (int t = 0; t < nt; t++) { if (own[t]) { int a = at[T[t * 3]], b = at[T[t * 3 + 1]], c = at[T[t * 3 + 2]]; if (a >= 0 && b >= 0 && c >= 0) { V3 p = ld(P, T[t * 3]), n = cross(sub(ld(P, T[t * 3 + 1]), p), sub(ld(P, T[t * 3 + 2]), p)); tot += 0.5 * sq(dot(n, n)) * (G[a * LD + D_DENS] + G[b * LD + D_DENS] + G[c * LD + D_DENS]) * 0.33333f; } } cdf[t] = (f32)tot; } return (f32)tot; }
static Lock lane(V3 p, f32 s, u32 salt) { const f32 a = TN[28], b = 0.30f; Lock l = lock(v3(p.x, p.y / a, p.z - b * p.y), s, salt); f32 y = l.c.y * a; l.c = v3(l.c.x, y, l.c.z + b * y); return l; } // cells drawn out along the fall of the hair (down and a little back), so a lock shows as one long strand and thins out softly; on the back, where hair lies level, they stay round
IN f32 field(V3 p, f32 f, f32 o) { return noise(p.x * f + o, p.y * f, p.z * f + o * 0.7f); }
API int grow_long(const f32 *P, const f32 *N, const u32 *T, int nt, const int *at, const f32 *G, const f32 *cdf, f32 tot, int K, u32 seed, f32 width, Strand *out) {
  rs = seed * 7919u + 17u; int t = 0, o = 0; static const f32 SIZE[4] = {0.0260f, 0.0170f, 0.0105f, 0.0340f};
  for (int s = 0; s < K; s++) {
    f32 want = ((s + rnd()) / K) * tot; while (t < nt - 1 && cdf[t] < want) t++; int ga = at[T[t * 3]], gb = at[T[t * 3 + 1]], gc = at[T[t * 3 + 2]]; f32 r1 = rnd(), r2 = rnd(); if (ga < 0 || gb < 0 || gc < 0) continue; if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; } f32 r0 = 1 - r1 - r2, f[LD]; for (int k = 0; k < LD; k++) f[k] = G[ga * LD + k] * r0 + G[gb * LD + k] * r1 + G[gc * LD + k] * r2;
    u32 a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; V3 A = ld(P, a), e1 = sub(ld(P, b), A), e2 = sub(ld(P, c), A), p = mad(mad(A, e1, r1), e2, r2), n = norm(add(add(mul(ld(N, a), r0), mul(ld(N, b), r1)), mul(ld(N, c), r2)));
    int big = r0 > r1 && r0 > r2 ? ga : r1 > r2 ? gb : gc; f32 s1 = SIZE[(int)(G[big * LD + D_SIZE] + 0.5f) & 3], s2 = s1 * 0.40f, s3 = s1 * 0.15f; Lock L1 = lane(p, s1, 21), L2 = lane(p, s2, 22), L3 = lane(p, s3, 23);
    f32 lr = u01(hs(L1.id + 7)), lq = u01(hs(L1.id + 9)), lh = u01(hs(L1.id + 3)), lt = u01(hs(L1.id + 11)), mr = u01(hs(L2.id + 5)), mq = u01(hs(L2.id + 6)), mh = u01(hs(L2.id + 8)), sr = u01(hs(L3.id + 5)), sh = u01(hs(L3.id + 6)), sq3 = u01(hs(L3.id + 7)); int fly = rnd() < f[D_FLY]; const f32 st = f[D_STEP]; /* 1: every lock waves for itself, 0: all together */
    V3 d = norm(v3(f[0], f[1], f[2])); d = norm(mad(d, n, -dot(d, n))); V3 sd = cross(n, d); Strand S; S.v0 = a; S.v1 = b; S.v2 = c; S.b1 = r1; S.b2 = r2;
    // the longest hairs stand in the middle of a lock, and a third of its length is spent thinning out: no blunt ends
    f32 edge = sat(L1.d * 1.1f), cu = f[D_CLUMP], wisp = ss(0.84f, 0.93f, cu), len = f[D_LEN] * (1.f - (0.24f * cu + 0.26f * wisp) * (1.f - lr)) * (1.f - (0.12f * cu + 0.22f * wisp) * (1.f - mr)) * (1.f - 0.20f * cu * edge * edge) * (0.66f + 0.36f * sq(rnd())) * (1.f - f[D_RAG] * (1.f - 0.65f * lr - 0.35f * mr)); if (len < 0.012f) continue;
    V3 o1 = sub(L1.c, p), o2 = sub(L2.c, p), o3 = sub(L3.c, p); const f32 cl = fly ? 0.f : f[D_CLUMP], ws = fly ? 0.f : mix(0.72f, 1.f, cl), k1 = TN[0] * cl, k2 = TN[1] * ws * (1.f - k1), k3 = TN[2] * ws * (1.f - k1) * (1.f - TN[1] * ws), al = TN[3]; /* smooth hair forms no locks, but it still lies in fine wisps */
    S.IN1 = dot(o1, sd) * k1; S.IN2 = dot(o1, d) * k1 * al; S.SUB1 = dot(o2, sd) * k2 + dot(o3, sd) * k3; S.SUB2 = (dot(o2, d) * k2 + dot(o3, d) * k3) * al;
    // hairs that lie side by side flow the same way: the direction wanders slowly over the coat, and only a little from lock to lock
    f32 flow = f[D_FLOW] * (1.35f * field(p, 8.f, 3.1f) + 0.75f * field(p, 19.f, 7.7f) + (lq - 0.5f) * 2.f * TN[12] + (mq - 0.5f) * 2.f * TN[13]) + (sq3 - 0.5f) * 0.05f + (rnd() - 0.5f) * 2.f * TN[14] + (fly ? (rnd() - 0.5f) * 0.70f : 0.f); S.SWEEP = len * flow;
    S.ns = -(dot(o1, sd) / s1 * TN[20] * cu + dot(o2, sd) / s2 * TN[21] * ws + dot(o3, sd) / s3 * 0.30f * ws); S.nt = -(dot(o1, d) / s1 * TN[22]) * cu * 0.5f;
    // and they wave together: where the wave stands is known for every place (long.js), locks differ from it only a little
    f32 wl = mx(0.012f, f[D_WL]); S.TURNS = 6.2832f * len / wl * (1.f + st * (0.32f * lr + 0.08f * mr - 0.20f)); S.wa = f[D_WAVE] * wl * mix(0.80f + 0.40f * lt, 0.35f + 1.25f * lt, st) * (0.88f + 0.24f * rnd()) * (fly ? 1.5f : 1.f); S.wp = 6.2832f * (f[D_PHASE] + st * (0.70f * field(p, 16.f, 1.3f) + TN[23] * (lq - 0.5f) + 0.20f * (mq - 0.5f)) + (1.f - st) * TN[30] * field(p, 12.f, 4.1f) + 0.05f * rnd() + (fly ? rnd() : 0.f));
    S.len = len; const f32 ht = mix(0.46f * mh + 0.34f * sh + 0.20f * rnd(), 0.58f * lh + 0.26f * mh + 0.16f * sh, cu); S.RISE = f[D_HIGH] * ht * (fly ? 1.8f : 1.f); S.wid = width * (0.74f + 0.50f * rnd()) * (fly ? 0.60f : 1.f) * mix(1.f, 0.88f, f[D_W]) * f[D_FINE];
    f32 bw = ss(0.f, 0.12f, f[D_W]) * ss(1.f, 0.88f, f[D_W]), ww = ss(0.36f, 0.64f, f[D_W] + (rnd() - 0.5f) * 0.45f * bw + (mr - 0.5f) * 0.60f * bw), sk = 0.55f * streak(p, d, 0.0034f, 0.030f) + 0.45f * streak(v3(p.x + 0.31f, p.y, p.z + 0.17f), d, 0.0016f, 0.022f), tone = (1.f + 0.24f * cu * (lt - 0.5f)) * (1.f + TN[24] * mix(0.55f, 1.f, cu) * (mq - 0.5f)) * (1.f + TN[25] * mix(0.6f, 1.f, cu) * (sr - 0.5f)) * (0.94f + 0.12f * rnd()) * (1.f + 0.18f * sk), pick = 0.80f * mr + 0.20f * rnd(), gu = 0.45f * sr + 0.55f * rnd();
    const f32 deepk = fly ? 0.f : TN[26] * mn(1.f, f[D_HIGH] * 55.f) * mix(0.50f, 1.f, cu) * (1.f - ss(0.22f, 0.72f, ht)); /* what lies deep between the locks is dark and red */ int pale = pick < f[D_PALE], dark = !pale && gu < f[D_DARK]; f32 cr[3], ct[3]; static const f32 gold[3] = {0.77f, 0.465f, 0.235f}, blond[3] = {0.84f, 0.64f, 0.42f}, deep[3] = {0.150f, 0.052f, 0.024f};
    for (int e = 0; e < 3; e++) { f32 tn = f[D_TAN + e], wh = f[D_WHITE + e], rt = tn * (e == 0 ? 0.84f : e == 1 ? 0.74f : 0.68f), tp = mix(tn, gold[e], f[D_TIP]); if (pale) { const f32 bl = mix(gold[e], blond[e], wisp); rt = mix(tn, bl, 0.42f); tp = mix(tn, bl, 0.86f); } else if (dark) { rt = tn * 0.74f; tp = mix(tn, deep[e], 0.62f); } cr[e] = mix(rt * tone, wh * (0.90f + 0.10f * sr), ww); ct[e] = mix(tp * tone, wh * (0.92f + 0.10f * mr), ww); { f32 k = deepk * (e == 0 ? 1.f : e == 1 ? 1.14f : 1.20f), kw = deepk * TN[27] / TN[26] * (e == 0 ? 0.94f : e == 1 ? 1.f : 1.10f); k = mix(k, kw, ww); cr[e] *= 1.f - k; ct[e] *= 1.f - 0.72f * k; } }
    for (int e = 0; e < 3; e++) { S.root[e] = enc(cr[e]); S.tip[e] = enc(ct[e]); } S.root[3] = (u8)(255.f * (fly ? 0.50f : 0.92f)); S.tip[3] = (u8)(255.f * sat(f[D_SHEEN] * mix(1.f, 0.62f, ww) * (0.55f + 0.45f * lt + 0.35f * mr + 0.30f * rnd()))); // the sheen lies on whole locks, not on single hairs
    S.seg = LJ; S.occ = (u8)(255.f * (fly ? 0.f : 0.50f * (1.f - 0.45f * ww))); S.reg = (u8)(G[big * LD + D_REG] + 0.5f); (void)rnd(); S.CRIMP = (u8)(100.f * mn(2.5f, f[D_CRIMP]) + 0.5f); out[o++] = S;
  }
  return o;
}

typedef struct { V3 p[LJ + 1], t[LJ + 1], n[LJ + 1], N; } Hang;
IN v128_t ld4(V3 a) { return wasm_f32x4_make(a.x, a.y, a.z, 0); }
IN V3 un4(v128_t q) { return v3(wasm_f32x4_extract_lane(q, 0), wasm_f32x4_extract_lane(q, 1), wasm_f32x4_extract_lane(q, 2)); }
#define MA(a, b, k) wasm_f32x4_add(a, wasm_f32x4_mul(b, wasm_f32x4_splat(k)))
typedef struct { v128_t g[GJ + 1], m[GJ + 1]; V3 p, n, t, b; f32 r; } Way; // the blended guide of one strand
IN void way(const Strand *s, const f32 *P, const f32 *Nn, const Long *L, Way *w) {
  const f32 r0 = 1.f - s->b1 - s->b2; const int pa = L->at[s->v0], pb = L->at[s->v1], pc = L->at[s->v2], ia = L->gu[pa], ib = L->gu[pb], ic = L->gu[pc]; const f32 *A = L->g + ia * GJ * GF, *B = L->g + ib * GJ * GF, *C = L->g + ic * GJ * GF; const v128_t w0 = wasm_f32x4_splat(r0), w1 = wasm_f32x4_splat(s->b1), w2 = wasm_f32x4_splat(s->b2);
  w->p = add(add(mul(ld(P, s->v0), r0), mul(ld(P, s->v1), s->b1)), mul(ld(P, s->v2), s->b2)); w->n = norm(add(add(mul(ld(Nn, s->v0), r0), mul(ld(Nn, s->v1), s->b1)), mul(ld(Nn, s->v2), s->b2))); w->g[0] = wasm_f32x4_splat(0); w->m[0] = ld4(w->n);
#define MIX3(o) wasm_f32x4_add(wasm_f32x4_add(wasm_f32x4_mul(wasm_v128_load(A + (o)), w0), wasm_f32x4_mul(wasm_v128_load(B + (o)), w1)), wasm_f32x4_mul(wasm_v128_load(C + (o)), w2))
  for (int j = 0; j < GJ; j++) { w->g[j + 1] = MIX3(j * GF); w->m[j + 1] = MIX3(j * GF + 4); }
  f32 gl = r0 * L->d[L->rep[ia] * LD + D_LEN] + s->b1 * L->d[L->rep[ib] * LD + D_LEN] + s->b2 * L->d[L->rep[ic] * LD + D_LEN]; w->r = mn(1.f, s->len / mx(1e-4f, gl)) * GJ;
}
// where joint x (0 … GJ) of the guide lies, relative to the root, and which way it runs there
IN v128_t along(const Way *w, f32 x, v128_t *dir, v128_t *out) {
  int i = (int)x; if (i > GJ - 1) i = GJ - 1; const f32 f = x - i, f2 = f * f, f3 = f2 * f; const v128_t q0 = w->g[i ? i - 1 : 0], q1 = w->g[i], q2 = w->g[i + 1], q3 = w->g[i + 2 <= GJ ? i + 2 : GJ];
  *out = MA(wasm_f32x4_mul(w->m[i], wasm_f32x4_splat(1.f - f)), w->m[i + 1], f); if (dir) *dir = MA(MA(MA(wasm_f32x4_mul(q0, wasm_f32x4_splat(-0.5f + 2.f * f - 1.5f * f2)), q1, -5.f * f + 4.5f * f2), q2, 0.5f + 4.f * f - 4.5f * f2), q3, -f + 1.5f * f2);
  return MA(MA(MA(wasm_f32x4_mul(q0, wasm_f32x4_splat(-0.5f * f + f2 - 0.5f * f3)), q1, 1.f - 2.5f * f2 + 1.5f * f3), q2, 0.5f * f + 2.f * f2 - 1.5f * f3), q3, -0.5f * f2 + 0.5f * f3);
}
static f32 IN_A[LJ + 1], IN_B[LJ + 1], UP[LJ + 1], ENV[LJ + 1], SWP[LJ + 1]; // how the strand draws in, rises, waves and swings from root to tip
static void shapes(void) { for (int j = 0; j <= LJ; j++) { f32 u = (f32)j / LJ; IN_A[j] = 0.70f * ss(0.f, 0.62f, u) + 0.30f * u * u; IN_B[j] = 0.85f * ss(0.f, 0.34f, u) + 0.15f * u; UP[j] = RISES(u); ENV[j] = mn(1.f, 2.4f * u); SWP[j] = u * (0.35f + 0.65f * u); } }
static void hang(const Strand *s, const f32 *P, const f32 *Nn, const Long *L, int from, int to, int step, Hang *c) { // the joints from … to of a strand
  Way w; way(s, P, Nn, L, &w); const f32 k = Fr.scale, low = L->floor + 0.002f * k; c->N = w.n; const int a = mx(0, from - step), b = mn(LJ, to + step); V3 q[LJ + 1];
  for (int j = a; j <= b; j += step) {
    f32 u = (f32)j * (1.f / LJ); v128_t dr, m, g = along(&w, u * w.r, &dr, &m); V3 dir = norm(un4(dr)), nn = un4(m); nn = norm(mad(nn, dir, -dot(nn, dir))); V3 sj = cross(nn, dir); const f32 ph = s->wp + s->TURNS * u, wv = s->wa * k * ENV[j];
    V3 e = add(w.p, un4(g)); e = mad(e, sj, (s->IN1 * IN_A[j] + s->SUB1 * IN_B[j] + s->SWEEP * SWP[j]) * k + wv * sin_(ph)); e = mad(e, dir, (s->IN2 * IN_A[j] + s->SUB2 * IN_B[j]) * k); e = mad(e, nn, s->RISE * k * UP[j] + 0.01f * s->CRIMP * wv * sin_(ph + 1.9f)); if (e.y < low) e.y = low; q[j] = e; c->n[j] = nn;
  }
  for (int j = from; j <= to; j += step) { V3 t = norm(sub(q[j + step <= b ? j + step : j], q[j - step >= a ? j - step : j])), n = c->n[j]; c->p[j] = q[j]; c->t[j] = t; c->n[j] = norm(mad(n, t, -dot(n, t))); } // the normal leans with the wave, so every bend catches the light
}
#define SHJ 4                // a long strand has so many pieces in the maps of the lights
API int curves_long(const Strand *S, int K, const f32 *P, const f32 *N, int stride, f32 *out, const Long *L) { // as curves()
  shapes(); f32 *o = out; int n = 0; Curve c; Hang h; for (int s = 0; s < K; s += stride) { const Strand *st = S + s; const f32 op = 0.0039f * st->root[3] * stride, w = st->wid * Fr.scale;
    if (st->seg == LJ) { hang(st, P, N, L, 0, LJ, LJ / SHJ, &h); *o++ = SHJ; *o++ = op; *o++ = w; for (int j = 0; j <= LJ; j += LJ / SHJ) { *o++ = h.p[j].x; *o++ = h.p[j].y; *o++ = h.p[j].z; } } else { int m = bend(st, P, N, &c); *o++ = (f32)m; *o++ = op; *o++ = w; for (int j = 0; j <= m; j++) { *o++ = c.p[j].x; *o++ = c.p[j].y; *o++ = c.p[j].z; } } n++; } return n; }
API void deep_hair_long(int i, const f32 *Q, int n, int every) { // as deep_hair(), but a long strand counts wherever it is in the light, even when its root is not
  Deep *d = &Dp[i]; int R = d->R; f32 k = Fr.scale; for (int q = 0; q < R * R; q++) d->near[q] = 1e9f; for (int q = 0; q < R * R * NLAY; q++) d->lay[q] = 0.f;
  for (int pass = 0; pass < 2; pass++) { const f32 *r = Q; for (int s = 0; s < n; s++) {
    int m = (int)r[0], lg = m == SHJ; const f32 *h = r, *p = r + 3; r += 3 + 3 * (m + 1); if (s % every) continue; f32 x0, y0, z0; if (!into(d, v3(p[0], p[1], p[2]), &x0, &y0, &z0)) continue; if (x0 < 2 || y0 < 2 || x0 > R - 3 || y0 > R - 3) continue; if (!lg) { int q = (int)y0 * R + (int)x0; if (z0 > d->body[q] + 0.020f * k) continue; }
    f32 op = h[1] * every; for (int j = 1; j <= m; j++) {
      f32 x1, y1, z1; p += 3; if (!into(d, v3(p[0], p[1], p[2]), &x1, &y1, &z1)) break; f32 dx = x1 - x0, dy = y1 - y0, l = mx(ab(dx), ab(dy)); int e1 = (int)l + 1; if (e1 > 400) break; f32 q = 1.f / e1, u = (j - 0.5f) / m, wd = mn(1.f, 2.f * h[2] / d->mm * (1.f - 0.62f * u)) * op * mn(1.f, l * q + 0.15f);
      for (int e = 0; e < e1; e++) { f32 t = (e + 0.5f) * q, x = x0 + dx * t, y = y0 + dy * t, z = z0 + (z1 - z0) * t; if (x < 0 || y < 0 || x >= R || y >= R) continue; int g = (int)y * R + (int)x; if (lg && z > d->body[g] + 0.020f * k) continue; if (!pass) { if (z < d->near[g]) d->near[g] = z; } else { f32 dz = z - d->near[g]; int b = dz < LAYER[0] ? 0 : dz < LAYER[1] ? 1 : dz < LAYER[2] ? 2 : 3; d->lay[g * NLAY + b] += wd; } }
      x0 = x1; y0 = y1; z0 = z1; } } }
}

/* -------------------------------------------------- light on long hair -- */
typedef struct { f32 a[3], b[3], s[3], d[3]; } Glow; // soft light near the root and near the tip; what of it can shine back, and where most of that comes from
API u32 glow_size(void) { return sizeof(Glow); }
static void lit_at(V3 p, V3 Nn, V3 Nl, V3 t, const f32 *c, f32 jx, f32 jy, f32 slack, f32 share, f32 *o, f32 *sh, f32 *dir) { // Nn: way out of the coat, Nl: the same, tilted with the lock
  const f32 k = Fr.scale, l0 = 0.4f * c[0] + 0.5f * c[1] + 0.1f * c[2], kap = mix(0.50f, 0.17f, sat(l0 * 1.4f)) - 0.055f * ss(0.55f, 0.80f, l0); f32 un[3] = {0, 0, 0}, a[3] = {0, 0, 0}, g[3] = {0, 0, 0}, tw = 1e-6f; V3 dm = v3(0, 0, 0); const V3 pp = mad(p, Nn, 0.0010f * k);
  for (int l = 0; l < Fr.nl; l++) {
    const Light *q = Li + l; int e = (int)q->deep; if (e < 0 || Dp[e].soft <= 0.f) continue; V3 d; f32 L = fall(q, p, &d); if (L * mx(q->r, mx(q->g, q->b)) < 0.003f) continue; const Deep *D = &Dp[e]; f32 md = dot(Nn, d); if (md < -0.80f) continue; f32 nd = dot(Nl, d), tg = mn(3.f, sq(mx(0.f, 1.f - md * md)) / mx(0.12f, ab(md))), x = l & 1 ? jx : jy, y = l & 1 ? -jy : jx; if (l & 2) { f32 z = x * 0.5f - y * 0.866f; y = x * 0.866f + y * 0.5f; x = z; } L *= from_floor(p, d);
    f32 v = reach1(D, pp, x, y, kap, slack, tg); if (L * mx(q->r, mx(q->g, q->b)) > Fr.tune[3]) { f32 vm = 0, r = 0.0080f * k / D->soft; for (int e2 = 0; e2 < 5; e2++) vm += reach1(D, pp, TAP[e2][0] * r + x * 0.6f, TAP[e2][1] * r + y * 0.6f, kap, slack, tg); v = mix(v, vm * 0.2f, share) * ss(-0.62f, 0.16f, md); }
    f32 td = dot(t, d), df = L * sat((nd + q->wrap) / (1.f + q->wrap)) * (0.56f + 0.44f * sq(mx(0.f, 1.f - td * td))), b = df * v; un[0] += q->r * df; un[1] += q->g * df; un[2] += q->b * df; a[0] += q->r * b; a[1] += q->g * b; a[2] += q->b * b;
    if (sh) { f32 fr = sat(md * 2.f + 0.5f) * L * v, w = fr * (0.35f * q->r + 0.5f * q->g + 0.15f * q->b); g[0] += q->r * fr; g[1] += q->g * fr; g[2] += q->b * fr; tw += w; dm = mad(dm, d, w); }
  }
  for (int e = 0; e < 3; e++) { f32 al = mn(0.92f, Fr.tune[0] * c[e]), v = a[e] / mx(1e-6f, un[e]); if (v < 1.f) a[e] /= 1.f - al * (1.f - v); o[e] = a[e]; if (sh) sh[e] = g[e]; } if (sh) { dir[0] = dm.x / tw; dir[1] = dm.y / tw; dir[2] = dm.z / tw; }
}
static void glow_long(const Strand *S, int i, const f32 *P, const f32 *N, const Long *L, Glow *o) { // at a quarter and at three quarters of its length
  Hang c; const Strand *s = S + i; hang(s, P, N, L, LJ / 4, LJ * 3 / 4, LJ / 4, &c); u32 h = hs((u32)i + 77u); f32 jx = u01(h) * 2.f - 1.f, jy = u01(hs(h)) * 2.f - 1.f; { f32 l = jx * jx + jy * jy; if (l > 1.f) { l = 1.f / sq(l); jx *= l; jy *= l; } } f32 ca[3], cb[3]; for (int e = 0; e < 3; e++) { f32 a = s->root[e] * 0.00392157f, b = s->tip[e] * 0.00392157f; a *= a; b *= b; ca[e] = mix(a, b, 0.25f); cb[e] = mix(a, b, 0.75f); }
  const int A = LJ / 4, B = LJ * 3 / 4; const f32 sl = 0.0045f * Fr.scale; V3 sa = cross(c.n[A], c.t[A]), sb = cross(c.n[B], c.t[B]);
  lit_at(c.p[A], c.n[A], norm(mad(mad(c.n[A], sa, s->ns), c.t[A], s->nt)), c.t[A], ca, jx, jy, sl, 0.55f, o->a, 0, 0); lit_at(c.p[B], c.n[B], norm(mad(mad(c.n[B], sb, s->ns), c.t[B], s->nt)), c.t[B], cb, jx, jy, sl, 0.70f, o->b, o->s, o->d);
}
static void glow_short(const Strand *S, int i, const f32 *P, const f32 *N, V3 cam, Glow *o) { Curve q; bend(S + i, P, N, &q); Soft f; soften(S, i, &q, cam, &f); for (int c = 0; c < 3; c++) { o->a[c] = f.a[c]; o->b[c] = f.b[c]; o->s[c] = f.s[c]; o->d[c] = 0; } }
static void spread_glow(const Strand *S, const f32 *P, const f32 *N, const u32 *at, const Glow *a, Glow *b, int n) { // as spread()
  f32 r = 0.0110f * Fr.scale, ir = 1.f / (r * r); for (int i = 0; i < n; i++) { if (at[i] == 0xffffffffu) continue; const Strand *s = S + at[i]; const int lg = s->seg == LJ; V3 p = ld(P, s->v0), nn = ld(N, s->v0); f32 t = s->tip[1] * 0.00392157f, m = mix(lg ? 0.34f : 0.16f, 0.86f, ss(0.30f, 0.75f, t * t)), w = 0; f32 q[12] = {0};
    for (int j = i - 12; j <= i + 12; j++) { if (j < 0 || j >= n || at[j] == 0xffffffffu) continue; const Strand *e = S + at[j]; if ((e->seg == LJ) != lg) continue; V3 d = sub(ld(P, e->v0), p); f32 g = dot(ld(N, e->v0), nn); if (g < 0.5f || (!lg && e->reg != s->reg)) continue; f32 k = exp_(-dot(d, d) * ir) * g; w += k; const f32 *x = a[j].a; for (int c = 0; c < 12; c++) q[c] += x[c] * k; }
    b[i] = a[i]; w = 1.f / w; f32 *y = b[i].a; const f32 *x = a[i].a; for (int c = 0; c < (lg ? 12 : 6); c++) y[c] = mix(x[c], q[c] * w, c < 6 ? m : 0.75f); }
}

/* --------------------------------------------------------- drawing it -- */
static f32 SHADE, HALF, REACH;
IN void put_long(int g, f32 cov, f32 z, v128_t c) { // as put(), but what lies deeper than the hair in front of it gets darker sooner: that is what separates one lock from the next
  v128_t q = wasm_v128_load(FB + g * 4); f32 A = wasm_f32x4_extract_lane(q, 3); if (A > 0.996f) return; f32 v = (SZ[g] - z) * SOFT + BIAS; if (v <= 0.f) return; if (v < 1.f) cov *= v;
  f32 a = cov * (1.f - A), dk = 1.f; if (A < 1e-5f) F0[g] = z; else { f32 e = z - FZ[g] / A; if (e > 0.f && e < REACH) dk = 1.f - SHADE * e / (e + HALF) * (1.f - e / REACH) * mn(1.f, 1.5f * A); }
  FZ[g] += a * z; v128_t k = wasm_f32x4_make(a * dk, a * dk, a * dk, a); wasm_v128_store(FB + g * 4, wasm_f32x4_add(q, wasm_f32x4_mul(c, k)));
}
static void stroke_long(const f32 *a, const f32 *b, v128_t ca, v128_t cb) { // as stroke()
  int steep = ab(b[1] - a[1]) > ab(b[0] - a[0]); f32 m0 = steep ? a[1] : a[0], n0 = steep ? a[0] : a[1], m1 = steep ? b[1] : b[0], n1 = steep ? b[0] : b[1]; if (m1 < m0) { f32 t = m0; m0 = m1; m1 = t; t = n0; n0 = n1; n1 = t; const f32 *q = a; a = b; b = q; v128_t v = ca; ca = cb; cb = v; }
  int LM = steep ? GH : GW, LN = steep ? GW : GH, i0 = (int)__builtin_ceilf(mx(m0, 0.f) - 0.5f), i1 = (int)__builtin_ceilf(mn(m1, (f32)LM) - 0.5f) - 1; if (i1 < i0) return; f32 im = 1.f / (m1 - m0), sl = (n1 - n0) * im, hy = sq(1.f + sl * sl); v128_t dc = wasm_f32x4_sub(cb, ca);
  for (int i = i0; i <= i1; i++) {
    f32 t = (i + 0.5f - m0) * im, c = n0 + sl * (i + 0.5f - m0), hw = (a[3] + (b[3] - a[3]) * t) * hy, lo = c - hw, hi = c + hw; if (hi <= 0 || lo >= LN) continue; f32 z = a[2] + (b[2] - a[2]) * t, op = a[4] + (b[4] - a[4]) * t; v128_t col = wasm_f32x4_add(ca, wasm_f32x4_mul(dc, wasm_f32x4_splat(t))); int j0 = (int)mx(0.f, fl(lo)), j1 = (int)mn(LN - 1.f, fl(hi));
    for (int j = j0; j <= j1; j++) { f32 cov = mn(hi, j + 1.f) - mx(lo, (f32)j); if (cov > 0) put_long(steep ? i * GW + j : j * GW + i, mn(cov, 1.f) * op, z, col); }
  }
}
IN int same(const Strand *a, const Strand *b, const f32 *P, const f32 *N) { return (a->seg == LJ) == (b->seg == LJ) && beside(a, b, P, N); }
IN f32 lobe(f32 x, f32 n) { return pow_(mx(0.f, 1.f - x * x), n); }
IN f32 depth(const f32 *M, V3 p) { return M[3] * p.x + M[7] * p.y + M[11] * p.z + M[15]; }
// As draw(), for a dog that has long strands among the short ones. item, key, order: scratch, one entry per strand and for each long one PARTS - 1 more
API int draw_long(const Strand *S, int K, const f32 *P, const f32 *N, f32 *key, u32 *order, u32 *item, f32 *fb, f32 *fz, f32 *f0, const f32 *sz, Glow *sf, u32 *gid, const Long *L) {
  FB = fb; FZ = fz; F0 = f0; SZ = sz; GW = Fr.W; GH = Fr.H; SOFT = 1.f / Fr.soft; BIAS = Fr.bias / Fr.soft; DARK = Fr.depthdark; const f32 *M = Fr.vp; V3 cam = v3(Fr.cam[0], Fr.cam[1], Fr.cam[2]); const f32 k = Fr.scale; f32 lo = 1e9f, hi = 0; int n = 0; SHADE = TN[4]; HALF = TN[5] * k; REACH = TN[6] * k; shapes();
#define TAKE(ID, W) do { f32 z_ = W; key[n] = z_; item[n++] = ID; lo = mn(lo, z_); hi = mx(hi, z_); } while (0)
#define PLACE(p, w, X, Y) f32 X = (M[0] * (p).x + M[4] * (p).y + M[8] * (p).z + M[12]) / (w), Y = (M[1] * (p).x + M[5] * (p).y + M[9] * (p).z + M[13]) / (w)
  for (int i = 0; i < K; i += Fr.stride) { // which strands, and which parts of the long ones, can be seen at all?
    const Strand *s = S + i; gid[i] = 0xffffffffu;
    if (s->seg == LJ) {
      V3 a = ld(P, s->v0); f32 w = depth(M, a), len = s->len * k; if (w < Fr.nearz - len) continue; { f32 g = mx(w, 0.f) * 1.02f + (len + 0.03f * k) * 6.f, x = M[0] * a.x + M[4] * a.y + M[8] * a.z + M[12], y = M[1] * a.x + M[5] * a.y + M[9] * a.z + M[13]; if (x < -g || x > g || y < -g || y > g) continue; }
      Way y; way(s, P, N, L, &y); int any = 0; V3 q[2 * PARTS + 1]; f32 z[2 * PARTS + 1]; u8 in[2 * PARTS + 1]; for (int j = 0; j <= 2 * PARTS; j++) { f32 u = j * (0.5f / PARTS); v128_t m, g = along(&y, u * y.r, 0, &m); q[j] = add(y.p, mad(un4(g), un4(m), s->RISE * k * RISES(u))); z[j] = depth(M, q[j]); in[j] = 0; if (z[j] < Fr.nearz) continue; PLACE(q[j], z[j], X, Y); if (X < -1.03f || X > 1.03f || Y < -1.03f || Y > 1.03f) continue; int gx = (int)((X * 0.5f + 0.5f) * GW), gy = (int)((Y * 0.5f + 0.5f) * GH); gx = gx < 0 ? 0 : gx >= GW ? GW - 1 : gx; gy = gy < 0 ? 0 : gy >= GH ? GH - 1 : gy; in[j] = SZ[gy * GW + gx] > z[j] - 0.012f * k; }
      for (int e = 0; e < PARTS; e++) if (in[e * 2] | in[e * 2 + 1] | in[e * 2 + 2]) { TAKE((u32)i * PARTS + e, mx(z[e * 2 + 1], Fr.nearz)); any = 1; } if (any) gid[i] = 0; continue;
    }
    V3 a = ld(P, s->v0); f32 r0 = 1.f - s->b1 - s->b2; V3 p = add(add(mul(a, r0), mul(ld(P, s->v1), s->b1)), mul(ld(P, s->v2), s->b2)), nn = add(add(mul(ld(N, s->v0), r0), mul(ld(N, s->v1), s->b1)), mul(ld(N, s->v2), s->b2));
    V3 v = sub(cam, p); f32 vl = sq(dot(v, v)); if (dot(nn, v) < -(0.30f + 0.45f * s->lift) * vl) continue; f32 w = depth(M, p); if (w < Fr.nearz + 0.01f) continue; f32 x = M[0] * p.x + M[4] * p.y + M[8] * p.z + M[12], y = M[1] * p.x + M[5] * p.y + M[9] * p.z + M[13], g = w * 1.02f + s->len * k * 6.f; if (x < -g || x > g || y < -g || y > g) continue;
    if (s->seg > 6) { Curve q; bend(s, P, N, &q); for (int j = 1; j <= q.m; j++) w = mn(w, depth(M, q.p[j])); w = mx(w, Fr.nearz); } else w -= s->len * k * 0.35f; TAKE((u32)i * PARTS, w); gid[i] = 0;
  }
#define GLOW(I, O) do { if (S[I].seg == LJ) glow_long(S, I, P, N, L, O); else glow_short(S, I, P, N, cam, O); } while (0)
  int dome = 0; for (int l = 0; l < Fr.nl; l++) if (Li[l].deep >= 0 && Dp[(int)Li[l].deep].soft > 0.f) dome = 1; const int grp = Fr.stride * 3; if (dome) { // one evaluation serves three neighbouring hairs
    int ng = (K + grp - 1) / grp; for (int i = 0; i < K; i += grp) { int at = -1; for (int j = i; j < i + grp && j < K; j += Fr.stride) if (gid[j] != 0xffffffffu) { at = j; break; } order[i / grp] = (u32)at; if (at < 0) continue; GLOW(at, sf + ng + i / grp); }
    spread_glow(S, P, N, order, sf + ng, sf, ng); int ns = 2 * ng;
    for (int i = 0; i < K; i += Fr.stride) if (gid[i] != 0xffffffffu) { int g = i / grp; const Strand *s = S + i; if (same(s, S + order[g], P, N)) gid[i] = g; else if (g + 1 < ng && order[g + 1] != 0xffffffffu && same(s, S + order[g + 1], P, N)) gid[i] = g + 1; else if (g && order[g - 1] != 0xffffffffu && same(s, S + order[g - 1], P, N)) gid[i] = g - 1; else { GLOW(i, sf + ns); gid[i] = ns; if (ns < K - 1) ns++; } }
    stray = ns - 2 * ng; }
  if (!n) return 0; f32 q = 65535.f / mx(1e-6f, hi - lo); for (int i = 0; i < 65537; i++) bucket[i] = 0; for (int i = 0; i < n; i++) bucket[(int)((key[i] - lo) * q) + 1]++; for (int i = 0; i < 65536; i++) bucket[i + 1] += bucket[i]; for (int i = 0; i < n; i++) order[bucket[(int)((key[i] - lo) * q)]++] = item[i];
  Curve c; Hang hg; const f32 ipi = 0.31830989f; V3 up = v3(Fr.up[0], Fr.up[1], Fr.up[2]); f32 THIN[LJ + 1], FADE[LJ + 1]; for (int j = 0; j <= LJ; j++) { f32 u = (f32)j / LJ, e = ss(TN[16], 1.06f, u); THIN[j] = 1.f - 0.72f * e; FADE[j] = (1.f - TN[17] * e) * mn(1.f, 0.45f + 5.f * u); }
  for (int o = 0; o < n; o++) {
    const u32 id = order[o] / PARTS, part = order[o] % PARTS; const Strand *s = S + id; const int lg = s->seg == LJ; int j0 = 0, m; const V3 *pt, *tt; if (lg) { j0 = part * PJ; m = j0 + PJ; hang(s, P, N, L, j0, m, 1, &hg); pt = hg.p; tt = hg.t; c.N = hg.N; } else { m = bend(s, P, N, &c); pt = c.p; tt = c.t; } const int all = lg ? LJ : m; f32 sp[LJ + 1][5]; int vis = 0; const f32 w0 = s->wid * k * Fr.wmul * Fr.pxscale, a0 = s->root[3] * 0.00392157f;
    for (int j = j0; j <= m; j++) { V3 p = pt[j]; f32 w = mx(depth(M, p), 0.02f), iw = 1.f / w, x = (M[0] * p.x + M[4] * p.y + M[8] * p.z + M[12]) * iw, y = (M[1] * p.x + M[5] * p.y + M[9] * p.z + M[13]) * iw, u = (f32)j / all; sp[j][0] = (x * 0.5f + 0.5f) * GW; sp[j][1] = (y * 0.5f + 0.5f) * GH; sp[j][2] = w; sp[j][3] = w0 * iw * (lg ? THIN[j] : 1.f - 0.72f * u * u); sp[j][4] = a0 * (lg ? FADE[j] : 1.f - 0.45f * u * u * u);
      if (!vis && sp[j][0] >= 0 && sp[j][1] >= 0 && sp[j][0] < GW && sp[j][1] < GH) { int g = (int)sp[j][1] * GW + (int)sp[j][0]; if (FB[g * 4 + 3] < 0.99f && SZ[g] > w - 0.004f) vis = 1; } }
    if (!vis) continue;
    u32 h = hs(id + 77u); f32 jx = u01(h) * 2.f - 1.f, jy = u01(hs(h)) * 2.f - 1.f, cr[3], ct[3]; V3 V = norm(sub(cam, pt[j0])), Nn = c.N, Nl = lg ? Nn : norm(mad(mad(Nn, c.S, s->ns), c.T, s->nt)); const f32 gl = s->tip[3] * 0.00392157f * Fr.gloss, oc = s->occ * 0.00392157f; for (int e = 0; e < 3; e++) { f32 a = s->root[e] * 0.00392157f, b = s->tip[e] * 0.00392157f; cr[e] = a * a; ct[e] = b * b; }
    v128_t col[LJ + 1]; f32 hh = 0.5f + 0.5f * dot(Nl, up); const f32 sleek = lg ? TN[15] : mx(s->reg < 3 ? 0.50f : 0.f, ss(0.0100f, 0.0170f, s->len)); V3 Ld[MAXL]; f32 Lr[MAXL], Lm[MAXL], Sh[3][3], Kp[3]; const int nl = Fr.nl, mj = lg ? j0 + PJ / 2 : (m + 1) / 2; f32 l0 = 0.4f * cr[0] + 0.5f * cr[1] + 0.1f * cr[2], l1 = 0.4f * ct[0] + 0.5f * ct[1] + 0.1f * ct[2], kf = s->reg == 7 && !lg ? 0.32f : 1.f; for (int e = 0; e < 3; e++) Kp[e] = mix(0.50f, 0.24f, sat(mix(l0, l1, e * 0.5f) * 1.4f)) * kf;
    for (int l = 0; l < nl; l++) { const Light *q = Li + l; if (q->deep >= 0 && Dp[(int)q->deep].soft > 0.f) { Lr[l] = 0; continue; } Lr[l] = fall(q, pt[lg ? mj : 0], &Ld[l]); Lm[l] = Lr[l] * mx(q->r, mx(q->g, q->b)); if (Lm[l] < 0.006f) { Lr[l] = 0; continue; } if (q->deep >= 0) { f32 *R3 = Sh[(int)q->deep]; if (lg) { R3[1] = reach(&Dp[(int)q->deep], mad(pt[mj], hg.n[mj], 0.0015f * k), jx, jy, Kp[1], 0.0060f * k, sleek); R3[0] = R3[2] = R3[1]; } else for (int e = 0; e < 3; e++) R3[e] = reach(&Dp[(int)q->deep], mad(pt[e == 2 ? m : e ? mj : 0], Nn, 0.0015f * k), jx, jy, Kp[e], 0.0035f * k + c.L * 0.10f, sleek); } }
    const Glow *gq = dome ? sf + gid[id] : 0; V3 Hs = up; f32 sharp = 0; if (lg && gq) { V3 D = v3(gq->d[0], gq->d[1], gq->d[2]); f32 dl = sq(dot(D, D)); sharp = dl; Hs = norm(add(mul(D, 1.f / mx(1e-4f, dl)), V)); }
    for (int j = j0; j <= m; j++) {
      f32 u = (f32)j / all, uc = lg ? ss(0.12f, 1.f, u) : u, open = mix(1.f - oc, 1.f, sat(1.15f * u * (2.f - u))), r = 0, g = 0, b = 0, sr = 0, sg = 0, sb = 0, C0 = mix(cr[0], ct[0], uc), C1 = mix(cr[1], ct[1], uc), C2 = mix(cr[2], ct[2], uc); V3 t = tt[j]; { f32 M1 = 1.f / mx(0.02f, mx(C0, mx(C1, C2))), z = 0.28f * (1.f - open); C0 *= mix(1.f, C0 * M1, z); C1 *= mix(1.f, C1 * M1, z); C2 *= mix(1.f, C2 * M1, z); } if (lg) { Nn = hg.n[j]; V3 sj = cross(Nn, t); Nl = norm(mad(mad(Nn, sj, s->ns), t, s->nt)); hh = 0.5f + 0.5f * dot(Nl, up); }
      const f32 wave = lg && s->CRIMP > 40 ? 1.f + TN[29] * 0.01f * (s->CRIMP - 40) * sin_(s->wp + s->TURNS * u + 1.9f) * ENV[j] : 1.f; /* where all wave together, light reaches the crests and not the troughs */ f32 am = open * open; r = mix(Fr.ground[0], Fr.sky[0], hh) * am; g = mix(Fr.ground[1], Fr.sky[1], hh) * am; b = mix(Fr.ground[2], Fr.sky[2], hh) * am; f32 lum = 0.4f * C0 + 0.5f * C1 + 0.1f * C2;
      if (gq) { f32 w = mix(1.f, open, Fr.tune[2]), z = lg ? sat((u - 0.20f) * 1.7f) : u * (1.6f - 0.6f * u); r += mix(gq->a[0], gq->b[0], z) * w; g += mix(gq->a[1], gq->b[1], z) * w; b += mix(gq->a[2], gq->b[2], z) * w;
        if (lg) { f32 e = gl * mn(1.f, 2.6f * u) * FADE[j], th = dot(t, Hs), n1 = mix(5.f, 34.f, sharp * sharp * sharp), a1 = lobe(th + 0.12f, n1) * mix(TN[10], TN[8], sharp * sharp * sharp) * e, a2 = lobe(th - 0.16f, n1 * 0.4f) * mix(TN[11], TN[9], sharp * sharp * sharp) * e; sr += gq->s[0] * (a1 + a2 * C0); sg += gq->s[1] * (a1 + a2 * C1); sb += gq->s[2] * (a1 + a2 * C2); }
        else { f32 e = gl * u; sr += gq->s[0] * e * (0.35f + 0.65f * sq(C0)); sg += gq->s[1] * e * (0.35f + 0.65f * sq(C1)); sb += gq->s[2] * e * (0.35f + 0.65f * sq(C2)); } }
      for (int l = 0; l < nl; l++) {
        const Light *q = Li + l; if (Lr[l] < 1e-5f) continue; V3 d = Ld[l]; f32 nd = dot(Nl, d), md = dot(Nn, d), tl = dot(t, d), sn = sq(mx(0.f, 1.f - tl * tl)), sh, wr = q->wrap; if (md < -0.75f && q->deep < 0) continue;
        if (s->reg == 7 && !lg && md < 0.12f) { f32 a = Lr[l] * sat(0.12f - md) * (q->deep >= 0 ? reach(&Dp[(int)q->deep], pt[j], jx, jy, 0.f, 0.017f * k, 0.f) : 0.6f) * 0.10f; r += q->r * a; g += q->g * a * 0.40f; b += q->b * a * 0.24f; }
        if (q->deep >= 0) { const f32 *S3 = Sh[(int)q->deep]; sh = lg ? S3[1] : j <= mj ? mix(S3[0], S3[1], (f32)j / mj) : mix(S3[1], S3[2], (f32)(j - mj) / (m - mj)); if (sh <= 0.001f) continue; sh = mix(sh, sh * open, 0.55f); { f32 pass = Fr.tune[1]; sh = mix(sh, pass + (1.f - pass) * sh, 0.95f * sat(lum * 1.55f - 0.36f) * ss(-0.55f, 0.20f, md)); } } else sh = open * ss(-0.30f, 0.30f, md);
        f32 df = sat((nd + wr) / (1.f + wr)) * (0.56f + 0.44f * sn), vd = -dot(d, V), tr = vd > 0 ? vd * vd * vd * vd * sn * Fr.through : 0.f; f32 s1 = 0, s2 = 0, fr = sat(md * 2.f + 0.5f); if (fr > 0 && Lm[l] > 0.15f) { V3 H = norm(add(d, V)); f32 th = dot(t, H); s1 = lobe(th + 0.10f, 46.f) * (lg ? TN[8] : 0.32f); s2 = lobe(th - 0.12f, 9.f) * (lg ? TN[9] : 0.42f); } f32 E = Lr[l] * sh, a = df * E, w = s1 * gl * fr * E, x = (s2 * gl * fr + tr) * E;
        r += q->r * a; g += q->g * a; b += q->b * a; sr += q->r * (w + x * (lg ? C0 : sq(C0))); sg += q->g * (w + x * (lg ? C1 : sq(C1))); sb += q->b * (w + x * (lg ? C2 : sq(C2)));
      }
      f32 mb = (1.f + 0.24f * lum * lum) * wave; col[j] = wasm_f32x4_make((r * C0 * mb + sr) * ipi, (g * C1 * mb + sg) * ipi, (b * C2 * mb + sb) * ipi, 1.f);
    }
    if (s->seg > 6 && !lg) { // whiskers: a smooth curve through the joints
      for (int j = 0; j < m; j++) { const f32 *a = sp[j ? j - 1 : 0], *b = sp[j], *d = sp[j + 1], *e = sp[j + 2 <= m ? j + 2 : m]; f32 A[5], B[5]; v128_t ca = col[j]; for (int q = 0; q < 5; q++) A[q] = b[q];
        for (int i = 1; i <= 4; i++) { f32 t = i * 0.25f, t2 = t * t, t3 = t2 * t; for (int q = 0; q < 5; q++) B[q] = q < 2 ? 0.5f * (2.f * b[q] + (d[q] - a[q]) * t + (2.f * a[q] - 5.f * b[q] + 4.f * d[q] - e[q]) * t2 + (3.f * (b[q] - d[q]) + e[q] - a[q]) * t3) : mix(b[q], d[q], t);
          v128_t cb = wasm_f32x4_add(wasm_f32x4_mul(col[j], wasm_f32x4_splat(1.f - t)), wasm_f32x4_mul(col[j + 1], wasm_f32x4_splat(t))); stroke_long(A, B, ca, cb); for (int q = 0; q < 5; q++) A[q] = B[q]; ca = cb; } }
    } else for (int j = j0; j < m; j++) stroke_long(sp[j], sp[j + 1], col[j], col[j + 1]);
  }
  return n;
}
