// Nara's long hair: where it grows, how long it is, which way it falls, how it waves, gathers and shines. It lies over a shorter undercoat (coat.js) and is laid over her body
// anew in every frame by native/long.c. Lengths in units of the model: 0.1 is 2.5 inches. Places are given relative to parts of the body, so they stay where they belong when
// her shape changes. What decides the look, read off walk_behind, sit_mexican_rug, window_left, couch_sleep_right and smile_front:
//   flanks       long, straight, combed, hardly any separate locks, one soft wide sheen; only the hem breaks into points
//   back         a band a hand wide from the withers to the rump: crimped waves that stand up a little
//   bib, ruff    long soft pointed locks, slightly wavy;  ears: wisps, pale ones over dark red ones;  forearms: long curved feathers;  behind: fluffy trousers
import * as H from './head.js';
import { G, evalGroup, stretched } from './body.js';
import { alongNeck } from './coat.js';
import { thighFront } from './marks.js';
import { clamp, mix, sstep } from '../../sdf.js';
export const UNDER = 0.021;                       // the longest undercoat where long hair covers it
/* size of the locks: 0 = 26 mm, 1 = 17, 2 = 10, 3 = 34 (thousandths of a unit, SIZE in long.c); they are about three times as long */
const LINE = 0.060;                               // from crest to crest of the waves on her back: there neighbouring locks wave together
// len: length · lift: how steeply it leaves the skin · fall: how soon it turns down · over: thickness of the coat, per length of hair · flex: how loosely it swings · dens: how many
// clump: how much it gathers into locks · flow: how far its direction wanders (radians) · wl: wave length · wave: height of the wave, share of its length · pale, dark: share of pale and dark strands
// high: how far locks stand above one another · tip: how much paler toward the end · sheen
// step: 1 = every lock waves for itself, 0 = neighbours wave together, crest beside crest · crimp: height of the wave, as a share of its way to the side · fly: share of single hairs that belong to no lock · fine: thickness of a hair · rag: how unequal in length its locks are
const USUAL = { step: 1, crimp: 0.40, fly: 0.022, fine: 1, rag: 0 };
const FLANK = { lift: 0.24, fall: 0.40, over: 0.140, flex: 0.9, dens: 1.05, clump: 0.24, flow: 0.070, wl: 0.100, wave: 0.008, pale: 0.10, dark: 0.14, high: 0.020, tip: 0.08, sheen: 0.72, size: 3 };
const HEM = { ...FLANK, clump: 0.60, flow: 0.090, wave: 0.020, pale: 0.20, dark: 0.02, high: 0.026, tip: 0.55, sheen: 0.60, size: 0 };
const BACK = { lift: 0.24, fall: 0.22, over: 0.110, flex: 0.8, dens: 1.10, clump: 0.56, flow: 0.260, wl: LINE, wave: 0.076, pale: 0.10, dark: 0.02, high: 0.007, tip: 0.42, sheen: 0.62, size: 1, step: 0.70, crimp: 0.42 };
const BIB = { lift: 0.55, fall: 0.40, over: 0.190, flex: 1.0, dens: 1.15, clump: 0.64, flow: 0.420, wl: 0.140, wave: 0.080, pale: 0.03, dark: 0.02, high: 0.028, tip: 0.18, sheen: 0.45, size: 1, fly: 0.08, fine: 0.80, rag: 0.46 };
const RUFF = { lift: 0.56, fall: 0.44, over: 0.210, flex: 1.0, dens: 1.00, clump: 0.74, flow: 0.200, wl: 0.105, wave: 0.032, pale: 0.12, dark: 0.18, high: 0.036, tip: 0.16, sheen: 0.65, size: 0 };
const FEATHER = { lift: 1.00, fall: 0.60, over: 0.060, flex: 1.2, dens: 1.10, clump: 0.95, flow: 0.420, wl: 0.180, wave: 0.080, pale: 0.00, dark: 0.00, high: 0.040, tip: 0.00, sheen: 0.45, size: 1, fly: 0.04, fine: 0.90, rag: 0.20 };
const HOCK = { lift: 1.10, fall: 0.22, over: 0.100, flex: 0.6, dens: 1.00, clump: 0.70, flow: 0.320, wl: 0.085, wave: 0.075, pale: 0.50, dark: 0.02, high: 0.006, tip: 0.30, sheen: 0.50, size: 2 };
const TROUSERS = { lift: 0.58, fall: 0.44, over: 0.180, flex: 0.9, dens: 1.10, clump: 0.56, flow: 0.120, wl: 0.100, wave: 0.020, pale: 0.16, dark: 0.01, high: 0.032, tip: 0.34, sheen: 0.40, size: 0 };
const TUFT = { lift: 0.70, fall: 0.40, over: 0.300, flex: 0.9, dens: 1.50, clump: 0.40, flow: 0.030, wl: 0.120, wave: 0.006, pale: 0.05, dark: 0.16, high: 0.034, tip: 0.08, sheen: 0.72, size: 3 };
const WISP = { lift: 0.54, fall: 0.10, over: 0.020, flex: 1.2, dens: 0.95, clump: 0.93, flow: 0.120, wl: 0.150, wave: 0.016, pale: 0.26, dark: 0.26, high: 0.030, tip: 0.10, sheen: 0.70, size: 1 };
const CHEEK = { lift: 0.60, fall: 0.13, over: 0.125, flex: 0.9, dens: 1.65, clump: 0.32, flow: 0.145, wl: 0.120, wave: 0.012, pale: 0.18, dark: 0.05, high: 0.010, tip: 0.12, sheen: 0.45, size: 1, fine: 0.74 };
const EDGE = { lift: 0.42, fall: 0.12, over: 0.085, flex: 0.8, dens: 2.10, clump: 0.16, flow: 0.100, wl: 0.120, wave: 0.008, pale: 0.04, dark: 0.02, high: 0.005, tip: 0.00, sheen: 0.32, size: 2, fine: 0.57 }; // where it begins it lies flat and looks like the short coat beside it
/* where the long hair of the cheeks and temples begins: distance forward for each height on the head, from the jaw up to the foot of the ear (macro_front, smile_front). In front of it the short coat grows longer toward this line, see coat.js */
export const CHEEKLINE = H.pchip([-1.10, -0.80, -0.55, -0.30, -0.10, 0.10, 0.30, 0.45], [-0.12, -0.19, -0.31, -0.42, -0.51, -0.56, -0.59, -0.60]);
const blend = (a, b, t) => { if (t <= 0) return a; if (t >= 1) return b; const o = {}; for (const k in { ...USUAL, ...a }) o[k] = k === 'size' ? (t > 0.5 ? b : a).size : mix(a[k] ?? USUAL[k], b[k] ?? USUAL[k], t); return o; };
export function longHair(c) { // c: what coat() knows about this place. Returns the LD numbers of long.c, or nothing where no long hair grows
  const { x, y, z, n, hx, hy, hz, ax, sg, n1, n2, w, comb: lie } = c, S = (...k) => k.reduce((s, i) => s + (w[i] || 0), 0), X = Math.abs(x);
  const o = { len: 0, lift: 0, fall: 0, over: 0, flex: 0, dens: 0, clump: 0, flow: 0, wl: 0, wave: 0, pale: 0, dark: 0, high: 0, tip: 0, sheen: 0, step: 0, crimp: 0, fly: 0, fine: 0, rag: 0 }, comb = [0, 0, 0]; let q0 = 0, size = 0, best = 0;
  const grow = (q, len, dir, p) => { if (q < 0.004 || len < 0.012) return; q0 += q; o.len += q * len; const l = Math.hypot(...dir) || 1; for (let i = 0; i < 3; i++) comb[i] += (q * dir[i]) / l; for (const k in o) if (k !== 'len') o[k] += q * (p[k] ?? USUAL[k]); if (q > best) { best = q; size = p.size || 0; } };
  const up = n[1], behind = -n[2]; const feather = 0;
  /* trunk */
  const tail = sstep(0.052, 0.016, evalGroup(G.tail, x, y, z)); // the red tuft over the root of the tail
  { const q = S('torso') * (1 - tail), band = sstep(0.104, 0.052, X + 0.014 * n1) * sstep(0.10, 0.60, up), front = sstep(0.12, 0.20, z) * sstep(0.0, 0.5, n[2] + 0.15), low = sstep(0.20, -0.45, up), belly = sstep(-0.55, -0.90, up), rear = sstep(0.30, 0.75, behind) * sstep(-0.28, -0.34, z);
    const out = mix(0.10, 0.98, sstep(0.012, 0.088, X + 0.010 * n1)), top = sstep(0.15, 0.85, up), dir = [sg * mix(0.12, out, top), mix(-1, -0.25, top), mix(-0.36, -1, top)], down = [x * 1.6, -1, 0.02];
    let p = blend(FLANK, HEM, low), len = mix(mix(0.166, 0.110, top), mix(0.172, 0.222, sstep(0.270, 0.220, y)), low); len = mix(len, 0.085, belly); p = blend(p, BACK, band); len = mix(len, 0.094, band);
    p = blend(p, blend(BIB, { ...BIB, clump: 0.88, dens: 0.70, fall: 0.60 }, sstep(0.260, 0.180, y)), front); len = mix(len, mix(0.125, 0.172, sstep(0.17, 0.30, y)), front); p = blend(p, TROUSERS, rear); len = mix(len, 0.135, rear);
    const arch = sstep(-0.075, 0.025, z + 0.020 * n1) * sstep(0.215, 0.180, z) * sstep(0.045, 0.070, X); len = mix(len, Math.min(len, Math.max(0.030, 1.05 * (y - mix(0.200, 0.232, sstep(0.150, 0.090, z))))), arch * sstep(0.240, 0.268, y)); if (z < 0.12) p = { ...p, rag: Math.max(p.rag ?? 0, 0.45 * arch) }; // over the front leg it ends above the elbow, so the feathers of the forearm hang free; what grows lower hangs behind them
    if (z > 0.02) p = { ...p, dens: p.dens * sstep(0.028, 0.056, len) }; grow(q, len, [0, 1, 2].map((i) => mix(mix(dir[i], down[i], front), [x * 1.2, -1, -0.10][i], rear)), p); }
  /* over the root of the tail one thick red tuft swings to her right and falls, like a comma */
  grow(Math.max(S('tail'), tail * S('torso', 'hpL', 'hpR')), 0.118, [-1, mix(0.30, 0.05, sstep(0.01, -0.03, x)), -0.42], TUFT);
  /* neck: the ruff; at the throat and the chest it is the bib */
  { const q = S('neck'), nape = sstep(0.10, 0.75, up * 0.70 - n[2] * 0.72), throat = sstep(0.05, 0.65, n[2]) * sstep(0.45, -0.1, up), jaw = sstep(-0.40, 0.02, hz) * sstep(-1.55, -1.12, hy), t0 = alongNeck(y, z), high = throat * sstep(0.35, 0.95, t0); // the short hair under her jaw runs smoothly into the bib, which starts below the corner of the mouth (profile_right_backlit)
    const over = sstep(0.050, 0.085, x) * sstep(0.215, 0.170, z) * sstep(0.60, 0.35, t0), long = mix(mix(mix(0.142, 0.116, nape), 0.172, throat), 0.060, jaw);
    grow(q, mix(long, Math.min(long, Math.max(0.050, 1.1 * (y - 0.330))), over), [x * mix(2.8, mix(2.6, 14, high), throat), mix(-0.95, -1, throat), mix(-0.42, mix(0.02, -0.20, jaw), throat)], blend(blend(blend(RUFF, { ...RUFF, wave: 0.060, flow: 0.26, tip: 0.32, size: 1 }, nape), BIB, throat), { ...BIB, lift: 0.52, high: 0.008, clump: 0.34, dens: 1.50 * sstep(0.06, -0.10, hz), rag: 0.60, size: 1 }, jaw)); }
  /* legs: smooth over the shoulder, feathers behind the forearm, trousers */
  { const arm = S('shL', 'shR'), fore = S('elL', 'elR'), wrist = S('wrL', 'wrR'), back = sstep(0.05, 0.70, behind), end = mix(0.206, 0.246, sstep(0.150, 0.100, z)) + 0.010 * n1; // the red of the upper arm ends at the elbow, higher behind than in front (sit_mexican_rug)
    grow(arm, Math.min(mix(0.096, 0.115, back), Math.max(0.020, 1.05 * (y - end))), [0.10 * sg, -1, -0.24], { ...FLANK, clump: 0.42, flow: 0.080, dens: sstep(0.024, 0.050, 1.05 * (y - end)) * (1 - 0.9 * sstep(0.25, 0.70, c.W) * sstep(0.310, 0.270, y)) * sstep(-0.70, -0.10, n[0] * sg) * (1 - 0.95 * sstep(0.160, 0.190, z) * sstep(0.320, 0.280, y)) /* no lone red lock over the white of her chest */, high: mix(0.022, 0.010, sstep(0.285, 0.185, y)), rag: 0.40 * sstep(0.300, 0.230, y), size: 0 });
    /* feathers: from the back edge of the leg, from above the elbow down to the wrist, long thin wisps that start backward, bow down and hang; white, single ones at the elbow darker */
    const edge = sstep(0.12, 0.62, behind) * sstep(-0.80, -0.30, n[0] * sg), high = sstep(0.090, 0.185, y), q = Math.max(fore, arm * sstep(0.262, 0.236, y), wrist * sstep(0.030, 0.052, y)) * edge;
    if (q > 0.004) { const D = [mix(0.10, 0.32, high) * sg, mix(-0.92, -0.42, high), mix(-0.50, -0.84, high)], L = Math.hypot(...D), u = clamp((D[0] * n[0] + D[1] * n[1] + D[2] * n[2]) / L, 0.10, 0.93); /* all start the same way, whichever way the skin faces there: that keeps a wisp together */
      grow(q * 1.5, mix(0.058, 0.215, sstep(0.050, 0.150, y)), D, { ...FEATHER, lift: u / Math.sqrt(1 - u * u), fall: mix(0.70, 0.95, high) }); const t = clamp(1.6 * q), s = 0.42 * t * sstep(0.140, 0.225, y); c = { ...c, T: c.T.map((v, i) => mix(v, [0.520, 0.390, 0.300][i], t)), Wc: c.Wc.map((v, i) => v * mix(1, [1, 0.965, 0.890][i], t)), W: mix(c.W, 1 - s, t) }; }
    const hip = S('hpL', 'hpR'), fore2 = thighFront(y, z, n), rear = sstep(0.10, 0.75, behind), knee = S('knL', 'knR'), hock = S('hkL', 'hkR'); grow(hip, mix(0.172, 0.140, rear), [0.10 * sg * (1 - rear), -1, mix(-0.40, -0.18, rear)], blend(blend(FLANK, HEM, sstep(0.22, 0.14, y) * (1 - 0.9 * fore2)), TROUSERS, rear));
    grow(knee, mix(0.070, 0.100, rear), [0, -1, -0.30], { ...blend(TROUSERS, FLANK, fore2), lift: mix(0.24, 0.58, rear), over: mix(0.10, 0.18, rear), high: mix(0.012, 0.032, rear), size: 1 }); grow(hock, 0.036 * rear, [0, -1, -0.40], HOCK); }
  /* A fine layer begins behind the cheek pad, then fans down into the ruff (macro_left, sit_mexican_rug). */
  const qh = S('head'), qe = S('earL', 'earR'), reach = 0.150 + 0.030 * n1, before = q0; let red = 0;
  if (qh > 0) { const e = CHEEKLINE(hy) - hz + 0.05 * n1 + 0.02 * n2, t = sstep(0.02, 0.46, e), side = sstep(0.46, 0.58, ax) * sstep(-1.15, -0.95, hz), high = sstep(-0.02, 0.26, hy), hang = sstep(-0.16, -0.02, hy + 0.03 * n2) * sstep(0.54, 0.44, hy) * side * sstep(-0.006, 0.030, H.earPit(ax, hy, hz)) /* not out of the hollow */ * sstep(-0.55, -0.80, hz + 0.05 * n1 + 0.03 * n2), on = sstep(0.30, 0.12, hy) * (hy > 0 ? side : 1) * (1 - hang);
    /* Taper the number of fine hairs across the join. Cutting all the guides short here
       makes a hard ledge where the first row of long hair clears the skin. */
    if (on > 0.02 && e > -0.15) {
      const coat = blend(EDGE, { ...CHEEK, lift: mix(0.42, CHEEK.lift, sstep(0.02, -0.36, hy)), pale: mix(0.06, CHEEK.pale, sstep(0.02, -0.40, hy)) }, t);
      const dir = [sg * mix(0.58, 0.80, t), mix(-0.50, -1, t), mix(-0.90, -0.40, t)];
      grow(qh * on, mix(0.032, 0.116, sstep(0.03, 0.60, e)), dir, { ...coat, dens: coat.dens * sstep(-0.15, 0.29, e) });
    }
    /* the fringe: long wisps, dark red with pale ones among them, rooted in front of and below the opening of the ear. They lie close to the head and hang past the temple and the outer corner of the eye
       (macro_front, smile_front). All of them are long, also where they are few: a guide is pushed clear of the skin by a fixed amount per joint, so a short one, or one on the thin sheet of the ear, turns at
       every joint and comes out as a curl. What is short on the ear (fringe of the edge, hair across the opening) is ordinary coat, see coat.js */
    if (hang > 0.05) { red = mix(0.10, 0.72, sstep(0.10, 0.62, hang)); grow(qh * sstep(0.05, 0.12, hang), reach, [sg * 0.34, -1, mix(0.02, 0.10, high)], { ...WISP, lift: mix(0.30, 0.12, high), fall: mix(0.09, 0.24, high), over: 0.050, pale: 0.34, dark: 0.66 /* tan at the root like the coat around them, dark red toward the tip */, dens: mix(0.35, 1.30, hang) }); } }
  if (qe > 0.02) { // others hang from the back of the ear, where it is thick
    const [s, v, h, rim] = H.earCoords(ax, hy, hz), rear = sstep(0.17, 0.02, v + 0.03 * n2) * sstep(0.004, -0.012, h) * sstep(-0.12, 0.06, s) * sstep(-0.03, -0.09, rim);
    if (rear > 0.08) { red = Math.max(red, 0.35 * sstep(0.08, 0.60, rear)); grow(qe, reach, [sg * 0.45, -1, -0.35], { ...WISP, pale: 0.24 + 0.30 * sstep(0.03, 0.14, s), dark: 0.36, dens: 0.75 * sstep(0.05, 0.60, rear) }); }
  }
  if ((qe > 0.5 || (qh + qe > 0.5 && hy > 0.12)) && q0 - before < 0.04) return null; /* the crown and the ear are short-haired: nothing strays onto them from the neck */
  if (qe > 0.04 && q0 > 0.05) { o.len = Math.max(o.len, 0.120); o.wave *= 0.3; o.flow *= 0.5; } /* where neck and ear meet, the same: long or nothing */
  if (q0 < 0.05 || o.len < 0.016) return null; for (const k in o) if (k !== 'len') o[k] /= q0; { const l = Math.hypot(...comb) || 1; for (let i = 0; i < 3; i++) comb[i] /= l; }
  const phase = clamp((0.075 - o.wl) / 0.017) * (0.85 * -stretched(z) + 0.50 * X + 0.9 * (0.47 - y)) / LINE; /* where the wave stands: on the back neighbours wave together */
  const e = clamp(qe * 1.6 + qh), tan = c.T.map((t, i) => mix(t, [0.500, 0.285, 0.165][i], qh * sstep(0.36, 0.16, c.T[0]))); /* the dark patch at the corner of her mouth is short hair only */
  /* The first fine strands pick up the tone of the cheek in shade. Leave the ear fringe alone. */
  const deeper = qh * mix(red > 0 ? 0 : 0.46, 0.55, sstep(0.16, 0.60, CHEEKLINE(hy) - hz + 0.06 * n1));
  const T = red > 0 || deeper > 0 ? tan.map((t, i) => mix(t, [0.400, 0.185, 0.090][i], deeper)).map((t, i) => mix(t, [0.285, 0.112, 0.054][i], red * e)) : tan, W = feather > 0 ? c.Wc.map((v, i) => v * mix(1, [1, 0.90, 0.72][i], feather)) : c.Wc; /* the hair that hangs from the ears is deep red, the pale strands lie on it */ return [...comb, o.len, o.lift, o.fall, o.over, o.flex, c.region, o.dens, o.clump, size, o.wave, o.wl, c.W * (1 - e), ...T, ...W, o.pale, o.dark, o.high, phase, o.flow, o.tip, o.sheen, o.step, o.crimp, o.fly, o.fine, o.rag];
}
