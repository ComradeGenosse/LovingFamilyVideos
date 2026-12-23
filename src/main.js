import * as THREE from 'three';
import './shadows.js';
import { buildDog } from './dog.js';
import { FurPass, furLook } from './fur.js';
import { followThrough } from './follow.js';
import { buildHouse } from './house.js';
import { makePost } from './post.js';
import { poseDog } from './pose.js';
import { makeEnv } from './env.js';
import { Ambient, blend, clearGround } from './ambient.js';
import { Motion } from './motion.js';
import * as TL from './timeline.js';
import { WIDTH, HEIGHT, FPS, DURATION, DOG_SCALE, SHOTS, CUTS } from './config.js';

const Q = new URLSearchParams(location.search), scale = +(Q.get('scale') || 1), W = Math.round(WIDTH * scale), H = Math.round(HEIGHT * scale);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setSize(W, H, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.localClippingEnabled = true; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.shadowMap.autoUpdate = true;
document.getElementById('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, WIDTH / HEIGHT, 0.08, 120);
const house = buildHouse(); scene.add(house.group);
const dog = buildDog(); dog.root.scale.setScalar(DOG_SCALE); scene.add(dog.root); dog.root.userData.collar.material.color.setRGB(2.5, 1.8, 1.8); /* in the evening light the band lies deep in the shade of her ruff; this keeps its red readable */

/* lighting: warm practicals against a blue night */
const L = {};
L.hemi = new THREE.HemisphereLight('#7388b4', '#857462', 0.42);
L.moon = new THREE.DirectionalLight('#9fb2de', 0.38); L.moon.position.set(6, 9, 10);
L.garage = new THREE.SpotLight('#ffe1bd', 54, 16, 1.30, 0.35, 1.6); L.garage.position.set(0.0, 2.45, -3.0); L.garage.target.position.set(0, 0.1, 0.6); L.garage.castShadow = true; L.garage.shadow.mapSize.set(2048, 2048); L.garage.shadow.camera.near = 0.25; L.garage.shadow.camera.far = 14; L.garage.shadow.bias = -0.0006; L.garage.shadow.normalBias = 0.012; L.garage.shadow.radius = 3;
L.room = new THREE.PointLight('#ffdfb5', 8, 4.4, 1.3); L.room.position.set(0.7, 2.1, -3.9);
L.sconceA = new THREE.PointLight('#ffdcb2', 8.5, 7.5, 1.7); L.sconceA.position.set(-1.62, 1.95, 0.55);
L.sconceB = new THREE.PointLight('#ffdcb2', 8.5, 7.5, 1.7); L.sconceB.position.set(4.88, 1.95, 0.55);
L.porch = new THREE.PointLight('#ffeed6', 14, 8, 1.6); L.porch.position.set(-4.0, 2.75, -0.55);
L.key = new THREE.SpotLight('#fff2e4', 0, 9, 0.42, 0.9, 1.4); L.key.castShadow = true; L.key.shadow.mapSize.set(1024, 1024); L.key.shadow.camera.near = 0.8; L.key.shadow.camera.far = 8; L.key.shadow.bias = -0.0012; L.key.shadow.normalBias = 0.012; L.key.shadow.radius = 5;
L.porch.castShadow = true; L.porch.shadow.mapSize.set(512, 512); L.porch.shadow.bias = -0.004; L.porch.shadow.normalBias = 0.03; L.porch.shadow.camera.near = 0.2; L.porch.shadow.autoUpdate = false; L.porch.shadow.needsUpdate = true; // never moves, so baked once
for (const k in L) { scene.add(L[k]); if (L[k].target) scene.add(L[k].target); }
/* per-shot light mix: [key, keyX, keyY, keyZ(relative to dog), hemi, rim, exposure] */
const LOOK = {
  house: { key: 0, at: [2, 2, 3], hemi: 0.34, rim: 0.15, exp: 1.25, moon: 0.34, sconce: 11, porch: 14, bloom: 0.40, bounce: [1.5, 1.22, 0.96] },
  reveal: { key: 11, at: [2.3, 1.75, 1.3], hemi: 0.5, rim: 0.26, exp: 0.94, wb: [0.94, 1.02, 1.20] },
  walk: { key: 17, at: [2.5, 1.85, 1.4], hemi: 0.55, rim: 0.20, exp: 0.98, wb: [0.95, 1.02, 1.18] },
  side: { key: 20, at: [2.2, 1.9, 1.6], hemi: 0.6, rim: 0.16, exp: 1.08, wb: [0.965, 1.02, 1.16] },
  closeup: { key: 17.5, at: [2.3, 1.9, 1.3], hemi: 0.80, rim: 0.16, exp: 1.24, wb: [0.96, 1.02, 1.17] },
};
const post = makePost(renderer, W, H);
dog.setEnv(makeEnv(renderer, 'night'), 1);
L.key.userData.soft = 0.85; L.key.userData.n = 6; L.garage.userData.soft = 0.32; L.garage.userData.n = 3; for (const k of ['room', 'sconceA', 'sconceB', 'porch']) Object.assign(L[k].userData, { soft: 0.05, n: 1 });
const furPass = Object.assign(new FurPass(renderer, W, H, post.target), { edges: true }), follow = followThrough(dog, TL.pose, DURATION); furLook.wind = [0.8, 0.4, 0.8];

const ambient = new Ambient(renderer, scene), seen = {};
// how the lamps stand at time t of shot i
function lights(i, t, z) {
  const look = LOOK[SHOTS[i]]; L.key.intensity = look.key; { const k = i === 2 ? (t - CUTS[2]) / (CUTS[3] - CUTS[2]) : 0; L.key.position.set(look.at[0] - 1.7 * k, look.at[1], z + look.at[2]); } // key swings round with the camera
  L.key.target.position.set(0, 0.49 * DOG_SCALE, z); L.key.castShadow = look.key > 0; L.key.visible = look.key > 0; L.hemi.intensity = look.hemi; L.moon.intensity = look.moon || 0.38; L.sconceA.intensity = L.sconceB.intensity = look.sconce || 8.5; L.porch.intensity = look.porch || 14; if (look.bounce) L.hemi.groundColor.setRGB(...look.bounce); else L.hemi.groundColor.set('#857462'); /* light thrown back up by the drive */ L.moon.color.set(i ? '#9fb2de' : '#b3b9da'); house.door(TL.doorOpen(t), TL.doorShake(t)); return look;
}
// light from the set itself, looked at from her place twice a second and blended in between
function around(i, t) {
  const step = 0.5, u = (t - CUTS[i]) / step, k = Math.floor(u), at = (q) => { const key = `${i}:${q}`; if (!seen[key]) { const tq = Math.min(CUTS[i + 1] - 1e-3, CUTS[i] + q * step), z = TL.dogZ(tq), v = dog.root.visible; lights(i, tq, z); dog.root.visible = false; clearGround(); seen[key] = ambient.look([0, 0.42 * DOG_SCALE, z + 0.1]); dog.root.visible = v; } return seen[key]; };
  return blend(at(k), at(k + 1), u - k);
}

const motion = new Motion(renderer, W, H, dog), LATER = 0.25 / FPS; // the shutter is open for half of every frame; a quarter of a frame later is the end of it
let current = -1, draft = +(Q.get('draft') || 1); // draft: draw only every n-th hair (while playing live)
export function renderAt(t) {
  const i = TL.shotAt(t), c = TL.camera(t), z = TL.dogZ(t);
  cam.position.set(...c.pos); cam.fov = c.fov; cam.lookAt(...c.at); cam.updateProjectionMatrix();
  dog.root.visible = !(i === 0 && t < 1.3); const dome = dog.root.visible && i ? around(i, t) : null, look = lights(i, t, z); clearGround();
  if (dog.root.visible) { poseDog(dog, TL.pose(Math.min(DURATION, t + LATER))); motion.later(); poseDog(dog, TL.pose(t)); }
  const near = i === 4 || i === 1; furPass.prepare(scene, cam, dog, { stride: i === 0 ? 12 : i === 4 ? draft : draft * 2, time: t, lag: follow(t), focusAt: near ? new THREE.Vector3(0, 0.49, 0.28).applyMatrix4(dog.root.matrixWorld) : null, focusR: near ? 0.42 : 0.62, dome });
  renderer.setRenderTarget(post.target); renderer.clear(); renderer.render(scene, cam); furPass.render(cam, dog);
  const c1 = TL.camera(Math.min(CUTS[i + 1] - 1e-4, t + LATER)), k1 = cam.clone(); k1.position.set(...c1.pos); k1.fov = c1.fov; k1.lookAt(...c1.at); k1.updateProjectionMatrix(); k1.updateMatrixWorld(true); const VP1 = new THREE.Matrix4().multiplyMatrices(k1.projectionMatrix, k1.matrixWorldInverse);
  post.render({ motion: Q.get('still') ? null : (img) => motion.render(cam, VP1, furPass, img, DOG_SCALE), fur: furPass, focus: c.focus, blur: c.blur, near: cam.near, far: cam.far, exposure: look.exp, bloom: look.bloom || 0.24, wb: look.wb, fade: TL.fade(t), seed: (Math.round(t * FPS) * 17.13) % 97 });
  current = t;
}
window.renderFrame = (f) => { renderAt(f / FPS); return renderer.domElement.toDataURL('image/jpeg', 0.96); };
window.timeFrame = (f) => { const a = performance.now(); renderAt(f / FPS); const g = renderer.getContext(), px = new Uint8Array(4); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - a; };
window.film = { TL, around, furLook, scene, cam, L, LOOK, dog, house, renderer, THREE, post, furPass, follow }; // poke at things from the console

/* live preview controls */
if (Q.get('render') === null) {
  const bar = document.getElementById('t'), lab = document.getElementById('lab'), au = document.getElementById('music'), btn = document.getElementById('play'); let playing = false, t0 = 0, settle = 0;
  const show = (t) => { renderAt(t); bar.value = t; lab.textContent = `${t.toFixed(2)} s · ${SHOTS[TL.shotAt(t)]}`; };
  bar.max = DURATION - 1 / FPS; bar.oninput = () => { playing = false; draft = 3; clearTimeout(settle); settle = setTimeout(() => { draft = 1; show(+bar.value); }, 350); au.pause(); btn.textContent = 'Play'; show(+bar.value); };
  btn.onclick = () => { playing = !playing; btn.textContent = playing ? 'Pause' : 'Play'; draft = playing ? 6 : 1; if (playing) { if (current > DURATION - 0.1) current = 0; t0 = performance.now() - current * 1000; au.currentTime = current; au.play().catch(() => {}); tick(); } else { au.pause(); show(current); } };
  const tick = () => { if (!playing) return; const t = (performance.now() - t0) / 1000; if (t >= DURATION - 1 / FPS) { playing = false; draft = 1; btn.textContent = 'Play'; return; } show(t); requestAnimationFrame(tick); };
  show(+(Q.get('t') || 0)); document.getElementById('load').remove();
}
window.ready = true;
