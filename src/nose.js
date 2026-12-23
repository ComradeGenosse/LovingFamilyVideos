// Prana's nose leather: pebbled, moist where she licks it, drier and greyer on top.
import * as THREE from 'three';
import { surfaceNets, trim, relax, mix, sstep, noise3 } from './sdf.js';
import * as H from './head.js';
import { EU, hp } from './head.js';
const nz = (x, y, z, f) => noise3(x * f, y * f, z * f);
export function nosePiece() {
  const f = (x, y, z) => { const p = H.toEU(x, y, z); return H.noseField(Math.abs(p[0]), p[1], p[2], p[0]) * EU; }, m = relax(trim(surfaceNets(f, hp([-0.24, -0.82, 0.56]), hp([0.24, -0.36, 0.98]), 0.00095, 0.0005)), f, 3, 0.0005, 0.00095);
  const { position: P, normal: N, index } = m, n = P.length / 3, c = new Float32Array(n * 3), w = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], e = H.toEU(x, y, z), ax = Math.abs(e[0]), deep = sstep(0.003, 0.022, -H.noseFull(ax, e[1], e[2])), top = sstep(-0.60, -0.50, e[1]) * sstep(0.02, 0.6, N[i * 3 + 1]);
    const v = mix(1, 0.16, deep) * (0.90 + 0.20 * nz(x, y, z, 420)), g = 0.80 * top * (0.75 + 0.35 * nz(x, y, z, 160)); // greyer where it dries on top
    c[i * 3] = v * mix(0.0200, 0.0400, g); c[i * 3 + 1] = v * mix(0.0165, 0.0350, g); c[i * 3 + 2] = v * mix(0.0185, 0.0380, g);
    // her pink patch bites into the upper edge of the leather in a ragged notch; beside it the leather starts grey and dry
    const rag = 0.010 * nz(x, y, z, 330) + 0.007 * nz(x + 2, y, z, 700), notch = sstep(-0.004, 0.006, 0.036 - Math.abs(e[0] + 0.018) + rag) * sstep(0.008, -0.006, e[2] - (0.752 - 22.0 * (e[0] + 0.018) ** 2) + 1.9 * rag) * sstep(-0.60, -0.54, e[1]), band = (1 - notch) * sstep(0.050, 0.0, e[2] - 0.690 + rag) * sstep(-0.60, -0.52, e[1]); [0.52, 0.335, 0.325].forEach((q, k) => { c[i * 3 + k] = mix(mix(c[i * 3 + k], [0.052, 0.047, 0.050][k], 0.55 * band), q * (0.88 + 0.16 * nz(x, y, z, 500)), notch); }); const dry = Math.max(notch, 0.6 * band);
    w[i] = -deep + (1 - deep) * mix(0.95, 0.30, g) * (0.62 + 0.55 * nz(x + 3, y, z, 210) + 0.25 * sstep(-0.58, -0.70, e[1])) * (1 - 0.85 * dry);
  }
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, specularIntensity: 1.0, clearcoat: 1, clearcoatRoughness: 0.2, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute float aWet; attribute vec3 rest; varying float vWet; varying vec3 vRest; varying mat3 vNM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWet = aWet; vRest = rest; vNM = normalMatrix;');
    s.fragmentShader = `varying float vWet; varying vec3 vRest; varying mat3 vNM; float nEdge, nWet; vec3 nBump;
      vec3 nH(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
      // little rounded cobbles: distance to the nearest and second-nearest cell centre
      void nCells(vec3 p) { vec3 i = floor(p), f = fract(p), a = vec3(0.), b = a; float d1 = 9., d2 = 9.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 g = vec3(x, y, z), r = g + nH(i + g) * .85 - f; float d = dot(r, r); if (d < d1) { d2 = d1; b = a; d1 = d; a = r; } else if (d < d2) { d2 = d; b = r; } } d1 = sqrt(d1); d2 = sqrt(d2); nEdge = smoothstep(0.02, 0.26, d2 - d1); nBump = -a * smoothstep(0.05, 0.5, d1); }
    ` + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n vec3 nQ = vRest * 1250.0; float nFar = 1.0 - smoothstep(0.30, 0.95, length(fwidth(nQ)) * 0.58); nCells(nQ); nEdge = mix(0.86, nEdge, nFar); diffuseColor.rgb *= mix(0.80, 1.03, nEdge); nWet = clamp(vWet, 0., 1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n vec3 nT = vNM * nBump; nT /= max(length(nT), 0.02); normal = normalize(normal + (nT - normal * dot(nT, normal)) * 0.115 * nFar);')
      .replace('#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal = normalize(nonPerturbedNormal + (nT - nonPerturbedNormal * dot(nT, nonPerturbedNormal)) * mix(0.075, 0.045, nWet) * nFar);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.68, 0.50, nWet);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n float nOpen = clamp(1.0 + min(vWet, 0.0) * 1.15, 0.0, 1.0); material.clearcoat = mix(0.06, 0.34, nWet) * mix(0.35, 1.0, nEdge) * nOpen; material.specularF90 *= nOpen * mix(0.22, 1.0, nWet); material.specularColor *= nOpen; material.specularColorBlended *= nOpen; material.clearcoatRoughness = mix(0.50, 0.27, nWet);');
  };
  return { name: 'nose', bone: 'head', jaw: 0, lid: 0, position: P, normal: N, index, color: c, extra: { aWet: [w, 1] }, material: mat, cast: true };
}
