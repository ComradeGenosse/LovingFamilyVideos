// Nara's skeleton. Started as a copy of Prana's ../../frame.js; places that differ are marked NARA.
// Prana's skeleton (resting joint positions, facing +Z, +X is her left) and where her collar sits.
import * as H from './head.js';
import { hp } from './head.js';
import { LEG, TOE, stretched } from './body.js';
import { mix, sstep } from '../../sdf.js';
import { COLLAR_ON } from './config.js';
const earAt = (S, v) => hp([S * (H.EAR.O[0] + H.EAR.V[0] * v), H.EAR.O[1] + H.EAR.V[1] * v, H.EAR.O[2] + H.EAR.V[2] * v - 0.10]);
// NARA: her trunk bends in four places instead of three (loin is new) and close to the spine, so that the back keeps its length and the belly folds when she sits; the hind toes (ht) stay flat while the foot lies down behind them
export const JOINTS = {
  hips: [null, [0, 0.372, stretched(-0.285)]], spine: ['loin', [0, 0.385, stretched(-0.085)]], chest: ['spine', [0, 0.375, 0.075]],
  neck: ['chest', [0, 0.425, 0.135]], head: ['neck', hp([0, -0.15, -1.08])], jaw: ['head', hp(H.TMJ)],
  earL: ['head', earAt(1, 0)], earR: ['head', earAt(-1, 0)], earTipL: ['earL', earAt(1, 0.50)], earTipR: ['earR', earAt(-1, 0.50)], tail: ['hips', [0, 0.385, stretched(-0.365)]],
};
for (const [s, S] of [['L', 1], ['R', -1]]) {
  JOINTS['sh' + s] = ['chest', [S * LEG.front.x, ...LEG.front.a]]; JOINTS['el' + s] = ['sh' + s, [S * LEG.front.x, ...LEG.front.b]]; JOINTS['wr' + s] = ['el' + s, [S * LEG.front.x, ...LEG.front.c]];
  JOINTS['hp' + s] = ['hips', [S * LEG.hind.x, ...LEG.hind.a]]; JOINTS['kn' + s] = ['hp' + s, [S * LEG.hind.x, ...LEG.hind.b]]; JOINTS['hk' + s] = ['kn' + s, [S * LEG.hind.x, ...LEG.hind.c]];
}
JOINTS.loin = ['hips', [0, 0.385, stretched(-0.185)]]; for (const [s, S] of [['L', 1], ['R', -1]]) JOINTS['ht' + s] = ['hk' + s, [S * LEG.hind.x, TOE.bend[0], stretched(TOE.bend[1])]]; // the new ones last: the numbers of the others stay as they were
export const NAMES = Object.keys(JOINTS);
export const COLLAR = { at: [0, 0.472, 0.194], axis: [0, 0.800, 0.600] }; // low on the neck, under the ruff, as in the photographs
export const underBand = (p, n) => { if (!COLLAR_ON) return 1; /* NARA */ const { at, axis } = COLLAR, s = (p[1] - at[1]) * axis[1] + (p[2] - at[2]) * axis[2]; if (Math.abs(s) > 0.06 || p[1] < 0.33) return 1; const f = n[2] * 0.80 - n[1] * 0.60; return 1 - 0.55 * sstep(0.74, 0.93, f) * (s < 0 ? sstep(-0.032, -0.0135, s) : sstep(0.026, 0.0125, s)); }; // the band keeps light from the fur it lies on
export const nearCollar = (p, n) => { if (!COLLAR_ON) return 1; /* NARA */ // fur is pressed flat under the band; from above it falls back over it, leaving the band clear only at the throat
  const { at, axis } = COLLAR, s = (p[1] - at[1]) * axis[1] + (p[2] - at[2]) * axis[2]; if (Math.abs(s) > 0.11 || p[1] < 0.33) return 1; const f = n[2] * 0.80 - n[1] * 0.60, throat = sstep(0.70, 0.98, f), flat = mix(0.92, 0.22, sstep(0.52, 0.84, f));
  return s > 0 ? mix(flat, 1, sstep(0.0112, mix(0.0170, 0.060, throat), s)) : mix(flat, 1, sstep(-0.0160, -0.032, s)); };
