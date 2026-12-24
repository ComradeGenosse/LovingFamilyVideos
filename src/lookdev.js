// Character viewer: Prana alone in plain, colourless studio light (open lookdev.html)
import * as THREE from 'three';
import './shadows.js';
import { buildDog } from './dog.js';
import { poseDog } from './pose.js';
import { makeEnv } from './env.js';
import { FurPass, furLook } from './fur.js';
import { domeFrom } from './ambient.js';
import { EU, HO, EYE, toEU, loftAngle } from './head.js';
import SOL from '../measure/solution.json';
import BODYCAM from '../measure/body.json';
const Q = new URLSearchParams(location.search), r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); r.setSize(900, 900); document.body.appendChild(r.domElement);
r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = true;
const sc = new THREE.Scene(); sc.background = new THREE.Color('#a9acb0').addScalar(0.035); const cam = new THREE.PerspectiveCamera(28, 1, 0.05, 80);
sc.add(new THREE.HemisphereLight('#ffffff', '#b9b6b2', 1.75)); const key = new THREE.DirectionalLight('#ffffff', 2.1); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); Object.assign(key.shadow.camera, { left: -0.75, right: 0.75, top: 0.75, bottom: -0.75, near: 0.5, far: 6 }); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.004; key.shadow.radius = 5; sc.add(key, key.target);
const fill = new THREE.DirectionalLight('#ffffff', 0.55); sc.add(fill, fill.target);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ color: '#a6a9ad', roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
// open, cloudy sky and a pale floor
const mixv = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, t))), SKY = [0.60, 0.60, 0.60], FLOORC = [0.26, 0.255, 0.25]; let dome = Q.get('dome') === '0' ? null : domeFrom((d) => { const u = Math.max(0, d[1]); return mixv(FLOORC, SKY.map((v) => v * (0.55 + 0.75 * u)), (d[1] + 0.10) / 0.20); }); window.setDome = (f) => { dome = f && domeFrom(f); };
const t0 = performance.now(), dog = buildDog({ quality: +(Q.get('q') || 1), fur: +(Q.get('fur') || 1), bald: Q.get('bald') === '1' }); sc.add(dog.root); dog.setEnv(makeEnv(r, 'day'), 1);
window.infoText = `build ${(performance.now() - t0) | 0} ms, skin points ${dog.surface.nv}, hairs ${dog.surface.K || 0}`; window.dog = dog; window.cfg = { r, sc, key, fill, furLook, THREE, get cam() { return cam; } };
let state = {}, clock = 0, lag = null; window.pose = (o, t = 0, l = null) => { state = o; clock = t; lag = l; poseDog(dog, o); }; window.pose({});
// light and backdrop in the manner of a photograph: colours in linear light
window.setLight = ({ key: k = [1, 1, 1], ki = 2.1, fill: f = [1, 1, 1], fi = 0.55, sky = SKY, low = FLOORC, bg = null } = {}) => { key.color.setRGB(...k); key.intensity = ki; fill.color.setRGB(...f); fill.intensity = fi; dome = domeFrom((d) => { const u = Math.max(0, d[1]); return mixv(low, sky.map((v) => v * (0.55 + 0.75 * u)), (d[1] + 0.10) / 0.20); }); sc.background = bg ? new THREE.Color().setRGB(...bg) : new THREE.Color('#a9acb0').addScalar(0.035); };
const headM = new THREE.Matrix4(), restInv = new THREE.Matrix4(); { const p = new THREE.Vector3(); for (let b = dog.bones.head; b && b.isBone; b = b.parent) p.add(b.userData.rest); restInv.makeTranslation(-p.x, -p.y, -p.z); }
const eu2world = (a) => { headM.copy(dog.bones.head.matrixWorld).multiply(restInv); return new THREE.Vector3(HO[0] + a[0] * EU, HO[1] + a[1] * EU, HO[2] + a[2] * EU).applyMatrix4(headM); };
const light = (dir, up, at) => { key.position.copy(at).addScaledVector(dir, 3); key.target.position.copy(at); key.target.updateMatrixWorld(); fill.position.copy(at).add(up); fill.target.position.copy(at); fill.target.updateMatrixWorld(); };
/* picture: three.js scene -> hair -> neutral tone curve -> canvas */
let P = null; const out = new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: null } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `uniform sampler2D t; varying vec2 v;
  vec3 tone(vec3 c){ const float S=0.8-0.04, D=0.15; float x=min(c.r,min(c.g,c.b)), o=x<0.08? x-6.25*x*x : 0.04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<S) return c; float d=1.-S, n=1.-d*d/(p+d-S); c*=n/p; float g=1.-1./(D*(p-n)+1.); return mix(c,vec3(n),g); }
  void main(){ vec3 c=clamp(tone(texture2D(t,v).rgb),0.,1.); gl_FragColor=vec4(mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),1.); }` }), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), out), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
const snap = (w, h, ss, q, fine = {}) => {
  const W = Math.round(w * ss), H = Math.round(h * ss); if (!P || P.W !== W || P.H !== H) { if (P) { P.t.dispose(); P.f.dispose(); } const t = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }); t.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); P = { W, H, t, f: new FurPass(r, W, H, t) }; }
  r.setPixelRatio(1); r.setSize(W, H, false); const a = performance.now(); P.f.prepare(sc, cam, dog, { time: clock, lag, dome, ...fine }); r.setRenderTarget(P.t); r.render(sc, cam); const o = P.f.render(cam, dog), b = performance.now(); out.uniforms.t.value = o.texture; r.setRenderTarget(null); r.render(qs, qc); window.lastMs = [b - a, P.f.count];
  if (ss === 1) return r.domElement.toDataURL('image/jpeg', q); const c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d'); k.imageSmoothingEnabled = true; k.imageSmoothingQuality = 'high'; k.drawImage(r.domElement, 0, 0, w, h); return c.toDataURL('image/jpeg', q); };
// orbit view: aim is in eye units on the head (or metres on the body with world: true); span is the height of the picture
window.shot = ({ yaw = 0, pitch = 0, span = 3.4, at = [0, 0.1, -0.2], w = 900, h = 900, ss = 1, dist = 13, world = false, ly = 0.55, lp = 0.80, q = 0.94, stride = 1 }) => {
  floor.visible = world; const c = world ? new THREE.Vector3(...at) : eu2world(at), S = world ? span : span * EU, D = world ? dist : dist * EU; cam.clearViewOffset(); cam.fov = (2 * Math.atan(S / 2 / D) * 180) / Math.PI; cam.aspect = w / h; cam.updateProjectionMatrix(); const d = (a, b) => new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
  cam.position.copy(c).addScaledVector(d(yaw, pitch), D); cam.up.set(0, 1, 0); cam.lookAt(c); cam.updateMatrixWorld(true); light(d(yaw + ly, lp), d(yaw - 0.9, 0.2), world ? new THREE.Vector3(0, 0.33, 0) : c); return snap(w, h, ss, q, { stride }); };
// the exact viewpoint and lens of one of the reference photographs
window.photo = (name, [x0, y0, x1, y1], w, ss = 1, lt = [2.6, 5, 5], look = false, ft = [-3, 1, 1.5]) => {
  floor.visible = false; const c = SOL.cams[name]; if (c.shift) { x0 -= c.shift[0]; x1 -= c.shift[0]; y0 -= c.shift[1]; y1 -= c.shift[1]; } const h = Math.round((w * (y1 - y0)) / (x1 - x0)), v = new THREE.Vector3(...c.rotvec), a = v.length(), q = new THREE.Quaternion().setFromAxisAngle(v.normalize(), a).invert(); cam.up.set(0, 1, 0); cam.position.copy(eu2world(new THREE.Vector3(...c.t).negate().applyQuaternion(q).toArray())); q.premultiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(headM))); cam.quaternion.copy(q); // the camera is tied to her head, whatever the pose
  cam.fov = (2 * Math.atan(c.size[1] / 2 / c.f) * 180) / Math.PI; cam.aspect = c.size[0] / c.size[1]; cam.setViewOffset(c.size[0], c.size[1], x0, y0, x1 - x0, y1 - y0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  if (look) for (const [k, S] of [['L', 1], ['R', -1]]) { const v = cam.position.clone().applyMatrix4(headM.clone().invert()).sub(new THREE.Vector3(HO[0] + S * EYE.c[0] * EU, HO[1] + EYE.c[1] * EU, HO[2] + EYE.c[2] * EU)), lim = (a, m) => Math.max(-m, Math.min(m, a)), rx = lim(Math.atan2(v.y, Math.hypot(v.x, v.z)), 0.22), ry = lim(Math.atan2(v.x, v.z), 0.40); if (S > 0) poseDog(dog, { lookX: 0, lookY: 0, ...state, ...(state.lookX === undefined ? { lookX: ry * 1.2, lookY: rx * 1.7 } : {}) }); } // she glances at whoever holds the camera
  const ax = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(q); light(ax(...lt).normalize(), ax(...ft), eu2world([0, 0, -0.3])); return snap(w, h, ss, 0.94); };
// the standing photographs: camera in body coordinates
window.bodyPhoto = (name, [x0, y0, x1, y1], w, ss = 1, lt = [1, 4, 3]) => {
  floor.visible = true; const c = BODYCAM.cams[name], h = Math.round((w * (y1 - y0)) / (x1 - x0)), v = new THREE.Vector3(...c.rotvec), a = v.length(), q = new THREE.Quaternion().setFromAxisAngle(v.normalize(), a).invert(); cam.up.set(0, 1, 0); cam.quaternion.copy(q); cam.position.copy(new THREE.Vector3(...c.t).negate().applyQuaternion(q));
  cam.fov = (2 * Math.atan(c.size[1] / 2 / c.f) * 180) / Math.PI; cam.aspect = c.size[0] / c.size[1]; cam.setViewOffset(c.size[0], c.size[1], x0, y0, x1 - x0, y1 - y0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); const ax = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(q); light(ax(...lt).normalize(), ax(-3, 1, 1.5), new THREE.Vector3(0, 0.3, -0.1)); return snap(w, h, ss, 0.94); };
// with ?bald=1: shows only where her coat is white (for checking the markings against photographs)
window.paintMarkings = () => { const g = dog.surface.pieces[0], F = dog.surface.coatF, c = g.mesh.geometry.attributes.color; for (let i = 0; i < g.n; i++) { const w = F[i * 25 + 6] > 0.5 ? 1 : 0.12; c.setXYZ(i, w, w, w); } c.needsUpdate = true; };
// where a pixel of a photograph lies on her head: [x, y, z in eye units, angle round the head] (call photo() with the whole picture first)
window.pick = (pts) => { const g = dog.surface.pieces[0].mesh, r = new THREE.Raycaster(), R = g.geometry.attributes.rest, out = []; for (const [u, v] of pts) { r.setFromCamera(new THREE.Vector2(u * 2 - 1, 1 - v * 2), cam); const h = r.intersectObject(g, false)[0]; if (!h) { out.push(null); continue; } const p = new THREE.Vector3(), q = (i) => new THREE.Vector3().fromBufferAttribute(R, i), a = new THREE.Vector3().fromBufferAttribute(g.geometry.attributes.position, h.face.a), b = new THREE.Vector3().fromBufferAttribute(g.geometry.attributes.position, h.face.b), c = new THREE.Vector3().fromBufferAttribute(g.geometry.attributes.position, h.face.c), w = THREE.Triangle.getBarycoord(h.point, a, b, c, new THREE.Vector3()); p.addScaledVector(q(h.face.a), w.x).addScaledVector(q(h.face.b), w.y).addScaledVector(q(h.face.c), w.z); const e = toEU(p.x, p.y, p.z); out.push([...e, loftAngle(...e), p.x, p.y, p.z]); } return out; };
window.addCam = (n, c) => { SOL.cams[n] = c; };
// opened by hand (not by one of the scripts): drag to turn her, scroll to come closer, sliders for her expression; while something moves, her fur is drawn thinner
if (!navigator.webdriver || Q.get('view')) {
  const S = Math.max(320, Math.min(980, innerHeight - 64, innerWidth)), v = { yaw: -0.5, pitch: 0.10, span: 4.0 }, st = { smile: 0.30, jaw: 0, lid: 0 }, el = r.domElement, ui = document.createElement('div'); let late = 0, busy = false, held = null;
  el.style.cssText = `display:block;margin:0 auto;width:${S}px;height:${S}px;cursor:grab;touch-action:none`; ui.style.cssText = 'color:#ddd;font:14px/1.5 system-ui,sans-serif;text-align:center;padding:12px'; const he = dog.root.name === 'Koba'; document.title = `${he ? 'Koba' : 'Prana'}, close up`; document.body.appendChild(ui);
  ui.innerHTML = `Drag to turn ${he ? 'him' : 'her'}, scroll to come closer or step back.` + [['smile', 'Smile', 1, st.smile], ['jaw', 'Mouth open', 0.6, 0], ['lid', 'Eyes shut', 1, 0]].map(([k, t, m, d]) => ` <label style="margin-left:14px">${t} <input type="range" data-k="${k}" min="0" max="${m}" step="0.01" value="${d}" style="vertical-align:middle;width:110px"></label>`).join('');
  const draw = (stride) => { const t = Math.min(1, Math.max(0, (v.span - 3.6) / 5)), at = [0, -0.25 - 1.85 * t, -0.35 - 2.75 * t]; pose({ smile: st.smile, jaw: st.jaw, tongue: 0.7 * st.jaw, lidL: st.lid, lidR: st.lid }); shot({ ...v, at, w: S, h: S, ss: stride > 1 ? 1 : 1.5, stride }); };
  const ask = () => { clearTimeout(late); late = setTimeout(() => draw(1), 400); if (busy) return; busy = true; requestAnimationFrame(() => { draw(8); busy = false; }); };
  el.onpointerdown = (e) => { held = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; }; el.onpointerup = () => { held = null; el.style.cursor = 'grab'; };
  el.onpointermove = (e) => { if (!held) return; v.yaw -= (e.clientX - held[0]) * 0.008; v.pitch = Math.min(1.35, Math.max(-0.35, v.pitch + (e.clientY - held[1]) * 0.006)); held = [e.clientX, e.clientY]; ask(); };
  el.addEventListener('wheel', (e) => { e.preventDefault(); v.span = Math.min(10, Math.max(0.6, v.span * Math.exp(e.deltaY * 0.001))); ask(); }, { passive: false }); ui.oninput = (e) => { st[e.target.dataset.k] = +e.target.value; ask(); };
  requestAnimationFrame(() => draw(1));
}
window.ready = true;
