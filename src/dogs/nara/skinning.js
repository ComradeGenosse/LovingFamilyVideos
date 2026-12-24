// Which bones each point of Nara's skin follows. Started as a copy of weights() in ../../coat.js; places that differ are marked NARA.
import * as H from './head.js';
import { modelled } from './body.js';
import { groups, soften, alongNeck } from './coat.js';
import { sstep } from '../../sdf.js';
export function weights(x, y, z, NAMES) {
  z = modelled(z);
  const w = soften(groups(x, y, z), 0.013), o = {}, add = (b, v) => { if (v > 0) o[b] = (o[b] || 0) + v; }, [hx, hy, hz] = H.toEU(x, y, z), ax = Math.abs(hx);
  for (const k in w) {
    if (k === 'torso') { const a = sstep(-0.02, -0.24, z), c = sstep(-0.10, 0.12, z) * (1 - a); add('hips', w[k] * a); add('chest', w[k] * c); add('spine', w[k] * (1 - a - c)); }
    else if (k === 'neck') { const t = alongNeck(y, z), h = sstep(0.55, 1.10, t), c = sstep(0.42, -0.10, t); add('head', w[k] * h); add('chest', w[k] * c); add('neck', w[k] * (1 - h - c)); }
    else if (k === 'earL' || k === 'earR') { const s = k.slice(3), v = H.earCoords(ax, hy, hz)[1], t = sstep(0.30, 0.78, v), b = sstep(-0.06, 0.20, v); add('head', w[k] * (1 - b)); add('earTip' + s, w[k] * b * t); add('ear' + s, w[k] * b * (1 - t)); }
    else add(k, w[k]);
  }
  const top = Object.entries(o).filter((e) => e[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 4); let s = 0; for (const t of top) s += t[1]; return top.map(([b, v]) => [NAMES.indexOf(b), v / s]);
}
