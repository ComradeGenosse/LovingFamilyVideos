// What the dogs do when nobody tells them to: where they go, how they walk there, what catches their eye, how they feel about it.
// The ways of moving are those of the films (src/scene/actor.js and walk.js of the film project), but worked out step by step, because here nobody knows what comes next.
// A paw that is down stays exactly where it is until its turn comes. Metres, seconds, radians; +z is ahead of a dog, +x her left.
import * as THREE from 'three/webgpu'; import { SCALE as S } from './size.js';
const TAU = Math.PI * 2, { sin, cos, abs, min, max, hypot, atan2, sqrt, exp, sign } = Math, V3 = THREE.Vector3;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * t * (t * (6 * t - 15) + 10), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, wrap = (a) => a - TAU * Math.round(a / TAU), frac = (x) => x - Math.floor(x);
// to a goal without overshooting: s = [value, speed], w how eagerly
const glide = (s, to, w, dt) => { const d = s[0] - to, e = exp(-w * dt), v = (s[1] + w * d) * dt; s[0] = to + (d + v) * e; s[1] = (s[1] - w * v) * e; return s[0]; };
const FEET = ['FL', 'FR', 'HL', 'HR'], STEP = { walk: { FL: 0, HR: 0.28, FR: 0.5, HL: 0.78 }, trot: { FL: 0, HR: 0.06, FR: 0.5, HL: 0.56 } }, STRIDE = (0.262 * 2 * S) / 1.12;
export const ROAM = 4.9;                              // how far from the middle of the clearing they go; the grass remembers steps up to 6 m

/* temperaments, from the films */
export const WHO = [
  { name: 'prana', carry: [-0.05, -0.02], sway: 0.95, bend: 0.55, wiggle: 0.55, pant: 3.2, smile: 0.24, tongue: 0.16, earYaw: 0, earsBack: 0.4, wagHz: 3.4, down: [0.92, 0.02, 0.10], pace: 1, tilts: 1, sits: false, likes: { look: 3, sniff: 3, stroll: 2.6, trot: 1.2, greet: 1.2 } },
  { name: 'koba', carry: [0.26, -0.27], sway: 0.45, bend: 0.40, wiggle: 0.6, pant: 3.2, smile: 0.12, tongue: 0.24, earYaw: -0.40, earsBack: 0.5, wagHz: 3.0, brush: true, down: [1.05, 0.06, 0.13], pace: 1.12, tilts: 0.6, sits: false, likes: { look: 2, sniff: 2.4, stroll: 2.6, trot: 2.4, greet: 2 } },
  { name: 'nara', carry: [0.02, -0.06], sway: 0.95, bend: 0.55, wiggle: 0.55, pant: 3.0, smile: 0.30, tongue: 0.16, earYaw: 0, earsBack: 0.35, wagHz: 3.2, down: [0.90, 0.02, 0.10], pace: 0.94, tilts: 0.8, sits: true, likes: { look: 2.4, sniff: 2, stroll: 2.2, trot: 1, greet: 1, sit: 2.6, lie: 1.3 } },
];

export class Dog {
  constructor(i, legs, land, [x, z, yaw]) {
    const who = WHO[i]; Object.assign(this, { i, who, land, x, z, yaw, v: 0, rate: 0, vWant: 0, yawWant: yaw, phase: i * 0.37, trot: 0, cad: 0, duty: 0.66, fix: 0, tilt: [0, 0], down: 0, joy: 0.75, tired: 0.15, t: i * 4.7, plan: 'camera', left: 5.5 + i * 1.6, goal: null, stuck: 0, look: 'cam', lookFor: 4.2 + i * 1.1, /* the first seconds are a portrait of all three */ tiltFor: 0, tiltTo: 0, seed: i * 31.7 + 1 });
    this.legs = FEET.map((k, n) => { const r = n < 2 ? legs.front : legs.hind, rest = [(n % 2 ? -1 : 1) * r.x, r.paw], p = this.under(rest); return { k, rest, p, from: p, to: p, up: -1, T: 0.22, since: 9, amp: 0, high: 0 }; });
    this.y = this.ground(); this.c = {}; for (const [k, v] of [['turn', 0], ['nod', 0], ['roll', 0], ['neck', 0], ['happy', 0], ['ear', 0], ['earOut', 0], ['brow', 0.4], ['browOdd', 0], ['squint', 0], ['wag', 0.6], ['tailUp', 0.4], ['tailCurl', 1.1], ['tailYaw', 0], ['shift', 0], ['smile', who.smile], ['sit', 0], ['lie', 0], ['low', 0], ['rear', 0], ['walk', 0], ['acc', 0], ['pupil', 0]]) this.c[k] = [v, 0];
    this.ears = {}; for (const k of ['eL', 'eR', 'tL', 'tR', 'oL', 'oR', 'gx', 'gz']) this.ears[k] = [0, 0]; this.was = { y: 0, vy: 0, roll: 0, turn: 0 }; this.eye = { x: 0, y: 0, tx: 0, ty: 0, next: 0, jx: 0, jy: 0 }; this.blink = { at: 1 + i * 0.7, k: 1 }; this.lick = -9; this.swivel = { L: { at: 2, for: 0.5, a: 0.4 }, R: { at: 3, for: 0.5, a: 0.4 } }; this.head = { turn: 0, nod: 0, held: 0 }; this.wagAt = 0;
  }
  rnd(n) { const x = sin((n + this.seed) * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  wander(t, k) { t += this.seed; return sin(t * 1.13 + k * 2.1) * 0.5 + sin(t * 0.47 + k * 5.3) * 0.35 + sin(t * 2.31 + k * 1.7) * 0.15; }
  under(rest, x = this.x, z = this.z, a = this.yaw) { const u = rest[0] * S, v = rest[1] * S, c = cos(a), s = sin(a); return [x + u * c + v * s, z - u * s + v * c]; } // where a paw belongs when she stands like this
  ground() { const h = this.legs.map((l) => { const p = this.under(l.rest); return this.land.height(p[0], p[1]); }); this.slope = [-atan2((h[0] + h[1] - h[2] - h[3]) / 2, (this.legs[0].rest[1] - this.legs[2].rest[1]) * S) * 0.9, atan2((h[0] + h[2] - h[1] - h[3]) / 2, 2 * this.legs[0].rest[0] * S) * 0.35]; return (h[0] + h[1] + h[2] + h[3]) / 4; }
  headAt() { const s = this.c.sit[0], l = this.c.lie[0]; return [this.x + sin(this.yaw) * (0.21 - 0.06 * s), this.y + 0.335 + 0.05 * s - 0.11 * l - 0.16 * this.c.low[0], this.z + cos(this.yaw) * (0.21 - 0.06 * s)]; }

  /* legs, body, ground */
  move(dt) {
    const a = this.vWant > this.v ? 1.35 : 2.1, v0 = this.v; this.v += clamp(this.vWant - this.v, -a * dt, a * dt); glide(this.c.acc, (this.v - v0) / dt, 9, dt); const err = wrap(this.yawWant - this.yaw), most = mix(1.7, 2.3, clamp(this.v)); this.rate += (clamp(err * 3, -most, most) - this.rate) * (1 - exp(-dt * 6)); if (abs(err) < 0.02 && this.v < 0.03) this.rate *= exp(-dt * 12);
    this.yaw += this.rate * dt; this.x += sin(this.yaw) * this.v * dt; this.z += cos(this.yaw) * this.v * dt;
    const speed = abs(this.v), busy = speed > 0.035 || abs(this.rate) > 0.25; this.trot += (sstep(0.72, 1.0, speed) - this.trot) * (1 - exp(-dt * 6)); const g = this.trot, slow = clamp(speed / 0.75), duty = (this.duty = mix(mix(0.74, 0.62, slow), 0.50, g)), cad = (this.cad = busy ? mix(1.15 + 1.25 * slow + 0.55 * min(1, abs(this.rate)), 2.45 + 0.42 * max(0, speed - 0.9), g) : 0); this.phase += cad * dt;
    const up = this.legs.filter((l) => l.up >= 0).length;
    for (const l of this.legs) {
      const own = frac(this.phase + mix(STEP.walk[l.k], STEP.trot[l.k], g)); l.since += dt; l.own = own;
      if (l.up < 0) { const q = this.under(l.rest), far = hypot(l.p[0] - q[0], l.p[1] - q[1]); if (busy && l.since > 0.09 && ((own >= duty && own < duty + 0.25) || far > 0.165)) this.raise(l, clamp((1 - duty) / max(0.5, cad), 0.15, 0.30)); }
      if (l.up >= 0) {
        l.up += dt / l.T; const rest = max(0, (1 - l.up) * l.T), on = rest + (busy ? duty / (2 * max(0.5, cad)) : 0), mid = this.yaw + (this.rate * on) / 2; if (l.up < 0.82) l.to = this.under(l.rest, this.x + sin(mid) * this.v * on, this.z + cos(mid) * this.v * on, this.yaw + this.rate * on);
        const d = hypot(l.to[0] - l.from[0], l.to[1] - l.from[1]); l.amp = clamp(d / STRIDE, 0.12, 1); if (l.up >= 1) { l.up = -1; l.p = l.from = l.to; l.since = 0; l.high = 0; } else { const e = ease(l.up); l.p = [mix(l.from[0], l.to[0], e), mix(l.from[1], l.to[1], e)]; l.high = 0.075 * S * l.amp * sin(Math.PI * l.up ** 0.85) ** 1.2; }
      }
    }
    // standing still: a paw that ended up in the wrong place is put right, one after the other
    if (!busy && !up && (this.fix -= dt) < 0) { let w = null, most = 0.026; for (const l of this.legs) { const q = this.under(l.rest), d = hypot(l.p[0] - q[0], l.p[1] - q[1]); if (d > most) { most = d; w = l; } } if (w) { this.raise(w, 0.25); this.fix = 0.05; } else this.fix = 0.15; }
    const h = this.ground(), k = 1 - exp(-dt * 11); this.y += (h - this.y) * k; for (const i of [0, 1]) this.tilt[i] += (this.slope[i] - this.tilt[i]) * (1 - exp(-dt * 7)); glide(this.c.walk, sstep(0.03, 0.62, speed), 8, dt); glide(this.c.rear, clamp(-this.rate * (0.10 + 0.05 * speed), -0.24, 0.24), 6, dt);
    this.tired = clamp(this.tired + dt * (speed > 0.9 ? 0.05 : speed > 0.2 ? 0.006 : -0.012));
  }
  raise(l, T) { l.up = 0; l.T = T; l.from = l.p; l.to = l.p; }
  paws() { // paws as the film's skeleton wants them: how far from where they rest, in her own frame, and how they are tilted
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.tilt[0], this.yaw, this.tilt[1], 'YXZ')).invert(), o = {}, v = new V3(), still = 1 - max(this.c.sit[0], this.c.lie[0]);
    for (const l of this.legs) {
      v.set(l.p[0] - this.x, this.land.height(l.p[0], l.p[1]) + l.high - this.y, l.p[1] - this.z).applyQuaternion(q).divideScalar(S); let tip = 0; const A = l.amp;
      if (l.up >= 0) { const e = ease(l.up); tip = mix(0.55 * A, -0.16 * A, e) + 0.55 * A * sin(Math.PI * l.up) * (1 - l.up); } else if (this.cad > 0) { const stay = this.duty / this.cad; tip = -0.16 * A * clamp(1 - l.since / (0.14 * stay)) ** 2 + (l.own < this.duty ? 0.55 * clamp(this.v / 0.9) * clamp(1 - (this.duty - l.own) / this.duty / 0.28) ** 2 : 0); } l.tip = tip;
      o[l.k] = [(v.x - l.rest[0]) * still, v.y * still, (v.z - l.rest[1]) * still, tip * still];
    } return o;
  }

  /* one moment of acting, as the film's skeleton and muscles understand it */
  act(dt) {
    const t = (this.t += dt), { who, c } = this, W = c.walk[0], P = this.phase, T = TAU, h = this.want || {}, E = this.eye;
    // the head: turns in one go, then rests; the eyes are there first
    { const H = this.head, dT = (h.turn || 0) - H.turn, dN = (h.nod || 0) - H.nod; H.held -= dt; if (abs(dT) > 0.11 || abs(dN) > 0.09 || H.held < 0) { const big = abs(dT) + abs(dN) > 0.35; if (big && H.held < 0.4 && this.rnd(t) < 0.5 && t > this.blink.at - 0.8) this.blink = { at: t + 0.02, k: 1 }; H.turn = h.turn || 0; H.nod = h.nod || 0; H.held = 0.5 + 1.3 * this.rnd(t * 3); } }
    glide(c.turn, clamp(this.head.turn + 0.22 * this.rate * W, -1.25, 1.25), h.quick || 8.5, dt); glide(c.nod, this.head.nod, 7.5, dt); glide(c.roll, (this.tiltFor > 0 ? this.tiltTo : 0) + (h.roll || 0), 6.5, dt); this.tiltFor -= dt;
    glide(c.low, h.low || 0, 4.6, dt); glide(c.neck, h.neck || 0, 5, dt); glide(c.happy, h.happy ?? 0, 2.6, dt); glide(c.ear, (h.ear || 0) + 0.10 * W, 7, dt); glide(c.earOut, h.earOut || 0, 7, dt); glide(c.brow, h.brow ?? 0.35, 6, dt); glide(c.browOdd, h.browOdd || 0, 6, dt); glide(c.squint, h.squint || 0, 5, dt); glide(c.wag, h.wag ?? 0.2, 3.5, dt); glide(c.tailUp, h.tailUp ?? 0.5, 3, dt); glide(c.tailCurl, h.tailCurl ?? 1.1, 3, dt); glide(c.tailYaw, h.tailYaw || 0, 3, dt); glide(c.smile, h.smile ?? who.smile, 4, dt); glide(c.sit, h.sit || 0, 4.2, dt); glide(c.lie, h.lie || 0, 3.2, dt); glide(c.pupil, h.pupil || 0, 5, dt);
    { const L = this.legs, l = (i) => (L[i].up >= 0 ? 1 : 0); glide(c.shift, clamp((l(1) + l(3) - l(0) - l(2)) * 0.55 * (1 - this.trot), -0.8, 0.8) + (1 - W) * 0.40 * this.wander(t * 0.8, 3), 5, dt); }
    const g = (k) => c[k][0], low = g('low'), happy = g('happy'), wag0 = Math.sin(t * T * who.pant + 0.5 * sin(t * 1.7) + who.pant), calm = sin(t * T * 0.52 + this.seed), breath = mix(calm, wag0, happy), s = {};
    this.wagAt += dt * who.wagHz * T * (0.85 + 0.25 * g('wag')); const wagA = g('wag'), wag = wagA * sin(this.wagAt), sit = max(g('sit'), g('lie'));
    s.feet = this.paws(); s.walk = W;
    s.bob = (-0.006 * W + 0.011 * W * mix(0.55, 1, this.trot) * cos(2 * T * (P + 0.10)) + 0.0016 * breath * (1 - W) - 0.030 * low * who.down[2] * 5) * (1 - sit); s.hipSway = who.sway * W * sin(T * (P + 0.02)); s.rear = 0.09 * who.wiggle * wagA * sin(this.wagAt - 0.4) * (1 - 0.6 * sit) + g('rear'); s.roll = 0.030 * W * sin(T * (P + 0.10)) + clamp(-this.rate * this.v * 0.045, -0.06, 0.06); s.pitch = 0.018 * W * sin(2 * T * (P + 0.2)) + who.down[2] * low * (1 - sit) - clamp(g('acc'), -2.4, 2) * 0.016; s.spineBend = who.bend * W * sin(T * (P + 0.25));
    const lick = max(0, 1 - ease(clamp(abs(t - this.lick) / 0.19))), sniff = h.sniff ? max(0, sin(t * T * 2.7 + sin(t * 1.3))) * sstep(-0.35, 0.25, sin(t * 1.9 + this.seed)) * h.sniff : 0;
    s.neckPitch = 0.26 + g('neck') + who.carry[0] * W * (1 - low) + who.down[0] * low; s.headPitch = -0.22 + g('nod') * (1 - 0.7 * low) - g('neck') * 0.96 + who.carry[1] * W * (1 - low) + who.down[1] * low + 0.03 * W * sin(2 * T * (P + 0.32)) + 0.012 * sniff; s.headYaw = g('turn') * (1 - 0.35 * low) + 0.03 * W * sin(T * P) + 0.010 * this.wander(t, 2) + low * 0.16 * this.wander(t * 0.9, 12); s.headRoll = g('roll') - 0.025 * W * sin(T * (P + 0.1)) + 0.012 * this.wander(t * 0.7, 11);
    const pant = 0.5 + 0.5 * wag0, open = sstep(0.22, 0.75, happy); s.jaw = open * (0.205 + 0.070 * pant + 0.025 * this.wander(t, 4)) * (1 - 0.6 * lick) + lick * 0.21; s.puff = 0; s.pant = happy * pant; s.smile = max(g('smile'), happy * (0.58 + 0.05 * this.wander(t * 0.7, 6))); s.lop = 0.16 + 0.10 * this.wander(t * 0.55, 9); s.tongue = max(open * (who.tongue + 0.09 * pant), lick * 1.55); s.lick = lick; s.tongueSway = happy * (0.022 + 0.006 * sin(T * P) * W + 0.008 * this.wander(t * 0.6, 8)) + lick * 0.05 * sin(t * 30);
    s.squint = g('squint') + 0.12 * happy; s.browL = g('brow') + 0.25 * happy + g('browOdd'); s.browR = g('brow') + 0.25 * happy - g('browOdd');
    { let m = 0; const d = t - this.blink.at, f = (q) => (q > -0.085 && q < 0.24 ? (q < 0 ? ease(1 + q / 0.085) : q < 0.03 ? 1 : 1 - ease((q - 0.03) / 0.21)) : 0); m = f(d) * this.blink.k; s.lidL = m; s.lidR = f(d - 0.012) * this.blink.k; if (d > 0.3) this.blink = { at: t + (this.rnd(t * 7) < 0.18 ? 0.25 : 1.6 + 4.2 * this.rnd(t * 5)), k: this.rnd(t * 9) < 0.15 ? 0.6 : 1 }; if (d > -0.085 && d < 0.2) s.blinking = true; }
    if (t > E.next) { E.next = t + 0.42 + 1.0 * this.rnd(t * 11); E.jx = 0.17 * (this.rnd(t * 13) - 0.5); E.jy = 0.12 * (this.rnd(t * 17) - 0.5); } { const tx = clamp(((h.turn || 0) + E.jx - c.turn[0]) / 0.30, -0.95, 0.95), ty = clamp(-((h.nod || 0) + E.jy - c.nod[0]) / 0.30, -0.75, 0.75), k = 1 - exp(-dt * 42); E.x += (tx - E.x) * k; E.y += (ty - E.y) * k; s.lookX = E.x; s.lookY = mix(E.y, -0.35, low); } s.pupil = 0.53 + 0.02 * this.wander(t, 5) + g('pupil'); s.sniff = 0.8 * sniff; s.frown = 0;
    s.breath = mix(0.95 * calm, 0.42 * wag0, happy); s.shift = g('shift') * (1 - sit); s.tail = wag; s.sit = g('sit'); s.lie = g('lie');
    if (who.brush) { s.tailUp = g('tailUp') + 0.05 * W * cos(2 * T * (P + 0.3)) + 0.03 * this.wander(t, 14); s.tailCurl = g('tailCurl'); s.tailYaw = g('tailYaw') + 0.10 * this.wander(t * 0.6, 15); s.tailW = [0, 1, 2, 3].map((i) => (wagA * (0.85 + 0.12 * i) + 0.10 * W) * sin(this.wagAt - 0.62 * i) + 0.05 * this.wander(t * 0.8, 20 + i)); }
    this.also?.(s, dt); /* what the game adds while one plays (src/play/moves.js) */
    // springy ears and the tag on her collar
    const sw = (k) => { const q = this.swivel[k], d = t - q.at; let v = 0.030 * this.wander(t * 1.4, k === 'L' ? 1 : 7); if (d > 0 && d < q.for + 0.30) v += q.a * (d < 0.08 ? ease(d / 0.08) : d < 0.08 + q.for ? 1 : 1 - ease(clamp((d - 0.08 - q.for) / 0.22))); if (d > q.for + 0.4) this.swivel[k] = { at: t + 0.8 + 4.5 * this.rnd(t * 19 + (k === 'L' ? 1 : 2)), for: 0.12 + 0.9 * this.rnd(t * 23), a: (this.rnd(t * 29) - 0.35) * 0.62 }; return v; }, sL = sw('L'), sR = sw('R');
    const y = s.bob - 0.16 * s.headPitch + (this.lift || 0), q = this.was, vy = clamp((y - q.y) / dt, -3, 3), ay = clamp((vy - q.vy) / dt, -14, 14), rv = clamp((s.headRoll - q.roll) / dt, -6, 6), tv = clamp((s.headYaw - q.turn) / dt, -8, 8), n = max(1, Math.ceil(dt * 240)), d = dt / n, R = this.ears, eT = g('ear') + 0.25 * happy * who.earsBack, eO = g('earOut') + 0.10 * happy; this.was = { y, vy, roll: s.headRoll, turn: s.headYaw };
    const st = (k, to, w, z, f = 0) => { const e = R[k]; e[1] += (w * w * (to - e[0]) - 2 * z * w * e[1] + f) * d; e[0] += e[1] * d; }; for (let i = 0; i < n; i++) { st('eL', eT, 27, 0.42, ay * 7); st('eR', eT, 25.5, 0.42, ay * 7); st('tL', R.eL[0] * 0.35, 21, 0.26, ay * 11 - R.eL[1] * 5); st('tR', R.eR[0] * 0.35, 19.5, 0.26, ay * 11 - R.eR[1] * 5); st('oL', eO, 23, 0.35, -rv * 26 - ay * 3 - tv * 10); st('oR', eO, 22, 0.35, rv * 26 - ay * 3 + tv * 10); st('gx', -s.neckPitch * 0.35, 13, 0.12, ay * 6); st('gz', -s.headRoll * 0.3, 12, 0.12, s.hipSway * 34); }
    s.earL = R.eL[0]; s.earR = R.eR[0]; s.earTipL = clamp(R.tL[0], -0.55, 0.7); s.earTipR = clamp(R.tR[0], -0.55, 0.7); s.earOutL = clamp(R.oL[0], -0.5, 0.7) + 0.35 * sL; s.earOutR = clamp(R.oR[0], -0.5, 0.7) + 0.35 * sR; s.earYawL = who.earYaw + sL; s.earYawR = who.earYaw + sR; s.tagX = clamp(R.gx[0], -0.5, 0.5); s.tagZ = clamp(R.gz[0] * 0.6, -0.32, 0.32); return s;
  }
}

export class Brains {
  /* spots: where they start; things: stones and stumps to walk around, [x, z, radius] */
  constructor(herd, land, spots, things = []) { this.herd = herd; this.land = land; this.dogs = herd.dogs.map((d, i) => new Dog(i, d.legs, land, spots[i])); this.things = things; this.cam = new V3(0, 0.4, 2); this.camWas = this.cam.clone(); this.camCalm = 1; this.points = []; this.time = 0; this.calling = 0; this.free = true; }
  rnd() { return Math.random(); }

  /* everybody to me */
  call() { this.calling = 14; for (const d of this.dogs) { this.set(d, 'come', 14); d.swivel.L = d.swivel.R = { at: d.t, for: 0.7, a: 0.3 }; } }
  set(d, plan, left, goal = null) { d.plan = plan; d.left = left; d.goal = goal; d.stuck = 0; d.lookFor = 0; }
  // what next?
  think(d) {
    const L = { ...d.who.likes }, home = hypot(d.x, d.z), others = this.dogs.filter((o) => o !== d), lost = min(...others.map((o) => hypot(o.x - d.x, o.z - d.z))), near = this.cam.distanceTo(new V3(d.x, d.y + 0.3, d.z)); if (near < 3.2 && this.camCalm > 0.5) L.camera = d.plan === 'camera' ? 0.5 : 3.6; if (d.plan === 'stand' || d.plan === 'camera') { L.look = 0.4; } else L.look += 1.4; if (/sniff|sit|lie/.test(d.plan)) L[d.plan] = 0; if (d.tired > 0.6) { L.trot = 0; if (L.lie) L.lie *= 2.5; } if (home > ROAM * 0.8 || lost > 1.5) { L.stroll += 4; L.trot += 2; } /* they like to stay together */
    let r = this.rnd() * Object.values(L).reduce((a, b) => a + b, 0), pick = 'look'; for (const k in L) { if ((r -= L[k]) < 0) { pick = k; break; } }
    const spot = (R) => { const m = others.reduce((q, o) => [q[0] + o.x / 2, q[1] + o.z / 2], [0, 0]); for (let n = 0; n < 24; n++) { const a = this.rnd() * TAU, q = 0.55 + this.rnd() * R, x = mix(m[0], 0, 0.25) + sin(a) * q, z = mix(m[1], 0, 0.25) + cos(a) * q; if (hypot(x, z) < ROAM && others.every((o) => hypot((o.goal || o).x - x, (o.goal || o).z - z) > 0.75) && this.things.every((s) => hypot(s[0] - x, s[1] - z) > s[2] + 0.45)) return { x, z }; } return { x: 0, z: 0 }; };
    if (pick === 'look') this.set(d, 'stand', 2.5 + 4.5 * this.rnd()); else if (pick === 'camera') this.set(d, 'camera', 3 + 4 * this.rnd()); else if (pick === 'sniff') this.set(d, 'sniff', 2.6 + 4 * this.rnd()); else if (pick === 'stroll') this.set(d, 'go', 14, { ...spot(0.9), speed: (0.42 + 0.22 * this.rnd()) * d.who.pace, then: this.rnd() < 0.55 ? 'sniff' : 'stand' }); else if (pick === 'trot') this.set(d, 'go', 10, { ...spot(1.9), speed: (1.05 + 0.40 * this.rnd()) * d.who.pace, then: 'stand' }); else if (pick === 'greet') { const o = others[this.rnd() < 0.5 ? 0 : 1]; this.set(d, 'greet', 9, { dog: o, x: 0, z: 0, speed: 0.55 }); } else if (pick === 'sit') this.set(d, 'sit', 7 + 9 * this.rnd()); else this.set(d, 'lie', 12 + 14 * this.rnd());
  }
  // walks toward a place, around whatever stands there; true once she has arrived
  steer(d, gx, gz, speed, dt, close = 0.10) {
    const dx = gx - d.x, dz = gz - d.z, far = hypot(dx, dz); if (far < close) { d.vWant = 0; return true; } let way = atan2(dx, dz), slow = 1;
    const dodge = (x, z, r, move = 0) => { const ox = x - d.x, oz = z - d.z, q = hypot(ox, oz), side = wrap(atan2(ox, oz) - way), gap = q - r; if (gap > 0.75 || q > far + r || abs(side) > 1.5) return; const k = clamp(1 - gap / 0.75), wide = Math.asin(clamp((r + 0.10) / max(q, r + 0.11), 0, 1)); if (abs(side) < wide + 0.15) { way -= (side >= 0 ? 1 : -1) * (wide + 0.2 - abs(side)) * min(1, k * 1.8); slow = min(slow, 1 - 0.55 * k * (1 - move)); } };
    for (const o of this.dogs) if (o !== d) for (const b of [0.06, -0.12, -0.28]) dodge(o.x + sin(o.yaw) * b, o.z + cos(o.yaw) * b, 0.34, 0.4 * clamp(o.v)); for (const s of this.things) dodge(s[0], s[1], s[2] + 0.20);
    const err = abs(wrap(way - d.yaw)); d.yawWant = way; d.vWant = min(speed, sqrt(2 * 0.8 * max(0.004, far - close * 0.5))) * slow * (err > 1.25 ? 0.10 : max(0.2, cos(err))); if (d.v < 0.06 && err < 0.6) d.stuck += dt; else d.stuck = max(0, d.stuck - dt); return false;
  }
  // where to look so that a place in the world is in front of her nose
  toward(d, x, y, z) { const h = d.headAt(); return { turn: clamp(wrap(atan2(x - h[0], z - h[2]) - d.yaw), -1.22, 1.22), nod: clamp(-atan2(y - h[1], hypot(x - h[0], z - h[2])) * 0.92, -0.55, 0.50) }; }
  wants(d, dt) { // turns the plan of the moment into wishes for legs, head, face
    const w = {}, who = d.who, others = this.dogs.filter((o) => o !== d), near = this.cam.distanceTo(new V3(...d.headAt())), down = max(d.c.sit[0], d.c.lie[0]); d.left -= dt; d.lookFor -= dt; let place = d.look; const cam = () => [this.cam.x, this.cam.y, this.cam.z];
    if (d.left < 0 || d.stuck > 1.6) { if (d.plan === 'come') this.set(d, 'camera', 4 + 3 * this.rnd()); else this.think(d); } let calm = d.plan; d.vWant = 0; d.yawWant = d.yaw + (abs(d.rate) > 0.02 && d.v < 0.05 ? 0 : 0); if (calm === 'stand' || calm === 'sniff' || calm === 'sit' || calm === 'lie' || calm === 'camera') d.yawWant = d.face ?? d.yaw; else d.face = null;
    if (/^(go|greet|come)$/.test(calm) && down > 0.06) { d.vWant = 0; d.yawWant = d.yaw; w.nod = 0; } else if (calm === 'go') { if (this.steer(d, d.goal.x, d.goal.z, d.goal.speed, dt)) { if (d.goal.then === 'sniff') this.set(d, 'sniff', 2.5 + 3.5 * this.rnd()); else this.set(d, 'stand', 2 + 3 * this.rnd()); } }
    else if (calm === 'greet') { const o = d.goal.dog, a = o.yaw + (wrap(atan2(d.x - o.x, d.z - o.z) - o.yaw) > 0 ? 0.55 : -0.55), gx = o.x + sin(a) * 0.84, gz = o.z + cos(a) * 0.84, h = o.headAt(); if (o.v > 0.7 || this.steer(d, gx, gz, 0.55, dt, 0.14)) { d.vWant = 0; d.yawWant = atan2(h[0] - d.x, h[2] - d.z); d.met = (d.met || 0) + dt; if (d.met > 2.6) { d.met = 0; this.set(d, 'stand', 2); } } }
    else if (calm === 'come') { const g = this.land, a = atan2(this.cam.x, this.cam.z), R = min(ROAM, max(0, hypot(this.cam.x, this.cam.z) - 1.15)), side = (d.i === 2 ? 0 : d.i ? 1 : -1) * 0.46, gx = sin(a) * R + cos(a) * side, gz = cos(a) * R - sin(a) * side; void g; if (this.steer(d, gx, gz, 1.35 * who.pace, dt, 0.12)) { d.vWant = 0; d.yawWant = atan2(this.cam.x - d.x, this.cam.z - d.z); if (abs(wrap(d.yawWant - d.yaw)) < 0.1) this.set(d, 'camera', 5 + 4 * this.rnd()); } }
    // what she looks at
    if (d.lookFor < 0) {
      const r = this.rnd(), o = others[this.rnd() < 0.5 ? 0 : 1]; if (d.plan === 'camera' || d.plan === 'come') { d.look = r < 0.82 ? 'cam' : 'far'; d.lookFor = d.look === 'cam' ? 1.6 + 2.8 * this.rnd() : 0.8; } else if (d.v > 0.15) { d.look = r < 0.62 ? 'way' : r < 0.82 ? o : 'far'; d.lookFor = 0.7 + 1.3 * this.rnd(); } else { d.look = r < 0.34 ? o : r < 0.34 + (near < 5 ? 0.34 : 0.12) ? 'cam' : this.points.length && r < 0.86 ? this.points[Math.floor(this.rnd() * this.points.length)] : 'far'; d.lookFor = 1.1 + 2.6 * this.rnd(); }
      if (d.look === 'far') { const a = d.yaw + (this.rnd() - 0.5) * 2.2; d.farAt = [d.x + sin(a) * 9, d.y + 0.2 + 1.6 * this.rnd() ** 2, d.z + cos(a) * 9]; } place = d.look; if ((d.look === 'cam' || d.look === o) && d.v < 0.1 && this.rnd() < 0.42 * who.tilts) { d.tiltTo = (this.rnd() < 0.5 ? -1 : 1) * (0.20 + 0.20 * this.rnd()); d.tiltFor = 0.9 + 1.5 * this.rnd(); }
    }
    { const at = place === 'cam' ? cam() : place === 'far' ? d.farAt : place?.headAt ? place.headAt() : Array.isArray(place) ? place : null; Object.assign(w, at ? this.toward(d, ...at) : { turn: clamp(wrap(d.yawWant - d.yaw), -0.6, 0.6), nod: 0.06 }); if (at && d.v < 0.05 && !down && /stand|camera/.test(d.plan)) { const h = d.headAt(), full = wrap(atan2(at[0] - h[0], at[2] - h[2]) - d.yaw); if (abs(full) > (place === 'cam' ? 0.62 : 1.0)) d.face = d.yaw + full * 0.86; } }
    if (d.v > 0.15) { w.turn = clamp(w.turn, -0.8, 0.8); }
    // moods
    const cam2 = place === 'cam' && near < 4.5; w.happy = d.tired > 0.45 ? 0.9 : d.v > 0.9 ? 0.75 : cam2 ? (frac(d.seed * 0.37 + Math.floor(d.t / 9) * 0.61) < 0.55 ? 1 : 0.1) : d.plan === 'lie' ? 0.35 : 0.0; w.wag = clamp(0.10 + 0.75 * (cam2 ? 1 : 0) + (d.plan === 'greet' ? 0.7 : 0) + (d.plan === 'come' ? 0.8 : 0) + 0.25 * d.c.walk[0]); w.brow = cam2 ? 0.75 : 0.35; w.browOdd = d.tiltFor > 0 ? 0.35 * sign(d.tiltTo) : 0; w.ear = cam2 ? 0.10 + 0.1 * w.happy : d.plan === 'sniff' ? 0.05 : -0.05; w.earOut = d.tiltFor > 0 ? -0.05 : 0.02; w.squint = cam2 && w.happy > 0.5 ? 0.22 : 0; w.smile = cam2 ? who.smile + 0.16 : who.smile; w.tailUp = 0.45 + 0.45 * w.wag; w.tailCurl = 0.9 + 0.6 * w.wag; w.neck = d.v > 0.9 ? 0.04 : 0;
    if (d.plan === 'sniff' || (d.plan === 'go' && d.goal?.speed < 0.6 && frac(d.t * 0.11 + d.i * 0.4) < 0.28)) { w.low = d.plan === 'sniff' ? 1 : 0.86; w.sniff = 1; w.happy = 0; w.smile = 0.05; w.nod = 0; w.turn = clamp(0.35 * d.wander(d.t * 0.55, 31), -0.5, 0.5); if (d.plan === 'sniff') { const k = d.wander(d.t * 0.5, 33); if (k > 0.10) { d.vWant = 0.13; d.yawWant = d.yaw + 0.5 * d.wander(d.t * 0.4, 35); d.face = d.yawWant; } if (hypot(d.x, d.z) > ROAM) d.left = 0; } w.tailUp = 0.55; }
    if (d.plan === 'sit') { w.sit = 1; w.happy = max(w.happy, 0.6); } if (d.plan === 'lie') { w.lie = 1; w.happy = max(w.happy, 0.4); } if (d.v > 0.05 || abs(d.rate) > 0.3) w.sit = w.lie = 0; if (d.left < 0.7 && down > 0.1 && d.plan !== 'sit' && d.plan !== 'lie') w.sit = w.lie = 0; if (d.t - d.lick > 5 && this.rnd() < dt * 0.10) d.lick = d.t + 0.25; return w;
  }
  // bodies do not go through each other. Discs along each dog: [ahead, how much of it turns with the head, radius]
  apart(dt) {
    const B = [[0.13, 0.17, 0.130], [0.07, 0, 0.135], [-0.10, 0, 0.135], [-0.27, 0, 0.13]], at = (d, b) => { const w = d.yaw + d.c.turn[0] * 0.8; return [d.x + sin(d.yaw) * b[0] + sin(w) * b[1], d.z + cos(d.yaw) * b[0] + cos(w) * b[1], b[2]]; }, P = this.dogs.map((d) => B.map((b) => at(d, b)));
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const a = this.dogs[i], b = this.dogs[j]; let X = 0, Z = 0; for (const u of P[i]) for (const v of P[j]) { const dx = v[0] - u[0], dz = v[1] - u[1], d = hypot(dx, dz), over = u[2] + v[2] - d; if (over > 0) { X += (dx / max(d, 1e-3)) * over; Z += (dz / max(d, 1e-3)) * over; } } if (X || Z) { const k = min(1, dt * 7) * 0.5, wa = a.c.sit[0] + a.c.lie[0] > 0.2 ? 0.1 : 1, wb = b.c.sit[0] + b.c.lie[0] > 0.2 ? 0.1 : 1; a.x -= X * k * wa; a.z -= Z * k * wa; b.x += X * k * wb; b.z += Z * k * wb; } }
    for (const d of this.dogs) for (const s of this.things) for (const [u] of B) { const dx = d.x + sin(d.yaw) * u - s[0], dz = d.z + cos(d.yaw) * u - s[1], q = hypot(dx, dz), over = s[2] + 0.11 - q; if (over > 0) { d.x += (dx / max(q, 1e-3)) * over * min(1, dt * 9); d.z += (dz / max(q, 1e-3)) * over * min(1, dt * 9); } }
  }
  step(dt, cam) {
    dt = clamp(dt, 0.0005, 0.05); this.time += dt; if (cam) { const v = this.camWas.distanceTo(cam) / dt; this.camCalm += ((v < 0.9 ? 1 : 0) - this.camCalm) * (1 - exp(-dt * 1.5)); this.camWas.copy(cam); this.cam.copy(cam); }
    for (const d of this.dogs) { if (this.free) d.want = this.wants(d, dt); else { d.vWant = 0; d.yawWant = d.yaw; d.want ||= {}; } } this.apart(dt); for (const d of this.dogs) d.move(dt);
    this.states = this.dogs.map((d) => d.act(dt)); return this.states;
  }
  /* hands the poses to the dogs, and tells the grass who stands where */
  show(grass) {
    this.dogs.forEach((d, i) => this.herd.pose(i, this.states[i], { x: d.x, z: d.z, y: d.y, yaw: d.yaw, tilt: d.tilt })); this.herd.after();
    grass?.tread(this.dogs.flatMap((d) => d.legs.map((l) => [l.p[0], l.p[1], clamp(1 - l.high / 0.035)])), this.dogs.map((d) => { const s = sin(d.yaw), c = cos(d.yaw), v = d.v, lie = d.c.lie[0], sit = d.c.sit[0]; return [d.x - s * 0.27, d.z - c * 0.27, d.x + s * 0.10, d.z + c * 0.10, s * v, c * v, 0.115, 0.30 + 0.35 * sit + 0.7 * lie]; }));
  }
  middle(o = new V3()) { o.set(0, 0, 0); for (const d of this.dogs) { o.x += d.x / 3; o.y += d.y / 3; o.z += d.z / 3; } return o; }
}
