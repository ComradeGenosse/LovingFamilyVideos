// Every surface in the garage. OWNER OF THIS FILE: look (materials and light). Others use what is here by name; for something missing, ask look, or make a one-off in your own file.
// Only MeshStandardMaterial, MeshPhysicalMaterial (car paint and glass, no transmission) and MeshBasicMaterial (lamps); textures are worked out in code, at most 1024 pixels wide; nothing random (rng from ../sdf.js).
//
// How the patterns get onto the shapes: wall, ceiling, floor, curb, galv, doorInside, cardboard and blackSteel are laid on along the main direction of each face, in the garage's own metres. Texture coordinates
// do not matter there, so any box fits. lumber looks for the long side of each face by itself (it needs the ordinary 0 … 1 coordinates of a box, as Kit.box gives them) and shows year rings on the short ends.
// wicker is a woven picture for a turned shape (once round, bottom to top). tint, gloss and cloth take their colour from the shape ({ colour } in the Kit).
import * as THREE from 'three';
import { rng } from '../sdf.js';
import { grounded } from '../ambient.js';
import { S } from './spec.js';

/* ------------------------------------------------ patterns, worked out once */
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// soft noise that repeats without a seam: cu by cv cells over a square of n pixels, added to f with weight amp (-amp/2 … amp/2)
function noise(f, n, cu, cv, seed, amp) {
  const R = rng(seed), g = new Float32Array(cu * cv); for (let i = 0; i < g.length; i++) g[i] = (R() - 0.5) * amp; const I = new Int32Array(n), J = new Int32Array(n), T = new Float32Array(n);
  for (let x = 0; x < n; x++) { const u = (x / n) * cu, i = Math.floor(u), t = u - i; I[x] = i % cu; J[x] = (i + 1) % cu; T[x] = t * t * (3 - 2 * t); }
  for (let y = 0; y < n; y++) { const v = (y / n) * cv, k = Math.floor(v), t = v - k, s = t * t * (3 - 2 * t), a = (k % cv) * cu, b = ((k + 1) % cv) * cu; for (let x = 0, o = y * n; x < n; x++, o++) { const i = I[x], j = J[x], q = T[x], p0 = g[a + i] + (g[a + j] - g[a + i]) * q, p1 = g[b + i] + (g[b + j] - g[b + i]) * q; f[o] += p0 + (p1 - p0) * s; } } return f;
}
// something drawn, as numbers from 0 to 1; draw(k, n) paints white on black. With wrap, what crosses the edge comes in again on the other side: draw gets a function that draws one thing around x, y with reach r
function drawn(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d', { willReadFrequently: true }); k.fillStyle = '#000'; k.fillRect(0, 0, w, h); k.lineCap = 'round'; const each = (x, y, r, f) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) if (x + dx > -r && x + dx < w + r && y + dy > -r && y + dy < h + r) { k.save(); k.translate(x + dx, y + dy); f(k); k.restore(); } }; draw(k, each); const d = k.getImageData(0, 0, w, h).data, f = new Float32Array(w * h); for (let i = 0; i < f.length; i++) f[i] = d[i * 4] / 255; return f; }
function soften(f, n, r = 1) { const g = new Float32Array(f.length); for (let q = 0; q < r; q++) { for (let y = 0; y < n; y++) for (let x = 0, o = y * n; x < n; x++, o++) g[o] = 0.25 * f[y * n + ((x + n - 1) % n)] + 0.5 * f[o] + 0.25 * f[y * n + ((x + 1) % n)]; for (let y = 0; y < n; y++) { const a = ((y + n - 1) % n) * n, b = ((y + 1) % n) * n, c = y * n; for (let x = 0; x < n; x++) f[c + x] = 0.25 * g[a + x] + 0.5 * g[c + x] + 0.25 * g[b + x]; } } return f; }
// one picture holds everything: red and green = slope of the relief along u and v, blue = darker or lighter, alpha = smoother or rougher (0.5 = as the material says). height in millimetres, size of the square in metres
const STEEP = 0.6;
function pack(n, metres, { height = null, tint = null, rough = null }) {
  const a = new Uint8Array(n * n * 4), k = height ? (0.001 * n) / (2 * metres * STEEP) : 0, q = (v) => Math.max(0, Math.min(255, Math.round(127.5 + 127.5 * v)));
  for (let y = 0, o = 0; y < n; y++) { const up = ((y + 1) % n) * n, dn = ((y + n - 1) % n) * n; for (let x = 0; x < n; x++, o++) { if (height) { a[o * 4] = q((height[y * n + ((x + 1) % n)] - height[y * n + ((x + n - 1) % n)]) * k); a[o * 4 + 1] = q((height[up + x] - height[dn + x]) * k); } else a[o * 4] = a[o * 4 + 1] = 128; a[o * 4 + 2] = tint ? q(tint[o]) : 128; a[o * 4 + 3] = rough ? q(rough[o]) : 128; } }
  const t = new THREE.DataTexture(a, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/* ------------------------------------------------ laying a pattern on */
const VERT = (s) => { s.vertexShader = 'varying vec3 vSp, vSn;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 q = vec4(transformed, 1.0); vec3 m = normal;
  #ifdef USE_INSTANCING
    q = instanceMatrix * q; m = mat3(instanceMatrix) * m;
  #endif
  vSp = q.xyz; vSn = m; }`); };
const FLAT = `varying vec3 vSp, vSn; uniform sampler2D skT; uniform vec2 skSize; uniform vec4 skHow; uniform mat3 normalMatrix; vec3 skA, skB; vec2 skP; vec4 skD;
  void skin() { vec3 a = abs(vSn); if (a.y >= max(a.x, a.z)) { skP = vec2(vSp.x, -vSp.z); skA = vec3(1., 0., 0.); skB = vec3(0., 0., -1.); } else if (a.x > a.z) { skP = vSp.zy; skA = vec3(0., 0., 1.); skB = vec3(0., 1., 0.); } else { skP = vSp.xy; skA = vec3(1., 0., 0.); skB = vec3(0., 1., 0.); } skD = texture2D(skT, skP / skSize); }\n`;
const RELIEF = `#include <normal_fragment_maps>
  { vec2 g = (skD.rg * 2.0 - 1.0) * ${STEEP.toFixed(2)} * skHow.x; normal = normalize(normal - g.x * normalize(normalMatrix * skA) - g.y * normalize(normalMatrix * skB)); }`;
// tex: from pack(); size: metres of one repeat across and up; relief, tint, rough: how strongly each acts; broad: strength of a second, five times larger look at the same pattern, so that big faces do not look even;
// more: extra lines for the shader after the colour (skP = place on the face in metres, vSp = place in the garage)
function skin(m, { tex, size, relief = 1, tint = 1, rough = 1, broad = 0, more = '', head = '', uniforms = {}, key = '' }) {
  size = Array.isArray(size) ? size : [size, size]; m.onBeforeCompile = (s) => {
    VERT(s); Object.assign(s.uniforms, { skT: { value: tex }, skSize: { value: new THREE.Vector2(...size) }, skHow: { value: new THREE.Vector4(relief, tint, rough, broad) } }, uniforms);
    s.fragmentShader = FLAT + head + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      skin(); diffuseColor.rgb *= 1.0 + skHow.y * (skD.b * 2.0 - 1.0)${broad ? ' + skHow.w * (texture2D(skT, skP.yx / (skSize.yx * 4.7) + 0.37).b * 2.0 - 1.0)' : ''};\n${more}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + skHow.z * (skD.a * 2.0 - 1.0), 0.04, 1.0);').replace('#include <normal_fragment_maps>', RELIEF);
  }; m.customProgramCacheKey = () => `skin ${!!broad} ${key || more}`; return keep(m);
}
// a copy of a material made with clone() keeps what was added to its shader (three.js would drop it)
function keep(m) { m.clone = function () { const n = new this.constructor().copy(this); n.onBeforeCompile = this.onBeforeCompile; n.customProgramCacheKey = this.customProgramCacheKey; return keep(n); }; return m; }

/* ------------------------------------------------ the patterns */
const PATTERN = {
  // satin paint put on with a coarse roller: fine upright streaks, some of them shiny
  wall() { const n = 512, m = 1.4, h = new Float32Array(n * n), t = new Float32Array(n * n); noise(h, n, 190, 7, 11, 0.55); noise(h, n, 90, 3, 12, 0.5); noise(h, n, 230, 60, 13, 0.25); const s = drawn(n, n, (k, each) => { const R = rng(14); for (let i = 0; i < 520; i++) { const l = 8 + 60 * R() * R(), a = 0.25 + 0.7 * R(), w = 0.8 + 0.9 * R(); each(R() * n, R() * n, l, () => { k.strokeStyle = `rgba(255,255,255,${a})`; k.lineWidth = w; k.beginPath(); k.moveTo(0, -l / 2); k.quadraticCurveTo((R() - 0.5) * 3, 0, (R() - 0.5) * 2, l / 2); k.stroke(); }); } }); for (let i = 0; i < h.length; i++) h[i] += 0.55 * s[i]; noise(t, n, 5, 3, 15, 0.7); noise(t, n, 13, 6, 16, 0.4); noise(t, n, 120, 9, 17, 0.35); return pack(n, m, { height: h, tint: t, rough: s.map((v, i) => -v + 0.5 * t[i]) }); },
  // plaster stamped with a round brush: stars of thin ridges
  ceiling() { const n = 1024, m = 2.4, px = n / m; const h = drawn(n, n, (k, each) => { const R = rng(21), c = 9; for (let j = 0; j < c; j++) for (let i = 0; i < c; i++) { const x = ((i + 0.5 + (j % 2) * 0.5 + 0.55 * (R() - 0.5)) / c) * n, y = ((j + 0.5 + 0.55 * (R() - 0.5)) / c) * n, N = 17 + Math.floor(R() * 12), a0 = R() * 6.28, r = (0.105 + 0.05 * R()) * px, L = []; for (let q = 0; q < N; q++) { const a = a0 + (q / N) * 6.28 + 0.25 * (R() - 0.5), r0 = (0.12 + 0.25 * R()) * r, r1 = r * (0.55 + 0.6 * R()), b = 0.5 * (R() - 0.5); L.push([a, r0, r1, b, 0.35 + 0.65 * R(), 1.3 + 1.5 * R(), R()]); } each(x, y, r * 1.5, () => { for (const [a, r0, r1, b, o, w, d] of L) { k.strokeStyle = `rgba(255,255,255,${o})`; k.lineWidth = w; const p = (t, e) => [Math.cos(a + b * e) * t, Math.sin(a + b * e) * t]; k.beginPath(); k.moveTo(...p(r0, 0)); k.quadraticCurveTo(...p((r0 + r1) / 2, 0.25), ...p(r1 * (d > 0.4 ? 1 : 0.7), 1)); k.stroke(); if (d < 0.3) { k.beginPath(); k.moveTo(...p(r1 * 0.78, 1)); k.lineTo(...p(r1 * 0.98, 1.15)); k.stroke(); } } }); } }); const lines = Float32Array.from(h); soften(h, n, 1); for (let i = 0; i < h.length; i++) h[i] *= 2.6; noise(h, n, 40, 40, 22, 0.8); noise(h, n, 150, 150, 23, 0.35); const t = new Float32Array(n * n); noise(t, n, 6, 6, 24, 0.5); for (let i = 0; i < t.length; i++) t[i] -= 0.5 * lines[i]; return pack(n, m, { height: h, tint: t }); },
  // concrete, trowelled smooth and used for years: mottled at every size alike (measured in g06, g11), swirled by the trowel, sand, pores
  floor() { const n = 1024, m = 2.56, h = new Float32Array(n * n), f = new Float32Array(n * n), t = new Float32Array(n * n), wx = new Float32Array(n * n), wy = new Float32Array(n * n); noise(f, n, 7, 7, 31, 0.20); noise(f, n, 17, 15, 32, 0.30); noise(f, n, 41, 47, 33, 0.55); noise(f, n, 97, 90, 34, 0.72); noise(f, n, 215, 230, 38, 0.72); noise(wx, n, 13, 13, 39, 34); noise(wx, n, 47, 47, 40, 16); noise(wy, n, 13, 13, 41, 22); noise(wy, n, 47, 47, 42, 10);
    const sweep = drawn(n, n, (k, each) => { const R = rng(36); for (let i = 0; i < 900; i++) { const l = 10 + 60 * R() * R(), a = (R() < 0.7 ? 0.45 : 2.2) + 1.1 * (R() - 0.5), b = 12 * (R() - 0.5), w = 0.7 + 2.2 * R() * R(), o = 0.10 + 0.30 * R(); each(R() * n, R() * n, l, () => { k.rotate(a); k.strokeStyle = `rgba(255,255,255,${o})`; k.lineWidth = w; k.beginPath(); k.moveTo(-l / 2, 0); k.quadraticCurveTo(0, b, l / 2, 0); k.stroke(); }); } }), pore = drawn(n, n, (k, each) => { const R = rng(37); for (let i = 0; i < 2400; i++) { const r = 0.5 + 1.0 * R() * R(); k.fillStyle = `rgba(255,255,255,${0.3 + 0.7 * R()})`; each(R() * n, R() * n, 3, () => { k.beginPath(); k.ellipse(0, 0, r * 1.4, r, 0, 0, 7); k.fill(); }); } });
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = y * n + x, u = (Math.round(x + wx[o]) + 2 * n) % n, v = (Math.round(y + wy[o]) + 2 * n) % n; t[o] = f[v * n + u]; } noise(t, n, 512, 512, 35, 0.75); noise(h, n, 97, 90, 34, 0.7); noise(h, n, 512, 512, 35, 0.35);
    for (let i = 0; i < t.length; i++) { t[i] += 0.42 * sweep[i] - 0.05 - 0.55 * pore[i]; h[i] += 0.5 * sweep[i] - 0.8 * pore[i]; } return pack(n, m, { height: h, tint: t, rough: t.map((v) => 0.4 * v) }); },
  // concrete straight from the board: pits, broken edges, sand
  rough() { const n = 512, m = 0.9, h = new Float32Array(n * n), t = new Float32Array(n * n); noise(h, n, 9, 9, 41, 2.6); noise(h, n, 31, 31, 42, 2.2); noise(h, n, 97, 97, 43, 1.3); noise(h, n, 240, 240, 44, 0.8); noise(t, n, 4, 4, 45, 0.7); noise(t, n, 23, 23, 46, 0.6); noise(t, n, 130, 130, 47, 0.7); const p = drawn(n, n, (k, each) => { const R = rng(48); k.fillStyle = '#fff'; for (let i = 0; i < 420; i++) { const r = 1 + 4.5 * R() ** 3; each(R() * n, R() * n, 9, () => { k.globalAlpha = 0.4 + 0.6 * R(); k.beginPath(); k.ellipse(0, 0, r * 1.4, r, R() * 3, 0, 7); k.fill(); }); } }); soften(p, n, 1); for (let i = 0; i < t.length; i++) { h[i] -= 2.4 * p[i]; t[i] -= 0.9 * p[i]; } return pack(n, m, { height: h, tint: t, rough: t }); },
  // pine: bands of early and late wood along u, a few knots. One square is 1.6 m along and 0.2 m across
  pine() { const n = 512, t = new Float32Array(n * n), h = new Float32Array(n * n), w = new Float32Array(n * n), f = new Float32Array(n * n), R = rng(51), K = Array.from({ length: 5 }, (_, i) => [(i + 0.2 + 0.6 * R()) / 5, R(), 0.010 + 0.012 * R()]); noise(w, n, 3, 2, 52, 1.0); noise(w, n, 9, 3, 53, 0.35); noise(f, n, 6, 220, 54, 0.5); noise(f, n, 24, 150, 55, 0.4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = y * n + x; let v = y / n + 0.10 * w[o], dark = 0; for (const [kx, ky, r] of K) { const dx = (((x / n - kx + 1.5) % 1) - 0.5) * 1.6, dy = (((y / n - ky + 1.5) % 1) - 0.5) * 0.2, d = Math.hypot(dx * 0.55, dy); v += 0.16 * Math.sign(dy) * Math.exp(-(d * d) / (r * r * 5)) * (dy ? 1 : 0); dark = Math.max(dark, smooth(r * 1.15, r * 0.75, Math.hypot(dx, dy))); } const s = v * 13, a = s - Math.floor(s), band = smooth(0.15, 0.85, a) * smooth(1, 0.9, a); t[o] = 0.35 - 0.75 * band + 0.6 * f[o] - 1.2 * dark; h[o] = 0.25 * band + 0.25 * f[o]; } return pack(n, 0.4, { height: h, tint: t, rough: t.map((v) => 0.3 * v) }); },
  // zinc flowers
  zinc() { const n = 256, R = rng(61), P = Array.from({ length: 150 }, () => [R(), R(), R() - 0.5, R() - 0.5]), t = new Float32Array(n * n), r = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let d = 9, b = 0, c = 0; for (const [px, py, a, e] of P) { let dx = Math.abs(x / n - px), dy = Math.abs(y / n - py); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const q = dx * dx + dy * dy; if (q < d) { d = q; b = a; c = e; } } t[y * n + x] = b * 1.1; r[y * n + x] = c * 1.2; } noise(t, n, 5, 5, 62, 0.5); return pack(n, 0.16, { tint: t, rough: r }); },
  // steel skin of the doors, embossed like wood
  emboss() { const n = 512, m = 0.7, h = new Float32Array(n * n), t = new Float32Array(n * n); noise(h, n, 14, 150, 71, 0.7); noise(h, n, 26, 240, 72, 0.6); noise(h, n, 60, 60, 73, 0.3); noise(t, n, 4, 4, 74, 0.7); noise(t, n, 19, 23, 75, 0.4); noise(t, n, 14, 150, 71, 0.5); return pack(n, m, { height: h, tint: t, rough: t.map((v) => 0.4 * v) }); },
  kraft() { const n = 256, m = 0.35, h = new Float32Array(n * n), t = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = 0.10 * Math.sin((x / n) * 6.2832 * 46); noise(t, n, 5, 5, 81, 0.6); noise(t, n, 60, 11, 82, 0.4); noise(t, n, 128, 128, 83, 0.45); return pack(n, m, { height: h, tint: t }); },
};

/* ------------------------------------------------ fresh pine: the grain runs along the longer side of every face, the short ends show year rings */
function pine(m, tex) {
  m.onBeforeCompile = (s) => {
    VERT(s); s.vertexShader = 'varying vec2 vSu;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vSu = uv;'); Object.assign(s.uniforms, { skT: { value: tex }, skHow: { value: new THREE.Vector4(0.8, 0.20, 0.25, 0) } });
    s.fragmentShader = `varying vec3 vSp, vSn; varying vec2 vSu; uniform sampler2D skT; uniform vec4 skHow; uniform mat3 normalMatrix; vec3 skA, skB; vec4 skD;
      void pine(inout vec3 c) { vec3 px = dFdx(vSp), py = dFdy(vSp); vec2 ux = dFdx(vSu), uy = dFdy(vSu); float det = ux.x * uy.y - uy.x * ux.y, ad = max(abs(det), 1e-20), sg = det < 0.0 ? -1.0 : 1.0; vec3 T = px * uy.y - py * ux.y, B = py * ux.x - px * uy.x, n = vSn / max(length(vSn), 1e-5); float lt = length(T), lb = length(B), lu = lt / ad, lv = lb / ad; bool good = lt > 1e-16 && lb > 1e-16 && lu < 100.0 && lv < 100.0; if (good) { T *= sg / lt; B *= sg / lb; } else { T = vec3(1., 0., 0.); B = vec3(0., 1., 0.); lu = 1.0; lv = 0.1; }
        if (lv > lu) { vec3 q = T; T = B; B = q; } skA = T; skB = B; float a = dot(vSp, T), b = dot(vSp, B), d = dot(vSp, n), end = 1.0 - smoothstep(0.12, 0.16, max(lu, lv));
        skD = texture2D(skT, vec2(a / 1.6 + d * 5.3, (b + d * 1.7) / 0.2)); c *= 1.0 + skHow.y * (skD.b * 2.0 - 1.0) * (1.0 - end) * vec3(0.8, 1.0, 1.25);
        float r = length(vec2(a * 0.9 + 0.05, b + 0.07)) * 1500.0, w = fwidth(r), ring = sin(r + 1.5 * sin(a * 60.0)) * smoothstep(3.0, 1.0, w); c = mix(c, c * vec3(0.90, 0.80, 0.66) * (1.0 + 0.16 * ring), end); }\n`
      + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n pine(diffuseColor.rgb);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + skHow.z * (skD.a * 2.0 - 1.0), 0.04, 1.0);').replace('#include <normal_fragment_maps>', RELIEF);
  }; m.customProgramCacheKey = () => 'pine2'; return keep(m);
}

/* ------------------------------------------------ paint and glass see the room at its right place, not infinitely far away: reflect.js notes in the picture from where it was taken and how large the room is */
function mirrors(m) {
  m.onBeforeCompile = function (s) {
    const b = this.envMap?.userData?.room, Z = new THREE.Vector3(); Object.assign(s.uniforms, { rmAt: { value: b ? b.at : Z }, rmLo: { value: b ? b.lo : Z }, rmHi: { value: b ? b.hi : Z }, rmCarLo: { value: b ? b.carLo : Z }, rmCarHi: { value: b ? b.carHi : Z }, rmOn: { value: b ? 1 : 0 } });
    s.vertexShader = 'varying vec3 vRm;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vRm = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    const c = THREE.ShaderChunk.envmap_physical_pars_fragment, at = 'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );', out = 'return envMapColor.rgb * envMapIntensity;', i = c.indexOf(at), j = c.indexOf(out, i);
    if (i < 0 || j < 0) return console.warn('reflections: this three.js version is built differently, the room is mirrored without its size');
    s.fragmentShader = `varying vec3 vRm; uniform vec3 rmAt, rmLo, rmHi, rmCarLo, rmCarHi; uniform float rmOn; float rmFree = 1.0;
      vec3 inRoom(vec3 r) { if (rmOn < 0.5) return r; vec3 a = (rmCarHi - vRm) / r, b = (rmCarLo - vRm) / r, n = min(a, b), f = max(a, b); rmFree = 1.0 - 0.88 * smoothstep(0.0, 0.35, min(min(f.x, f.y), f.z) - max(max(max(n.x, n.y), n.z), 0.0)); // the other car, black as well, stands in the way
        a = (rmHi - vRm) / r; b = (rmLo - vRm) / r; f = max(a, b); return normalize(vRm + r * max(min(min(f.x, f.y), f.z), 0.01) - rmAt); }\n` + s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', c.slice(0, i) + at + ' reflectVec = inRoom(reflectVec);' + c.slice(i + at.length, j) + 'return mix( vec3( dot( envMapColor.rgb, vec3( 0.3, 0.6, 0.1 ) ) ), envMapColor.rgb, 0.72 ) * envMapIntensity * rmFree;' + c.slice(j + out.length));
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoatF90 = 0.45; material.specularF90 = 0.2;'); // black paint and glass stay dark where one looks along them, as in the photographs
  }; m.customProgramCacheKey = () => 'mirrors4'; return keep(m);
}

/* ------------------------------------------------ metals need something to mirror even where nobody took a picture of the surroundings: a lit garage in a few strokes, brighter toward the doors and up at the lamps */
const glow = new THREE.DataTexture(new Float32Array(64 * 32 * 4), 64, 32, THREE.RGBAFormat, THREE.FloatType); glow.mapping = THREE.EquirectangularReflectionMapping; glow.minFilter = glow.magFilter = THREE.LinearFilter; glow.wrapS = THREE.RepeatWrapping;
export function metalsSee(evening) { // called by lights.js: what surrounds the metals by day and in the evening
  const w = 64, h = 32, a = glow.image.data, bell = (x, m, s) => Math.exp(-(((x - m) / s) ** 2)); glow.dispose();
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const el = ((j + 0.5) / h - 0.5) * Math.PI, az = ((i + 0.5) / w) * 2 * Math.PI, up = Math.sin(el), street = 0.5 + 0.5 * Math.sin(az); // street: 1 toward the doors, 0 toward the back wall
    if (evening) { const k = 0.16 + 0.10 * smooth(-0.6, 0.9, up) + 0.75 * bell(up, 0.55, 0.13) * (1 - street) ** 2; a.set([k * 1.25 * (1 - 0.75 * street) + 0.02, k * 0.92 * (1 - 0.70 * street) + 0.02, k * 0.60 * (1 - 0.55 * street) + 0.035, 1], (j * w + i) * 4); }
    else { const k = 0.20 + 0.30 * smooth(-0.6, 0.9, up) + 0.45 * bell(up, 0.55, 0.16) + 1.1 * bell(up, 0.08, 0.28) * street ** 3; a.set([k * 1.02, k * 0.98, k * 0.93, 1], (j * w + i) * 4); } }
  glow.needsUpdate = true;
}
metalsSee(false);

/* ------------------------------------------------ the floor of this garage: what years left on it, at its place, measured in photographs g06, g10, g11, g12, g15 seen from straight above.
   One picture over the whole floor (6 mm a pixel): colour = darker or lighter (128 = as the material says), alpha = how much of the light from all round gets there */
function stains() {
  const n = 1024, x0 = S.wallL, x1 = S.wallR, z0 = S.wallB, sx = n / (x1 - x0), sz = n / -z0, X = (x) => (x - x0) * sx, Z = (z) => (z - z0) * sz, R = rng(91);
  const sheet = () => { const c = document.createElement('canvas'); c.width = c.height = n; const k = c.getContext('2d', { willReadFrequently: true }); k.fillStyle = 'rgb(128,128,128)'; k.fillRect(0, 0, n, n); k.lineCap = k.lineJoin = 'round'; return k; }, A = sheet(), B = sheet();
  const PALE = '205,209,214', GREY = '88,88,86', DARK = '52,51,48', BROWN = '92,76,60', RUST = '98,62,44', MOSS = '84,80,54', WARM = '122,113,104';
  const blot = (k, x, z, rx, rz, col, a, t = 0) => { k.save(); k.translate(X(x), Z(z)); k.scale(sx, sz); k.rotate(t); k.scale(rx, rz); const g = k.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.5, `rgba(${col},${a * 0.72})`); g.addColorStop(1, `rgba(${col},0)`); k.fillStyle = g; k.fillRect(-1, -1, 2, 2); k.restore(); };
  // an irregular patch: many small ones scattered over it
  const patch = (x, z, rx, rz, col, a, t = 0, m = 16) => { for (let i = 0; i < m; i++) { const q = 6.283 * R(), r = 0.85 * Math.sqrt(R()), u = Math.cos(q) * r * rx, v = Math.sin(q) * r * rz; blot(A, x + u * Math.cos(t) - v * Math.sin(t), z + u * Math.sin(t) + v * Math.cos(t), rx * (0.3 + 0.4 * R()), rz * (0.3 + 0.4 * R()), col, a * (col === PALE ? 0.24 : 0.46) * (0.7 + 0.6 * R()), t); } };
  // the slab as a whole: worn pale near the doors, browner toward the back
  for (let i = 0; i < 24; i++) blot(A, x0 + (x1 - x0) * R(), z0 * (0.62 + 0.45 * R()), 0.9, 0.8, WARM, 0.22); for (let i = 0; i < 90; i++) blot(A, x0 + (x1 - x0) * R(), z0 * R(), 0.12 + 0.4 * R(), 0.10 + 0.3 * R(), R() < 0.55 ? GREY : PALE, 0.08 + 0.12 * R(), 3 * R());
  // left bay: the pale middle, tyre lanes, smears
  patch(0.32, -0.60, 0.42, 0.30, PALE, 0.62); patch(0.10, -0.70, 0.25, 0.22, PALE, 0.35); patch(0.66, -0.48, 0.20, 0.12, PALE, 0.45); patch(-0.55, -0.76, 0.17, 0.14, PALE, 0.60); patch(0.05, -0.28, 0.40, 0.12, PALE, 0.25);
  patch(0.33, -0.42, 0.22, 0.045, BROWN, 0.55); patch(0.32, -0.50, 0.05, 0.035, GREY, 0.8, 0, 6); patch(-0.12, -0.60, 0.16, 0.22, GREY, 0.35); patch(0.13, -0.55, 0.10, 0.07, GREY, 0.4); patch(-0.30, -0.95, 0.30, 0.16, GREY, 0.30); patch(0.38, -1.00, 0.40, 0.12, BROWN, 0.22); patch(0.58, -0.80, 0.05, 0.03, BROWN, 0.6, 0.4, 5);
  for (let i = 0; i < 44; i++) { const z = -1.5 * R(); patch(-0.72 + 0.10 * Math.sin(z * 4) + 0.12 * (R() - 0.5), z, 0.03 + 0.05 * R(), 0.05 + 0.08 * R(), R() < 0.6 ? DARK : GREY, 0.26, 0, 3); } for (let i = 0; i < 30; i++) patch(0.80 + 0.16 * (R() - 0.5), -0.25 - 1.0 * R(), 0.03 + 0.06 * R(), 0.05 + 0.09 * R(), R() < 0.5 ? BROWN : GREY, 0.22, 0, 3);
  patch(-1.08, -0.40, 0.10, 0.07, RUST, 0.45, -0.7, 14); patch(-1.12, -0.63, 0.08, 0.06, MOSS, 0.7, 0, 16); patch(-1.15, -0.95, 0.10, 0.20, MOSS, 0.25); // clippings that fell off the mower
  // between the cars
  patch(1.95, -2.10, 0.13, 0.20, DARK, 0.62, 0, 26); patch(1.78, -2.25, 0.20, 0.05, DARK, 0.35, 0.9, 16); patch(1.85, -1.95, 0.05, 0.12, DARK, 0.30, 0.6, 8); patch(1.82, -3.95, 0.16, 0.30, PALE, 0.40); patch(1.72, -4.20, 0.10, 0.16, PALE, 0.28); patch(1.95, -4.30, 0.05, 0.06, DARK, 0.5, 0, 6); patch(1.10, -4.45, 0.14, 0.12, DARK, 0.28); patch(1.25, -1.60, 0.22, 0.25, PALE, 0.28);
  // right bay: damp hole beside the pier, lanes, brown spots
  patch(1.83, -0.88, 0.17, 0.15, GREY, 0.60); patch(1.76, -0.73, 0.10, 0.055, '30,29,27', 0.85, -0.25, 20); patch(3.78, -0.42, 0.12, 0.26, BROWN, 0.55); patch(3.74, -0.55, 0.10, 0.10, DARK, 0.35); patch(2.12, -0.45, 0.13, 0.40, GREY, 0.35); patch(2.55, -0.50, 0.40, 0.12, PALE, 0.30); patch(3.15, -0.50, 0.35, 0.12, PALE, 0.28); patch(3.22, -0.31, 0.16, 0.022, GREY, 0.8, 0, 8); patch(4.08, -0.36, 0.06, 0.05, RUST, 0.55, 0, 8); patch(3.02, -0.40, 0.02, 0.03, RUST, 0.6, 0, 4); patch(2.92, -0.33, 0.015, 0.02, RUST, 0.6, 0, 3);
  // right aisle, along the footing (g13, g14)
  patch(4.12, -1.35, 0.12, 0.30, GREY, 0.35); patch(4.20, -2.60, 0.16, 0.50, GREY, 0.30); patch(4.10, -0.95, 0.07, 0.06, BROWN, 0.6, 0, 8); patch(3.98, -0.75, 0.05, 0.05, BROWN, 0.5, 0, 6);
  for (const [x, z, r] of [[1.71, -4.42, 0.02], [1.27, -4.95, 0.014], [1.80, -6.28, 0.035], [0.90, -4.05, 0.022], [4.19, -1.13, 0.012], [1.62, -5.95, 0.014], [0.98, -5.4, 0.012]]) blot(B, x, z, r, r * 1.3, '46,30,24', 0.95);
  // dirt that settled along the sawn joints
  { const J = S.joints || {}; B.lineWidth = 9; B.strokeStyle = 'rgba(88,84,78,0.20)'; if (J.x !== undefined) { B.beginPath(); B.moveTo(X(J.x), 0); B.lineTo(X(J.x), n); B.stroke(); } if (J.z !== undefined) { B.beginPath(); B.moveTo(0, Z(J.z)); B.lineTo(n, Z(J.z)); B.stroke(); } }
  // hairline cracks with pale edges
  for (const [w, pts] of [[0.9, [[0.55, -2.52], [0.82, -2.46], [1.06, -2.45], [1.22, -2.50], [1.42, -2.48], [1.56, -2.47], [1.74, -2.43], [1.93, -2.46], [2.10, -2.44], [2.5, -2.52]]], [0.8, [[3.94, -0.52], [4.02, -0.58], [4.10, -0.62], [4.2, -0.60]]], [0.7, [[2.20, -0.60], [2.21, -0.67], [2.24, -0.72]]]]) for (const [o, c] of [[1, 'rgba(70,67,62,0.32)'], [0, 'rgba(190,186,180,0.42)']]) { B.strokeStyle = c; B.lineWidth = w; B.beginPath(); pts.forEach(([x, z], i) => { const X1 = X(x), Z1 = Z(z) + o; if (!i) return B.moveTo(X1, Z1); const [px, pz] = pts[i - 1], m = 5; for (let q = 1; q <= m; q++) B.lineTo(X(px + ((x - px) * q) / m) + (q < m ? 3 * (R() - 0.5) : 0), Z(pz + ((z - pz) * q) / m) + o + (q < m ? 3 * (R() - 0.5) : 0)); }); B.stroke(); }
  // bits of straw and grass, a few leaves' crumbs
  for (const [x, z, l, t] of [[-0.23, -0.37, 0.06, -0.6], [-0.14, -0.41, 0.07, 0.15], [-0.62, -0.54, 0.05, -0.6], [-0.45, -0.68, 0.055, 0.5], [-0.65, -0.88, 0.13, 0.28], [-0.82, -0.95, 0.08, 0.45], [-0.70, -0.72, 0.05, -0.8], [0.15, -0.66, 0.025, -0.1], [0.36, -0.30, 0.10, 1.1], [-0.11, -0.95, 0.14, 1.55], [-0.78, -0.56, 0.08, 0.9], [2.6, -0.22, 0.05, 0.4], [3.4, -0.7, 0.06, -0.3], [4.05, -1.7, 0.05, 1.2]]) { B.save(); B.translate(X(x), Z(z)); B.rotate(t); B.strokeStyle = 'rgba(196,180,146,0.42)'; B.lineWidth = 0.6; B.beginPath(); B.moveTo((-l / 2) * sx, 0); B.quadraticCurveTo(0, 2, (l / 2) * sx, 0); B.stroke(); B.restore(); }
  const da = A.getImageData(0, 0, n, n).data, db = B.getImageData(0, 0, n, n).data, out = new Uint8Array(n * n * 4), wx = new Float32Array(n * n), wz = new Float32Array(n * n), t = new Float32Array(n * n), dirt = new Float32Array(n * n);
  for (const [f, q] of [[wx, 92], [wz, 95]]) { noise(f, n, 23, 23, q, 9); noise(f, n, 71, 71, q + 1, 9); noise(f, n, 190, 190, q + 2, 6); } // nothing on a floor has the outline of an ellipse
  noise(t, n, 9, 10, 98, 0.13); noise(t, n, 31, 29, 99, 0.10); noise(dirt, n, 60, 60, 101, 1); noise(dirt, n, 170, 170, 102, 0.9);
  // soft dark contact: the light from all round does not reach under the cars, nor quite into the corners
  const under = [S.carLeft, S.carRight].map((q) => [q.x, (q.rear + q.front) / 2, q.w / 2 - 0.10, Math.abs(q.rear - q.front) / 2 - 0.12]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const o = j * n + i, x = x0 + (i + 0.5) / sx, z = z0 + (j + 0.5) / sz, u = Math.max(0, Math.min(n - 1, Math.round(i + wx[o]))), v = Math.max(0, Math.min(n - 1, Math.round(j + wz[o]))), q = (v * n + u) * 4, p = o * 4; let a = 1;
    for (const [cx, cz, hw, hl] of under) { const dx = Math.abs(x - cx) - hw, dz = Math.abs(z - cz) - hl, e = Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0); a *= 1 - 0.86 * smooth(0.34, -0.22, e); } const e = Math.min(x - x0, x1 - x, z - z0); a *= 0.70 + 0.30 * smooth(0, 0.45, e);
    for (let c = 0; c < 3; c++) { const d = da[q + c] / 128, m = d < 1 ? 1 - (1 - d) * (1 + 0.55 * dirt[o]) : 1 + (d - 1) * (1 + 0.5 * dirt[o]); out[p + c] = Math.max(0, Math.min(255, 128 * m * (db[p + c] / 128) * (1 + t[o]))); } out[p + 3] = Math.round(255 * a);
  }
  const tex = new THREE.DataTexture(out, n, n, THREE.RGBAFormat); tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true; return tex;
}

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
let made = null;
export function materials() { return (made ||= make()); }
function make() {
  const T = {}; for (const k in PATTERN) T[k] = PATTERN[k](); const metal = (c, o) => std(c, { envMap: glow, envMapIntensity: 0.45, ...o });
  // soft shade where walls meet each other, the floor and the ceiling: light from all round hardly gets in there
  const corner = (k) => `{ vec3 lo = vSp - vec3(${S.wallL.toFixed(3)}, 0.0, ${S.wallB.toFixed(3)}), hi = vec3(${S.wallR.toFixed(3)}, ${S.ceiling.toFixed(3)}, 9.0) - vSp; vec3 e = min(max(lo, 0.0), max(hi, 0.0)) + 9.0 * step(0.75, abs(vSn)); float q = min(e.x, min(e.y, e.z)); diffuseColor.rgb *= 1.0 - ${k.toFixed(2)} * exp(-q * 5.0); }`;
  return {
    wall: skin(std('#d2cbc0', { roughness: 0.66 }), { tex: T.wall, size: 1.4, relief: 0.35, tint: 0.03, rough: 0.20, broad: 0.045, more: corner(0.16), key: 'wall' }), // light greige satin paint, upright streaks
    ceiling: skin(std('#dcd8d0', { roughness: 0.95 }), { tex: T.ceiling, size: 2.4, relief: 1, tint: 0.05, rough: 0, broad: 0.03, more: corner(0.14), key: 'ceiling' }), // white, stamped with a stomp brush: star-shaped strokes
    trim: std('#e2dfd8', { roughness: 0.5 }), // door frame, house door, outlets
    floor: grounded(skin(std('#9c9a95', { roughness: 0.66 }), { tex: T.floor, size: 2.56, relief: 0.45, tint: 0.30, rough: 0.10, uniforms: { skG: { value: stains() }, skBox: { value: new THREE.Vector4(S.wallL, S.wallB, S.wallR - S.wallL, -S.wallB) } }, head: 'uniform sampler2D skG; uniform vec4 skBox;\n', more: '{ vec4 g = texture2D(skG, (vSp.xz - skBox.xy) / skBox.zw); diffuseColor.rgb *= g.rgb * 2.0 * g.a; }', key: 'floor' })), // must stay grounded(): the dogs' shadows are laid over it
    curb: skin(std('#b0aca3', { roughness: 0.95 }), { tex: T.rough, size: 0.9, relief: 0.8, tint: 0.16, rough: 0.05, broad: 0.10, key: 'curb' }),
    lumber: pine(std('#cda67c', { roughness: 0.72 }), T.pine), // fresh pine
    galv: skin(metal('#8b9295', { roughness: 0.42, metalness: 0.5 }), { tex: T.zinc, size: 0.16, relief: 0, tint: 0.16, rough: 0.12, key: 'galv' }), // perforated angle, tracks
    steel: skin(metal('#565b5f', { roughness: 0.45, metalness: 0.45 }), { tex: T.zinc, size: 0.16, relief: 0, tint: 0.12, rough: 0.10, key: 'galv' }), // struts and hinges on the doors
    doorInside: skin(std('#cfcac0', { roughness: 0.55 }), { tex: T.emboss, size: 0.7, relief: 0.6, tint: 0.05, rough: 0.12, broad: 0.04, key: 'door' }), // off-white steel skin, embossed
    blackSteel: metal('#141516', { roughness: 0.38, metalness: 0.1, envMapIntensity: 0.6 }), // wire shelves, powder-coated
    black: std('#141416', { roughness: 0.55 }), rubber: std('#151515', { roughness: 0.86 }),
    tint: std('#ffffff', { roughness: 0.62, vertexColors: true }), // any matt plastic: give every shape its colour
    gloss: std('#ffffff', { roughness: 0.28, vertexColors: true }), // any glossy plastic or paint
    cloth: std('#ffffff', { roughness: 1, vertexColors: true, side: THREE.DoubleSide }),
    cardboard: skin(std('#b98f62', { roughness: 0.92 }), { tex: T.kraft, size: 0.35, relief: 0.5, tint: 0.08, rough: 0, key: 'kraft' }),
    clear: std('#e3e6e6', { roughness: 0.4, transparent: true, opacity: 0.5, side: THREE.DoubleSide }), // milky storage box
    carPaint: mirrors(new THREE.MeshPhysicalMaterial({ color: '#060607', roughness: 0.5, metalness: 0, specularIntensity: 0.25, clearcoat: 1, clearcoatRoughness: 0.03, shadowSide: THREE.DoubleSide })),
    carGlass: mirrors(new THREE.MeshPhysicalMaterial({ color: '#07080a', roughness: 0.3, specularIntensity: 0.2, clearcoat: 1, clearcoatRoughness: 0.015, shadowSide: THREE.DoubleSide })),
    chrome: metal('#cfd2d5', { roughness: 0.12, metalness: 1, envMapIntensity: 1 }),
    lamp: Object.assign(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 1.22, 0.50) }), { userData: { noShadow: true } }), // the lens of an opener lamp
  };
}
