// Koba's copy of ../../follow.js: his own places, and the long hair behind follows his tail (KOBA).
// Fur that follows through: every part of the coat trails behind the body like a soft spring. Worked out once from the
// whole performance, so any single frame can be drawn on its own.
import * as THREE from 'three';
import { poseBones } from './pose.js';
import { HO, EU } from './head.js';
// parts of the coat (numbered as in coat.js): the bone they ride on, a point on it, how fast and how loosely they swing
const PARTS = [ // KOBA: the same places on his longer legs and higher chest. His coat is short and lies flat, so it swings only a little: more would press it into the skin, which shows as grey specks
  ['head', [0, HO[1], HO[2] + 0.01], 34, 0.42, 0.35], ['neck', [0.10, 0.575, 0.24], 17, 0.24, 0.2], ['neck', [-0.10, 0.575, 0.24], 16.2, 0.24, 0.2], ['chest', [0, 0.42, 0.26], 15, 0.22, 0.2],
  ['spine', [0, 0.52, -0.08], 22, 0.32, 0.2], ['hips', [0, 0.42, -0.36], 16, 0.24, 0.35], ['tail3', [0, 0.40, -0.62], 14, 0.24, 1.1], ['earTipL', [HO[0] + 0.12, HO[1] + 0.16, HO[2] - 0.12], 30, 0.35, 0.4],
];
export function followThrough(dog, pose, seconds, hz = 120) {
  const n = Math.ceil(seconds * hz) + 2, h = 1 / hz, P = PARTS.map(() => new Float32Array((n + 2) * 3)), v = new THREE.Vector3(), keep = dog.root.position.clone();
  for (let i = 0; i < n + 2; i++) { poseBones(dog, pose(Math.max(0, (i - 1) * h))); PARTS.forEach(([b, p], k) => { let r = new THREE.Vector3(); for (let q = dog.bones[b]; q && q.isBone; q = q.parent) r.add(q.userData.rest); v.set(p[0] - r.x, p[1] - r.y, p[2] - r.z).applyMatrix4(dog.bones[b].matrixWorld); P[k].set([v.x, v.y, v.z], i * 3); }); }
  const X = PARTS.map(([, , w, z, g], k) => { const o = new Float32Array(n * 3), x = [0, 0, 0], u = [0, 0, 0]; for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { let a = (P[k][(i + 2) * 3 + c] - 2 * P[k][(i + 1) * 3 + c] + P[k][i * 3 + c]) / (h * h); a = Math.max(-22, Math.min(22, a)); for (let s = 0; s < 4; s++) { u[c] += (-w * w * x[c] - 2 * z * w * u[c] - a * g) * (h / 4); x[c] += u[c] * (h / 4); } o[i * 3 + c] = Math.max(-0.016, Math.min(0.016, x[c])); } return o; });
  dog.root.position.copy(keep); void EU;
  return (t) => { const L = new Float32Array(8 * 16 * 3); for (let k = 0; k < 8; k++) for (let d = 0; d < 16; d++) { const f = Math.max(0, Math.min(n - 1.001, (t - d * 0.0050) * hz)), i = Math.floor(f), a = f - i; for (let c = 0; c < 3; c++) L[(k * 16 + d) * 3 + c] = X[k][i * 3 + c] * (1 - a) + X[k][(i + 1) * 3 + c] * a; } return L; }; // neighbouring locks answer at slightly different moments
}
