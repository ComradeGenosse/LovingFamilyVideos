// Koba's mouth: Prana's, with pinker gums (photograph of him smiling)
import { mouthPieces as pieces } from 'base:mouth.js';
export * from 'base:mouth.js';
export function mouthPieces() { const o = pieces(); for (const p of o.pieces) if (/^gum/.test(p.name)) for (let i = 0; i < p.color.length; i += 3) { p.color[i] = Math.min(1, p.color[i] * 1.55 + 0.02); p.color[i + 1] = p.color[i + 1] * 1.35; p.color[i + 2] = p.color[i + 2] * 1.40; } return o; }
