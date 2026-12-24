// Koba's nose: Prana's leather, blacker and wetter, so it sparkles where hers only shines (smiling photograph)
import { nosePiece as piece } from 'base:nose.js';
const SWAP = [
  ['material.clearcoat = mix(0.05, 0.26, nWet)', 'material.clearcoat = mix(0.08, 0.70, nWet)'], ['material.clearcoatRoughness = mix(0.50, 0.27, nWet)', 'material.clearcoatRoughness = mix(0.42, 0.17, nWet)'],
  ['mix(0.150, 0.105, nWet) * nFar', 'mix(0.20, 0.26, nWet) * nFar'], ['material.specularF90 *= nOpen * mix(0.22, 1.0, nWet)', 'material.specularF90 *= nOpen * mix(0.22, 0.70, nWet)'],
];
export function nosePiece() {
  const o = piece(), f = o.material.onBeforeCompile; for (let i = 0; i < o.color.length; i++) o.color[i] *= 0.62;
  o.material.onBeforeCompile = (s) => { f(s); for (const [a, b] of SWAP) { if (!s.fragmentShader.includes(a)) throw new Error('nose shader changed'); s.fragmentShader = s.fragmentShader.replace(a, b); } }; return o;
}
