// The house from the photo, rebuilt in metres. x=0 is the centre of the left
// garage door, z=0 is the plane of the garage doors, +z runs down the driveway.
import * as THREE from 'three';
import { rng, noise3, clamp, mix, sstep } from './sdf.js';
import { grounded } from './ambient.js';

const R = rng(2024), col = (h) => new THREE.Color(h);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });

/* world-space grain so flat surfaces never look like plastic */
export function grain(m, scale = 6, amt = 0.25, stretch = [1, 1, 1]) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wpG = vec4(transformed,1.0);
      #ifdef USE_INSTANCING
        wpG = instanceMatrix * wpG;
      #endif
      vWp = (modelMatrix * wpG).xyz * vec3(${stretch.map((v) => v.toFixed(3))});`);
    s.fragmentShader = `varying vec3 vWp;
      float gh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float gn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}
      ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float gr = gn(vWp*${scale.toFixed(2)})*.6 + gn(vWp*${(scale * 5.3).toFixed(2)})*.4; diffuseColor.rgb *= 1.0 + ${(amt * 2).toFixed(3)}*(gr-.5);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (gr-.5)*.25, .05, 1.);');
  };
  m.customProgramCacheKey = () => `grain${scale}${amt}${stretch}`; return m;
}

/* poured concrete, in metres: broad stains, broom marks, sand and small stones, pores, a few hairline cracks; it catches
   low light like the real thing. Every detail fades out before it gets finer than a pixel, so nothing flickers. */
export function concrete(m) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vCw;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vCw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = `varying vec3 vCw; float cPx, cHt = 0.0;
      float cH(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float cN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(cH(i), cH(i + vec2(1, 0)), f.x), mix(cH(i + vec2(0, 1)), cH(i + vec2(1, 1)), f.x), f.y); }
      float cFade(float f){ return smoothstep(0.75, 0.22, cPx * f); } // f: details per metre
      float cStone(vec2 p, float f, float share, out float id){ vec2 q = p * f, i = floor(q); float d = 9.0; id = 0.0; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 c = i + vec2(x, y); float h = cH(c + 3.7); if (h > share) continue; vec2 o = c + 0.5 + 0.7 * (vec2(cH(c + 11.0), cH(c + 23.0)) - 0.5) - q; float r = 0.20 + 0.28 * cH(c + 41.0), e = length(o * vec2(1.0, 0.7 + 0.6 * cH(c + 57.0))) / r; if (e < d) { d = e; id = cH(c + 71.0); } } return smoothstep(1.0, 0.55, d); }
      ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 cP = vCw.xz; cPx = max(length(dFdx(cP)), length(dFdy(cP)));
      float cBroad = cN(cP * 0.55 + 3.0) * 0.45 + cN(cP * 1.7) * 0.33 + cN(cP * 4.3 + 9.0) * 0.22, cMott = (cN(cP * 11.0) - 0.5) * cFade(11.0) + 0.6 * (cN(cP * 27.0 + 5.0) - 0.5) * cFade(27.0);
      float cBroom = (cN(vec2(cP.x * 3.0 + 0.4 * cN(cP * 2.0), cP.y * 170.0)) - 0.5) * cFade(170.0) + 0.6 * (cN(vec2(cP.x * 5.0, cP.y * 74.0)) - 0.5) * cFade(74.0);
      float cSand = (cN(cP * 330.0) - 0.5) * cFade(330.0) + 0.8 * (cN(cP * 760.0 + 31.0) - 0.5) * cFade(760.0), cIdA, cIdB, cA = cStone(cP, 95.0, 0.26, cIdA) * cFade(95.0), cB = cStone(cP + 5.1, 210.0, 0.22, cIdB) * cFade(210.0);
      vec2 cQ = cP + 0.10 * vec2(cN(cP * 3.1), cN(cP * 3.1 + 17.0)) + 0.012 * vec2(cN(cP * 31.0), cN(cP * 31.0 + 7.0)); float cE = 0.004, cV = cN(cQ * 0.85 + 40.0), cGr = length(vec2(cN((cQ + vec2(cE, 0)) * 0.85 + 40.0) - cV, cN((cQ + vec2(0, cE)) * 0.85 + 40.0) - cV)) / cE, cDist = abs(cV - 0.52) / max(cGr, 0.05); // hairline cracks wander along one contour of a slow noise
      float cCrack = smoothstep(0.0011 + 0.6 * cPx, 0.0002, cDist) * min(1.0, 0.0016 / max(cPx, 0.0008)) * smoothstep(0.50, 0.66, cN(cP * 0.45 + 60.0));
      float cTone = 1.0 + 0.44 * (cBroad - 0.5) + 0.12 * cMott + 0.10 * cBroom + 0.17 * cSand; cTone *= mix(1.0, mix(0.70, 1.22, cIdA), 0.55 * cA) * mix(1.0, mix(0.62, 1.26, cIdB), 0.50 * cB); cTone *= 1.0 - 0.55 * cCrack;
      float cStain = smoothstep(0.60, 0.82, cN(cP * 0.9 + 80.0) * 0.7 + 0.3 * cN(cP * 6.0)); diffuseColor.rgb *= cTone * mix(vec3(1.0), vec3(0.80, 0.77, 0.73), 0.65 * cStain); diffuseColor.rgb *= mix(vec3(1.02, 1.0, 0.97), vec3(0.97, 1.0, 1.03), cN(cP * 1.3 + 25.0));
      cHt = 0.00055 * cBroom + 0.00030 * cSand + 0.00045 * (cA * (cIdA - 0.35) + 0.6 * cB * (cIdB - 0.4)) + 0.0010 * cMott - 0.0012 * cCrack;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + 0.22 * (cBroad - 0.5) - 0.10 * cStain, 0.05, 1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), r1 = cross(b, normal), r2 = cross(normal, a); float dt = dot(a, r1), hx = dFdx(cHt), hy = dFdy(cHt); normal = normalize(abs(dt) * normal - sign(dt) * (hx * r1 + hy * r2)); }`);
  };
  m.customProgramCacheKey = () => 'concrete1'; return m;
}

/* block with chamfered front edges: 1 unit cube, front = +z */
function blockGeo(b = 0.08, bz = 0.35) {
  const o = 0.5, i = 0.5 - b, zf = 0.5, zb = 0.5 - bz, P = [], q = (...v) => { const [a, c, d, e] = v; P.push(...a, ...c, ...d, ...a, ...d, ...e); };
  q([-i, -i, zf], [i, -i, zf], [i, i, zf], [-i, i, zf]);
  q([-o, -o, zb], [o, -o, zb], [i, -i, zf], [-i, -i, zf]); q([i, i, zf], [o, o, zb], [-o, o, zb], [-i, i, zf]);
  q([i, -i, zf], [o, -o, zb], [o, o, zb], [i, i, zf]); q([-o, -o, zb], [-i, -i, zf], [-i, i, zf], [-o, o, zb]);
  q([-o, o, zb], [o, o, zb], [o, o, -o], [-o, o, -o]); q([-o, -o, -o], [o, -o, -o], [o, -o, zb], [-o, -o, zb]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
const holeHit = (holes, x0, x1, y0, y1) => holes.some((h) => x1 > h[0] && x0 < h[1] && y1 > h[2] && y0 < h[3]);
// clip a block sideways against the openings
function clipX(holes, x0, x1, y0, y1) { let out = [[x0, x1]]; for (const h of holes) { if (y1 <= h[2] + 0.02 || y0 >= h[3] - 0.02) continue; out = out.flatMap(([a, b]) => (b <= h[0] || a >= h[1] ? [[a, b]] : [[a, Math.min(b, h[0])], [Math.max(a, h[1]), b]].filter(([u, v]) => v - u > 0.025))); } return out; }

function instanced(geo, mat, items) { // items: [x,y,z,sx,sy,sz,Color, rotZ]
  const m = new THREE.InstancedMesh(geo, mat, items.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  items.forEach((t, i) => { q.setFromEuler(e.set(0, 0, t[7] || 0)); M.compose(new THREE.Vector3(t[0], t[1], t[2]), q, new THREE.Vector3(t[3], t[4], t[5])); m.setMatrixAt(i, M); if (t[6]) m.setColorAt(i, t[6]); }); m.receiveShadow = true; m.frustumCulled = false; return m;
}

function brickWall(x0, x1, y0, y1, z, holes, pal, clip) {
  const h = 0.062, w = 0.205, j = 0.011, items = []; let r = 0;
  for (let y = y0; y < y1 - 0.01; y += h + j, r++) for (let x = x0 - (r % 2) * (w + j) / 2; x < x1; x += w + j) for (const [a, b] of clipX([[-99, x0, -9, 99], [x1, 99, -9, 99], ...holes], x, x + w, y, y + h)) {
    const c = col(pal[(R() * pal.length) | 0]).multiplyScalar(0.86 + 0.26 * R()); items.push([(a + b) / 2, y + h / 2, z - 0.03 + 0.004 * R(), b - a, h, 0.07, c]);
  }
  const g = new THREE.Group(), mat = grain(std('#ffffff', { roughness: 0.94 }), 34, 0.30); if (clip) mat.clippingPlanes = clip; g.add(instanced(blockGeo(0.07, 0.10), mat, items)); return g;
}
function stoneWall(x0, x1, y0, y1, z, holes, clip) {
  const pal = ['#928979', '#7c766b', '#a49b8b', '#6e685f', '#978d7e', '#878076', '#aea593', '#746d63', '#8c8375'], items = []; const J = 0.016;
  for (let y = y0; y < y1;) { const rh = [0.13, 0.17, 0.22, 0.27][(R() * 4) | 0]; for (let x = x0 - 0.2 * R(); x < x1;) { const w = mix(0.2, 0.56, R()); const split = rh > 0.2 && R() < 0.4; const parts = split ? [[y, y + rh * 0.48], [y + rh * 0.48 + J, y + rh]] : [[y, y + rh]]; for (const [ya, yb] of parts) for (const [a, b] of clipX([[-99, x0, -9, 99], [x1, 99, -9, 99], ...holes], x, x + w, ya, yb)) items.push([(a + b) / 2, (ya + yb) / 2, z - 0.05 + 0.03 * R(), b - a, yb - ya, 0.12, col(pal[(R() * pal.length) | 0]).multiplyScalar(0.84 + 0.28 * R()), (R() - 0.5) * 0.02]); x += w + J; } y += rh + J; }
  const mat = grain(std('#ffffff', { roughness: 0.95 }), 14, 0.45); if (clip) mat.clippingPlanes = clip; return instanced(blockGeo(0.05, 0.12), mat, items);
}

// inside: false leaves out both garage doors and everything behind them, for a scene that brings its own garage (src/garage). It is all built first and then taken away, so that chance falls the same way for the rest of the house.
export function buildHouse({ inside = true } = {}) {
  const H = new THREE.Group(), box = (w, h, d, x, y, z, mat, cast = false) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = cast; H.add(m); return m; };
  const white = std('#d9d5cb', { roughness: 0.6 }), shutterM = std('#1b1c1f', { roughness: 0.55 }), mortar = grain(std('#8d8478'), 20, 0.2), roofM = std('#2a2726'), dark = std('#141210', { roughness: 0.5 });

  /* ---------------------------------------------------- garage block ---- */
  const DW = 2.7, DH = 2.36, D1 = [-DW / 2, DW / 2], D2 = [1.85, 1.85 + DW], GX = [-1.88, 5.18], GY = 3.3;
  const holes = [[D1[0] - 0.09, D1[1] + 0.09, -1, DH + 0.09], [D2[0] - 0.09, D2[1] + 0.09, -1, DH + 0.09]];
  const redPal = ['#73493f', '#6b4339', '#7b5246', '#633d35', '#805a4d', '#704840', '#5b3a34'];
  // soldier course sits above each door
  const lintel = holes.map((h) => [h[0], h[1], h[3], h[3] + 0.215]);
  H.add(brickWall(GX[0], GX[1], 0, GY, 0.075, [...holes, ...lintel], redPal));
  { const it = []; for (const h of lintel) for (let x = h[0] + 0.005; x < h[1] - 0.03; x += 0.073) it.push([x + 0.031, h[2] + 0.107, 0.052, 0.062, 0.205, 0.075, col(redPal[(R() * 7) | 0]).multiplyScalar(0.8 + 0.4 * R())]); H.add(instanced(blockGeo(0.07, 0.1), grain(std('#fff', { roughness: 0.9 }), 26, 0.35), it)); }
  const seg = (x0, x1, y0, y1) => box(x1 - x0, y1 - y0, 0.24, (x0 + x1) / 2, (y0 + y1) / 2, -0.075, mortar, true);
  seg(GX[0], holes[0][0], 0, GY); seg(holes[0][1], holes[1][0], 0, GY); seg(holes[1][1], GX[1], 0, GY); seg(holes[0][0], holes[0][1], holes[0][3], GY); seg(holes[1][0], holes[1][1], holes[1][3], GY);
  for (const [a, b] of [D1, D2]) { box(0.09, DH + 0.09, 0.30, a - 0.045, (DH + 0.09) / 2, -0.06, white, true); box(0.09, DH + 0.09, 0.30, b + 0.045, (DH + 0.09) / 2, -0.06, white, true); box(b - a + 0.18, 0.09, 0.30, (a + b) / 2, DH + 0.045, -0.06, white, true); }
  // eave, gutter and the skirt roof above the doors
  const gutter = (x0, x1, y, z) => { box(x1 - x0, 0.15, 0.13, (x0 + x1) / 2, y, z + 0.3, white); box(x1 - x0, 0.03, 0.17, (x0 + x1) / 2, y + 0.08, z + 0.3, white); box(x1 - x0, 0.14, 0.05, (x0 + x1) / 2, y - 0.14, z + 0.21, white); box(x1 - x0, 0.03, 0.4, (x0 + x1) / 2, y - 0.2, z + 0.1, white); };
  gutter(GX[0] - 0.2, GX[1] + 0.25, 3.42, 0.05);
  const shingles = (x0, x1, y0, z0, y1, z1, clip) => { const n = Math.round(Math.hypot(y1 - y0, z1 - z0) / 0.14), it = [], a = Math.atan2(y1 - y0, z0 - z1); for (let i = 0; i < n; i++) for (let x = x0 - R() * 0.2; x < x1; x += 0.3) { const t = i / n; it.push([x + 0.15, mix(y0, y1, t), mix(z0, z1, t), 0.29, 0.02, 0.19, col('#4a4440').multiplyScalar(0.65 + 0.6 * R())]); } const g = new THREE.BoxGeometry(1, 1, 1); g.rotateX(0); const m = new THREE.InstancedMesh(g, grain(std('#fff', { roughness: 0.95, clippingPlanes: clip || null }), 40, 0.4), it.length), M = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(a * 0.92, 0, 0)); it.forEach((t, i) => { M.compose(new THREE.Vector3(t[0], t[1], t[2]), q, new THREE.Vector3(t[3], t[4], t[5])); m.setMatrixAt(i, M); m.setColorAt(i, t[6]); }); m.frustumCulled = false; H.add(m); };
  shingles(GX[0] - 0.2, GX[1] + 0.25, 3.52, 0.36, 4.0, -1.2);

  /* doors: four hinged sections, each with four raised panels */
  const own = [H.children.length];
  const doorM = grain(std('#9c9387', { roughness: 0.62, shadowSide: THREE.DoubleSide }), 9, 0.08), SH = DH / 4;
  const sectionGeo = (() => { // one slab + recessed raised panels, merged by hand
    const gs = [], add = (g, x, y, z) => { g.translate(x, y, z); gs.push(g.index ? g.toNonIndexed() : g); };
    add(new THREE.BoxGeometry(DW - 0.012, SH - 0.006, 0.045), 0, 0, 0);
    const n = 4, pw = 0.55, ph = 0.40, gap = (DW - n * pw) / (n + 1);
    for (let i = 0; i < n; i++) { const cx = -DW / 2 + gap + pw / 2 + i * (pw + gap); const b = blockGeo(0.13, 1); b.scale(pw - 0.05, ph - 0.05, 0.013); add(b, cx, 0, 0.0290); }
    let len = 0; gs.forEach((g) => (len += g.attributes.position.count)); const P = new Float32Array(len * 3), N = new Float32Array(len * 3); let o = 0; gs.forEach((g) => { P.set(g.attributes.position.array, o); N.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
  })();
  const makeDoor = (cx) => { const g = new THREE.Group(); g.position.set(cx, 0, -0.10); const secs = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(sectionGeo, doorM); m.castShadow = true; m.receiveShadow = true; g.add(m); secs.push(m); const seal = new THREE.Mesh(new THREE.BoxGeometry(DW - 0.02, 0.03, 0.05), dark); if (i === 0) { seal.position.y = -SH / 2; seal.castShadow = true; m.add(seal); } else { const lip = new THREE.Mesh(new THREE.BoxGeometry(DW - 0.02, 0.034, 0.012), dark); lip.position.set(0, -SH / 2, 0.0135); lip.castShadow = true; m.add(lip); } /* a tongue closes the joint: no light between the sections */ } for (const e of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.05, DH + 0.1, 0.02), dark); w.position.set((e * DW) / 2, DH / 2, -0.045); w.castShadow = true; g.add(w); } H.add(g); return secs; };
  const door1 = makeDoor(0), door2 = makeDoor((D2[0] + D2[1]) / 2);
  // track: straight up, quarter circle, then back along the ceiling
  const RAD = 0.32, Y0 = DH - 0.02, arc = RAD * Math.PI / 2; const track = (s) => { if (s < Y0) return [s, 0]; s -= Y0; if (s < arc) { const a = s / RAD; return [Y0 + RAD * Math.sin(a), -RAD * (1 - Math.cos(a))]; } return [Y0 + RAD, -RAD - (s - arc)]; };
  const setDoor = (secs, open, shake = 0) => { const lift = open * (DH + 0.12); secs.forEach((m, i) => { const a = track(lift + i * SH), b = track(lift + (i + 1) * SH); m.position.set(shake * Math.sin(i * 2.1), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + shake * 0.6); m.rotation.x = Math.atan2(b[1] - a[1], b[0] - a[0]); }); };
  setDoor(door1, 0); setDoor(door2, 0);

  /* garage interior */
  const inW = grain(std('#c9b79c', { roughness: 0.95 }), 3, 0.08), x0 = GX[0] + 0.1, x1 = GX[1] - 0.1, zB = -5.6; const cx = (x0 + x1) / 2, W = x1 - x0;
  box(W, 3.1, 0.1, cx, 1.55, zB, inW); box(0.1, 3.1, 5.6, x0, 1.55, zB / 2, inW); box(0.1, 3.1, 5.6, x1, 1.55, zB / 2, inW); box(W, 0.08, 5.5, cx, 3.02, zB / 2 - 0.15, std('#b9ab96'));
  const wood = grain(std('#8a5a33', { roughness: 0.7 }), 5, 0.4, [1, 8, 1]), metal = std('#7c7f84', { roughness: 0.4, metalness: 0.7 }), pick = (a) => a[(R() * a.length) | 0];
  for (const y of [0.45, 1.05, 1.65, 2.2]) box(2.9, 0.035, 0.45, -0.05, y, zB + 0.32, wood); for (const x of [-1.5, 0, 1.4]) for (const z of [0.12, 0.52]) box(0.045, 2.35, 0.045, x, 1.17, zB + z, metal);
  for (const y of [0.0, 0.47, 1.07, 1.67]) for (let x = -1.35; x < 1.2;) { const w = mix(0.18, 0.5, R()), h = mix(0.18, 0.4, R()); if (R() < 0.82) { if (R() < 0.3) { const c = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.3, w * 0.3, h * 0.7, 20), std(pick(['#c9c3b8', '#b8432f', '#3f6b78', '#d9a441']), { roughness: 0.35, metalness: 0.3 })); c.position.set(x + w / 2, y + h * 0.35, zB + 0.32); H.add(c); } else box(w * 0.92, h, 0.34, x + w / 2, y + h / 2, zB + 0.32, grain(std(pick(['#a87945', '#b98a55', '#4f7078', '#a94e35', '#c7a35c', '#5f6b4c']), { roughness: 0.8 }), 6, 0.2)); } x += w + 0.03; }
  // workbench, ladder, bike, tennis ball
  box(1.6, 0.06, 0.6, 3.4, 0.9, zB + 0.4, wood); box(1.5, 0.85, 0.5, 3.4, 0.43, zB + 0.4, std('#9b3a2c', { roughness: 0.4, metalness: 0.3 }));
  for (let i = 0; i < 3; i++) box(1.44, 0.012, 0.012, 3.4, 0.24 + i * 0.2, zB + 0.66, metal);
  { const l = new THREE.Group(), lm = std('#d8b04a', { roughness: 0.5 }); for (const s of [-0.2, 0.2]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.3, 0.07), lm); m.position.x = s; l.add(m); } for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.06), lm); m.position.y = -0.95 + i * 0.32; l.add(m); } l.position.set(1.95, 1.17, zB + 0.35); l.rotation.x = -0.12; H.add(l); }
  { const b = new THREE.Group(), tube = (a, c, r = 0.016, m = std('#2f6f73', { roughness: 0.3, metalness: 0.4 })) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...c), g = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 10), m); g.position.copy(A).lerp(B, 0.5); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); b.add(g); }; for (const z of [0, 1.02]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 10, 44), dark); t.rotation.y = Math.PI / 2; t.position.set(0, 0.34, z); b.add(t); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI; tube([0, 0.34 + 0.31 * Math.sin(a), z + 0.31 * Math.cos(a)], [0, 0.34 - 0.31 * Math.sin(a), z - 0.31 * Math.cos(a)], 0.002, metal); } } tube([0, 0.34, 0], [0, 0.32, 0.44]); tube([0, 0.34, 0], [0, 0.78, 0.32]); tube([0, 0.32, 0.44], [0, 0.88, 0.28]); tube([0, 0.32, 0.44], [0, 0.78, 0.86]); tube([0, 0.80, 0.32], [0, 0.84, 0.86]); tube([0, 0.34, 1.02], [0, 0.98, 0.84]); tube([-0.25, 1.0, 0.86], [0.25, 1.0, 0.86], 0.014, dark); const s = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 10), dark); s.scale.set(0.8, 0.35, 1.4); s.position.set(0, 0.9, 0.27); b.add(s); b.position.set(-1.45, 0, -4.3); b.rotation.z = -0.12; H.add(b); }
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 6.2, 3.2) })); bulb.position.set(0.0, 2.62, -3.0); H.add(bulb); const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 28, 1, true), std('#3d4a44', { roughness: 0.4, metalness: 0.4, side: THREE.DoubleSide })); shade.position.set(0, 2.74, -3.0); H.add(shade); box(0.012, 0.24, 0.012, 0, 2.9, -3.0, dark);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.036, 20, 14), std('#c8d64a', { roughness: 0.95 })); ball.position.set(0.95, 0.036, -1.7); H.add(ball); own.push(H.children.length);

  /* ---------------------------------------------- windows with a life ---- */
  const glow = (w, h, draw) => { const c = document.createElement('canvas'); c.width = 384; c.height = Math.round(384 * h / w); const k = c.getContext('2d'); draw(k, c.width, c.height); const e = document.createElement('canvas'); e.width = c.width; e.height = c.height; const q = e.getContext('2d'); q.filter = 'blur(2.2px) saturate(0.72)'; q.drawImage(c, 0, 0); q.filter = 'none'; q.globalAlpha = 0.4; q.drawImage(c, 0, 0); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const drape = (k, pts, c1, c2, n, W) => { k.save(); k.beginPath(); pts.forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y))); k.closePath(); k.clip(); k.fillStyle = c1; k.fillRect(0, 0, 999, 999); for (let i = 0; i < n; i++) { const x = (i / n) * W; const g = k.createLinearGradient(x, 0, x + W / n, 0); g.addColorStop(0, c2 + '00'); g.addColorStop(0.6, c2 + 'cc'); g.addColorStop(1, c2 + '00'); k.fillStyle = g; k.fillRect(x, 0, W / n, 999); } k.restore(); };
  const windowAt = (x, y, z, w, h, cols, rows, tex, inten, sh = 0.40, arch = true) => {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(inten, inten, inten) })); g.position.set(x, y, z - 0.03); H.add(g);
    const f = 0.055; for (const [a, b, c, d, dz] of [[w + 0.16, 0.09, 0, h / 2 + 0.03, 0.08], [w + 0.24, 0.10, 0, -h / 2 - 0.045, 0.12], [0.08, h, -w / 2 - 0.03, 0, 0.08], [0.08, h, w / 2 + 0.03, 0, 0.08], [w, f, 0, 0, 0.06]]) box(a, b, dz, x + c, y + d, z + dz / 2 - 0.02, white);
    for (let i = 1; i < cols; i++) box(0.018, h, 0.02, x - w / 2 + (i * w) / cols, y, z, white); for (let i = 1; i < rows; i++) if (i * 2 !== rows) box(w, 0.018, 0.02, x, y - h / 2 + (i * h) / rows, z, white);
    if (sh) for (const s of [-1, 1]) { const sx = x + s * (w / 2 + 0.09 + sh / 2); box(sh, h + 0.12, 0.035, sx, y, z + 0.02, shutterM); for (const [yy, hh] of [[h * 0.26, h * 0.42], [-h * 0.24, h * 0.46]]) { const b = new THREE.Mesh(blockGeo(0.09, 1), shutterM); b.scale.set(sh - 0.11, hh, 0.02); b.position.set(sx, y + yy, z + 0.046); H.add(b); } }
    if (arch) { const s = new THREE.Shape(), aw = w / 2 + 0.2, ah = 0.34; s.moveTo(-aw, 0); s.quadraticCurveTo(-aw * 0.7, ah, 0, ah); s.quadraticCurveTo(aw * 0.7, ah, aw, 0); s.closePath(); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }), std('#b9b1a2', { roughness: 0.8 })); m.position.set(x, y + h / 2 + 0.08, z - 0.01); H.add(m); }
  };
  const Z2 = -0.95, Z3 = -1.25, ZP = -1.7;
  // upstairs left: pink room, burgundy curtain tied back
  windowAt(-3.92, 5.35, Z2 + 0.05, 0.92, 1.55, 3, 4, glow(0.92, 1.55, (k, w, h) => { const g = k.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f0b8a4'); g.addColorStop(1, '#ffdcc4'); k.fillStyle = g; k.fillRect(0, 0, w, h); let q = k.createRadialGradient(w * 0.95, h * 0.36, 4, w * 0.95, h * 0.36, w * 0.5); q.addColorStop(0, '#fffbe8'); q.addColorStop(1, '#fff0d000'); k.fillStyle = q; k.fillRect(0, 0, w, h); drape(k, [[w * 0.34, 0], [w, 0], [w * 0.97, h * 0.2], [w * 0.78, h * 0.52], [w * 0.94, h], [w * 0.60, h], [w * 0.62, h * 0.52], [w * 0.42, h * 0.22]], '#5e1c22', '#2a0a10', 13, w); k.fillStyle = '#c89a80'; k.fillRect(0, h * 0.9, w * 0.55, h * 0.1); }), 1.15);
  // centre: cream curtains, orange edges, stained-glass lamp
  windowAt(-0.35, 4.72, Z3 + 0.05, 0.9, 1.42, 3, 4, glow(0.9, 1.42, (k, w, h) => { const g = k.createRadialGradient(w * 0.5, h * 0.3, 10, w * 0.5, h * 0.35, h * 0.7); g.addColorStop(0, '#fff3cf'); g.addColorStop(1, '#e2b877'); k.fillStyle = g; k.fillRect(0, 0, w, h); drape(k, [[0, 0], [w * 0.40, 0], [w * 0.34, h], [0, h]], '#f0d8a4', '#c79a5c', 8, w * 0.4); drape(k, [[w * 0.62, 0], [w, 0], [w, h], [w * 0.68, h]], '#f0d8a4', '#c79a5c', 20, w); k.fillStyle = '#94502c'; k.fillRect(0, 0, w * 0.09, h); k.fillRect(w * 0.90, 0, w * 0.1, h); k.fillStyle = '#6b5236'; k.fillRect(w * 0.505, 0, 3, h * 0.17); const cs = ['#b5533c', '#4d8a7b', '#d0a548', '#56729c', '#bf7440']; for (let i = 0; i < 46; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * w * 0.075; k.fillStyle = cs[(R() * 5) | 0]; k.beginPath(); k.arc(w * 0.51 + Math.cos(a) * r, h * 0.215 + Math.sin(a) * r * 1.3, w * 0.016, 0, 7); k.fill(); } }), 1.25);
  // right: white room, slate curtains
  windowAt(2.55, 4.72, Z3 + 0.05, 0.9, 1.42, 3, 4, glow(0.9, 1.42, (k, w, h) => { const g = k.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff2da'); g.addColorStop(1, '#e8d2ae'); k.fillStyle = g; k.fillRect(0, 0, w, h); k.fillStyle = '#d9c7a8'; k.fillRect(w * 0.36, h * 0.45, w * 0.3, h * 0.55); k.fillStyle = '#b7a68a'; k.fillRect(w * 0.44, h * 0.34, w * 0.20, h * 0.66); k.strokeStyle = '#8f8069'; k.lineWidth = 3; k.strokeRect(w * 0.44, h * 0.34, w * 0.20, h * 0.7); drape(k, [[0, 0], [w * 0.40, 0], [w * 0.38, h * 0.25], [w * 0.33, h * 0.6], [w * 0.35, h], [0, h]], '#565355', '#262329', 9, w * 0.4); drape(k, [[w * 0.66, 0], [w, 0], [w, h], [w * 0.74, h], [w * 0.71, h * 0.55], [w * 0.68, h * 0.2]], '#565355', '#262329', 22, w); }), 0.85);
  /* downstairs double window with blinds, behind the porch */
  { const t = glow(1.0, 1.75, (k, w, h) => { k.fillStyle = '#c9b58f'; k.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 13) { const g = k.createLinearGradient(0, y, 0, y + 13); g.addColorStop(0, '#f4e6c8'); g.addColorStop(0.55, '#a8946f'); g.addColorStop(1, '#3f3527'); k.fillStyle = g; k.fillRect(0, y, w, 13); } const q = k.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(0,0,0,.45)'); q.addColorStop(0.3, 'rgba(0,0,0,0)'); k.fillStyle = q; k.fillRect(0, 0, w, h); }); windowAt(-4.55, 2.35, ZP + 0.05, 0.98, 1.72, 3, 4, t, 0.55, 0, false); windowAt(-3.48, 2.35, ZP + 0.05, 0.98, 1.72, 3, 4, t, 0.55, 0, false); for (const x of [-5.36, -2.67]) { box(0.44, 1.92, 0.035, x, 2.35, ZP + 0.07, shutterM); for (const y of [2.82, 1.88]) { const b = new THREE.Mesh(blockGeo(0.09, 1), shutterM); b.scale.set(0.31, 0.78, 0.02); b.position.set(x, y, ZP + 0.096); H.add(b); } } }

  /* --------------------------------------------- upper storeys & gables -- */
  const plane = (nx, ny, px, py) => { const n = new THREE.Vector3(nx, ny, 0).normalize(); return new THREE.Plane(n, -(n.x * px + n.y * py)); };
  const gable = (xl, xr, ye, xa, ya, z) => [plane(ya - ye, -(xa - xl), xl, ye), plane(-(ya - ye), -(xr - xa), xr, ye)];
  const rake = (xa, ya, xb, yb, z, w = 0.24) => { const L = Math.hypot(xb - xa, yb - ya), a = Math.atan2(yb - ya, xb - xa); for (const [ww, d, off, zz] of [[w, 0.10, 0, z + 0.28], [0.07, 0.14, w / 2 + 0.02, z + 0.29], [0.10, 0.34, -w / 2 + 0.02, z + 0.10]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(L + 0.12, ww, d), white); m.position.set((xa + xb) / 2 - Math.sin(a) * off, (ya + yb) / 2 + Math.cos(a) * off, zz); m.rotation.z = a; H.add(m); } };
  // stone gable (left)
  const gA = gable(-6.45, -1.35, 6.35, -3.92, 8.15);
  H.add(stoneWall(-6.05, -1.72, 3.9, 8.2, Z2, [[-4.44, -3.40, 4.5, 6.2]], gA));
  { const s = new THREE.Shape([[-6.1, 3.6], [-1.7, 3.6], [-1.7, 6.6], [-3.92, 8.1], [-6.1, 6.6]].map((p) => new THREE.Vector2(...p))); const m = new THREE.Mesh(new THREE.ShapeGeometry(s), mortar); m.position.z = Z2 - 0.06; H.add(m); }
  rake(-6.55, 6.33, -3.92, 8.2, Z2); rake(-3.92, 8.2, -1.29, 6.33, Z2); box(0.14, 0.62, 0.14, -3.92, 7.72, Z2 + 0.22, white); box(0.3, 0.2, 0.4, -1.42, 6.32, Z2 + 0.12, white); box(0.3, 0.2, 0.4, -6.42, 6.32, Z2 + 0.12, white);
  { const m = new THREE.Mesh(new THREE.BoxGeometry(0.02, 3.4, 5), roofM); }
  // taupe-brick gable and wing (right)
  const tp = ['#675c54', '#5f554d', '#70645b', '#585049', '#766a61', '#635850'], up = [[-0.86, 0.16, 3.95, 5.5], [2.04, 3.06, 3.95, 5.5]];
  const gB = [plane(-(7.85 - 5.72), -(1.45 + 2.0), 1.45, 5.72)]; const wL = brickWall(-1.7, 1.3, 3.75, 7.8, Z3 + 0.04, up, tp, gB); H.add(wL); H.add(brickWall(1.3, 4.25, 3.75, 5.72, Z3 + 0.04, up, tp));
  { const s = new THREE.Shape([[-1.75, 3.5], [4.25, 3.5], [4.25, 5.75], [1.4, 5.75], [-1.75, 7.7]].map((p) => new THREE.Vector2(...p))); const m = new THREE.Mesh(new THREE.ShapeGeometry(s), mortar); m.position.z = Z3 - 0.04; H.add(m); }
  rake(-2.0, 7.95, 1.6, 5.72, Z3); rake(-2.0, 7.95, -3.0, 7.33, Z3 - 0.1); box(0.13, 0.7, 0.14, -2.0, 7.5, Z3 + 0.2, white);
  box(2.95, 0.15, 0.13, 2.95, 5.80, Z3 + 0.34, white); box(2.95, 0.14, 0.05, 2.95, 5.66, Z3 + 0.24, white); box(2.95, 0.03, 0.4, 2.95, 5.60, Z3 + 0.12, white); shingles(1.2, 4.4, 5.9, Z3 + 0.35, 7.2, Z3 - 2.2);
  // main roof mass behind the gables
  { const r = (pts, z) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), { depth: 5, bevelEnabled: false }), roofM); m.position.z = z - 5; H.add(m); }; r([[-6.5, 6.4], [-1.3, 6.4], [-3.92, 8.26]], Z2 - 0.1); r([[-5.4, 5.7], [1.5, 5.7], [-2, 7.98]], Z3 - 0.1); r([[-7.2, 0], ...(inside ? [[-1.8, 0]] : [[-1.96, 0], [-1.96, 3.35], [-1.8, 3.35]]), [-1.8, 6.3], [-6.1, 6.3], [-7.2, 5.2]], ZP - 0.4); }
  // set-back bit on the far left with the little dark window
  H.add(brickWall(-7.5, -6.0, 3.9, 5.6, ZP - 0.6, [[-6.98, -6.3, 4.75, 5.4]], tp)); windowAt(-6.64, 5.07, ZP - 0.6, 0.6, 0.6, 2, 2, glow(1, 1, (k, w, h) => { k.fillStyle = '#141c2a'; k.fillRect(0, 0, w, h); }), 0.6, 0, false); box(1.9, 0.18, 0.3, -6.9, 5.72, ZP - 0.4, white);
  // downspouts
  for (const [x, a, b, z] of [[-1.62, 3.7, 6.2, Z3 + 0.12], [4.28, 3.6, 5.7, Z3 + 0.14], [5.26, 0.1, 3.3, 0.02]]) box(0.075, b - a, 0.06, x, (a + b) / 2, z, white);

  /* --------------------------------------------------------- the porch -- */
  const PF = 0.62, PX = [-9.4, -1.98], PZ = 0.12;
  box(PX[1] - PX[0], 0.10, PZ - ZP + 0.25, (PX[0] + PX[1]) / 2, PF - 0.05, (PZ + ZP) / 2, grain(std('#8f897f'), 8, 0.2), true);
  H.add(brickWall(PX[0], PX[1], 0, PF - 0.1, PZ + 0.10, [], redPal)); box(PX[1] - PX[0], PF - 0.1, 0.1, (PX[0] + PX[1]) / 2, (PF - 0.1) / 2, PZ, mortar);
  H.add(stoneWall(-6.05, -1.85, PF, 3.6, ZP, [[-5.14, -2.88, 1.36, 3.34]])); box(4.3, 3.0, 0.1, -3.95, 2.1, ZP - 0.12, mortar);
  H.add(brickWall(-9.4, -6.05, PF, 3.6, ZP - 0.25, [[-7.35, -6.25, PF, 3.02]], redPal)); box(3.4, 3, 0.1, -7.7, 2.1, ZP - 0.36, mortar);
  // front door with sidelight and wreath
  box(0.72, 2.12, 0.05, -6.63, PF + 1.07, ZP - 0.22, std('#241c1a', { roughness: 0.35 })); box(0.09, 2.3, 0.1, -7.02, PF + 1.15, ZP - 0.2, white); box(0.09, 2.3, 0.1, -6.24, PF + 1.15, ZP - 0.2, white); box(0.09, 2.3, 0.1, -7.34, PF + 1.15, ZP - 0.2, white); box(1.2, 0.12, 0.1, -6.8, PF + 2.3, ZP - 0.2, white); { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 1.9), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 0.88, 0.58) })); m.position.set(-7.18, PF + 1.2, ZP - 0.2); H.add(m); for (let i = 1; i < 5; i++) box(0.24, 0.02, 0.02, -7.18, PF + 0.25 + i * 0.38, ZP - 0.19, white); }
  { const it = [], g = new THREE.ConeGeometry(0.018, 0.09, 4), m = new THREE.InstancedMesh(g, std('#fff', { roughness: 0.9 }), 620), M = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < 620; i++) { const a = R() * 6.283, b = R() * 6.283, r = 0.2 + 0.05 * Math.cos(b); q.setFromEuler(new THREE.Euler(R() * 6, R() * 6, R() * 6)); M.compose(new THREE.Vector3(-6.63 + Math.cos(a) * r, PF + 1.55 + Math.sin(a) * r, ZP - 0.15 + 0.045 * Math.sin(b)), q, new THREE.Vector3(1, 1, 1)); m.setMatrixAt(i, M); m.setColorAt(i, R() < 0.06 ? col('#c4281f') : col('#2f5130').multiplyScalar(0.6 + 0.8 * R())); } m.frustumCulled = false; H.add(m); const bow = std('#b3201c', { roughness: 0.5 }); for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), bow); o.scale.set(1.3, 0.7, 0.5); o.position.set(-6.63 + s * 0.055, PF + 1.35, ZP - 0.09); o.rotation.z = s * 0.4; H.add(o); } }
  // roof, beadboard ceiling, posts, railing
  box(PX[1] - PX[0] + 0.3, 0.06, 2.3, (PX[0] + PX[1]) / 2, 3.62, ZP + 1.15, std('#cfc9bc', { roughness: 0.7 }), true); for (let z = ZP + 0.05; z < PZ; z += 0.12) box(PX[1] - PX[0], 0.012, 0.02, (PX[0] + PX[1]) / 2, 3.585, z, std('#8f8a80'));
  box(PX[1] - PX[0] + 0.3, 0.26, 0.10, (PX[0] + PX[1]) / 2, 3.72, PZ + 0.06, white); box(PX[1] - PX[0] + 0.35, 0.15, 0.14, (PX[0] + PX[1]) / 2, 3.92, PZ + 0.22, white); box(PX[1] - PX[0] + 0.35, 0.03, 0.18, (PX[0] + PX[1]) / 2, 4.0, PZ + 0.22, white); shingles(PX[0] - 0.1, PX[1] + 0.15, 4.03, PZ + 0.25, 4.35, Z2 + 0.05);
  for (const x of [-9.3, -7.02, -2.12]) { box(0.27, 3.0, 0.27, x, PF + 1.45, PZ - 0.02, white, true); box(0.36, 0.14, 0.36, x, 3.52, PZ - 0.02, white); box(0.34, 0.16, 0.34, x, PF + 0.08, PZ - 0.02, white); }
  const rail = (xa, xb) => { box(xb - xa, 0.06, 0.09, (xa + xb) / 2, PF + 0.95, PZ - 0.02, white, true); box(xb - xa, 0.05, 0.05, (xa + xb) / 2, PF + 0.88, PZ - 0.02, white); box(xb - xa, 0.05, 0.05, (xa + xb) / 2, PF + 0.12, PZ - 0.02, white); const n = Math.round((xb - xa) / 0.135), it = []; for (let i = 1; i < n; i++) it.push([mix(xa, xb, i / n), PF + 0.5, PZ - 0.02, 0.034, 0.75, 0.034]); const m = instanced(new THREE.BoxGeometry(1, 1, 1), white, it); m.castShadow = true; H.add(m); };
  rail(-6.88, -2.26); rail(-9.16, -7.86);
  // steps
  for (let i = 0; i < 3; i++) box(0.95, 0.2, 0.34, -7.42, 0.1 + i * 0.2 - (0), 1.0 - i * 0.3, grain(std('#8d877d'), 8, 0.2));
  // café table and chairs
  { const it = [], rod = (x, y, z, sx, sy, sz) => it.push([x, y, z, sx, sy, sz]); for (const cx of [-5.15, -2.95]) { for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) rod(cx + a, PF + 0.23, -0.85 + b, 0.02, 0.46, 0.02); rod(cx, PF + 0.46, -0.85, 0.42, 0.025, 0.42); const s = cx < -4 ? -1 : 1; for (const b of [-0.18, 0.18]) rod(cx + s * 0.2, PF + 0.72, -0.85 + b, 0.02, 0.55, 0.02); for (let i = 0; i < 4; i++) rod(cx + s * 0.2, PF + 0.6 + i * 0.12, -0.85, 0.015, 0.02, 0.36); } H.add(instanced(new THREE.BoxGeometry(1, 1, 1), dark, it)); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 36), dark); t.position.set(-4.05, PF + 0.72, -0.85); H.add(t); const l = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.014, 8, 30, Math.PI), dark); l.position.set(-4.05, PF + 0.02, -0.85); H.add(l); const l2 = l.clone(); l2.rotation.z = Math.PI; l2.position.y = PF + 0.7; H.add(l2); }

  /* lamps */
  const globe = (x, y, z, r, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(5 * i, 3.6 * i, 2.0 * i) })); m.scale.y = 1.25; m.position.set(x, y, z); H.add(m); return m; };
  globe(-4.0, 3.02, -0.7, 0.11, 0.9); box(0.02, 0.45, 0.02, -4.0, 3.38, -0.7, dark); { const c = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.1, 20), dark); c.position.set(-4.0, 3.18, -0.7); H.add(c); }
  for (const x of [-1.62, 4.88]) { globe(x, 1.93, 0.24, 0.062, 1.1); box(0.13, 0.26, 0.035, x, 2.0, 0.09, dark); box(0.025, 0.025, 0.16, x, 2.14, 0.17, dark); const c = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.09, 24), dark); c.position.set(x, 2.08, 0.24); H.add(c); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.035, 0.03, 20), dark); b.position.set(x, 1.84, 0.24); H.add(b); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785; box(0.008, 0.22, 0.008, x + Math.cos(a) * 0.075, 1.95, 0.24 + Math.sin(a) * 0.075, dark); } }

  /* ----------------------------------------------------------- grounds -- */
  const conc = grounded(concrete(std('#918b81', { roughness: 0.86 }))), slab = (xa, xb, za, zb, y = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(xb - xa, 0.12, zb - za, 1, 1, 1), conc); m.position.set((xa + xb) / 2, y - 0.06, (za + zb) / 2); m.receiveShadow = true; H.add(m); };
  // driveway cast in slabs with real expansion joints
  const jx = [-1.95, 1.6, 5.35], jz = [0.0, 2.9, 5.9, 8.9, 11.9, 14.9]; for (let i = 0; i < 2; i++) for (let k = 0; k < 5; k++) slab(jx[i] + 0.006, jx[i + 1] - 0.006, jz[k] + 0.006, jz[k + 1] - 0.006); box(7.4, 0.1, 15, 1.7, -0.065, 7.4, std('#2e2b28')); slab(GX[0], GX[1], -5.7, -0.004, 0.0); own.push(H.children.length);
  slab(-9.5, -2.0, 1.55, 2.45); slab(-7.95, -6.9, 1.1, 1.55);
  box(60, 0.1, 40, 0, -0.09, 14, std('#1d2417')); box(7.4, 0.12, 1.25, -5.7, -0.02, 0.9, grain(std('#2c1f17', { roughness: 1 }), 24, 0.6)); box(1.6, 0.12, 14, 6.3, -0.02, 7, grain(std('#2c1f17', { roughness: 1 }), 24, 0.6));
  { // lawn: real blades
    const n = 52000, pos = new Float32Array(n * 9), c = new Float32Array(n * 9), nr = new Float32Array(n * 9); const a = col('#3c5227'), b = col('#6d7a3a'); for (let i = 0; i < n; i++) { const near = R() < 0.75, x = near ? mix(-6.5, -1.98, Math.pow(R(), 0.8)) : mix(-14, -6, R()), z = 2.47 + 9.5 * Math.pow(R(), 1.4), h = 0.035 + 0.045 * R(), an = R() * 3.14, w = 0.0035 + 0.0025 * R(), lx = (R() - 0.5) * 0.05, lz = (R() - 0.5) * 0.05, t = clamp(0.5 + 0.5 * noise3(x * 1.5, 0, z * 1.5) + (R() - 0.5) * 0.4), dx = Math.cos(an) * w, dz = Math.sin(an) * w; pos.set([x - dx, -0.04, z - dz, x + dx, -0.04, z + dz, x + lx, h - 0.03, z + lz], i * 9); for (let k = 0; k < 3; k++) { const q = k === 2 ? 1.25 : 0.4; c.set([mix(a.r, b.r, t) * q, mix(a.g, b.g, t) * q, mix(a.b, b.b, t) * q], i * 9 + k * 3); nr.set([lx * 8, 1, lz * 8 + 0.3], i * 9 + k * 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.frustumCulled = false; H.add(m); }
  { // foundation shrubs
    const list = [[-6.1, 0.75, 0.36], [-4.6, 0.8, 0.33], [-3.2, 0.78, 0.40], [6.2, 1.0, 0.5], [6.3, 3.2, 0.42]], per = 2600, m = new THREE.InstancedMesh(new THREE.ConeGeometry(0.012, 0.085, 3), new THREE.MeshLambertMaterial({ color: '#fff' }), list.length * per), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(); let i = 0; for (const [x, z, s] of list) for (let k = 0; k < per; k++) { d.set(R() * 2 - 1, R() * 1.6 - 0.45, R() * 2 - 1).normalize(); const r = s * (0.72 + 0.28 * Math.sqrt(R())) * (1 + 0.22 * noise3(d.x * 3 + x, d.y * 3, d.z * 3)); const p = new THREE.Vector3(x + d.x * r, 0.32 * s / 0.5 + d.y * r * 0.95, z + d.z * r * 0.85); q.setFromUnitVectors(up, new THREE.Vector3(d.x + (R() - 0.5) * 0.8, d.y + 0.7, d.z + (R() - 0.5) * 0.8).normalize()); M.compose(p, q, new THREE.Vector3(1.4, 1, 1.4)); m.setMatrixAt(i, M); m.setColorAt(i++, col('#35432b').multiplyScalar(0.30 + 0.9 * R() * clamp(0.5 + d.y * 0.6))); } m.frustumCulled = false; H.add(m); }
  { // bare winter trees behind the house
    const P = [], N = [], side = 5; const limb = (a, b, r0, r1) => { const d = b.clone().sub(a).normalize(), u = new THREE.Vector3(d.y, -d.x, 0.2).cross(d).normalize(), v = d.clone().cross(u); for (let i = 0; i < side; i++) { const A = (i / side) * 6.283, B = ((i + 1) / side) * 6.283, o = (an, r, c) => c.clone().addScaledVector(u, Math.cos(an) * r).addScaledVector(v, Math.sin(an) * r); const p = [o(A, r0, a), o(B, r0, a), o(B, r1, b), o(A, r1, b)]; for (const k of [0, 1, 2, 0, 2, 3]) { P.push(p[k].x, p[k].y, p[k].z); const n = u.clone().multiplyScalar(Math.cos(A)).addScaledVector(v, Math.sin(A)); N.push(n.x, n.y, n.z); } } };
    const grow = (p, d, L, r, lv) => { const e = p.clone().addScaledVector(d, L); limb(p, e, r, r * 0.68); if (!lv) return; const n = lv > 3 ? 2 : 3; for (let i = 0; i < n; i++) { const q = d.clone().add(new THREE.Vector3(R() - 0.5, (R() - 0.3) * 0.7, R() - 0.5).multiplyScalar(1.35)).normalize(); grow(e, q, L * (0.66 + 0.2 * R()), r * 0.62, lv - 1); } };
    for (const [x, z, s] of [[5.5, -9, 2.6], [8.5, -11, 2.9], [1.5, -13, 3.1], [-8.5, -9, 2.6], [-12, -12, 3], [11.5, -6, 2.3], [-15, -6, 2.5]]) grow(new THREE.Vector3(x, 0, z), new THREE.Vector3(0.05, 1, 0).normalize(), s, 0.16, 6);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); H.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#4a4550' }))); }
  // neighbours
  { const n = std('#23222a'); for (const [x, w, h, z] of [[-14.2, 7, 5.2, -3], [11.4, 7.5, 5.2, -2.5]]) { box(w, h, 6, x, h / 2, z - 3, grain(std('#4a3a36'), 6, 0.2)); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, w * 0.60, 2.6, 4), n); r.rotation.y = Math.PI / 4; r.scale.z = 0.8; r.position.set(x, h + 1.3, z - 3); H.add(r); } const m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.72, 0.4) })); m.position.set(8.9, 1.9, -2.48); H.add(m); const m2 = m.clone(); m2.position.set(11.4, 1.9, -2.48); H.add(m2); for (const x of [8.9, 11.4]) { box(0.7, 0.04, 0.03, x, 1.9, -2.46, white); box(0.04, 1.2, 0.03, x, 1.9, -2.46, white); } }

  // distant street and porch lights: soft bokeh once the lens is wide open
  for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22 + 0.14 * R(), 18, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(...pick([[1.5, 0.9, 0.42], [1.3, 0.95, 0.6], [1.2, 0.62, 0.3]])) })); m.position.set(-19 - 9 * R(), 1.0 + 3.4 * R(), -4 + 17 * R()); H.add(m); }
  /* sky */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d; float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    void main(){ vec3 n=normalize(d); float t=clamp(n.y,0.,1.); vec3 c=mix(vec3(.085,.075,.115),vec3(.012,.024,.062),pow(t,.45)); c+=vec3(.10,.045,.02)*exp(-t*9.); vec3 q=n*150.; vec3 i=floor(q); float s=h(i); vec3 f=fract(q)-.5; float st=step(.9965,s)*smoothstep(.30,.0,length(f)); c+=vec3(.75,.8,1.)*st*(.25+.75*h(i+7.))*smoothstep(.08,.35,t); gl_FragColor=vec4(c,1.);} ` })); sky.frustumCulled = false; H.add(sky);
  if (!inside) for (const o of [...H.children.slice(own[0], own[1]), H.children[own[2] - 1]]) H.remove(o);
  return { group: H, door: (o, shake) => setDoor(door1, o, shake), bulb, ball };
}
