// Character viewer: Prana alone in plain, colourless studio light (open lookdev.html)
import * as THREE from 'three';
import { buildDog, furUniforms } from './dog.js';
import { poseDog } from './pose.js';
import { makeEnv } from './env.js';
import { EU, HO, EYE } from './head.js';
import SOL from '../measure/solution.json';
const Q = new URLSearchParams(location.search), r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(900, 900); document.body.appendChild(r.domElement);
r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
const sc = new THREE.Scene(); sc.background = new THREE.Color('#a9acb0'); const cam = new THREE.PerspectiveCamera(28, 1, 0.05, 80);
sc.add(new THREE.HemisphereLight('#ffffff', '#b9b6b2', 1.75)); const key = new THREE.DirectionalLight('#ffffff', 2.1); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); Object.assign(key.shadow.camera, { left: -0.75, right: 0.75, top: 0.75, bottom: -0.75, near: 0.5, far: 6 }); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.004; key.shadow.radius = 6; sc.add(key, key.target);
const fill = new THREE.DirectionalLight('#ffffff', 0.55); sc.add(fill, fill.target);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ color: '#a6a9ad', roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
const t0 = performance.now(), dog = buildDog({ quality: +(Q.get('q') || 1), fur: +(Q.get('fur') || 1) }); sc.add(dog.root); dog.setEnv(makeEnv(r, 'day'), 1); furUniforms.uRim.value = 0.05; furUniforms.uRimColor.value.set(1, 1, 1);
window.infoText = [`build ${(performance.now() - t0) | 0} ms`, ...Object.entries(dog.hairs).map(([k, h]) => `${k} hairs ${h.geometry.userData.count}`)].join(', '); window.dog = dog; window.cfg = { r, sc, key, fill };
window.pose = (o) => { poseDog(dog, o); dog.root.updateMatrixWorld(true); }; window.pose({});
const headM = new THREE.Matrix4(), restInv = new THREE.Matrix4(); { const h = dog.bones.head; restInv.makeTranslation(0, 0, 0); let p = new THREE.Vector3(); for (let b = h; b && b.isBone; b = b.parent) p.add(b.userData.rest); restInv.makeTranslation(-p.x, -p.y, -p.z); }
const eu2world = (a) => { headM.copy(dog.bones.head.matrixWorld).multiply(restInv); return new THREE.Vector3(HO[0] + a[0] * EU, HO[1] + a[1] * EU, HO[2] + a[2] * EU).applyMatrix4(headM); };
const light = (dir, up, at) => { key.position.copy(at).addScaledVector(dir, 3); key.target.position.copy(at); key.target.updateMatrixWorld(); furUniforms.uKeyDir.value.copy(dir); fill.position.copy(at).add(up); fill.target.position.copy(at); fill.target.updateMatrixWorld(); };
const snap = (w, h, ss, q) => { r.setPixelRatio(1); r.setSize(w * ss, h * ss); r.render(sc, cam); if (ss === 1) return r.domElement.toDataURL('image/jpeg', q); const c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d'); k.imageSmoothingEnabled = true; k.imageSmoothingQuality = 'high'; k.drawImage(r.domElement, 0, 0, w, h); return c.toDataURL('image/jpeg', q); };
// orbit view: aim is in eye units on the head (or metres on the body with world: true); span is the height of the picture
window.shot = ({ yaw = 0, pitch = 0, span = 3.4, at = [0, 0.1, -0.2], w = 900, h = 900, ss = 1, dist = 13, world = false, ly = 0.55, lp = 0.80, q = 0.94 }) => {
  floor.visible = world; const c = world ? new THREE.Vector3(...at) : eu2world(at), S = world ? span : span * EU, D = world ? dist : dist * EU; cam.clearViewOffset(); cam.fov = (2 * Math.atan(S / 2 / D) * 180) / Math.PI; cam.aspect = w / h; cam.updateProjectionMatrix(); const d = (a, b) => new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
  cam.position.copy(c).addScaledVector(d(yaw, pitch), D); cam.up.set(0, 1, 0); cam.lookAt(c); light(d(yaw + ly, lp), d(yaw - 0.9, 0.2), world ? new THREE.Vector3(0, 0.33, 0) : c); r.shadowMap.needsUpdate = true; return snap(w, h, ss, q); };
// the exact viewpoint and lens of one of the reference photographs
window.photo = (name, [x0, y0, x1, y1], w, ss = 1, lt = [2.6, 5, 5], look = false) => {
  floor.visible = false; const c = SOL.cams[name], h = Math.round((w * (y1 - y0)) / (x1 - x0)), v = new THREE.Vector3(...c.rotvec), a = v.length(), q = new THREE.Quaternion().setFromAxisAngle(v.normalize(), a).invert(); cam.up.set(0, 1, 0); cam.quaternion.copy(q); cam.position.copy(eu2world(new THREE.Vector3(...c.t).negate().applyQuaternion(q).toArray()));
  cam.fov = (2 * Math.atan(c.size[1] / 2 / c.f) * 180) / Math.PI; cam.aspect = c.size[0] / c.size[1]; cam.setViewOffset(c.size[0], c.size[1], x0, y0, x1 - x0, y1 - y0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  if (look) for (const [k, S] of [['L', 1], ['R', -1]]) { const v = cam.position.clone().applyMatrix4(headM.clone().invert()).sub(new THREE.Vector3(HO[0] + S * EYE.c[0] * EU, HO[1] + EYE.c[1] * EU, HO[2] + EYE.c[2] * EU)), lim = (a, m) => Math.max(-m, Math.min(m, a)); dog.eyes[k].ball.rotation.set(-lim(Math.atan2(v.y, Math.hypot(v.x, v.z)), 0.30), lim(Math.atan2(v.x, v.z) - S * EYE.yaw, 0.46), 0); } // she looks at whoever holds the camera
  const ax = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(q); light(ax(...lt).normalize(), ax(-3, 1, 1.5), eu2world([0, 0, -0.3])); return snap(w, h, ss, 0.94); };
window.ready = true;
