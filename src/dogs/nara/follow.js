// Started as a copy of Prana's ../../follow.js; places that differ are marked NARA.
// Fur that follows through: every part of the coat trails behind the body like a soft spring. Worked out once from the
// whole performance, so any single frame can be drawn on its own.
import * as THREE from 'three';
import { poseBones } from './pose.js';
import { HO, EU } from './head.js';
// parts of the coat (numbered as in coat.js): the bone they ride on, a point on it, how fast and how loosely they swing
// NARA: hair as long as a hand is wide swings like a heavy cord: slowly, about one and a half times a second, late, and it has settled after two swings. The fringes at the ears, the cheeks and the ruff
// follow the head, not the neck: when she turns or shakes it, they fly out behind
const PARTS = [
  ['head', [0, HO[1], HO[2] + 0.01], 34, 0.42, 0.35], ['head', [0.130, HO[1] - 0.070, HO[2] - 0.110], 10.4, 0.27, 0.55], ['head', [-0.130, HO[1] - 0.070, HO[2] - 0.110], 9.9, 0.27, 0.55], ['chest', [0, 0.33, 0.26], 9.6, 0.26, 0.60],
  ['spine', [0, 0.45, -0.08], 17, 0.34, 0.45], ['hips', [0, 0.30, -0.40], 10.6, 0.26, 0.60], ['chest', [0, 0.20, 0.0], 10.2, 0.27, 0.55], ['earTipL', [HO[0] + 0.12, HO[1] + 0.16, HO[2] - 0.12], 30, 0.35, 0.4],
];
const FAR = 0.019, LATE = 0.0095; // NARA: how far it can swing (m, times the looseness of the place), reached softly; how much later each piece of a hair follows than the one above it (s)
export function followThrough(dog, pose, seconds, hz = 120) {
  const n = Math.ceil(seconds * hz) + 2, h = 1 / hz, P = PARTS.map(() => new Float32Array((n + 2) * 3)), v = new THREE.Vector3(), keep = dog.root.position.clone();
  for (let i = 0; i < n + 2; i++) { poseBones(dog, pose(Math.max(0, (i - 1) * h))); PARTS.forEach(([b, p], k) => { let r = new THREE.Vector3(); for (let q = dog.bones[b]; q && q.isBone; q = q.parent) r.add(q.userData.rest); v.set(p[0] - r.x, p[1] - r.y, p[2] - r.z).applyMatrix4(dog.bones[b].matrixWorld); P[k].set([v.x, v.y, v.z], i * 3); }); }
  const X = PARTS.map(([, , w, z, g], k) => { const o = new Float32Array(n * 3), x = [0, 0, 0], u = [0, 0, 0]; for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { let a = (P[k][(i + 2) * 3 + c] - 2 * P[k][(i + 1) * 3 + c] + P[k][i * 3 + c]) / (h * h); a = Math.max(-22, Math.min(22, a)); for (let s = 0; s < 4; s++) { u[c] += (-w * w * x[c] - 2 * z * w * u[c] - a * g) * (h / 4); x[c] += u[c] * (h / 4); } o[i * 3 + c] = FAR * Math.tanh(x[c] / FAR); } return o; });
  dog.root.position.copy(keep); void EU;
  return (t) => { const L = new Float32Array(8 * 16 * 3); for (let k = 0; k < 8; k++) for (let d = 0; d < 16; d++) { const f = Math.max(0, Math.min(n - 1.001, (t - d * LATE) * hz)), i = Math.floor(f), a = f - i; for (let c = 0; c < 3; c++) L[(k * 16 + d) * 3 + c] = X[k][i * 3 + c] * (1 - a) + X[k][(i + 1) * 3 + c] * a; } return L; }; // neighbouring locks answer at slightly different moments
}
