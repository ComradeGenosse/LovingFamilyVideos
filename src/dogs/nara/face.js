// Nara's facial muscles: Prana's (../../face.js) with a narrow lower jaw when she opens her mouth, black lips that hardly roll out, and hardly any tuck of the jaw when it is shut:
// in all her side photographs (in_arms_34, couch_sleep_right, sit_mexican_rug) the lower lip and the chin show below the upper lip.
import { muscles as hers } from 'base:face.js';
import { clamp, sstep } from '../../sdf.js';
export * from 'base:face.js';
export function muscles(s) {
  const L = hers({ ...s, lop: s.lop === undefined || s.lop === 0.16 ? 0.04 : s.lop }), open = sstep(0.02, 0.30, clamp(s.jaw, 0, 1.2)); L.slim = 1.05 * open; L.rollL *= 0.40; L.rollR *= 0.40; L.lipLow *= 0.35; L.chinIn *= 0.50; L.gumIn *= 0.70; return L;
}
