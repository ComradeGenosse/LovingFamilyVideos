// Koba's claws: Prana's, but pale as horn (video) and set on his narrower paws. Differences are marked KOBA.
import * as THREE from 'three';
import { LEG, TOE, stretched } from './body.js'; // KOBA
export function clawPieces() {
  const m = new THREE.MeshPhysicalMaterial({ color: '#b5a08e' /* KOBA */, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.3 }), out = [];
  for (const [s, S] of [['L', 1], ['R', -1]]) for (const [bone, x, z0, step] of [['wr', LEG.front.x, TOE.front.z, TOE.front.step], ['hk', LEG.hind.x, stretched(TOE.hind.z), TOE.hind.step]] /* KOBA */) {
    const P = [], I = []; for (const i of [-1.5, -0.5, 0.5, 1.5]) { const zz = 0.010 * (1.5 - Math.abs(i)), cx = S * x + i * step, cy = 0.0150, cz = z0 + 0.8 * zz + 0.0105, /* KOBA */ N = 12, M = 8, o = P.length / 3; for (let j = 0; j <= M; j++) { const t = j / M, r = 0.0037 * Math.sqrt(Math.max(0, 1 - t ** 4.2)) * (1 - 0.30 * t), y = cy - 0.0075 * t * t - 0.0015 * t, z = cz + 0.0112 * t; for (let k = 0; k < N; k++) { const a = (k / N) * Math.PI * 2; P.push(cx + Math.cos(a) * r * 0.78, y + Math.sin(a) * r, z); } } for (let j = 0; j < M; j++) for (let k = 0; k < N; k++) { const a = o + j * N + k, b = o + j * N + ((k + 1) % N); I.push(a, b, a + N, b, b + N, a + N); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); out.push({ name: 'claws' + bone + s, bone: bone + s, jaw: 0, lid: 0, stiff: true, material: m, position: g.attributes.position.array, normal: g.attributes.normal.array, index: Uint32Array.from(I), cast: true });
  }
  return { pieces: out, wet: [m] };
}
