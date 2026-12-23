// Prana's skeleton (resting joint positions, facing +Z, +X is her left) and where her collar sits.
import * as H from './head.js';
import { hp } from './head.js';
import { LEG, stretched } from './body.js';
import { mix, sstep } from './sdf.js';
const earAt = (S, v) => hp([S * (H.EAR.O[0] + H.EAR.V[0] * v), H.EAR.O[1] + H.EAR.V[1] * v, H.EAR.O[2] + H.EAR.V[2] * v - 0.10]);
export const JOINTS = {
  hips: [null, [0, 0.315, stretched(-0.26)]], spine: ['hips', [0, 0.325, stretched(-0.08)]], chest: ['spine', [0, 0.325, 0.10]],
  neck: ['chest', [0, 0.425, 0.135]], head: ['neck', hp([0, -0.15, -1.08])], jaw: ['head', hp(H.TMJ)],
  earL: ['head', earAt(1, 0)], earR: ['head', earAt(-1, 0)], earTipL: ['earL', earAt(1, 0.50)], earTipR: ['earR', earAt(-1, 0.50)], tail: ['hips', [0, 0.375, stretched(-0.385)]],
};
for (const [s, S] of [['L', 1], ['R', -1]]) {
  JOINTS['sh' + s] = ['chest', [S * LEG.front.x, ...LEG.front.a]]; JOINTS['el' + s] = ['sh' + s, [S * LEG.front.x, ...LEG.front.b]]; JOINTS['wr' + s] = ['el' + s, [S * LEG.front.x, ...LEG.front.c]];
  JOINTS['hp' + s] = ['hips', [S * LEG.hind.x, ...LEG.hind.a]]; JOINTS['kn' + s] = ['hp' + s, [S * LEG.hind.x, ...LEG.hind.b]]; JOINTS['hk' + s] = ['kn' + s, [S * LEG.hind.x, ...LEG.hind.c]];
}
export const NAMES = Object.keys(JOINTS);
export const COLLAR = { at: [0, 0.472, 0.194], axis: [0, 0.800, 0.600] }; // low on the neck, under the ruff, as in the photographs
export const underBand = (p, n) => { const { at, axis } = COLLAR, s = (p[1] - at[1]) * axis[1] + (p[2] - at[2]) * axis[2]; if (Math.abs(s) > 0.06 || p[1] < 0.33) return 1; const f = n[2] * 0.80 - n[1] * 0.60; return 1 - 0.62 * sstep(0.74, 0.93, f) * (s < 0 ? sstep(-0.030, -0.0115, s) : sstep(0.024, 0.0105, s)); }; // the band keeps light from the fur it lies on
export const nearCollar = (p, n) => { // fur is pressed flat under the band; from above it falls back over it, leaving the band clear only at the throat
  const { at, axis } = COLLAR, s = (p[1] - at[1]) * axis[1] + (p[2] - at[2]) * axis[2]; if (Math.abs(s) > 0.11 || p[1] < 0.33) return 1; const f = n[2] * 0.80 - n[1] * 0.60, throat = sstep(0.70, 0.98, f), flat = mix(0.92, 0.22, sstep(0.52, 0.84, f));
  return s > 0 ? mix(flat, 1, sstep(0.0090, mix(0.0150, 0.052, throat), s)) : mix(flat, 1, sstep(-0.0140, -0.030, s)); };
