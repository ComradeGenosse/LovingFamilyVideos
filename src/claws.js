// Short dark claws, one at the tip of every toe.
import * as THREE from 'three';
import { LEG, stretched } from './body.js';
export function clawPieces() {
  const m = new THREE.MeshPhysicalMaterial({ color: '#4a3f3a', roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.3 }), out = [];
  for (const [s, S] of [['L', 1], ['R', -1]]) for (const [bone, x, z0, step] of [['wr', LEG.front.x, 0.236, 0.0205], ['hk', LEG.hind.x, stretched(-0.250), 0.0195]]) {
    const P = [], I = []; for (const i of [-1.5, -0.5, 0.5, 1.5]) { const zz = 0.010 * (1.5 - Math.abs(i)), cx = S * x + i * step, cy = 0.0205, cz = z0 + zz + 0.0135, N = 10, M = 7, o = P.length / 3; for (let j = 0; j <= M; j++) { const t = j / M, r = 0.0041 * Math.sqrt(Math.max(0, 1 - t ** 1.7)), y = cy - 0.0125 * t * t - 0.0010 * t, z = cz + 0.0150 * t; for (let k = 0; k < N; k++) { const a = (k / N) * Math.PI * 2; P.push(cx + Math.cos(a) * r * 0.78, y + Math.sin(a) * r, z); } } for (let j = 0; j < M; j++) for (let k = 0; k < N; k++) { const a = o + j * N + k, b = o + j * N + ((k + 1) % N); I.push(a, b, a + N, b, b + N, a + N); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); out.push({ name: 'claws' + bone + s, bone: bone + s, jaw: 0, lid: 0, stiff: true, material: m, position: g.attributes.position.array, normal: g.attributes.normal.array, index: Uint32Array.from(I), cast: true });
  }
  return { pieces: out, wet: [m] };
}
