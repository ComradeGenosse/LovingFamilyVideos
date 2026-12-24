// Koba's eyes: Prana's, smaller for his head (measured, see measure/koba/warp.py). His iris is so dark a brown that indoors it reads as black and only
// shows amber in full sun; his lids are black-mauve with no pale edge (eight photographs)
import { makeEyes as make, eyePieces as pieces } from 'base:eyes.js';
import { EYE_SIZE } from './head.js';
export * from 'base:eyes.js';
const SWAP = [
  ['vec3(0.0150, 0.0088, 0.0068), vec3(0.0560, 0.0302, 0.0218)', 'vec3(0.0070, 0.0040, 0.0030), vec3(0.0330, 0.0145, 0.0068)'],
  ['vec3(0.050, 0.033, 0.030), vec3(0.190, 0.155, 0.156), eNasal), vec3(0.060, 0.036, 0.036)', 'vec3(0.040, 0.031, 0.029), vec3(0.200, 0.180, 0.172), eNasal), vec3(0.045, 0.032, 0.032)'],
];
export function makeEyes(attach) {
  const o = make(attach); for (const k of ['L', 'R']) { o.eyes[k].ball.scale.setScalar(EYE_SIZE); o.eyes[k].ball.traverse((q) => { for (const m of [].concat(q.material || [])) { const f = m.onBeforeCompile; if (!f || m.userData.koba) continue; m.userData.koba = true; m.onBeforeCompile = (s, r) => { f.call(m, s, r); for (const [a, b] of SWAP) { if (!s.fragmentShader.includes(a)) throw new Error('eye colours not found'); s.fragmentShader = s.fragmentShader.replace(a, b); } }; } }); } return o;
}
export function eyePieces() {
  const o = pieces(); for (const p of o.pieces) { const k = /^lid[LR]$/.test(p.name) ? [0.24, 0.215, 0.225] : /^duct/.test(p.name) ? [0.27, 0.215, 0.225] : null; if (k) for (let i = 0; i < p.color.length; i++) p.color[i] *= k[i % 3]; } { const t = o.wet[2]; t.roughness = 0.20; t.clearcoat = 0.35; t.clearcoatRoughness = 0.16; t.userData.env = 0.16; } /* only a faint wet line along the lower lid */ return o;
}
