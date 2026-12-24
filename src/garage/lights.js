// Light in the garage. OWNER OF THIS FILE: look (materials and light).
// day(): as in the owner's photographs, both doors open on an overcast day, the opener lamps on; used to compare with the photographs. evening(): as in the film.
// In the film:  const E = evening({ film: true, k: FILM }); scene.add(E.group);  gives only the lamps (one SpotLight, first; the others without shadows) and the panels that nothing but paint and glass can see, sized for the film's scale.
import * as THREE from 'three';
import { S } from './spec.js';
import { metalsSee } from './materials.js';
import { concrete } from '../house.js';
const V = (...a) => new THREE.Vector3(...a);
function spot(g, color, power, at, to, { angle = 1.1, soft = 0.8, reach = 16, decay = 2, map = 1024, blur = 4, near = 0.2 } = {}) { const l = new THREE.SpotLight(color, power, reach, angle, soft, decay); l.position.set(...at); l.target.position.set(...to); l.castShadow = true; l.shadow.mapSize.set(map, map); l.shadow.camera.near = near; l.shadow.bias = -0.0008; l.shadow.normalBias = 0.02; l.shadow.radius = blur; g.add(l, l.target); return l; }
function bulb(g, color, power, at, reach, decay = 1.8) { const l = new THREE.PointLight(color, power, reach, decay); l.position.set(...at); g.add(l); return l; }

/* ---------------- what lies outside, as far as anyone needs it */
// a picture all round, painted by direction: only paint and glass see it (userData.mirrorOnly)
function round(paint, r = 45) { const g = new THREE.SphereGeometry(r, 160, 96), p = g.attributes.position, c = new Float32Array(p.count * 3), d = V(); for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); c.set(paint(d.x, d.y, d.z), i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false })); m.position.set(1.4, 0.9, 0); m.visible = false; m.userData.mirrorOnly = true; return m; }
const st = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// what paint and glass see of an opener lamp: as bright as a lamp really is, the lens itself is kept darker so that it stays amber in the picture
function lens(g, p, k = 1, rgb = [26, 15, 6]) { for (const [w, h, y, z, rx] of [[0.26, 0.10, -0.03, -0.19, 0], [0.26, 0.20, -0.105, -0.06, Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * k, h * k), new THREE.MeshBasicMaterial({ color: new THREE.Color(...rgb), side: THREE.DoubleSide, toneMapped: false })); m.position.set(p.x * k, (p.y + y) * k, (p.z + z) * k); m.rotation.x = rx; m.visible = false; m.userData.mirrorOnly = true; g.add(m); } }
function flat(g, w, h, d, x, y, z, rgb, hide = true) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(...rgb) })); m.position.set(x, y, z); m.userData.mirrorHide = hide; g.add(m); return m; }
// where a direction meets the ground: [metres to the right, metres down the street]
const ground = (x, y, z, h = 0.9) => [(x / -y) * h, (z / -y) * h];

export function day() {
  metalsSee(false); const g = new THREE.Group();
  g.add(new THREE.HemisphereLight('#dedfe2', '#e6dfd4', 1.12)); // light that has gone back and forth between floor, walls and ceiling
  const L = [S.left, S.right].map((o) => (o.x0 + o.x1) / 2);
  spot(g, '#e9f0fa', 104, [L[0], 2.9, 3.0], [L[0], 0.1, -2.2], { blur: 9, reach: 12.5 }); // the sky through the left door
  { const l = spot(g, '#000000', 0, [0, 50, 0], [0, 51, 0], { map: 16, angle: 0.1 }); l.shadow.autoUpdate = false; } // the floor leaves out the shadow of the second spot light (that place belongs to the film's large lamp, see grounded() in ambient.js): keep it empty
  spot(g, '#e9f0fa', 104, [L[1], 2.9, 3.0], [L[1], 0.1, -2.2], { blur: 9, reach: 12.5 });
  for (const x of L) spot(g, '#f3f1ec', 36, [x, 0.35, 2.3], [x, 1.7, -3.5], { blur: 9, angle: 1.0, reach: 12 }); // light thrown in by the bright drive
  for (const p of [S.opener.left, S.opener.right]) { bulb(g, '#ffb27a', 0.9, [p.x, p.y - 0.06, p.z - 0.24], 3.5); lens(g, p); }
  flat(g, 9.5, 0.1, 14, 1.4, -0.075, 7.0, [0.66, 0.64, 0.59]); flat(g, 70, 0.1, 40, 0, -0.14, 20, [0.24, 0.30, 0.15]); flat(g, 60, 0.12, 6, 0, -0.10, 17, [0.55, 0.55, 0.55]); flat(g, 11, 5, 0.5, -8, 2.5, 26, [0.42, 0.36, 0.32]); flat(g, 13, 6, 0.5, 9, 3, 27, [0.50, 0.46, 0.42]);
  g.add(round((x, y, z) => { const az = Math.atan2(x, z), house = Math.sin(az * 6.1 + 0.9), roof = 0.085 + 0.045 * Math.max(0, house) + 0.02 * Math.abs(Math.sin(az * 14.3)), cloud = 0.80 + 0.22 * Math.sin(az * 2.7 + 4 * y) * Math.cos(y * 6 - az) + 0.25 * st(0.1, 0.7, y);
    if (y > -0.02) return mix3(house > -0.2 ? [1.5, 1.3, 1.15] : [0.7, 0.75, 0.6], [11.5 * cloud, 12.2 * cloud, 13.2 * cloud], st(roof - 0.012, roof + 0.012, y));
    const [gx, gz] = ground(x, y, z), drive = [2.9, 2.85, 2.65], lawn = [0.75, 0.85, 0.5]; return gz > 15 ? [2.4, 2.4, 2.4] : mix3(drive, lawn, st(3.3, 3.7, Math.abs(gx))); }));
  return { group: g, exposure: 1.0, background: '#e9eef2' };
}

export function evening({ film = false, k = 1 } = {}) {
  metalsSee(true); const g = new THREE.Group(), p = S.opener.left, q = S.opener.right, D = 1.7, u = (v) => v.map((x) => x * k), w = k ** D;
  spot(g, '#ffd9a8', 30 * w, u([p.x, 2.06, -1.95]), u([0, 0.05, 1.15]), { angle: 1.36, soft: 0.5, reach: 13 * k, decay: D, blur: 3, near: 0.10 }); // the left lamp, moved a step toward the door and just under it: it draws the shadows and reaches out over the boot onto the drive
  bulb(g, '#ffd4a2', 8.6 * w, u([p.x + 0.30, 2.10, -4.35]), 5.8 * k, D); // the same lamp for everything behind, hung nearer to the back wall: light walls behind the cars, so that their outline stands against something
  bulb(g, '#ffcb94', 8.6 * w, u([q.x + 0.10, 2.10, -4.35]), 5.8 * k, D); // the right lamp
  bulb(g, '#ffdcb4', 3.0 * w, u([-0.30, 1.90, -0.60]), 4.0 * k, D); // soft light from the front, just inside the door: shelves, boards, the side walls near the door and the side of the right car turn to us
  lens(g, p, k); lens(g, q, k);
  const panel = (sx, sz, at, rgb, rx = Math.PI / 2) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(sx * k, sz * k), new THREE.MeshBasicMaterial({ color: new THREE.Color(...rgb), side: THREE.DoubleSide, toneMapped: false })); m.position.set(...u(at)); m.rotation.x = rx; m.visible = false; m.userData.mirrorOnly = true; g.add(m); };
  for (const x of [-0.95, 0.95, 1.95, 3.85]) panel(0.07, 4.2, [x, 2.34, -3.2], [5, 3.9, 2.7]); // long soft strips under the ceiling: the lines along the shoulders
  for (const [c, f] of [[S.carLeft, 1], [S.carRight, 0.35]]) { panel(1.9, 1.4, [c.x, 2.335, -1.25], [6.5 * f, 5.2 * f, 3.7 * f]); panel(1.5, 0.45, [c.x, 2.33, -5.25], [2.6, 2.1, 1.5]); } // across, over the boot and far behind the roof: a soft line along the upper edge of the boot and one along the roof. The rear window mirrors what lies between them and stays dark
  for (const [y0, y1, c] of [[0.3, 0.8, [0.7, 0.6, 0.55]], [0.8, 1.3, [1.5, 1.3, 1.2]], [1.3, 1.9, [2.1, 1.85, 1.75]], [1.9, 2.6, [1.9, 1.72, 1.75]], [2.6, 3.4, [1.45, 1.38, 1.5]], [3.4, 4.4, [1.0, 1.0, 1.2]], [4.4, 6.4, [0.6, 0.63, 0.88]]]) panel(60, y1 - y0, [1.4, (y0 + y1) / 2, 11], c, 0); // the last light of the evening over the street, seen by paint and glass alone: boot, bumper and nose show their shape in it
  if (!film) {
    g.add(new THREE.HemisphereLight('#7388b4', '#857462', 0.55)); // as in the film
    const m = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.12, 15), concrete(new THREE.MeshStandardMaterial({ color: '#918b81', roughness: 0.86 }))); m.position.set(1.7, -0.061, 7.5); m.receiveShadow = true; g.add(m);
    g.add(round((x, y, z) => { const az = Math.atan2(x, z), roof = 0.10 + 0.05 * Math.sin(az * 5.3 + 0.7) + 0.03 * Math.sin(az * 11.9); return y > roof ? mix3([0.20, 0.15, 0.17], [0.03, 0.05, 0.12], st(0.05, 0.7, y)) : [0.02, 0.02, 0.025]; }));
  }
  return { group: g, exposure: 1.05, background: '#11131c' };
}
