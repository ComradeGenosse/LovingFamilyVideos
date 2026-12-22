// Small signed-distance-field toolkit: primitives, smooth blends and a naive
// surface-nets mesher. Prana's body is sculpted from these, so changing a
// number in dog.js re-sculpts the whole character.
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const mix = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function smin(a, b, k) { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }
export function smax(a, b, k) { return -smin(-a, -b, k); }

export function ellipsoid(cx, cy, cz, rx, ry, rz) {
  return (x, y, z) => {
    const px = x - cx, py = y - cy, pz = z - cz;
    const k0 = Math.hypot(px / rx, py / ry, pz / rz);
    const k1 = Math.hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz));
    return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
  };
}
// capsule with a different radius at each end
export function cone(a, b, r1, r2) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], L2 = bx * bx + by * by + bz * bz;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const h = clamp((px * bx + py * by + pz * bz) / L2);
    return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (r1 + (r2 - r1) * h);
  };
}

export function gradient(f, x, y, z, e = 0.002) {
  let gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e);
  const l = Math.hypot(gx, gy, gz) || 1;
  return [gx / l, gy / l, gz / l, l / (2 * e)];
}

// f: distance function, min/max: bounds, h: cell size
export function surfaceNets(f, min, max, h, eps = 0.003) {
  const nx = Math.ceil((max[0] - min[0]) / h) + 1, ny = Math.ceil((max[1] - min[1]) / h) + 1, nz = Math.ceil((max[2] - min[2]) / h) + 1;
  const D = new Float32Array(nx * ny * nz).fill(1);
  const id = (i, j, k) => i + nx * (j + ny * k);
  // evaluate in blocks and skip the ones that cannot contain surface
  const B = 6, rad = B * h * 0.95;
  for (let k0 = 0; k0 < nz; k0 += B) for (let j0 = 0; j0 < ny; j0 += B) for (let i0 = 0; i0 < nx; i0 += B) {
    const c = f(min[0] + (i0 + B / 2) * h, min[1] + (j0 + B / 2) * h, min[2] + (k0 + B / 2) * h);
    const skip = Math.abs(c) > rad * 1.9;
    for (let k = k0; k < Math.min(nz, k0 + B); k++) for (let j = j0; j < Math.min(ny, j0 + B); j++) for (let i = i0; i < Math.min(nx, i0 + B); i++)
      D[id(i, j, k)] = skip ? c : f(min[0] + i * h, min[1] + j * h, min[2] + k * h);
  }
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  const E = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  const d = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0;
    for (let c = 0; c < 8; c++) { d[c] = D[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]; if (d[c] < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of E) if ((d[a] < 0) !== (d[b] < 0)) {
      const t = d[a] / (d[a] - d[b]);
      x += mix(a & 1, b & 1, t); y += mix((a >> 1) & 1, (b >> 1) & 1, t); z += mix(a >> 2, b >> 2, t); n++;
    }
    vid[id(i, j, k)] = pos.length / 3;
    pos.push(min[0] + (i + x / n) * h, min[1] + (j + y / n) * h, min[2] + (k + z / n) * h);
  }
  const quad = (a, b, c, e, flip) => { if (a < 0 || b < 0 || c < 0 || e < 0) return; flip ? idx.push(a, c, b, a, e, c) : idx.push(a, b, c, a, c, e); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = D[id(i, j, k)] < 0;
    if (s !== D[id(i + 1, j, k)] < 0) quad(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j, k)], vid[id(i, j - 1, k)], !s);
    if (s !== D[id(i, j + 1, k)] < 0) quad(vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k)], vid[id(i, j, k - 1)], !s);
    if (s !== D[id(i, j, k + 1)] < 0) quad(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i, j, k)], vid[id(i - 1, j, k)], !s);
  }
  const P = new Float32Array(pos), N = new Float32Array(pos.length);
  for (let v = 0; v < P.length; v += 3) { // pull vertices onto the true surface, take exact normals
    for (let it = 0; it < 2; it++) {
      const g = gradient(f, P[v], P[v + 1], P[v + 2], eps * 0.5), dd = clamp(f(P[v], P[v + 1], P[v + 2]) / Math.max(g[3], 0.4), -h, h) * 0.8;
      P[v] -= g[0] * dd; P[v + 1] -= g[1] * dd; P[v + 2] -= g[2] * dd;
    }
    const g = gradient(f, P[v], P[v + 1], P[v + 2], eps);
    N[v] = g[0]; N[v + 1] = g[1]; N[v + 2] = g[2];
  }
  return { position: P, normal: N, index: new Uint32Array(idx) };
}

// keep only the wanted triangles, drop unused vertices, fix winding
export function trim(m, keep) {
  const { position: P, normal: N, index: I } = m, map = new Int32Array(P.length / 3).fill(-1), p = [], n = [], id = [];
  const v = (i) => { if (map[i] < 0) { map[i] = p.length / 3; p.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); n.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); } return map[i]; };
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; if (keep && !keep((P[a] + P[b] + P[c]) / 3, (P[a + 1] + P[b + 1] + P[c + 1]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3)) continue;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], flip = (uy * vz - uz * vy) * N[a] + (uz * vx - ux * vz) * N[a + 1] + (ux * vy - uy * vx) * N[a + 2] < 0;
    id.push(v(I[t]), v(I[flip ? t + 2 : t + 1]), v(I[flip ? t + 1 : t + 2]));
  }
  return { position: new Float32Array(p), normal: new Float32Array(n), index: new Uint32Array(id) };
}
// slide vertices along the surface until they are evenly spaced, so thin rims and lip edges come out clean
export function relax(m, f, times, eps, h) {
  const { position: P, normal: N, index: I } = m, n = P.length / 3, deg = new Uint32Array(n + 1), edge = new Map(), rim = new Uint8Array(n);
  for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = I[t + k], b = I[t + ((k + 1) % 3)], key = a < b ? a * n + b : b * n + a; edge.set(key, (edge.get(key) || 0) + 1); }
  for (const [key, c] of edge) { const b = key % n, a = (key - b) / n; deg[a]++; deg[b]++; if (c === 1) rim[a] = rim[b] = 1; }
  const at = new Uint32Array(n + 1); for (let i = 0; i < n; i++) at[i + 1] = at[i] + deg[i]; const nb = new Uint32Array(at[n]), fill = at.slice(); for (const key of edge.keys()) { const b = key % n, a = (key - b) / n; nb[fill[a]++] = b; nb[fill[b]++] = a; }
  const Q = new Float32Array(P.length);
  for (let it = 0; it < times; it++) {
    for (let i = 0; i < n; i++) { const o = i * 3; if (rim[i]) { Q[o] = P[o]; Q[o + 1] = P[o + 1]; Q[o + 2] = P[o + 2]; continue; } let x = 0, y = 0, z = 0; for (let k = at[i]; k < at[i + 1]; k++) { const j = nb[k] * 3; x += P[j]; y += P[j + 1]; z += P[j + 2]; } const c = at[i + 1] - at[i]; x = x / c - P[o]; y = y / c - P[o + 1]; z = z / c - P[o + 2]; const d = (x * N[o] + y * N[o + 1] + z * N[o + 2]) * 0.8; Q[o] = P[o] + 0.6 * (x - d * N[o]); Q[o + 1] = P[o + 1] + 0.6 * (y - d * N[o + 1]); Q[o + 2] = P[o + 2] + 0.6 * (z - d * N[o + 2]); }
    P.set(Q);
    for (let v = 0; v < P.length; v += 3) { const g = gradient(f, P[v], P[v + 1], P[v + 2], eps * 0.5), dd = clamp(f(P[v], P[v + 1], P[v + 2]) / Math.max(g[3], 0.4), -h * 0.5, h * 0.5) * 0.85; P[v] -= g[0] * dd; P[v + 1] -= g[1] * dd; P[v + 2] -= g[2] * dd; N[v] = g[0]; N[v + 1] = g[1]; N[v + 2] = g[2]; }
  }
  for (let v = 0; v < P.length; v += 3) { const g = gradient(f, P[v], P[v + 1], P[v + 2], eps); N[v] = g[0]; N[v + 1] = g[1]; N[v + 2] = g[2]; }
  return m;
}

// deterministic random + value noise
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (a, b, c) => mix(hash(i, b, c), hash(i + 1, b, c), u);
  return mix(mix(l(0, j, k), l(0, j + 1, k), v), mix(l(0, j, k + 1), l(0, j + 1, k + 1), v), w) * 2 - 1;
}
