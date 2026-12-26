// The stage for all three dogs: any of them, in any pose, in the evening set of "Koba Comes Out" (house, garage with both cars, lamps, lens) or in a plain grey studio.
//   still({ dogs: { nara: { x: 0, z: 2.5, yaw: 0, …pose }, koba: { … } }, camera: { pos, at, fov, focus, blur }, look: 'pair', door: 1, w: 1920, h: 1080 })  ->  JPEG       (scripts/trio.mjs draws the list in scripts/triostills.mjs)
// The set, the lamps and the lens are copied from src/scene/main.js, which stays untouched: the same moment comes out the same to the last bit ("node scripts/trio.mjs same" proves it).
// draw(m) draws one moment and remembers nothing from the one before; a timeline for the next film only has to hand it poses, a camera and a look.
import * as THREE from 'three';
import '../shadows.js';
import { buildDog as buildPrana, HO as HO_P } from '../dog.js'; import { poseDog as posePrana, poseBones as bonesPrana } from '../pose.js'; import { followThrough as followPrana } from '../follow.js';
import { buildDog as buildKoba, HO as HO_K } from 'dog:koba/dog.js'; import { poseDog as poseKoba, poseBones as bonesKoba } from 'dog:koba/pose.js'; import { followThrough as followKoba } from 'dog:koba/follow.js';
import { buildDog as buildNara, HO as HO_N } from 'dog:nara/dog.js'; import { poseDog as poseNara, poseBones as bonesNara } from 'dog:nara/pose.js'; import { followThrough as followNara } from 'dog:nara/follow.js';
import { FurPass, furLook } from '../fur.js';
import { buildHouse } from '../house.js';
import { buildGarage } from '../garage/index.js'; import { evening as garageLamps } from '../garage/lights.js'; import { FILM } from '../garage/spec.js';
import { makePost } from '../post.js';
import { makeEnv } from '../env.js';
import { Ambient, clearGround, domeFrom } from '../ambient.js';
import { Motion } from '../motion.js';
import { SCALE } from '../scene/config.js';

const Q = new URLSearchParams(location.search), NAMES = ['prana', 'koba', 'nara'], wanted = (Q.get('dogs') || NAMES.join()).split(',').filter((n) => NAMES.includes(n)), fur = +(Q.get('fur') || 1), V = (a) => new THREE.Vector3(...a), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setSize(64, 36, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.localClippingEnabled = true; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.shadowMap.autoUpdate = true;
document.getElementById('stage').appendChild(renderer.domElement); const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.08, 120);

/* ------------------------------------------------ the dogs, each from its own folder. Only those that are asked for, one after the other, and each packed sculpt is let go as soon as its dog stands */
const KIND = {
  prana: { file: 'dist/sculpt.js', build: buildPrana, pose: posePrana, bones: bonesPrana, follow: followPrana, HO: HO_P }, koba: { file: 'dist/koba/sculpt.js', build: buildKoba, pose: poseKoba, bones: bonesKoba, follow: followKoba, HO: HO_K },
  nara: { file: 'dist/nara/sculpt.js', build: buildNara, pose: poseNara, bones: bonesNara, follow: followNara, HO: HO_N },
}, cast = [];
const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = () => { s.remove(); ok(); }; s.onerror = () => no(new Error(`${src} is missing. First: node scripts/trio.mjs build`)); document.body.appendChild(s); });
function make(name) {
  const k = KIND[name], dog = k.build({ fur }), eyes = V(k.HO); dog.root.scale.setScalar(SCALE); dog.root.position.set(0, 0, -50); dog.root.visible = false; scene.add(dog.root); const nose = new THREE.Vector3(0, 0, -9), N = dog.surface.pieces.find((q) => q.name === 'nose').position; for (let i = 0; i < N.length; i += 3) if (N[i + 2] > nose.z) nose.fromArray(N, i); nose.x = 0; for (let b = dog.bones.head; b && b.isBone; b = b.parent) { eyes.sub(b.userData.rest); nose.sub(b.userData.rest); }
  return { name, dog, eyes /* the place midway between them, seen from the joint of the head */, nose /* its foremost point, likewise */, pose: k.pose, bones: k.bones, follow: k.follow, band: dog.root.userData.collar.material.color.clone() };
}
const eyesOf = (c) => c.eyes.clone().applyMatrix4(c.dog.bones.head.matrixWorld), noseOf = (c) => c.nose.clone().applyMatrix4(c.dog.bones.head.matrixWorld), ahead = (c) => new THREE.Vector3(0, 0, 1).transformDirection(c.dog.bones.head.matrixWorld), who = (n) => { const c = cast.find((q) => q.name === n); if (!c) throw new Error(`${n} is not on the stage: open trio.html?dogs=${n}`); return c; };
const hidden = (f) => { const v = cast.map((c) => c.dog.root.visible); cast.forEach((c) => (c.dog.root.visible = false)); const r = f(); cast.forEach((c, i) => (c.dog.root.visible = v[i])); return r; };

/* ------------------------------------------------ the evening, as in src/scene/main.js. key: the large soft lamp beside the camera; from: where it stands, seen from what it is aimed at; aim: a dog or a place; wide: opening angle.
   back: the lamp of the garage steps up behind a dog, for hair that glows at its edges (no lamp more than in the film: another one would mean that every surface of the set has to be made ready anew);
   through: how much light the hair lets pass, 0.55 in the films */
const LOOK = {
  house: { key: 0, aim: [0, 0.3, 1], from: [2, 2, 3], hemi: 0.34, exp: 1.25, moon: 0.34, moonColor: '#b3b9da', sconce: 11, porch: 14, bloom: 0.40, bounce: [1.5, 1.22, 0.96], wb: [0.985, 1.02, 1.11] },
  out: { key: 17, aim: 'prana', from: [-2.3, 1.85, 1.5], hemi: 0.55, exp: 0.98, wb: [0.95, 1.02, 1.18] },
  wait: { key: 17.5, aim: 'prana', from: [2.2, 1.9, 1.5], hemi: 0.72, exp: 1.14, wb: [0.96, 1.02, 1.17] },
  peek: { key: 11, aim: [1.2, 0.42, -0.30], from: [-2.2, 1.35, 1.5], hemi: 0.52, exp: 1.0, wb: [0.95, 1.02, 1.18], wide: 0.46 },
  call: { key: 19, aim: [0.30, 0.35, 1.3], from: [-2.0, 2.1, 1.0], hemi: 0.62, exp: 1.08, wb: [0.955, 1.02, 1.17], wide: 0.62 },
  koba: { key: 17, aim: 'koba', from: [2.4, 1.85, 1.5], hemi: 0.55, exp: 0.98, wb: [0.95, 1.02, 1.18] },
  meet: { key: 14.5, aim: [0, 0.32, 1.92], from: [1.2, 2.3, 1.5], hemi: 0.47, exp: 1.08, wb: [0.965, 1.02, 1.16], wide: 0.56 },
  pair: { key: 15, aim: [0.02, 0.36, 2.66], from: [0.8, 2.0, 2.2], hemi: 0.60, exp: 1.10, wb: [0.96, 1.02, 1.17], wide: 0.50 },
};
const SETS = {
  evening() {
    const group = new THREE.Group(), house = buildHouse({ inside: false }), garage = buildGarage(), L = {}; group.add(house.group, garage.group); scene.add(group);
    L.hemi = new THREE.HemisphereLight('#7388b4', '#857462', 0.42);
    L.moon = new THREE.DirectionalLight('#9fb2de', 0.38); L.moon.position.set(6, 9, 10);
    { const E = garageLamps({ film: true, k: FILM }).group; E.traverse((l) => { if (l.isSpotLight) { L.garage = l; l.shadow.camera.far = 16; } }); L.inside = E; } // its spot light has to come before the key lamp: the ground tells them apart by their order (src/ambient.js)
    L.sconceA = new THREE.PointLight('#ffdcb2', 8.5, 7.5, 1.7); L.sconceA.position.set(-1.62, 1.95, 0.55);
    L.sconceB = new THREE.PointLight('#ffdcb2', 8.5, 7.5, 1.7); L.sconceB.position.set(4.88, 1.95, 0.55);
    L.porch = new THREE.PointLight('#ffeed6', 14, 8, 1.6); L.porch.position.set(-4.0, 2.75, -0.55);
    L.key = new THREE.SpotLight('#fff2e4', 0, 9, 0.42, 0.9, 1.4); L.key.castShadow = true; L.key.shadow.mapSize.set(1024, 1024); L.key.shadow.camera.near = 0.8; L.key.shadow.camera.far = 8; L.key.shadow.bias = -0.0012; L.key.shadow.normalBias = 0.012; L.key.shadow.radius = 5;
    L.porch.castShadow = true; L.porch.shadow.mapSize.set(512, 512); L.porch.shadow.bias = -0.004; L.porch.shadow.normalBias = 0.03; L.porch.shadow.camera.near = 0.2; L.porch.shadow.autoUpdate = false; L.porch.shadow.needsUpdate = true; // never moves, so baked once
    for (const k of ['inside', ...Object.keys(L).filter((n) => n !== 'garage' && n !== 'inside')]) { group.add(L[k]); if (L[k].target) group.add(L[k].target); }
    L.key.userData.soft = 0.85; L.key.userData.n = 6; L.garage.userData.soft = 0.32; L.garage.userData.n = 3; for (const l of [L.sconceA, L.sconceB, L.porch, ...L.inside.children.filter((c) => c.isPointLight)]) Object.assign(l.userData, { soft: 0.05, n: 1 });
    const ambient = new Ambient(renderer, scene), seen = {}, S = { group, house, garage, L, env: makeEnv(renderer, 'night'), wind: [0.8, 0.4, 0.8], band: [2.5, 1.8, 1.8] /* as in the films: keeps her red collar readable in the shade of the ruff */ };
    // how the lamps stand; dogs: { name: { x, z } }
    S.light = (look, door, dogs) => {
      const f = look.from, aim = typeof look.aim === 'string' ? [dogs[look.aim].x, 0.49 * SCALE, dogs[look.aim].z] : look.aim; L.key.position.set(aim[0] + f[0], f[1], aim[2] + f[2]); L.key.target.position.set(...aim); L.key.angle = look.wide || 0.42; L.key.intensity = look.key; L.key.castShadow = L.key.visible = look.key > 0;
      L.hemi.intensity = look.hemi; L.moon.intensity = look.moon || 0.38; L.sconceA.intensity = L.sconceB.intensity = look.sconce || 8.5; L.porch.intensity = look.porch || 14; if (look.bounce) L.hemi.groundColor.setRGB(...look.bounce); else L.hemi.groundColor.set('#857462'); L.moon.color.set(look.moonColor || '#9fb2de');
      { const g = L.garage, h = (g.userData.home ||= { at: g.position.clone(), to: g.target.position.clone(), power: g.intensity, wide: g.angle, soft: g.userData.soft, color: g.color.clone() }), b = look.back; if (!b) { g.position.copy(h.at); g.target.position.copy(h.to); g.intensity = h.power; g.angle = h.wide; g.color.copy(h.color); g.userData.soft = h.soft; }
        else { const to = typeof b.aim === 'string' ? [dogs[b.aim].x, 0.40 * SCALE, dogs[b.aim].z] : b.aim; g.target.position.set(...to); g.position.set(to[0] + b.from[0], b.from[1], to[2] + b.from[2]); g.intensity = b.power; g.angle = b.wide || 0.7; g.color.set(b.color || '#ffd9a8'); g.userData.soft = b.soft || 0.16; } }
      furLook.through = look.through || 0.55;
      const [a, b] = [].concat(door, door); garage.door(a, 0, 'left'); garage.door(b, 0, 'right'); };
    // light from the set itself, looked at from the place of a dog
    S.around = (d, look, door, dogs) => { const key = JSON.stringify([[d.x, d.z, d.yaw, ...Object.values(dogs).flatMap((o) => [o.x, o.z])].map((v) => v.toFixed(2)), look, door]); return (seen[key] ||= hidden(() => { S.light(look, door, dogs); clearGround(); return ambient.look([d.x + 0.1 * Math.sin(d.yaw), 0.42 * SCALE, d.z + 0.1 * Math.cos(d.yaw)]); })); };
    hidden(() => { S.light(LOOK.wait, 1, { prana: { x: 0, z: 2.35 } }); L.key.visible = false; garage.mirrors(renderer, scene); }); /* what the cars' paint and glass mirror: the lit garage and the street, doors open, without the dogs */ return S;
  },
  // cloudless grey, as in src/lookdev.js: floor, wall, one lamp, one brightener. lines: heights every so many inches, just behind the dogs
  studio() {
    const group = new THREE.Group(), floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ color: '#a6a9ad', roughness: 1 })), key = new THREE.DirectionalLight('#ffffff', 1.95), fill = new THREE.DirectionalLight('#ffffff', 0.55); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    key.color.setRGB(1, 0.98, 0.95); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.004; key.shadow.radius = 5; group.add(floor, new THREE.HemisphereLight('#ffffff', '#b9b6b2', 1.75), key, key.target, fill, fill.target); scene.add(group);
    const rules = new THREE.Group(); group.add(rules); const LOW = [0.26, 0.255, 0.25], SKY = [0.52, 0.53, 0.55], dome = domeFrom((d) => { const u = Math.max(0, d[1]), t = clamp((d[1] + 0.10) / 0.20, 0, 1); return LOW.map((v, i) => v + (SKY[i] * (0.55 + 0.75 * u) - v) * t); });
    return { group, floor, rules, env: makeEnv(renderer, 'day'), wind: [1, 0.5, 1], band: null, dome, back: new THREE.Color(0.30, 0.31, 0.32),
      light(at, dir, side, reach) { key.position.copy(at).addScaledVector(dir, 3); key.target.position.copy(at); Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.2, far: 7 }); key.shadow.camera.updateProjectionMatrix(); fill.position.copy(at).add(side); fill.target.position.copy(at); } };
  },
};
const sets = {}; let on = null;
function go(name) { // brings one set onto the stage and takes the other away
  const S = (sets[name] ||= SETS[name]()); furLook.through = 0.55; for (const k in sets) sets[k].group.visible = k === name; for (const c of cast) { const m = c.dog.root.userData.collar.material; if (S.band && c.name === 'prana') m.color.setRGB(...S.band); else m.color.copy(c.band); }
  if (on === name) return S; on = name; scene.background = S.back || null; furLook.wind = S.wind; for (const c of cast) c.dog.setEnv(S.env, 1); return S;
}

/* ------------------------------------------------ one moment -- */
// the picture sheets for one size; only one size is kept, they are large
let plate = null; const TONE = `uniform sampler2D t; varying vec2 v;
  vec3 tone(vec3 c){ const float S=0.8-0.04, D=0.15; float x=min(c.r,min(c.g,c.b)), o=x<0.08? x-6.25*x*x : 0.04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<S) return c; float d=1.-S, n=1.-d*d/(p+d-S); c*=n/p; float g=1.-1./(D*(p-n)+1.); return mix(c,vec3(n),g); }
  void main(){ vec3 c=clamp(tone(texture2D(t,v).rgb),0.,1.); gl_FragColor=vec4(mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),1.); }`;
function plates(set, W, H) {
  if (plate && plate.set === set && plate.W === W && plate.H === H) return plate; if (plate) { plate.target.dispose(); plate.fur.dispose(); } renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  if (set === 'evening') { const post = makePost(renderer, W, H); return (plate = { set, W, H, post, target: post.target, fur: Object.assign(new FurPass(renderer, W, H, post.target), { edges: true }) }); }
  const target = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }); target.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
  const out = new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: null } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: TONE }), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), out), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
  return (plate = { set, W, H, target, fur: new FurPass(renderer, W, H, target), show: (tex) => { out.uniforms.t.value = tex; renderer.setRenderTarget(null); renderer.render(qs, qc); } });
}
const point = (k, c, aspect) => { k.position.set(...c.pos); k.fov = c.fov; k.aspect = aspect; k.up.set(0, 1, 0).applyAxisAngle(V(c.at).sub(V(c.pos)).normalize(), c.roll || 0); k.lookAt(...c.at); k.updateProjectionMatrix(); k.updateMatrixWorld(true); return k; };
let motion = null;
/* m: { set, w, h, scale (1 = that size), draft (n: only every n-th hair), time, dogs: { name: { state, later (the pose when the shutter closes), lag (how the fur swings), gust (wind in the long hair), dome, stride } },
        camera: { pos, at, fov, focus (metres), blur }, later (the camera when the shutter closes), look, door: [left, right], foreground, fade, seed } */
export function draw(m) {
  const S = sets[m.set] && on === m.set ? sets[m.set] : go(m.set), W = Math.round(m.w * m.scale), H = Math.round(m.h * m.scale), P = plates(m.set, W, H), c = m.camera, list = cast.filter((d) => m.dogs[d.name]), at = Object.fromEntries(list.map((d) => [d.name, m.dogs[d.name].state])); point(cam, c, m.w / m.h);
  for (const d of cast) d.dog.root.visible = list.includes(d); const evening = m.set === 'evening';
  const domes = list.map((d) => m.dogs[d.name].dome || (evening ? S.around(at[d.name], m.look, m.door, at) : S.dome)); if (evening) S.light(m.look, m.door, at); clearGround();
  if (m.later) motion = motion && motion.W === W && motion.H === H ? motion : new Motion(renderer, W, H, cast.map((d) => d.dog));
  const each = list.map((d, k) => {
    const q = m.dogs[d.name]; if (m.later) { d.pose(d.dog, q.later); motion.later(cast.indexOf(d)); } d.pose(d.dog, q.state);
    const s = q.state, far = Math.hypot(c.pos[0] - s.x - 0.2 * SCALE * Math.sin(s.yaw), c.pos[1] - 0.45 * SCALE, c.pos[2] - s.z - 0.2 * SCALE * Math.cos(s.yaw)), px = (m.h / 2) / Math.tan((c.fov * Math.PI) / 360) / far, close = px > 1900; // how many pixels a metre of this dog takes up: that decides how many hairs are worth drawing
    return { stride: (q.stride || Math.min(14, Math.max(1, Math.round(2850 / px)))) * m.draft, lag: q.lag || null, gust: q.gust || null, focusAt: close && evening ? new THREE.Vector3(0, 0.49, 0.28).applyMatrix4(d.dog.root.matrixWorld) : null, focusR: close && evening ? 0.42 : 0.62, softRes: px < 500 ? 280 : 560, dome: domes[k] }; });
  if (!evening) S.light(V(m.look.aim), V(m.look.dir).normalize(), V(m.look.side), m.look.reach);
  P.fur.prepare(scene, cam, list.map((d) => d.dog), { time: m.time, each }); renderer.setRenderTarget(P.target); renderer.clear(); renderer.render(scene, cam); const pic = P.fur.render(cam); if (!evening) return P.show(pic.texture);
  let blurred = null; if (m.later) { const k1 = point(cam.clone(), m.later, m.w / m.h), VP1 = new THREE.Matrix4().multiplyMatrices(k1.projectionMatrix, k1.matrixWorldInverse); blurred = (img) => motion.render(cam, VP1, P.fur, img, SCALE); }
  P.post.render({ motion: blurred, fur: P.fur, focus: c.focus, blur: c.blur, foreground: !!m.foreground, smooth: true, near: cam.near, far: cam.far, exposure: m.look.exp, bloom: m.look.bloom || 0.24, wb: m.look.wb, fade: m.fade ?? 1, seed: m.seed ?? 0 });
}

/* ------------------------------------------------ stills -- */
// Turns head and eyes toward a place, on top of the pose. watch: 'camera', a dog's name or [x, y, z]; reach: how much of the way the head goes, the eyes do the rest. headYaw and headPitch of the pose are then added on top, headRoll stays
function watching(c, s, target, reach = 0.9) {
  const base = s.headPitch0 ?? -0.22, set = (y, p) => c.bones(c.dog, { ...s, headYaw: y, headPitch: p }), t = V(target); let y = 0, p = base; for (let k = 0; k < 12; k++) { set(y, p); const d = t.clone().sub(eyesOf(c)).normalize(), f = ahead(c); let e = Math.atan2(d.x, d.z) - Math.atan2(f.x, f.z); e -= Math.round(e / (2 * Math.PI)) * 2 * Math.PI; y = clamp(y + e, -1.5, 1.5); p = clamp(p + Math.asin(clamp(f.y, -1, 1)) - Math.asin(clamp(d.y, -1, 1)), -1.6, 1.2); }
  const o = { ...s, headYaw: y * reach + (s.headYaw || 0), headPitch: base + (p - base) * reach + (s.headPitch || 0) }; c.bones(c.dog, o); const v = t.clone().applyMatrix4(c.dog.bones.head.matrixWorld.clone().invert()).sub(c.eyes); if (s.lookX === undefined) o.lookX = clamp(Math.atan2(v.x, v.z) / 0.30, -1, 1); if (s.lookY === undefined) o.lookY = clamp(Math.atan2(v.y, Math.hypot(v.x, v.z)) / 0.30, -0.9, 0.9); return o;
}
// how near the skins of two dogs come to each other, in centimetres (nothing: more than 3), and how many points of one lie just inside the other
function gap(a, b) {
  const get = (c) => { const g = c.dog.surface.pieces[0].mesh.geometry.attributes; return [g.position.array, g.normal.array]; }, [A, Na] = get(a), [B] = get(b), R = 0.03, key = (x, y, z) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) | 0, cell = new Map(), f = (v) => Math.floor(v / R); for (let i = 0; i < A.length; i += 6) { const k = key(f(A[i]), f(A[i + 1]), f(A[i + 2])); let q = cell.get(k); if (!q) cell.set(k, (q = [])); q.push(i - (i % 3)); }
  let best = R, near = null, inside = 0; for (let j = 0; j < B.length; j += 9) { const [x, y, z] = [B[j], B[j + 1], B[j + 2]], [u, v, w] = [f(x), f(y), f(z)]; let d = R, i0 = -1; for (let e = -1; e < 2; e++) for (let g = -1; g < 2; g++) for (let h = -1; h < 2; h++) for (const i of cell.get(key(u + e, v + g, w + h)) || []) { const l = Math.hypot(x - A[i], y - A[i + 1], z - A[i + 2]); if (l < d) { d = l; i0 = i; } }
    if (i0 < 0) continue; if (d < best) { best = d; near = [x, y, z].map((n) => +n.toFixed(2)); } if (d < 0.008 && (x - A[i0]) * Na[i0] + (y - A[i0 + 1]) * Na[i0 + 1] + (z - A[i0 + 2]) * Na[i0 + 2] < -0.5 * d) inside++; }
  return best < R ? { cm: +(best * 100).toFixed(1), at: near, inside } : { cm: null, inside: 0 };
}
const seenAt = (p, w, h) => { const q = p.clone().project(cam); return [(q.x * 0.5 + 0.5) * w, (0.5 - q.y * 0.5) * h].map((v) => Math.round(v)); };
/* spec: { set: 'evening' (left out) | 'studio', w, h, dogs: { name: { x, z, yaw, …pose, watch, reach, gust, lag } }, camera: { pos, at, fov, focus: metres | a dog's name | [x, y, z], blur }, look: a name in LOOK | { like: name, … }, door: 0…1 for both or [left, right], lines: inches (studio), foreground, collar }
   how: { scale: 0.4, draft: 4, q: 0.95 } for quick looks at the framing */
window.still = (spec, how = {}) => {
  const t0 = performance.now(), { scale = 1, draft = 1, q = 0.95 } = how, set = spec.set || 'evening', w = spec.w || 1920, h = spec.h || 1080, S = go(set), raw = spec.camera; let look = spec.look;
  for (const n in spec.dogs) who(n); const states = Object.fromEntries(Object.entries(spec.dogs).map(([n, d]) => [n, { x: 0, z: 0, yaw: 0, ...d }])); for (let round = 0; round < 2; round++) for (const n in states) { const c = who(n), d = states[n]; c.bones(c.dog, d); if (!d.watch) continue; /* twice, because one who is looked at may turn its own head */ const { watch, reach, ...s } = { x: 0, z: 0, yaw: 0, ...spec.dogs[n] }, to = watch === 'camera' ? raw.pos : typeof watch === 'string' ? eyesOf(who(watch)).toArray() : watch; states[n] = { ...watching(c, s, to, reach), watch }; c.bones(c.dog, states[n]); }
  for (const n in states) { const d = states[n]; if (!d.nose) continue; const c = who(n), other = noseOf(who(d.nose)), mine = noseOf(c), way = V([Math.sin(d.yaw), 0, Math.cos(d.yaw)]), to = other.clone().addScaledVector(way, -(d.apart ?? 0.02)); d.x += to.x - mine.x; d.z += to.z - mine.z; c.bones(c.dog, d); } // nose to nose: this one steps to the place where its nose is that far from the other's
  const focus = raw.focus === undefined ? Object.keys(spec.dogs)[0] : raw.focus, place = typeof focus === 'string' ? eyesOf(who(focus)) : Array.isArray(focus) ? V(focus) : null, dir = V(raw.at).sub(V(raw.pos)).normalize(), camera = { blur: 1, ...raw, focus: place ? place.clone().sub(V(raw.pos)).dot(dir) - 0.01 : focus }; // the sharp plane lies across the line of sight, just in front of the eyes
  if (set === 'evening') { if (typeof look === 'string' || !look) look = LOOK[look || 'pair']; else if (look.like) { const { like, ...o } = look; look = { ...LOOK[like], ...o }; } if (!look) throw new Error('no such look: ' + spec.look); }
  else { const X = Object.values(states), mid = X.reduce((s, d) => [s[0] + d.x / X.length, 0.33 * SCALE, s[2] + d.z / X.length], [0, 0, 0]), yaw = Math.atan2(raw.pos[0] - raw.at[0], raw.pos[2] - raw.at[2]), d = (a, b) => [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]; look = { aim: mid, dir: d(yaw + (look?.ly ?? 0.55), look?.lp ?? 0.80), side: d(yaw - 0.9, 0.2), reach: Math.max(0.75 * SCALE, ...X.map((q) => Math.hypot(q.x - mid[0], q.z - mid[2]) + 0.62 * SCALE)) }; rule(S, spec, camera, h * scale); }
  const ss = set === 'studio' ? spec.ss || 1.4 : 1, dogs = Object.fromEntries(Object.entries(states).map(([n, d]) => [n, { state: d, gust: d.gust, lag: d.lag, dome: d.dome, stride: d.stride }]));
  { const p = cast.find((c) => c.name === 'prana'); if (p && spec.collar) p.dog.root.userData.collar.material.color.copy(p.band).multiplyScalar(spec.collar); } // how bright her band is where the ruff does not shade it
  draw({ set, w, h, scale: scale * ss, draft, time: spec.time || 0, dogs, camera, look, door: [].concat(spec.door ?? 1, spec.door ?? 1).slice(0, 2), foreground: spec.foreground, fade: 1, seed: spec.seed });
  const info = { ms: Math.round(performance.now() - t0), hairs: plate.fur.count, noses: Object.fromEntries(Object.keys(states).map((n) => [n, noseOf(who(n)).toArray().map((v) => +v.toFixed(3))])), eyes: Object.fromEntries(Object.keys(states).map((n) => [n, seenAt(eyesOf(who(n)), w, h)])), gaps: {}, shoulder: Object.fromEntries(Object.keys(states).map((n) => { const c = who(n), P = c.dog.surface.pieces[0].mesh.geometry.attributes.position.array, m = c.dog.root.matrixWorld.clone().invert(), v = new THREE.Vector3(); let y = 0; for (let i = 0; i < P.length; i += 3) { v.fromArray(P, i).applyMatrix4(m); if (Math.abs(v.x) < 0.05 && v.z > -0.05 && v.z < -0.015 && v.y > y) y = v.y; } return [n, +(y * 25.3).toFixed(1)]; })) /* inches, skin only, over the shoulder blades: gives Prana 12½ and Koba 14, as measured in the kitchen */ }, N = Object.keys(states); for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) info.gaps[`${N[i]} ${N[j]}`] = gap(who(N[i]), who(N[j])); window.lastStill = info;
  if (set !== 'studio') return renderer.domElement.toDataURL('image/jpeg', q); const o = document.createElement('canvas'); o.width = Math.round(w * scale); o.height = Math.round(h * scale); const k = o.getContext('2d'); k.imageSmoothingEnabled = true; k.imageSmoothingQuality = 'high'; k.drawImage(renderer.domElement, 0, 0, o.width, o.height);
  if (S.marks) { k.fillStyle = '#f0f0ee'; k.font = `${Math.round(o.height * (spec.label || 0.030))}px "DejaVu Sans", Arial, sans-serif`; k.textAlign = 'right'; for (const [t, p] of S.marks) { const [, y] = seenAt(p, o.width, o.height); k.fillText(t, o.width - o.height * 0.025, y - o.height * 0.010); } } return o.toDataURL('image/jpeg', q);
};
// lines of height: thin strips a hand's breadth behind the dogs, moved so that they pass the dogs' own middle at the right height as the camera sees it. One unit of the models is 25.3 inches (measured in the kitchen, docs/koba.md)
function rule(S, spec, c, h) {
  for (const o of [...S.rules.children]) { S.rules.remove(o); o.geometry.dispose(); } S.marks = null; if (!spec.lines) return; const eye = V(c.pos), dir = V(c.at).sub(eye).setY(0).normalize(), mid = V([c.at[0], 0, c.at[2]]), deep = spec.behind || 0.20, D = mid.clone().sub(eye).setY(0).length(), k = (D + deep) / D, thick = ((2 * D * Math.tan((c.fov * Math.PI) / 360)) / h) * 1.8; S.marks = [];
  for (let n = 0; n <= (spec.top || 20); n += spec.lines) { const y = (n / 25.3) * SCALE, Y = eye.y + (y - eye.y) * k, m = new THREE.Mesh(new THREE.PlaneGeometry(40, thick * k), S.ink ||= new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.62, 0.62), transparent: true, opacity: 0.55, depthWrite: false })); m.position.copy(mid).addScaledVector(dir, n ? deep : 0).setY(n ? Y : 0.002); m.rotation.y = Math.atan2(-dir.x, -dir.z); if (n) S.rules.add(m); if (n) S.marks.push([`${n} in`, m.position.clone()]); }
}
window.trio = { cast, scene, cam, sets, LOOK, draw, renderer, THREE, furLook, get plate() { return plate; }, eyesOf, who };
(async () => { for (const n of wanted) { await load(KIND[n].file); cast.push(make(n)); if (n === 'prana') globalThis.SCULPT = null; else globalThis.SCULPTS[n] = null; } window.ready = true; document.getElementById('load')?.remove(); })().catch((e) => { console.error(e.stack); const l = document.getElementById('load'); if (l) l.textContent = e.message; });
