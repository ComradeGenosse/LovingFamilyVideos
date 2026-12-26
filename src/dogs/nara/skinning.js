// Which bones each point of Nara's skin follows. She sits and lies, so her skin has to bend far further than Prana's: every joint is a wide, soft hinge.
import * as H from './head.js';
import { modelled, LEG, TOE, stretched } from './body.js';
import { JOINTS } from './frame.js';
import { groups, soften, alongNeck } from './coat.js';
import { sstep } from '../../sdf.js';
const Z = (n) => JOINTS[n][1][2], unit = (a, b) => { const l = Math.hypot(a, b) || 1; return [a / l, b / l]; };
// a leg from the side: joints [y, z]; beyond which joint does a point lie? Each joint is a plane halfway between the two bones it joins; soft over +- h
const hinge = (A, J, B, h) => { const u = unit(J[0] - A[0], J[1] - A[1]), v = unit(B[0] - J[0], B[1] - J[1]), n = unit(u[0] + v[0], u[1] + v[1]); return (y, z) => sstep(-h, h, (y - J[0]) * n[0] + (z - J[1]) * n[1]); };
const F = LEG.front, B = LEG.hind, BEND = [TOE.bend[0], stretched(TOE.bend[1])], ELBOW = hinge(F.a, [0.150, 0.130], F.c, 0.030), WRIST = hinge(F.b, F.c, [0.026, F.paw], 0.020), KNEE = hinge(B.a, B.b, B.c, 0.036), HOCK = hinge(B.b, B.c, BEND, 0.022), TOES = hinge(B.c, BEND, [0.020, BEND[1] + 0.05], 0.018);
export function weights(x, y, z, NAMES) {
  const d = groups(x, y, modelled(z)), o = {}, add = (b, v) => { if (v > 0) o[b] = (o[b] || 0) + v; }, [hx, hy, hz] = H.toEU(x, y, z), ax = Math.abs(hx), s = x >= 0 ? 'L' : 'R';
  const least = (...k) => Math.min(...k.map((q) => d[q] ?? 9)), body = least('torso', 'neck', 'head', 'earL', 'earR'), fore = least('sh' + s, 'el' + s, 'wr' + s), hind = least('hp' + s, 'kn' + s, 'hk' + s) - 0.032 * sstep(0.02, 0.08, Math.abs(x)) * sstep(0.42, 0.30, y) /* the whole haunch goes with the thigh, not with the rump */, near = sstep(-0.035, 0.035, Math.abs(x)), o2 = s === 'L' ? 'R' : 'L', e = (v, t) => Math.exp(-(v - Math.min(body, fore, hind)) / t);
  const low = sstep(0.435, 0.350, y), wb = e(body, 0.026), wf = fore < 8 ? low * e(fore, 0.022) : 0, wh = hind < 8 ? low * e(hind, 0.032) : 0, n = wb + wf + wh; // where a leg grows out of the body the skin goes along with both
  const both = (k, v) => { add(k + s, v * near); add(k + o2, v * (1 - near)); }; // along the middle line left and right leg share the skin, so it does not tear there
  if (wf > 0) { const q = wf / n, a = ELBOW(y, z), b = a * WRIST(y, z); both('sh', q * (1 - a)); add('el' + s, q * (a - b)); add('wr' + s, q * b); }
  if (wh > 0) { const q = wh / n, a = KNEE(y, z), b = a * HOCK(y, z), c = b * TOES(y, z); both('hp', q * (1 - a)); add('kn' + s, q * (a - b)); add('hk' + s, q * (b - c)); add('ht' + s, q * c); }
  const D = {}; for (const k of ['head', 'earL', 'earR']) if (d[k] !== undefined) D[k] = d[k] + 0.12 * (1 - sstep(0.36, 0.47, y) * sstep(0.12, 0.20, z)); /* groups() knows the head only above and in front of a certain line: fade in from there */ D.torso = Math.min(d.torso ?? 9, d.neck); const w = soften(D, 0.018), g = wb / n;
  for (const k in w) {
    const v = g * w[k];
    if (k === 'torso') { // trunk and neck are one tube: which joint moves a point follows from how far along it lies, not from which form it was sculpted with, so throat and bib give way evenly when she stretches or throws back her head
      const t = alongNeck(y, z), front = sstep(-0.02, 0.10, (z - 0.110) * 0.68 - (y - 0.400) * 0.73) /* 0 along the nape, 1 along the throat */, free = sstep(-0.06, 0.06, z), nk = free * (1 - sstep(0.42 + 0.26 * front, -0.10 + 0.10 * front, t)), h = nk * sstep(0.55, 1.15, t), r = v * (1 - nk);
      add('head', v * h); add('neck', v * (nk - h));
      const l = sstep(Z('loin') - 0.10, Z('loin') + 0.10, z), p = Math.min(l, sstep(Z('spine') - 0.11, Z('spine') + 0.11, z)), c = Math.min(p, sstep(Z('chest') - 0.12, Z('chest') + 0.09, z)); add('hips', r * (1 - l)); add('loin', r * (l - p)); add('spine', r * (p - c)); add('chest', r * c); }
    else if (k === 'earL' || k === 'earR') { const e2 = k.slice(3), q = H.earCoords(ax, hy, hz)[1], t = sstep(0.30, 0.78, q), b = sstep(-0.06, 0.20, q); add('head', v * (1 - b)); add('earTip' + e2, v * b * t); add('ear' + e2, v * b * (1 - t)); }
    else add(k, v);
  }
  const top = Object.entries(o).filter((q) => q[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4); let t = 0; for (const q of top) t += q[1]; return top.map(([b, v]) => [NAMES.indexOf(b), v / t]);
}
