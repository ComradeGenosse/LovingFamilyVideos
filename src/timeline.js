// The performance: what Prana, the garage door and the camera do at every moment.
// Pure functions of time (no three.js), so sound can read the same events.
import { FPS, DURATION, CUTS, SHOTS, DOOR, WALK, DOG_SCALE, BPM, beat } from './config.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * t * (t * (6 * t - 15) + 10);
// keyframes [[time, value], ...], eased between keys
export function kf(keys, t) { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) return mix(keys[i - 1][1], keys[i][1], ease((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]))); return keys[keys.length - 1][1]; }
const pulse = (t, c, w) => { const x = Math.abs(t - c) / w; return x >= 1 ? 0 : 1 - ease(x); };

/* ---------------- gait: a bouncy trot-walk locked to the music ---------------- */
const RAMP = 0.42, STRIDE = 0.262, DUTY = 0.56, CAD = BPM / 60, T0 = beat(11);
export const SPEED = (CAD * STRIDE * DOG_SCALE) / DUTY;                      // chosen so planted paws do not slide
const ramp = (t) => { const a = T0 - RAMP / 2, b = WALK.stop; const up = clamp((t - a) / RAMP), dn = clamp((b + 0.5 - t) / 0.5); return Math.min(ease(up), ease(dn)); };
const N = 2400, DT = DURATION / N, travel = new Float64Array(N + 1); for (let i = 1; i <= N; i++) travel[i] = travel[i - 1] + ramp((i - 0.5) * DT) * DT;
const seconds = (t) => { const x = clamp(t / DT, 0, N - 1e-6), i = x | 0; return mix(travel[i], travel[i + 1], x - i); }; // seconds walked at full speed
const P0 = seconds(beat(13)) * CAD;                                           // paw lands exactly on beat 13
export const phase = (t) => seconds(t) * CAD - P0 + 100;
const OFF = { FL: 0, HR: 0.06, FR: 0.5, HL: 0.56 };
export const dogZ = (t) => WALK.fromZ + seconds(t) * SPEED;
function foot(ph, amp) {
  const f = ph - Math.floor(ph), s = STRIDE * amp; let y = 0, z, p = 0;
  if (f < DUTY) { const u = f / DUTY; z = s / 2 - s * u; p = 0.55 * amp * Math.pow(clamp((u - 0.72) / 0.28), 2) - 0.16 * amp * Math.pow(clamp(1 - u / 0.14), 2); }
  else { const u = (f - DUTY) / (1 - DUTY); z = -s / 2 + s * ease(u) ; y = 0.062 * amp * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 1.2); p = amp * mix(0.55, -0.16, ease(u)) + 0.55 * amp * Math.sin(Math.PI * u) * (1 - u); }
  return [0, y, z, p];
}
export function footfalls() { const ev = []; for (const k in OFF) for (let i = 1; i < 6000; i++) { const t = (i / 6000) * DURATION, a = Math.floor(phase(t) + OFF[k]), b = Math.floor(phase(t - DURATION / 6000) + OFF[k]); if (a !== b && ramp(t) > 0.25) ev.push({ t, foot: k }); } return ev.sort((a, b) => a.t - b.t); }

/* ---------------- garage door ---------------- */
const C = CUTS;
export const doorOpen = (t) => { const u = clamp((t - DOOR.start) / (DOOR.end - DOOR.start)); return 1 - Math.pow(1 - Math.pow(u, 2.5), 1.25); }; // heavy start, soft landing
export const doorShake = (t) => (t > DOOR.start && t < DOOR.end + 0.12 ? 0.0022 * Math.sin(t * 71) * Math.sin(t * 23) + 0.006 * Math.exp(-(t - DOOR.start) * 9) * Math.sin(t * 60) : 0);

/* ---------------- small signs of life ---------------- */
const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const wander = (t, k) => Math.sin(t * 1.13 + k * 2.1) * 0.5 + Math.sin(t * 0.47 + k * 5.3) * 0.35 + Math.sin(t * 2.31 + k * 1.7) * 0.15; // slow drift, never quite repeating
// a blink shuts in about 80 ms and opens more slowly: [time, how far]
const BLINKS = [[3.55, 1], [5.95, 1], [8.24, 1], [9.86, 1], [12.05, 1], [13.62, 0.35], [14.58, 0.65]]; // every two seconds or so, mostly as she looks elsewhere or her expression changes
const blinkAt = (t) => { let m = 0; for (const [c, k] of BLINKS) { const d = t - c; if (d > -0.085 && d < 0.24) m = Math.max(m, k * (d < 0 ? ease(1 + d / 0.085) : d < 0.03 ? 1 : 1 - ease((d - 0.03) / 0.21))); } return m; };
// the eyes rest on something, then jump to the next thing in a few hundredths of a second, arriving before the head does
const headTurn = (t) => kf([[0, 0.12], [3.1, 0.12], [3.7, 0.05], [4.9, 0.06], [5.6, 0.10], [6.6, 0.18], [7.1, -0.38], [7.9, -0.34], [8.5, 0.16], [9.4, 0.12], [9.9, 0.55], [10.8, 0.5], [11.4, 0.1], [12, 0.10], [15, 0.05]], t);
const LOOKS = (() => { const L = [], big = [3.12, 6.60, 7.92, 9.42, 10.82]; let t = 0, i = 0; while (t < DURATION + 1) { const next = big.find((b) => b > t + 0.05), d = 0.42 + 0.80 * rnd(i + 5), e = next && t + d > next - 0.25 ? next : t + d; L.push({ t, end: e, dx: 0.075 * (rnd(i * 3 + 1) - 0.5) * 2, dy: 0.055 * (rnd(i * 3 + 2) - 0.5) * 2 }); t = e; i++; } return L; })();
function gaze(t) { let i = LOOKS.length - 1; while (i > 0 && LOOKS[i].t > t) i--; const at = (q) => { const g = headTurn(Math.min(DURATION, q.t + 0.50)) + q.dx; return [clamp((g - headTurn(t)) / 0.30, -0.8, 0.8), q.dy / 0.30]; }, a = at(LOOKS[Math.max(0, i - 1)]), b = at(LOOKS[i]), u = ease(clamp((t - LOOKS[i].t) / 0.050)); return [mix(a[0], b[0], u), mix(a[1], b[1], u)]; }
// each ear listens on its own: [time, ear, turn (radians, + = outward), seconds held]
const LISTEN = [[1.9, 'L', 0.22, 0.9], [2.6, 'R', 0.26, 0.6], [3.95, 'L', 0.26, 0.45], [5.70, 'R', 0.24, 0.35], [6.50, 'L', -0.20, 0.45], [7.60, 'R', 0.28, 0.50], [8.62, 'L', 0.22, 0.30], [9.30, 'R', -0.18, 0.40], [10.15, 'L', 0.26, 0.45], [11.20, 'R', 0.20, 0.35], [12.42, 'L', 0.20, 0.35], [12.98, 'R', 0.24, 0.30], [14.02, 'R', -0.14, 0.40], [14.50, 'L', 0.16, 0.30]];
const swivel = (t, side) => { let v = 0.030 * wander(t * 1.4, side === 'L' ? 1 : 7); for (const [c, s, a, hold] of LISTEN) if (s === side) { const d = t - c; if (d > 0 && d < hold + 0.30) v += a * (d < 0.08 ? ease(d / 0.08) : d < 0.08 + hold ? 1 : 1 - ease((d - 0.08 - hold) / 0.22)); } return v; };
const twitch = (t, c) => { const d = t - c; return d < 0 || d > 0.26 ? 0 : Math.sin((d / 0.26) * Math.PI * 3) * (1 - d / 0.26); };

/* ---------------- acting ---------------- */
function rawPose(t) {
  const w = ramp(t), P = phase(t), T = Math.PI * 2, b1 = C[4];
  const happy = kf([[4.66, 0], [4.98, 1], [11.75, 1], [12.05, 0], [13.42, 0], [13.75, 1], [15, 1]], t), pantWave = Math.sin(t * T * 3.2 + 0.5 * Math.sin(t * 1.7)), calm = Math.sin(t * T * 0.52), breath = mix(calm, pantWave, happy);
  const s = { x: 0, z: dogZ(t), walk: w };
  s.feet = {}; for (const k in OFF) s.feet[k] = foot(P + OFF[k], w);
  s.bob = -0.006 * w + 0.011 * w * Math.cos(2 * T * (P + 0.10)) + 0.0015 * breath * (1 - w) - 0.018 * pulse(t, WALK.stop + 0.42, 0.22);
  s.hipSway = 0.95 * w * Math.sin(T * (P + 0.02)); s.roll = 0.030 * w * Math.sin(T * (P + 0.10)); s.pitch = 0.018 * w * Math.sin(2 * T * (P + 0.2)) + 0.05 * pulse(t, WALK.stop + 0.40, 0.25);
  s.spineBend = 0.55 * w * Math.sin(T * (P + 0.25));
  // peeking under the rising door, then standing tall
  const peek = kf([[0, 1], [3.05, 1], [3.62, 0]], t);
  s.neckPitch = 0.26 + 0.46 * peek - 0.05 * w - kf([[b1 + 0.4, 0], [b1 + 1, 0.05]], t);
  s.headPitch = -0.22 - 0.44 * peek - kf([[3.6, 0], [3.8, 0.10], [4.3, 0.03]], t) + 0.03 * w * Math.sin(2 * T * (P + 0.32)) - 0.02 * w
    - kf([[C[4], 0], [12.1, 0.06], [13.20, 0.06], [13.30, -0.10], [13.40, 0.12], [13.62, 0.12], [15, 0.14]], t);
  s.headYaw = headTurn(t) + 0.03 * w * Math.sin(T * P) + 0.010 * wander(t, 2);
  s.headRoll = kf([[3.95, 0], [4.28, 0.36], [4.72, 0.34], [4.98, 0], [6.9, 0], [7.3, 0.08], [8.4, 0], [12.0, 0], [12.28, -0.36], [12.74, -0.34], [13.0, 0.33], [13.18, 0.30], [13.34, 0], [13.75, 0], [14.05, 0.16], [15, 0.12]], t) - 0.025 * w * Math.sin(T * (P + 0.1));
  // mouth
  const pant = 0.5 + 0.5 * pantWave, boof = pulse(t, 13.36, 0.085);
  s.jaw = happy * (0.205 + 0.070 * pant + 0.025 * wander(t, 4) + (t > 13.4 ? 0.025 : 0)) + 0.40 * boof; s.puff = 0.9 * pulse(t, 13.29, 0.07); s.pant = happy * pant; s.smile = Math.max(0.24, happy * (0.55 + 0.05 * wander(t * 0.7, 6))); s.lop = 0.16 + 0.10 * wander(t * 0.55, 9); // an easy, slightly lopsided smile that never holds quite still
  s.tongue = happy * (0.16 + 0.09 * pant + (t > 13.4 ? 0.02 : 0)); s.tongueSway = happy * (0.022 + 0.006 * Math.sin(T * P) + 0.008 * wander(t * 0.6, 8));
  s.squint = kf([[4.8, 0], [5.1, 0.15], [11.6, 0.15], [12, 0], [13.45, 0], [13.8, 0.3], [15, 0.32]], t);
  // brows + eyes
  s.browL = kf([[3.0, 0.2], [3.62, 0.2], [3.75, 1], [4.6, 0.7], [5.4, 0.35], [12.0, 0.3], [12.25, 1], [12.75, 0.9], [13.0, 0.1], [13.3, 0.6], [13.75, 1], [15, 0.8]], t);
  s.browR = kf([[3.0, 0.2], [3.62, 0.2], [3.75, 1], [4.2, 0.2], [5.4, 0.35], [12.0, 0.3], [12.25, 0.1], [12.75, 0.1], [13.0, 1], [13.3, 0.6], [13.75, 1], [13.95, 0.5], [15, 0.8]], t);
  s.lidL = Math.max(blinkAt(t), 0.06 * peek); s.lidR = Math.max(blinkAt(t - 0.012), 0.06 * peek);
  const g = gaze(t); s.lookX = kf([[0, 0.3], [3.12, 0.3], [3.17, 0.1], [6.60, 0.1], [6.65, -0.25], [7.92, -0.2], [7.97, 0.2], [9.42, 0.2], [9.47, 0.35], [10.82, 0.3], [10.87, 0.1], [15, 0.05]], t) + g[0]; s.lookY = kf([[0, 0.3], [3.6, 0.3], [3.65, 0], [12, 0.05], [15, 0.0]], t) + g[1];
  s.pupil = 0.51 + 0.020 * wander(t, 5) + 0.05 * pulse(t, 13.45, 0.5); s.sniff = 0.8 * (pulse(t, 4.20, 0.07) + pulse(t, 4.36, 0.07) + pulse(t, 4.52, 0.07)) + 0.6 * (pulse(t, 12.52, 0.06) + pulse(t, 12.66, 0.06));
  // breathing, and weight moving from one side to the other when she stands
  s.breath = mix(0.95 * calm, 0.42 * pantWave, happy); s.shift = (1 - w) * (0.35 * wander(t * 0.8, 3) + kf([[11.9, 0], [12.45, 0.75], [13.1, -0.65], [13.9, 0.3], [15, 0.45]], t)); s.frown = 0.25 * pulse(t, 12.3, 0.4);
  s.tail = (kf([[3.7, 0], [4.1, 0.6], [5, 0.7], [11.6, 0.7], [12.2, 0.35], [13.4, 0.5], [13.8, 1]], t)) * Math.sin(t * T * 4.27);
  // where the ears want to be (springs below add the flop)
  s.earT = kf([[3.55, 0.62], [3.70, -0.06], [5.0, 0], [6.9, 0.05], [9.4, 0.12], [12, 0.02], [12.2, -0.06], [13.25, -0.02], [13.34, 0.30], [13.55, 0.0], [13.85, 0.28], [15, 0.26]], t);
  s.earO = kf([[3.55, 0.30], [3.72, 0.0], [5.2, 0.08], [12, 0.02], [13.4, 0.0], [13.85, 0.16], [15, 0.14]], t);
  s.swivelL = swivel(t, 'L') + 0.20 * twitch(t, 10.62); s.swivelR = swivel(t, 'R') + 0.22 * twitch(t, 7.05) + 0.16 * twitch(t, 13.98);
  return s;
}
/* springy secondary motion, simulated once from t=0 so any frame can be rendered alone */
const SIM = 240, SN = Math.ceil(DURATION * SIM) + 2, sim = { eL: [], eR: [], tL: [], tR: [], oL: [], oR: [], gx: [], gz: [] };
(function simulate() {
  const st = {}; for (const k in sim) st[k] = [0, 0]; const h = 1 / SIM; let p0 = rawPose(0), p1 = p0; st.eL[0] = st.eR[0] = p0.earT; st.oL[0] = st.oR[0] = p0.earO; let vy0 = 0;
  const step = (k, target, w, z, f = 0) => { const s = st[k]; s[1] += (w * w * (target - s[0]) - 2 * z * w * s[1] + f) * h; s[0] += s[1] * h; };
  for (let i = 0; i < SN; i++) {
    const t = i * h, p = rawPose(Math.min(t, DURATION)), y = p.bob - 0.32 * p.headPitch * 0.5, y1 = p1.bob - 0.32 * p1.headPitch * 0.5, vy = (y - y1) / h, ay = clamp((vy - vy0) / h, -14, 14), rv = (p.headRoll - p1.headRoll) / h; vy0 = vy; p1 = p;
    step('eL', p.earT, 27, 0.42, ay * 7); step('eR', p.earT, 25.5, 0.42, ay * 7);
    step('tL', st.eL[0] * 0.35 - 0, 21, 0.26, ay * 11 - st.eL[1] * 5); step('tR', st.eR[0] * 0.35, 19.5, 0.26, ay * 11 - st.eR[1] * 5);
    step('oL', p.earO, 23, 0.35, -rv * 26 - ay * 3.0); step('oR', p.earO, 22, 0.35, rv * 26 - ay * 3.0);
    step('gx', -p.neckPitch * 0.35, 13, 0.12, ay * 6); step('gz', -p.headRoll * 0.3, 12, 0.12, p.hipSway * 34);
    for (const k in sim) sim[k].push(st[k][0]);
  }
})();
export function pose(t) {
  const s = rawPose(t), i = clamp(Math.round(t * SIM), 0, SN - 1), g = (k) => sim[k][i];
  s.earL = g('eL'); s.earR = g('eR'); s.earTipL = clamp(g('tL'), -0.55, 0.7); s.earTipR = clamp(g('tR'), -0.55, 0.7); s.earOutL = g('oL') + 0.35 * s.swivelL; s.earOutR = g('oR') + 0.35 * s.swivelR; s.earYawL = s.swivelL; s.earYawR = s.swivelR; s.tagX = clamp(g('gx'), -0.5, 0.5); s.tagZ = clamp(g('gz') * 0.6, -0.32, 0.32);
  return s;
}

/* ---------------- camera ---------------- */
export const shotAt = (t) => { let i = 0; while (i < SHOTS.length - 1 && t >= CUTS[i + 1] - 1e-6) i++; return i; };
const CK = DOG_SCALE / 0.98, v3 = (a, b, u) => a.map((x, i) => mix(x, b[i], u));
export function camera(t) {
  const i = shotAt(t), u = (t - CUTS[i]) / (CUTS[i + 1] - CUTS[i]), z = dogZ(t), e = ease(u), so = u * u * (3 - 2 * u); let c;
  if (i === 0) c = { pos: v3([-1.9, 1.65, 12.0], [-0.75, 1.15, 7.4], mix(u, so, 0.7)), at: v3([-1.9, 3.45, 0], [-0.25, 1.75, 0], mix(u, so, 0.7)), fov: 40, blur: 0, focus: 12 };
  else if (i === 1) c = { pos: v3([0.62, 0.20, 2.05], [0.30, 0.52, 2.05], so), at: v3([0.02, 0.32, -0.9], [0.0, 0.53, -0.55], so), fov: 31, blur: 0.8 };
  else if (i === 2) { const a = mix(0.55, -0.42, mix(u, so, 0.6)), r = mix(1.95, 1.72, u); c = { pos: [Math.sin(a) * r, mix(0.36, 0.56, so), z + 0.2 + Math.cos(a) * r], at: [0, mix(0.49, 0.54, u), z + 0.10], fov: 33, blur: 1 }; }
  else if (i === 3) { const a = mix(1.32, 1.02, so), r = 2.62; c = { pos: [Math.sin(a) * r, mix(0.28, 0.36, u), z + Math.cos(a) * r + 0.02], at: [0, 0.44, z - 0.02], fov: 29, blur: 1 }; }
  else c = { pos: v3([0.72, 0.66, z + 2.95], [0.18, 0.785, z + 1.97], kf([[C[4], 0], [13.9, 1]], t)), at: v3([0, 0.52, z + 0.15], [0.0, 0.602, z + 0.38], kf([[C[4], 0], [13.6, 1]], t)), fov: 21, blur: 1.25 };
  if (i > 0) { const zc = i === 1 ? WALK.fromZ : z, f = (p) => [p[0] * CK, p[1] * CK, zc + (p[2] - zc) * CK]; c.pos = f(c.pos); c.at = f(c.at); } // framing scales with the dog
  if (i > 0) c.focus = Math.hypot(c.pos[0], c.pos[1] - 0.64 * CK, c.pos[2] - (z + 0.48 * CK)); // on the eyes
  if (i === 3) c.focus = 2.50 * CK;
  const n = (k) => Math.sin(t * 1.7 + k) * 0.5 + Math.sin(t * 2.9 + k * 2.1) * 0.3; const h = i === 0 ? 0.006 : 0.0035; c.pos = [c.pos[0] + n(0) * h, c.pos[1] + n(2) * h, c.pos[2]];
  return c;
}
export const fade = (t) => clamp((DURATION - 0.03 - t) / 0.45); // straight in, gentle fade out
