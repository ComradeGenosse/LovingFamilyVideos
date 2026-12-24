// The whole garage, ready for the film. OWNER: lead.
import * as THREE from 'three';
import { S, FILM } from './spec.js'; import { materials } from './materials.js'; import { surroundings } from './reflect.js';
import * as room from './room.js'; import * as doors from './doors.js'; import * as left from './left.js'; import * as right from './right.js'; import * as carleft from './carleft.js'; import * as carright from './carright.js';
const ROOM_FOR_DOGS = { carleft: 0.15, carright: 0.15 }; // metres: in the film both cars stand this much deeper than in the photographs, so that two corgis fit between them and the doors
export function buildGarage() {
  const M = materials(), P = {}, group = new THREE.Group(); for (const [n, m] of Object.entries({ room, doors, left, right, carleft, carright })) { P[n] = m.build({ THREE, M, S }); P[n].group.name = n; group.add(P[n].group); } for (const n in ROOM_FOR_DOGS) P[n].group.position.z -= ROOM_FOR_DOGS[n]; group.scale.setScalar(FILM);
  // the dark under a car: no lamp reaches there, and without it a car seems to float. A soft black patch just above the slab, darkest between the wheels
  for (const [n, c] of [['carright', S.carRight]]) { /* carleft.js brings its own */
    const L = Math.abs(c.rear - c.front), soft = 0.30, w = c.w + 2 * soft, l = L + 2 * soft, W = 128, H = 256, k = document.createElement('canvas'); k.width = W; k.height = H; const q = k.getContext('2d'), I = q.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = Math.abs((x + 0.5) / W - 0.5) * w, v = Math.abs((y + 0.5) / H - 0.5) * l, dx = u - (c.w / 2 - 0.34), dz = v - (L / 2 - 0.34), d = Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0), a = Math.min(1, Math.max(0, 1 - (d + 0.12) / (soft + 0.34 + 0.12))); I.data[4 * (y * W + x) + 3] = Math.round(255 * 0.86 * a * a * (3 - 2 * a)); }
    q.putImageData(I, 0, 0); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(k), color: '#000000', transparent: true, depthWrite: false, toneMapped: false })); m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, c.yaw || 0, 0); m.position.set(c.x, 0.004, (c.rear + c.front) / 2 - (ROOM_FOR_DOGS[n] || 0)); m.renderOrder = 1; m.name = 'shade'; group.add(m);
  }
  // a needle-thin triangle has no direction; one such point is enough for a black hole in the picture, which then spreads with the blur
  let bad = 0; group.traverse((m) => { const N = m.geometry?.attributes.normal; if (!N) return; const n = N.array, p = m.geometry.attributes.position.array; for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]); if (!(l > 1e-4)) { n[i] = n[i + 2] = 0; n[i + 1] = 1; bad++; } if (!(Math.abs(p[i]) + Math.abs(p[i + 1]) + Math.abs(p[i + 2]) < 1e3)) throw new Error('garage: a point without a place in ' + (m.parent?.name || m.name)); } }); group.userData.mended = bad;
  // to be called once when everything stands and is lit: paint and glass see the garage and the street around them
  const mirrors = (R, scene, hide = []) => { for (const b of Object.values(P)) if (b.mirror) { const t = surroundings(R, scene, b.mirror.map((v) => v * FILM), [b.group, ...hide]); for (const m of b.shiny) { m.envMap = t; m.needsUpdate = true; } } };
  return { group, door: (o, shake, which) => P.doors.door?.(o, shake, which) /* which: 'left', 'right' or both */, mirrors, parts: P };
}
