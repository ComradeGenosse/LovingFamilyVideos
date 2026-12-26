// Nara's mouth: Prana's, darker, and her small front teeth stay behind the lip (smile_front: hardly a tooth to be seen, dark pink tongue)
import { mouthPieces as pieces, makeTongue as tongue } from 'base:mouth.js';
import { sstep, mix } from '../../sdf.js';
import { EU } from './head.js';
export * from 'base:mouth.js';
export function mouthPieces() {
  const o = pieces(); for (const p of o.pieces) { const low = p.name === 'teethLow' ? 0.078 : p.name === 'gumLow' ? 0.022 : 0; if (/^gum/.test(p.name)) for (let i = 0; i < p.color.length; i++) p.color[i] *= 0.40; if (low) for (let i = 1; i < p.position.length; i += 3) p.position[i] -= low * EU; if (/^teeth/.test(p.name)) for (let i = 0; i < p.color.length; i++) p.color[i] *= 0.74; } return o;
}
// her tongue is as narrow as her jaw, or it would come through the skin beside the chin; its back lies in the dark
export function makeTongue(...a) {
  const t = tongue(...a), g = t.mesh.geometry, set = t.set, n = g.attributes.position.count, c = g.attributes.color.array, uv = g.attributes.aUV.array; t.mesh.material.color.multiplyScalar(0.50); t.mesh.material.color.g *= 0.90; t.mesh.material.color.b *= 0.86; Object.assign(t.mesh.material, { roughness: 0.62, clearcoat: 0.12, specularIntensity: 0.30 }); t.mesh.material.userData.env = 0.30;
  for (let i = 0; i < n; i++) { const k = mix(0.30, 1, sstep(0.36, 0.86, uv[i * 2])); for (let e = 0; e < 3; e++) c[i * 3 + e] *= k; }
  t.set = (out, sway = 0, opened = 0, curl = 0, wide = 0) => { // the upper side fills the jaw from lip to lip, the underside keeps clear of its walls
    set(out, sway, opened, curl, wide); const p = g.attributes.position.array, o = sstep(0.05, 0.60, opened); for (let i = 0; i < n; i++) { const top = i < n / 2; p[i * 3] *= 1 - (top ? 0.06 : 0.34) * o; if (top) p[i * 3 + 1] += 0.020 * EU * o * sstep(0.30, 0.60, uv[i * 2]); } g.computeVertexNormals(); }; t.set(0); return t;
}
