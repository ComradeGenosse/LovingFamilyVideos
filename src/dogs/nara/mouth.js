// Nara's mouth: Prana's, darker, and her small front teeth stay behind the lip (smile_front: hardly a tooth to be seen, dark pink tongue)
import { mouthPieces as pieces, makeTongue as tongue } from 'base:mouth.js';
import { EU } from './head.js';
export * from 'base:mouth.js';
export function mouthPieces() {
  const o = pieces(); for (const p of o.pieces) { if (/^gum/.test(p.name)) for (let i = 0; i < p.color.length; i++) p.color[i] *= 0.45; if (p.name === 'teethLow') for (let i = 1; i < p.position.length; i += 3) p.position[i] -= 0.040 * EU; if (/^teeth/.test(p.name)) for (let i = 0; i < p.color.length; i++) p.color[i] *= 0.80; } return o;
}
export function makeTongue(...a) { const t = tongue(...a); t.mesh.material.color.multiplyScalar(0.62); return t; }
