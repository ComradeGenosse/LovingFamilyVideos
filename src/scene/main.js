// Draws the second scene: the same house, evening and lens as the first film (src/main.js), with two dogs.
import * as THREE from 'three';
import '../shadows.js';
import { buildDog as buildPrana } from '../dog.js'; import { poseDog as posePrana } from '../pose.js'; import { followThrough as followPrana } from '../follow.js';
import { buildDog as buildKoba } from 'dog:koba/dog.js'; import { poseDog as poseKoba } from 'dog:koba/pose.js'; import { followThrough as followKoba } from 'dog:koba/follow.js';
import { FurPass, furLook } from '../fur.js';
import { buildHouse } from '../house.js';
import { buildGarage } from '../garage/index.js'; import { evening } from '../garage/lights.js'; import { FILM } from '../garage/spec.js';
import { makePost } from '../post.js';
import { makeEnv } from '../env.js';
import { Ambient, blend, clearGround } from '../ambient.js';
import { Motion } from '../motion.js';
import * as TL from './timeline.js';
import { WIDTH, HEIGHT, FPS, DURATION, SCALE, SHOTS, CUTS, PAWS, DOOR2 } from './config.js';

const Q = new URLSearchParams(location.search), scale = +(Q.get('scale') || 1), W = Math.round(WIDTH * scale), H = Math.round(HEIGHT * scale);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.localClippingEnabled = true; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.shadowMap.autoUpdate = true;
document.getElementById('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, WIDTH / HEIGHT, 0.08, 120), house = buildHouse({ inside: false }), garage = buildGarage(); scene.add(house.group, garage.group);
const make = (name, build, pose, follow) => { const dog = build(); dog.root.scale.setScalar(SCALE); scene.add(dog.root); dog.root.position.set(0, 0, -50); return { name, dog, pose, follow, act: TL.DOGS[name], swing: [] }; };
const cast = [make('prana', buildPrana, posePrana, followPrana), make('koba', buildKoba, poseKoba, followKoba)]; globalThis.SCULPT = globalThis.SCULPTS = null; // the packed sculpts are not needed again
cast[0].dog.root.userData.collar.material.color.setRGB(2.5, 1.8, 1.8); /* as in the first film: keeps her red band readable in the shade of the ruff */
for (const { name, dog } of cast) { const L = dog.legs, P = PAWS[name], hind = L.hind.paw + (name === 'koba' ? 0.055 : 0); if (Math.abs(L.front.x - P.front[0]) + Math.abs(L.front.paw - P.front[1]) + Math.abs(L.hind.x - P.hind[0]) + Math.abs(hind - P.hind[1]) > 0.004) console.warn(`PAWS of ${name} in config.js do not fit: ${[L.front.x, L.front.paw, L.hind.x, hind]}`); }

/* lighting: warm lamps against a blue evening, as in the first film */
const L = {};
L.hemi = new THREE.HemisphereLight('#7388b4', '#857462', 0.42);
L.moon = new THREE.DirectionalLight('#9fb2de', 0.38); L.moon.position.set(6, 9, 10);
/* the garage's own lamps (src/garage/lights.js), brought to the size of the set: light falls off with distance, so it grows with the square of the scale. Its spot light has to come before the key lamp: the ground tells them apart by their order (src/ambient.js) */
{ const E = evening().group; for (const l of [...E.children]) if (l.isHemisphereLight) E.remove(l); E.traverse((l) => { l.position.multiplyScalar(FILM); if (l.isLight) { l.intensity *= Math.pow(FILM, l.decay ?? 2); l.distance *= FILM; } if (l.isSpotLight) { L.garage = l; l.shadow.camera.near = 0.25; l.shadow.camera.far = 16; l.shadow.radius = 3; } }); L.inside = E; }
L.sconceA = new THREE.PointLight('#ffdcb2', 8.5, 7.5, 1.7); L.sconceA.position.set(-1.62, 1.95, 0.55);
L.sconceB = new THREE.PointLight('#ffdcb2', 8.5, 7.5, 1.7); L.sconceB.position.set(4.88, 1.95, 0.55);
L.porch = new THREE.PointLight('#ffeed6', 14, 8, 1.6); L.porch.position.set(-4.0, 2.75, -0.55);
L.key = new THREE.SpotLight('#fff2e4', 0, 9, 0.42, 0.9, 1.4); L.key.castShadow = true; L.key.shadow.mapSize.set(1024, 1024); L.key.shadow.camera.near = 0.8; L.key.shadow.camera.far = 8; L.key.shadow.bias = -0.0012; L.key.shadow.normalBias = 0.012; L.key.shadow.radius = 5;
L.porch.castShadow = true; L.porch.shadow.mapSize.set(512, 512); L.porch.shadow.bias = -0.004; L.porch.shadow.normalBias = 0.03; L.porch.shadow.camera.near = 0.2; L.porch.shadow.autoUpdate = false; L.porch.shadow.needsUpdate = true; // never moves, so baked once
for (const k of ['inside', ...Object.keys(L).filter((n) => n !== 'garage' && n !== 'inside')]) { scene.add(L[k]); if (L[k].target) scene.add(L[k].target); }
/* how each shot is lit. key: the large soft lamp beside the camera; from: where it stands, seen from what it is aimed at; aim: the dog it follows, or a place; wide: opening angle */
const LOOK = {
  house: { key: 0, aim: [0, 0.3, 1], from: [2, 2, 3], hemi: 0.34, exp: 1.25, moon: 0.34, sconce: 11, porch: 14, bloom: 0.40, bounce: [1.5, 1.22, 0.96], wb: [0.985, 1.02, 1.11] },
  out: { key: 17, aim: 'prana', from: [-2.3, 1.85, 1.5], to: [1.2, 1.85, 1.9], hemi: 0.55, exp: 0.98, wb: [0.95, 1.02, 1.18] },
  wait: { key: 17.5, aim: 'prana', from: [2.2, 1.9, 1.5], hemi: 0.72, exp: 1.14, wb: [0.96, 1.02, 1.17] },
  peek: { key: 11, aim: [1.2, 0.42, -0.30], from: [-2.2, 1.35, 1.5], hemi: 0.52, exp: 1.0, wb: [0.95, 1.02, 1.18], wide: 0.46 },
  call: { key: 19, aim: [0.30, 0.35, 1.3], from: [-2.0, 2.1, 1.0], hemi: 0.62, exp: 1.08, wb: [0.955, 1.02, 1.17], wide: 0.62 },
  koba: { key: 17, aim: 'koba', from: [2.4, 1.85, 1.5], to: [-1.1, 1.85, 1.9], hemi: 0.55, exp: 0.98, wb: [0.95, 1.02, 1.18] },
  meet: { key: 14.5, aim: [0, 0.32, 1.92], from: [1.2, 2.3, 1.5], hemi: 0.47, exp: 1.08, wb: [0.965, 1.02, 1.16], wide: 0.56 },
  pair: { key: 15, aim: [0.02, 0.36, 2.66], from: [0.8, 2.0, 2.2], hemi: 0.60, exp: 1.10, wb: [0.96, 1.02, 1.17], wide: 0.50 },
};
const post = makePost(renderer, W, H), env = makeEnv(renderer, 'night'); for (const c of cast) c.dog.setEnv(env, 1);
L.key.userData.soft = 0.85; L.key.userData.n = 6; L.garage.userData.soft = 0.32; L.garage.userData.n = 3; for (const l of [L.sconceA, L.sconceB, L.porch, ...L.inside.children.filter((c) => c.isPointLight)]) Object.assign(l.userData, { soft: 0.05, n: 1 });
const furPass = Object.assign(new FurPass(renderer, W, H, post.target), { edges: true }); furLook.wind = [0.8, 0.4, 0.8];
const swing = (c, q) => (c.swing[q.n] ||= c.follow(c.dog, (s) => c.act.pose(q.t0 + s, q), q.t1 - q.t0 + 0.05)); // how the fur swings: worked out when a part of the performance is first drawn

const ambient = new Ambient(renderer, scene), seen = {}, hidden = (f) => { const v = cast.map((c) => c.dog.root.visible); cast.forEach((c) => (c.dog.root.visible = false)); const r = f(); cast.forEach((c, i) => (c.dog.root.visible = v[i])); return r; };
const placeOf = (who, t) => { const a = TL.DOGS[who], q = a.takeAt(t) || a.list[0]; return q.path(t); };
// how the lamps stand at time t of shot i
function lights(i, t) {
  const look = LOOK[SHOTS[i]], u = (t - CUTS[i]) / (CUTS[i + 1] - CUTS[i]), aim = typeof look.aim === 'string' ? (([x, z]) => [x, 0.49 * SCALE, z])(placeOf(look.aim, t)) : look.aim, f = look.to ? look.from.map((v, k) => v + (look.to[k] - v) * u) : look.from;
  L.key.position.set(aim[0] + f[0], f[1], aim[2] + f[2]); L.key.target.position.set(...aim); L.key.angle = look.wide || 0.42; L.key.intensity = look.key; L.key.castShadow = L.key.visible = look.key > 0; L.hemi.intensity = look.hemi; L.moon.intensity = look.moon || 0.38; L.sconceA.intensity = L.sconceB.intensity = look.sconce || 8.5; L.porch.intensity = look.porch || 14;
  if (look.bounce) L.hemi.groundColor.setRGB(...look.bounce); else L.hemi.groundColor.set('#857462'); L.moon.color.set(i ? '#9fb2de' : '#b3b9da'); garage.door(TL.doorOpen(t), TL.doorShake(t) / FILM, 'left'); garage.door(TL.doorOpen(t, DOOR2), TL.doorShake(t, DOOR2) / FILM, 'right'); return look;
}
// light from the set itself, looked at from the place of each dog twice a second and blended in between
function around(who, i, t) {
  const step = 0.5, u = (t - CUTS[i]) / step, k = Math.floor(u), at = (q) => { const tq = Math.min(CUTS[i + 1] - 1e-3, CUTS[i] + q * step), [x, z, a] = placeOf(who, tq), key = `${i}:${who}:${[x, z, TL.doorOpen(tq)].map((v) => v.toFixed(2))}`; return (seen[key] ||= hidden(() => { lights(i, tq); clearGround(); return ambient.look([x + 0.1 * Math.sin(a), 0.42 * SCALE, z + 0.1 * Math.cos(a)]); })); }; return blend(at(k), at(k + 1), u - k); }

// how many pixels a metre of this dog takes up when it is nearest in shot i: one number for the whole shot, so its fur never changes density while one looks at it
const nearest = {}, size = (d, i) => (nearest[d.name + i] ??= (() => { let m = 1; for (let k = 0; k <= 60; k++) { const t = Math.min(CUTS[i + 1] - 1e-4, CUTS[i] + (k / 60) * (CUTS[i + 1] - CUTS[i])), q = d.act.takeAt(t); if (!q) continue; const c = TL.camera(t, i), [x, z, a] = q.path(t), far = Math.hypot(c.pos[0] - x - 0.2 * SCALE * Math.sin(a), c.pos[1] - 0.45 * SCALE, c.pos[2] - z - 0.2 * SCALE * Math.cos(a)); m = Math.max(m, (HEIGHT / 2) / Math.tan((c.fov * Math.PI) / 360) / far); } return m; })());

/* what the cars' paint and glass mirror: the lit garage and the street, doors open, without the dogs */
hidden(() => { lights(2, CUTS[2] + 0.1); L.key.visible = false; garage.mirrors(renderer, scene); });

const motion = new Motion(renderer, W, H, cast.map((c) => c.dog)), LATER = 0.25 / FPS, shift = Q.get('still') === null; let current = -1, draft = +(Q.get('draft') || 1); // draft: draw only every n-th hair
export function renderAt(t) {
  const i = TL.shotAt(t), c = TL.camera(t, i); cam.position.set(...c.pos); cam.fov = c.fov; cam.lookAt(...c.at); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  const takes = cast.map((d) => d.act.takeAt(t)); cast.forEach((d, k) => { d.dog.root.visible = !!takes[k] && !(i === 0 && TL.doorOpen(t) < 0.02); }); // behind the closed door
  const domes = cast.map((d) => (d.dog.root.visible && i ? around(d.name, i, t) : null)), look = lights(i, t); clearGround();
  const each = cast.map((d, k) => { if (!d.dog.root.visible) return {}; const lag = swing(d, takes[k])(t - takes[k].t0); /* before the pose: working it out moves the bones */ if (shift) { d.pose(d.dog, d.act.pose(t + LATER, takes[k])); motion.later(k); } d.pose(d.dog, d.act.pose(t, takes[k]));
    const px = size(d, i), close = px > 1900; // how many hairs are worth drawing
    return { stride: Math.min(14, Math.max(1, Math.round(2850 / px))) * draft, lag, focusAt: close ? new THREE.Vector3(0, 0.49, 0.28).applyMatrix4(d.dog.root.matrixWorld) : null, focusR: close ? 0.42 : 0.62, softRes: px < 500 ? 280 : 560, dome: domes[k] }; });
  furPass.prepare(scene, cam, cast.map((d) => d.dog), { time: t, each });
  renderer.setRenderTarget(post.target); renderer.clear(); renderer.render(scene, cam); furPass.render(cam);
  const c1 = TL.camera(Math.min(CUTS[i + 1] - 1e-4, t + LATER), i), k1 = cam.clone(); k1.position.set(...c1.pos); k1.fov = c1.fov; k1.lookAt(...c1.at); k1.updateProjectionMatrix(); k1.updateMatrixWorld(true); const VP1 = new THREE.Matrix4().multiplyMatrices(k1.projectionMatrix, k1.matrixWorldInverse);
  post.render({ motion: shift ? (img) => motion.render(cam, VP1, furPass, img, SCALE) : null, fur: furPass, focus: c.focus, blur: c.blur, foreground: SHOTS[i] === 'call' /* over her shoulder */, near: cam.near, far: cam.far, exposure: look.exp, bloom: look.bloom || 0.24, wb: look.wb, fade: TL.fade(t), seed: (Math.round(t * FPS) * 17.13) % 97 });
  current = t;
}
window.renderFrame = (f, q = 0.96) => { renderAt(f / FPS); return renderer.domElement.toDataURL('image/jpeg', q); };
window.timeFrame = (f) => { const a = performance.now(); renderAt(f / FPS); const g = renderer.getContext(), px = new Uint8Array(4); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - a; };
window.film = { TL, around, furLook, scene, cam, L, LOOK, cast, house, garage, renderer, THREE, post, furPass };

/* live preview controls, as in index.html */
if (Q.get('render') === null) {
  const bar = document.getElementById('t'), lab = document.getElementById('lab'), au = document.getElementById('music'), btn = document.getElementById('play'); let playing = false, t0 = 0, settle = 0;
  const show = (t) => { renderAt(t); bar.value = t; lab.textContent = `${t.toFixed(2)} s · ${SHOTS[TL.shotAt(t)]}`; };
  bar.max = DURATION - 1 / FPS; bar.oninput = () => { playing = false; draft = 3; clearTimeout(settle); settle = setTimeout(() => { draft = 1; show(+bar.value); }, 350); au.pause(); btn.textContent = 'Play'; show(+bar.value); };
  btn.onclick = () => { playing = !playing; btn.textContent = playing ? 'Pause' : 'Play'; draft = playing ? 6 : 1; if (playing) { if (current > DURATION - 0.1) current = 0; t0 = performance.now() - current * 1000; au.currentTime = current; au.play().catch(() => {}); tick(); } else { au.pause(); show(current); } };
  const tick = () => { if (!playing) return; const t = (performance.now() - t0) / 1000; if (t >= DURATION - 1 / FPS) { playing = false; draft = 1; btn.textContent = 'Play'; return; } show(t); requestAnimationFrame(tick); };
  show(+(Q.get('t') || 0)); document.getElementById('load').remove();
}
window.ready = true;
