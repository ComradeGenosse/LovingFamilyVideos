// Paws that stay where they are put. A dog follows a path; every paw stands still in the set until it is its turn, then swings to where it will be needed next.
// Nothing here knows about three.js. Times are seconds, places are metres.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const ease = (t) => t * t * t * (t * (6 * t - 15) + 10), rise = (u) => u * u * u * u * (u * (u - 3) + 2.5); // rise: how far one gets while speeding up along ease()
// a way from standing to standing: s(t) from 0 to 1, speeding up for `up` seconds and slowing down for `dn`; also the speed as a share of the fastest
export function glide(t0, t1, up = 0.45, dn = 0.55) {
  const full = t1 - t0 - (up + dn) / 2; return (t) => { const a = clamp(t - t0, 0, t1 - t0), T = t1 - t0; let s = 0; if (a < up) s = up * rise(a / up); else if (a < T - dn) s = up / 2 + a - up; else s = up / 2 + (T - dn - up) + dn * (0.5 - rise((T - a) / dn)); return [s / full, t <= t0 || t >= t1 ? 0 : Math.min(ease(clamp(a / up)), ease(clamp((T - a) / dn)))]; };
}
// a smooth curve through points [x, z]; returns place and direction at a share of its length
export function curve(P) {
  const Q = [], g = (i) => P[clamp(i, 0, P.length - 1)]; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 40; k++) { const u = k / 40, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; Q.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * u + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * u * u + (3 * (b[e] - c[e]) + d[e] - a[e]) * u * u * u))); } Q.push(P[P.length - 1]);
  const L = [0]; for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const len = L[L.length - 1], at = (s) => { const w = clamp(s) * len; let i = 1; while (i < L.length - 1 && L[i] < w) i++; const u = (w - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return [mix(Q[i - 1][0], Q[i][0], u), mix(Q[i - 1][1], Q[i][1], u)]; };
  return { len, at: (s) => { const p = at(s), a = at(s - 0.07 / len), b = at(s + 0.07 / len); return [p[0], p[1], Math.atan2(b[0] - a[0], b[1] - a[1])]; } };
}
export const TROT = { duty: 0.56, off: { FL: 0, HR: 0.06, FR: 0.5, HL: 0.56 } }, WALKING = { duty: 0.66, off: { FL: 0, HR: 0.28, FR: 0.5, HL: 0.78 } }; // when each paw comes down, as a share of the step cycle
// path(t) -> [x, z, yaw]; paws: rest places; gaits: [{ from, to, cad (cycles a second), lift, ...TROT }]
export function walker({ path, paws, scale, gaits, t0 = 0 }) {
  const rest = { FL: paws.front, FR: [-paws.front[0], paws.front[1]], HL: paws.hind, HR: [-paws.hind[0], paws.hind[1]] }, at = (k, t) => { const [x, z, a] = path(t), [u, v] = rest[k].map((q) => q * scale), c = Math.cos(a), s = Math.sin(a); return [x + u * c + v * s, z - u * s + v * c]; }, plan = {}, falls = [];
  for (const k in rest) {
    const C = [], L = []; let p = at(k, t0), free = -1e9; for (const g of gaits) for (let n = Math.floor(g.from * g.cad) - 2; ; n++) { const a = (n + g.duty - g.off[k]) / g.cad, b = (n + 1 - g.off[k]) / g.cad; if (a >= g.to) break; if (a >= g.from) C.push([a, b, g]); }
    for (const [a, b, g] of C.sort((q, r) => q[0] - r[0])) { if (a < free + 0.03) continue; const q = at(k, b + g.duty / (2 * g.cad)), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < 0.010) continue; L.push({ a, b, p, q, g, amp: clamp(d / (0.262 * 2 * scale / 1.12)), stay: 1e9 }); if (L.length > 1) L[L.length - 2].stay = a; p = q; free = b; falls.push({ t: b, foot: k, amp: clamp(d / 0.15) }); }
    plan[k] = { p0: at(k, t0), L };
  }
  const place = (k, t) => { // where the paw is in the set, how high, and how it is tilted
    const { p0, L } = plan[k]; let i = -1; while (i + 1 < L.length && L[i + 1].a <= t) i++; if (i < 0) { const n = L[0]; return [p0[0], 0, p0[1], n && n.a - t < 0.12 ? 0.55 * n.amp * clamp(1 - (n.a - t) / 0.12) ** 2 : 0]; }
    const w = L[i], n = L[i + 1], g = w.g, A = w.amp, off = 0.55 * A, on = -(g.land ?? 0.16) * A;
    if (t < w.b) { const u = (t - w.a) / (w.b - w.a), e = ease(u); return [mix(w.p[0], w.q[0], e), (g.lift ?? 0.062) * scale * A * Math.sin(Math.PI * u ** 0.85) ** 1.2, mix(w.p[1], w.q[1], e), mix(off, on, e) + 0.55 * A * Math.sin(Math.PI * u) * (1 - u)]; }
    const since = (t - w.b) / (g.duty / g.cad), left = n ? (n.a - t) / (g.duty / g.cad) : 9; return [w.q[0], 0, w.q[1], on * clamp(1 - since / (g.flat ?? 0.14)) ** 2 + (n ? 0.55 * n.amp * clamp(1 - left / 0.28) ** 2 : 0)]; };
  return { falls: falls.sort((a, b) => a.t - b.t), feet(t) { const [x, z, a] = path(t), c = Math.cos(a), s = Math.sin(a), o = {}; for (const k in rest) { const [X, y, Z, q] = place(k, t), dx = X - x, dz = Z - z; o[k] = [(dx * c - dz * s) / scale - rest[k][0], y / scale, (dx * s + dz * c) / scale - rest[k][1], q]; } return o; } };
}
