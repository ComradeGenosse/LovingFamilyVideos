// What a dog does with its body, face and ears, worked out from a few lines of direction. The same ways of moving as in the first film (src/timeline.js),
// written so that each dog has its own directions, its own random numbers and its own temperament. Pure functions of time.
import { beat, BPM } from './config.js';
import { clamp, mix, ease, walker } from './walk.js';
export const kf = (K, t) => { if (!K) return 0; if (typeof K === 'number') return K; if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) return mix(K[i - 1][1], K[i][1], ease((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; };
export const pulse = (t, c, w) => { const x = Math.abs(t - c) / w; return x >= 1 ? 0 : 1 - ease(x); };
const T = Math.PI * 2, CAD = BPM / 60, SIM = 240, PRE = 1.2;
const twitch = (t, c) => { const d = t - c; return d < 0 || d > 0.26 ? 0 : Math.sin((d / 0.26) * Math.PI * 3) * (1 - d / 0.26); };

/* dog: { paws, scale, seed, carry: [neck, head] while trotting, bounce, roll, brush: has a long tail, earYaw: how the ears stand at rest, smile: at rest }
   takes: [{ from, to (beats), path(t) -> [x, z, yaw], speed(t) 0…1, gaits, plus directions as keyframes [[beat, value], …]:
     turn, nod, roll, neck (head: left +, down +, toward the left shoulder…, reach forward), happy, ear (+ = swept back), earOut, browL, browR, squint, lookX, lookY, frown,
     wag (how much), wagHz, tailUp, tailCurl, tailYaw, shift, bow, bob, sway; and moments: blinks [[beat, how far]], boofs [beat], sniffs [beat], licks [beat], listen [[beat, side, turn, seconds]], twitches [[beat, side, strength]] }] */
export function actor(dog, takes) {
  const rnd = (n) => { const x = Math.sin((n + dog.seed * 31.7) * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }, wander = (t, k) => { t += dog.seed * 13.7; return Math.sin(t * 1.13 + k * 2.1) * 0.5 + Math.sin(t * 0.47 + k * 5.3) * 0.35 + Math.sin(t * 2.31 + k * 1.7) * 0.15; };
  const list = takes.map((d, n) => {
    const q = { ...d, n, t0: beat(d.from), t1: beat(d.to) }, B = (K) => (Array.isArray(K) ? K.map(([b, ...v]) => [beat(b), ...v]) : K), moment = (L) => (L || []).map((x) => (Array.isArray(x) ? [beat(x[0]), ...x.slice(1)] : beat(x)));
    for (const k of ['turn', 'nod', 'roll', 'neck', 'happy', 'ear', 'earOut', 'browL', 'browR', 'squint', 'lookX', 'lookY', 'frown', 'wag', 'tailUp', 'tailCurl', 'tailYaw', 'shift', 'bow', 'bob', 'sway', 'smile', 'pupil', 'lean']) q[k] = B(d[k]); for (const k of ['blinks', 'boofs', 'sniffs', 'licks', 'listen', 'twitches']) q[k] = moment(d[k]);
    q.speed = d.speed || (() => 0); q.legs = walker({ path: d.path, paws: dog.paws, scale: dog.scale, gaits: d.gaits || [], t0: q.t0 - PRE });
    // the eyes rest on something, then jump to the next thing, arriving before the head does
    const L = []; const big = Array.isArray(q.turn) ? q.turn.slice(1).filter((k, i) => Math.abs(k[1] - q.turn[i][1]) > 0.12).map((k, i, a) => { const at = q.turn.indexOf(k); return q.turn[at - 1][0] - 0.02; }) : []; let t = q.t0 - PRE, i = n * 50; while (t < q.t1 + 1) { const next = big.find((b) => b > t + 0.05), s = 0.42 + 0.80 * rnd(i + 5), e = next && t + s > next - 0.25 ? next : t + s; L.push({ t, dx: 0.075 * (rnd(i * 3 + 1) - 0.5) * 2, dy: 0.055 * (rnd(i * 3 + 2) - 0.5) * 2 }); t = e; i++; } q.looks = L; return q; });
  const gaze = (q, t) => { const L = q.looks; let i = L.length - 1; while (i > 0 && L[i].t > t) i--; const at = (f) => { const g = kf(q.turn, f.t + 0.50) + f.dx, h = kf(q.nod, f.t + 0.50) + f.dy; return [clamp((g - kf(q.turn, t)) / 0.30, -0.8, 0.8), clamp(-(h - kf(q.nod, t)) / 0.30, -0.7, 0.7)]; }, a = at(L[Math.max(0, i - 1)]), b = at(L[i]), u = ease(clamp((t - L[i].t) / 0.050)); return [mix(a[0], b[0], u), mix(a[1], b[1], u)]; };
  const blink = (q, t) => { let m = 0; for (const [c, k = 1] of q.blinks.map((x) => [].concat(x))) { const d = t - c; if (d > -0.085 && d < 0.24) m = Math.max(m, k * (d < 0 ? ease(1 + d / 0.085) : d < 0.03 ? 1 : 1 - ease((d - 0.03) / 0.21))); } return m; };
  const swivel = (q, t, side) => { let v = 0.030 * wander(t * 1.4, side === 'L' ? 1 : 7); for (const [c, s, a, hold] of q.listen) if (s === side) { const d = t - c; if (d > 0 && d < hold + 0.30) v += a * (d < 0.08 ? ease(d / 0.08) : d < 0.08 + hold ? 1 : 1 - ease((d - 0.08 - hold) / 0.22)); } for (const [c, s, k] of q.twitches) if (s === side) v += k * twitch(t, c); return v; };
  const at = (moments, t, w, lead = 0) => moments.reduce((m, c) => Math.max(m, pulse(t, c - lead, w)), 0);

  function raw(q, t) {
    const w = q.speed(t), P = t * CAD, g = (k) => kf(q[k], t), happy = g('happy'), pantWave = Math.sin(t * T * dog.pant + 0.5 * Math.sin(t * 1.7) + dog.seed), calm = Math.sin(t * T * 0.52 + dog.seed * 2), breath = mix(calm, pantWave, happy), [x, z, yaw] = q.path(t), bow = g('bow'), J = dog.bounce;
    const s = { x, z, yaw, walk: w, feet: q.legs.feet(t) };
    const wagA = g('wag'), wagP = T * (q.wagHz || 4.27) * t, wag = wagA * Math.sin(wagP);
    s.bob = g('bob') - 0.006 * w + 0.011 * J * w * Math.cos(2 * T * (P + 0.10)) + 0.0015 * breath * (1 - w) - 0.05 * bow - 0.018 * q.boofs.reduce((m, c) => m + pulse(t, c + 0.10, 0.12), 0);
    s.hipSway = (dog.sway ?? 0.95) * w * Math.sin(T * (P + 0.02)) + g('sway'); s.rear = 0.09 * dog.wiggle * wagA * Math.sin(wagP - 0.4); /* the whole dog used to sway with the tail: seen from the front that was a jitter */ s.roll = 0.030 * w * Math.sin(T * (P + 0.10)); s.pitch = 0.018 * w * Math.sin(2 * T * (P + 0.2)) + 0.30 * bow + g('lean');
    s.spineBend = (dog.bend ?? 0.55) * w * Math.sin(T * (P + 0.25));
    const lick = at(q.licks, t, 0.19), boof = at(q.boofs, t, 0.085), draw = at(q.boofs, t, 0.09, 0.10), sniff = at(q.sniffs, t, 0.07), nod = g('nod');
    s.neckPitch = 0.26 + g('neck') + dog.carry[0] * w - 0.30 * bow; s.headPitch = -0.22 + nod - g('neck') * 0.96 + dog.carry[1] * w - 0.10 * bow + 0.03 * w * Math.sin(2 * T * (P + 0.32)) + 0.10 * boof - 0.12 * draw;
    s.headYaw = g('turn') + 0.03 * w * Math.sin(T * P) + 0.010 * wander(t, 2); s.headRoll = g('roll') - 0.025 * w * Math.sin(T * (P + 0.1)) + 0.012 * wander(t * 0.7, 11);
    // mouth
    const pant = 0.5 + 0.5 * pantWave, open = Math.max(boof * 0.40, lick * 0.21); s.jaw = happy * (0.205 + 0.070 * pant + 0.025 * wander(t, 4)) * (1 - 0.6 * lick) + open; s.puff = 0.9 * draw; s.pant = happy * pant; s.smile = Math.max(dog.smile, happy * (0.58 + 0.05 * wander(t * 0.7, 6)), g('smile')); s.lop = 0.16 + 0.10 * wander(t * 0.55, 9);
    s.tongue = Math.max(happy * (dog.tongue + 0.09 * pant), lick * 1.55); s.lick = lick; s.tongueSway = happy * (0.022 + 0.006 * Math.sin(T * P) * w + 0.008 * wander(t * 0.6, 8)) + lick * 0.05 * Math.sin(t * 30);
    s.squint = g('squint') + 0.12 * happy + 0.3 * boof; s.browL = g('browL') + 0.25 * happy; s.browR = g('browR') + 0.25 * happy; const b = blink(q, t); s.lidL = b; s.lidR = blink(q, t - 0.012);
    const [ex, ey] = gaze(q, t); s.lookX = clamp(g('lookX') + ex, -1, 1); s.lookY = clamp(g('lookY') + ey, -0.9, 0.9); s.pupil = 0.51 + 0.020 * wander(t, 5) + g('pupil'); s.sniff = 0.8 * sniff; s.frown = g('frown');
    s.breath = mix(0.95 * calm, 0.42 * pantWave, happy); s.shift = (1 - w) * (0.35 * wander(t * 0.8, 3) + g('shift'));
    s.tail = wag; if (dog.brush) { s.tailUp = q.tailUp === undefined ? -1 : g('tailUp'); s.tailCurl = q.tailCurl === undefined ? -0.95 : g('tailCurl'); s.tailYaw = q.tailYaw === undefined ? 0.12 : g('tailYaw'); s.tailUp += 0.05 * w * Math.cos(2 * T * (P + 0.3)) + 0.03 * wander(t, 14); s.tailW = [0, 1, 2, 3].map((i) => (wagA * (0.85 + 0.12 * i) + 0.10 * w) * Math.sin(wagP - 0.62 * i) + 0.05 * wander(t * 0.8, 20 + i)); } // the end of the tail comes after its root
    s.earT = g('ear') + 0.28 * at(q.boofs, t, 0.12) + 0.25 * happy * dog.earsBack; s.earO = g('earOut') + 0.10 * happy; s.swivelL = swivel(q, t, 'L'); s.swivelR = swivel(q, t, 'R');
    return s;
  }
  // springy ears, worked out once per take so that any frame can be drawn alone
  for (const q of list) {
    const n = Math.ceil((q.t1 - q.t0 + PRE + 0.1) * SIM) + 2, sim = (q.sim = { eL: [], eR: [], tL: [], tR: [], oL: [], oR: [], gx: [], gz: [] }), st = {}, h = 1 / SIM; for (const k in sim) st[k] = [0, 0]; let p1 = raw(q, q.t0 - PRE), vy0 = 0; st.eL[0] = st.eR[0] = p1.earT; st.oL[0] = st.oR[0] = p1.earO;
    const step = (k, target, w, z, f = 0) => { const s = st[k]; s[1] += (w * w * (target - s[0]) - 2 * z * w * s[1] + f) * h; s[0] += s[1] * h; };
    for (let i = 0; i < n; i++) { const p = raw(q, q.t0 - PRE + i * h), y = p.bob - 0.16 * p.headPitch, y1 = p1.bob - 0.16 * p1.headPitch, vy = (y - y1) / h, ay = clamp((vy - vy0) / h, -14, 14), rv = (p.headRoll - p1.headRoll) / h, tv = clamp((p.headYaw - p1.headYaw) / h, -8, 8); vy0 = vy; p1 = p;
      step('eL', p.earT, 27, 0.42, ay * 7 + 0.0 * tv); step('eR', p.earT, 25.5, 0.42, ay * 7); step('tL', st.eL[0] * 0.35, 21, 0.26, ay * 11 - st.eL[1] * 5); step('tR', st.eR[0] * 0.35, 19.5, 0.26, ay * 11 - st.eR[1] * 5);
      step('oL', p.earO, 23, 0.35, -rv * 26 - ay * 3.0 - tv * 10); step('oR', p.earO, 22, 0.35, rv * 26 - ay * 3.0 + tv * 10); step('gx', -p.neckPitch * 0.35, 13, 0.12, ay * 6); step('gz', -p.headRoll * 0.3, 12, 0.12, p.hipSway * 34); for (const k in sim) sim[k].push(st[k][0]); }
  }
  const takeAt = (t) => list.find((q) => t >= q.t0 - 1e-6 && t < q.t1 - 1e-6) || null;
  function pose(t, q = takeAt(t)) {
    const s = raw(q, t), S = q.sim, i = clamp(Math.round((t - q.t0 + PRE) * SIM), 0, S.eL.length - 1), g = (k) => S[k][i]; s.earL = g('eL'); s.earR = g('eR'); s.earTipL = clamp(g('tL'), -0.55, 0.7); s.earTipR = clamp(g('tR'), -0.55, 0.7); s.earOutL = clamp(g('oL'), -0.5, 0.7) + 0.35 * s.swivelL; s.earOutR = clamp(g('oR'), -0.5, 0.7) + 0.35 * s.swivelR;
    s.earYawL = dog.earYaw + s.swivelL; s.earYawR = dog.earYaw + s.swivelR; s.tagX = clamp(g('gx'), -0.5, 0.5); s.tagZ = clamp(g('gz') * 0.6, -0.32, 0.32); return s;
  }
  return { list, takeAt, pose, falls: () => list.flatMap((q) => q.legs.falls.filter((f) => f.t >= q.t0 && f.t < q.t1).map((f) => ({ ...f, take: q.n, at: q.path(f.t) }))) };
}
