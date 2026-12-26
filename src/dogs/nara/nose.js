// Nara's nose: Prana's leather, blacker (macro_front, macro_34, in_arms_34): deep black with a soft shine, greyer only at the back edge
import { nosePiece as piece } from 'base:nose.js';
const SWAP = [['material.clearcoat = mix(0.05, 0.26, nWet)', 'material.clearcoat = mix(0.05, 0.34, nWet)'], ['material.clearcoatRoughness = mix(0.50, 0.27, nWet)', 'material.clearcoatRoughness = mix(0.46, 0.24, nWet)'], ['material.specularF90 *= nOpen * mix(0.22, 1.0, nWet)', 'material.specularF90 *= nOpen * mix(0.14, 0.60, nWet)']];
export function nosePiece() {
  const o = piece(), f = o.material.onBeforeCompile; for (let i = 0; i < o.color.length; i++) o.color[i] *= 0.50;
  o.material.onBeforeCompile = (s) => { f(s); for (const [a, b] of SWAP) { if (!s.fragmentShader.includes(a)) throw new Error('nose shader changed'); s.fragmentShader = s.fragmentShader.replace(a, b); } }; return o;
}
