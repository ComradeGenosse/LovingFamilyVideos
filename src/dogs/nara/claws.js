// Nara's claws: Prana's, set on her own paws; the hind ones follow the toes, which stay flat when she sits. Differences are marked NARA.
import * as THREE from 'three';
import { LEG, TOE, stretched } from './body.js'; // NARA
export function clawPieces() {
  const m = new THREE.MeshPhysicalMaterial({ color: '#5a4c44', roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.3 }), out = [];
  for (const [s, S] of [['L', 1], ['R', -1]]) for (const [bone, x, z0, step] of [['wr', LEG.front.x, TOE.front.z, TOE.front.step], ['ht', LEG.hind.x, stretched(TOE.hind.z), TOE.hind.step]] /* NARA */) {
    const P = [], I = []; for (const i of [-1.5, -0.5, 0.5, 1.5]) { const zz = 0.010 * (1.5 - Math.abs(i)), cx = S * x + i * step, cy = 0.0158, cz = z0 + 0.8 * zz + 0.0112, N = 12, M = 8, o = P.length / 3; for (let j = 0; j <= M; j++) { const t = j / M, r = 0.0037 * Math.sqrt(Math.max(0, 1 - t ** 4.2)) * (1 - 0.30 * t), y = cy - 0.0075 * t * t - 0.0015 * t, z = cz + 0.0112 * t; for (let k = 0; k < N; k++) { const a = (k / N) * Math.PI * 2; P.push(cx + Math.cos(a) * r * 0.78, y + Math.sin(a) * r, z); } } for (let j = 0; j < M; j++) for (let k = 0; k < N; k++) { const a = o + j * N + k, b = o + j * N + ((k + 1) % N); I.push(a, b, a + N, b, b + N, a + N); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); out.push({ name: 'claws' + bone + s, bone: bone + s, jaw: 0, lid: 0, stiff: true, material: m, position: g.attributes.position.array, normal: g.attributes.normal.array, index: Uint32Array.from(I), cast: true });
  }
  return { pieces: out, wet: [m] };
}
