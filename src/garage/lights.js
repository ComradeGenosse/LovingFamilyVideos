// Light in the garage. OWNER OF THIS FILE: look (materials and light).
// day(): as in the owner's photographs, both doors open on an overcast day, the opener lamps on; used to compare with the photographs. evening(): as in the film.
// In the film:  const E = evening({ film: true, k: FILM }); scene.add(E.group);  gives only the lamps (one SpotLight, first; the others without shadows) and the panels that nothing but paint and glass can see, sized for the film's scale.
import * as THREE from 'three';
import { S } from './spec.js';
const V = (...a) => new THREE.Vector3(...a);
function spot(g, color, power, at, to, { angle = 1.1, soft = 0.8, reach = 16, decay = 2, map = 1024, blur = 4, near = 0.2 } = {}) { const l = new THREE.SpotLight(color, power, reach, angle, soft, decay); l.position.set(...at); l.target.position.set(...to); l.castShadow = true; l.shadow.mapSize.set(map, map); l.shadow.camera.near = near; l.shadow.bias = -0.0008; l.shadow.normalBias = 0.02; l.shadow.radius = blur; g.add(l, l.target); return l; }
function bulb(g, color, power, at, reach, decay = 1.8) { const l = new THREE.PointLight(color, power, reach, decay); l.position.set(...at); g.add(l); return l; }

/* ---------------- what lies outside, as far as anyone needs it */
// a picture all round, painted by direction: only paint and glass see it (userData.mirrorOnly)
function round(paint, r = 45) { const g = new THREE.SphereGeometry(r, 128, 64), p = g.attributes.position, c = new Float32Array(p.count * 3), d = V(); for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); c.set(paint(d.x, d.y, d.z), i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false })); m.position.set(1.4, 1.0, 0); m.visible = false; m.userData.mirrorOnly = true; return m; }
const st = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function flat(g, w, h, d, x, y, z, rgb, hide = true) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(...rgb) })); m.position.set(x, y, z); m.userData.mirrorHide = hide; g.add(m); return m; }

export function day() {
  const g = new THREE.Group();
  g.add(new THREE.HemisphereLight('#dfe0e2', '#e6dfd4', 0.95)); // light that has gone back and forth between floor, walls and ceiling
  const L = []; for (const o of [S.left, S.right]) { const x = (o.x0 + o.x1) / 2; L.push([x, o]); }
  spot(g, '#e9f0fa', 100, [L[0][0], 2.9, 3.0], [L[0][0], 0.1, -2.2], { blur: 7 }); // the sky through the left door
  { const l = spot(g, '#000000', 0, [0, 50, 0], [0, 51, 0], { map: 16, angle: 0.1 }); l.shadow.autoUpdate = false; } // the floor leaves out the shadow of the second spot light (that place belongs to the film's large lamp, see grounded() in ambient.js): keep it empty
  spot(g, '#e9f0fa', 100, [L[1][0], 2.9, 3.0], [L[1][0], 0.1, -2.2], { blur: 7 });
  for (const [x] of L) spot(g, '#f3f1ec', 34, [x, 0.35, 2.3], [x, 1.7, -3.5], { blur: 7, angle: 1.0 }); // light thrown in by the bright drive
  for (const p of [S.opener.left, S.opener.right]) bulb(g, '#ffb27a', 1.0, [p.x, p.y - 0.06, p.z - 0.24], 4.5);
  flat(g, 9.5, 0.1, 14, 1.4, -0.075, 7.0, [0.66, 0.64, 0.59]); flat(g, 70, 0.1, 40, 0, -0.14, 20, [0.24, 0.30, 0.15]); flat(g, 60, 0.12, 6, 0, -0.10, 17, [0.55, 0.55, 0.55]); flat(g, 11, 5, 0.5, -8, 2.5, 26, [0.42, 0.36, 0.32]); flat(g, 13, 6, 0.5, 9, 3, 27, [0.50, 0.46, 0.42]);
  g.add(round((x, y, z) => { const az = Math.atan2(x, z), roof = 0.13 + 0.05 * Math.sin(az * 5.3 + 0.7) + 0.035 * Math.sin(az * 11.9), sky = [8.2, 8.8, 9.8].map((v) => v * (0.75 + 0.35 * st(0.05, 0.8, y) + 0.10 * Math.sin(az * 3.1 + 5 * y))); let c = y > 0 ? mix3([1.2, 1.1, 1.0], sky, st(roof - 0.02, roof + 0.03, y)) : mix3([2.6, 2.6, 2.4], [1.0, 1.3, 0.7], st(0.35, 0.6, Math.abs(x))); return c; }));
  return { group: g, exposure: 1.0, background: '#e9eef2' };
}

export function evening({ film = false, k = 1 } = {}) {
  const g = new THREE.Group(), p = S.opener.left, q = S.opener.right, D = 1.7, u = (v) => v.map((x) => x * k), w = k ** D;
  spot(g, '#ffd9a8', 40 * w, u([p.x, p.y - 0.15, p.z + 0.25]), u([0, 0.1, 0.75]), { angle: 1.33, soft: 0.45, reach: 15 * k, decay: D, blur: 3, near: 0.12 }); // the left lamp: draws the shadows and reaches out onto the drive
  bulb(g, '#ffc27e', 9 * w, u([q.x, q.y - 0.18, q.z - 0.1]), 6.5 * k, D); // the right lamp
  bulb(g, '#ffd3a0', 6 * w, u([p.x + 0.1, p.y - 0.20, p.z - 1.2]), 6 * k, D); // warms the back wall behind the car
  bulb(g, '#ffdcb4', 2.6 * w, u([-0.35, 1.95, -0.55]), 4.2 * k, D); // soft light from the front, just inside the door: shelves and boards turn to us
  const panel = (sx, sz, at, rgb, rx = Math.PI / 2, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(sx * k, sz * k), new THREE.MeshBasicMaterial({ color: new THREE.Color(...rgb), side: THREE.DoubleSide, toneMapped: false })); m.position.set(...u(at)); m.rotation.set(rx, ry, 0); m.visible = false; m.userData.mirrorOnly = true; g.add(m); };
  for (const x of [-0.95, 0.95]) panel(0.10, 4.2, [x, 2.55, -3.2], [9, 6.6, 4.2]); for (const x of [1.95, 3.85]) panel(0.10, 4.2, [x, 2.55, -3.2], [9, 6.6, 4.2]); // long soft strips under the ceiling: the lines along shoulders and roof
  panel(5.6, 0.22, [1.45, 2.30, -0.12], [5, 3.8, 2.6], 0); // over the doors: the edge of the boot
  if (!film) {
    g.add(new THREE.HemisphereLight('#7388b4', '#857462', 0.5)); // as in the film
    const m = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.12, 15), new THREE.MeshStandardMaterial({ color: '#918b81', roughness: 0.86 })); m.position.set(1.7, -0.061, 7.5); m.receiveShadow = true; g.add(m);
    g.add(round((x, y, z) => { const az = Math.atan2(x, z), roof = 0.10 + 0.05 * Math.sin(az * 5.3 + 0.7) + 0.03 * Math.sin(az * 11.9); return y > roof ? mix3([0.20, 0.15, 0.17], [0.03, 0.05, 0.12], st(0.05, 0.7, y)) : [0.02, 0.02, 0.025]; }));
  }
  return { group: g, exposure: 1.05, background: '#11131c' };
}
