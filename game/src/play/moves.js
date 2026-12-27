// How a dog looks while somebody plays her. body.js decides where she is, at once and to the millimetre; here her legs, back, head, ears and tail follow as fast as a real dog's would.
// Paws that carry her stay where they were put down, also at a gallop. Lengths inside a pose are in the measure of the films (metres / SCALE); +z is ahead, +x her left.
import { Dog } from '../dog/brain.js'; import { SCALE as S } from '../dog/size.js';
const { sin, cos, abs, min, max, hypot, atan2, exp, PI, sign } = Math, TAU = 2 * PI, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, wrap = (a) => a - TAU * Math.round(a / TAU), frac = (x) => x - Math.floor(x), near = (a, b, w, dt) => a + (b - a) * (1 - exp(-w * dt));
/* when in a round each paw comes down: walk, trot, and the gallop of a dog, where both hind paws push one after the other, she flies stretched out, lands on the front paws, and flies again with all four gathered under her */
const DOWN = { walk: [0, 0.5, 0.22, 0.72], trot: [0, 0.5, 0.44, 0.94], gallop: [0.38, 0.50, 0.06, 0.94] }, OPEN = 0.33;   // FL FR HL HR; OPEN: the moment she is stretched out
const MID = [0.088, 0.070, 0.08];                      // how far her own origin lies ahead of her middle, metres
/* poses in the air: [ahead, up, way of the paw] for front and hind paws, then pitch of the body (+ nose down), bend of the back (+ gathered) */
const AIR = { off: { f: [-0.02, 0.085, 0.95], h: [-0.215, -0.030, 1.05], pitch: -0.36, arch: -0.16 }, top: { f: [0.035, 0.105, 0.85], h: [0.045, 0.085, 0.45], pitch: -0.05, arch: 0.24 }, fly: { f: [0.185, 0.105, 0.30], h: [-0.185, 0.045, 1.15], pitch: -0.08, arch: -0.12 }, down: { f: [0.095, 0.015, -0.10], h: [0.010, 0.075, 0.55], pitch: 0.24, arch: 0.06 }, dash: { f: [0.250, 0.085, 0.35], h: [-0.270, 0.050, 1.25], pitch: 0.03, arch: -0.26 }, spring: { f: [-0.05, 0.060, 1.15], h: [-0.10, -0.075, 1.10], pitch: -0.95, arch: -0.10 }, hit: { f: [0.13, 0.07, -0.2], h: [0.10, 0.03, 0.1], pitch: -0.36, arch: 0.18 } };
const blend = (P) => { const o = { f: [0, 0, 0], h: [0, 0, 0], pitch: 0, arch: 0 }; let n = 0; for (const [k, w] of P) { if (w <= 0) continue; n += w; const a = AIR[k]; for (let i = 0; i < 3; i++) { o.f[i] += a.f[i] * w; o.h[i] += a.h[i] * w; } o.pitch += a.pitch * w; o.arch += a.arch * w; } for (let i = 0; i < 3; i++) { o.f[i] /= n; o.h[i] /= n; } o.pitch /= n; o.arch /= n; return o; };

export class Runner extends Dog {
  constructor(i, legs, room, spot = [0, 0, 0, 0]) {
    super(i, legs, { height: () => 0 }, [spot[0], spot[2], spot[3]]); this.land = { height: (x, z) => this.under_(x, z) }; this.room = room; this.floorY = spot[1]; this.k = { g: 0, air: 0, low: 0, dash: 0, slide: 0, coil: 0, pitch: 0, arch: 0, lean: 0, shift: 0, edge: 0, rate: 0, speed: 0, head: 0, flat: 0, stream: 0 }; this.squash = [0, 0]; this.nose = [0, 0]; this.off = [0, 0, 0]; this.step_ = 0; this.air = 0; this.v0 = 5; this.vis = { x: spot[0], y: spot[1], z: spot[2], yaw: spot[3], hidden: false }; this.puffs = []; this.paw = FEETS.map(() => ({ o: [0, 0, 0, 0] })); this.pose_ = blend([['top', 1]]); this.still = 9;
  }
  /* the ground under a place. Where there is none within reach, a paw hangs level with the others */
  under_(x, z) { const y = this.floorY ?? 0; if (!this.room) return y; const h = this.room.floor(x, z, y + 0.13); return h < y - 0.10 ? y : h; }
  // puts her somewhere else at once
  jumpTo(x, y, z, yaw) { this.jumps = (this.jumps || 0) + 1; this.vis = { x, y, z, yaw, hidden: false }; this.floorY = this.y = y; this.x = x; this.z = z; this.yaw = yaw; this.off = [0, 0, 0]; this.v = 0; this.rate = 0; this.squash = [0, 0]; for (const l of this.legs) { l.p = l.from = l.to = this.under(l.rest); l.up = -1; l.high = 0; l.o = [0, 0, 0, 0]; } this.fresh = true; }
  /* takes over from another dog in the middle of whatever he does: same place, same stride */
  like(o) { const v = o.vis; this.jumpTo(v.x, v.y, v.z, o.yaw); Object.assign(this.k, o.k); for (const q of ['phase', 'v', 'trot', 'air', 'v0', 'fell', 'wasGround', 'lastY', 'still', 'rate', 'duty', 'cad', 'floorY', 'puffed']) if (o[q] !== undefined) this[q] = o[q]; this.squash = [...o.squash]; this.nose = [...o.nose]; this.off = [...o.off]; this.legs.forEach((l, n) => { const q = o.legs[n], a = this.under(l.rest), b = o.under(q.rest); for (const w of ['up', 'T', 'h0', 'air', 'high', 'since', 'own', 'set']) l[w] = q[w]; l.set = 0; l.p = [a[0] + q.p[0] - b[0], a[1] + q.p[1] - b[1]]; l.o = [...(q.o || [0, 0, 0, 0])]; if (q.b0) l.b0 = [...q.b0]; }); }
  /* P: how body.js sees her: { p, v, yaw, ground, mode, since, low, lowFor, dir }; back: seconds since the last picture */
  follow(P, dt) {
    const { k } = this, was = this.vis, [vx, vy, vz] = P.v, speed = hypot(vx, vz), T = this.tune; if (P.mode === 'gone') { this.vis.hidden = true; return; } if (was.hidden) this.jumpTo(P.p[0], P.p[1], P.p[2], P.yaw);
    // turning: quick, but she does turn
    const err = wrap(P.yaw - this.yaw), turn = err * (1 - exp(-dt * (P.mode === 'dash' || P.mode === 'charge' ? 40 : 19))); this.yaw += turn; k.rate = near(k.rate, turn / max(dt, 1e-3), 16, dt); this.rate = clamp(k.rate, -6, 6); const f = [sin(this.yaw), cos(this.yaw)];
    // small steps up and down are walked, not jumped in one picture
    const air = !P.ground; if (!air && this.wasGround && abs(P.p[1] - this.lastY) > 0.012 && !P.riding) this.off[1] += clamp(this.lastY - P.p[1], -0.12, 0.12); this.lastY = P.p[1]; for (let i = 0; i < 3; i++) this.off[i] *= exp(-dt * (i === 1 ? 22 : 13));
    // the nose does not go into walls: her body stays behind the steering point where there is no room
    const long = this.i === 1 ? 0.45 : 0.43, tail = 0.33, h = P.p[1] + (P.low ? 0.12 : 0.24), a = [P.p[0], h, P.p[2]], ahead = this.room.feel(a, [f[0], 0, f[1]], long, 0.03), back = this.room.feel(a, [-f[0], 0, -f[1]], tail + 0.3, 0.03); let push = -min(long - ahead, max(0, back - tail)); if (back < tail) push += min(tail - back, max(0, ahead - long)); k.shift = near(k.shift, clamp(push, -0.32, 0.32), 26, dt);
    // nor does she stand with half her paws on nothing
    let edge = 0; if (!air && speed < 1.2 && P.mode === 'free') { const ok = (d) => this.room.floor(P.p[0] + f[0] * d, P.p[2] + f[1] * d, P.p[1] + 0.05) > P.p[1] - 0.08; for (let n = 0; n < 9; n++) { const e = n * 0.03; if (ok(0.20 - e) && ok(-0.25 - e)) { edge = -e; break; } if (ok(0.20 + e) && ok(-0.25 + e)) { edge = e; break; } } } k.edge = near(k.edge, edge, 11, dt);
    const m = MID[this.i] + k.shift + k.edge; this.x = P.p[0] + f[0] * m + this.off[0]; this.z = P.p[2] + f[1] * m + this.off[2]; const y = P.p[1] + this.off[1]; this.floorY = P.p[1]; this.y = y;
    // how fast, and which way of going
    this.v = near(this.v, speed, 30, dt); k.speed = this.v; const flying = air || P.mode === 'dash', G = sstep(1.9, 2.5, speed) * (P.low ? 0 : 1); k.g = near(k.g, P.mode === 'charge' ? 1 : G, 14, dt); this.trot = near(this.trot, sstep(0.75, 1.05, speed), 12, dt); k.air = near(k.air, flying ? 1 : 0, flying ? 30 : 24, dt); k.low = near(k.low, P.low ? 1 : 0, 24, dt); k.dash = near(k.dash, P.mode === 'dash' ? 1 : 0, 34, dt); k.slide = near(k.slide, P.mode === 'slide' ? 1 : 0, 26, dt); k.coil = near(k.coil, P.low && this.i === 1 && speed < 0.5 ? 1 : 0, 18, dt);
    if (this.wasGround && air && P.mode !== 'dash') { this.v0 = max(2.5, vy); this.air = 0; } if (air) this.air += dt; else this.air = 0;
    if (air) this.fell = min(vy, 0); if (!this.wasGround && !air) this.landed(-(this.fell || 0), speed); this.wasGround = !air; this.still = speed < 0.05 && !air ? this.still + dt : 0;
    this.go(P, dt, flying, speed, f); this.P = P; this.lift = (P.p[1] / S) * 0.5; const n = this.vis; n.x = this.x; n.y = this.y; n.z = this.z; n.yaw = this.yaw; n.hidden = false;
  }
  landed(v, speed) { const k = clamp(v / 7, 0.15, 1.3); this.squash[1] -= 2.7 * k; this.nose[1] += 2.2 * k; if (speed > 1.5) this.phase = Math.floor(this.phase) + 0.44; if (v > 2) this.puffs.push({ at: [this.x, this.y, this.z], n: Math.round(3 + 5 * k), v: 0.5 + 0.5 * k }); }

  /* the legs */
  go(P, dt, flying, speed, f) {
    const { k } = this, g = k.g, slow = clamp(speed / 0.8), crawl = k.low * (1 - k.slide), duty = (this.duty = mix(mix(mix(0.72, 0.60, slow), 0.48, this.trot), clamp(0.93 / max(1.5, speed) + 0.01, 0.13, 0.36), g)), cad = (this.cad = speed < 0.05 && abs(this.rate) < 0.5 ? 0 : mix(mix(1.2 + 1.4 * slow + 0.10 * min(6, abs(this.rate)), 2.5 + 0.55 * max(0, speed - 0.9), this.trot), 2.9 + 0.27 * speed, g) * (1 + 0.45 * crawl * clamp(speed))); this.phase += cad * dt; const stay = (speed * duty) / max(0.5, cad), busy = cad > 0 && !flying, T = blend(this.airPose(P, speed)); this.pose_ = T;
    const turnOut = clamp(this.rate * 0.012, -0.08, 0.08);
    this.legs.forEach((l, n) => {
      const hind = n > 1, S1 = n % 2 ? -1 : 1, own = frac(this.phase - mix(mix(DOWN.walk[n], DOWN.trot[n], this.trot), DOWN.gallop[n], g)); l.own = own; l.o ??= [0, 0, 0, 0]; const rest = this.under(l.rest), here = (p) => { const x = p[0] - rest[0], z = p[1] - rest[1]; return [(x * f[1] - z * f[0]) / S, (x * f[0] + z * f[1]) / S]; }, there = (u, v) => { const x = u * S, z = v * S; return [rest[0] + x * f[1] + z * f[0], rest[1] - x * f[0] + z * f[1]]; };
      let want;
      if (flying || k.slide > 0.5) { // no paw carries her
        const a = hind ? T.h : T.f, late = n % 2 ? 0.9 : 1.1, w = (k.slide > 0.5 ? 20 : k.dash > 0.3 ? 34 : 21) * late; want = k.slide > 0.5 ? (hind ? [0.035 * S1, 0.040, -0.215, 1.55] : [0.030 * S1, 0.012, 0.205, 0.10]) : [0.012 * S1 * (hind ? 1.4 : 1), a[1] + 0.012 * (n % 2 ? 1 : -1), a[0] * (n % 2 ? 0.86 : 1.08), a[2]]; for (let i = 0; i < 4; i++) l.o[i] = near(l.o[i], want[i], w, dt); l.up = 0; l.air = true; l.high = l.o[1] * S; l.p = there(l.o[0], l.o[2]); return;
      }
      if (l.air) { l.air = false; const reach = (n % 2 ? 0.02 : 0.05); if (hind && speed > 1.5) { l.up = 0.55; l.T = 0.16; l.b0 = [l.o[0], l.o[2] - 0.04]; l.h0 = l.o[1]; } else { /* down */ l.up = -1; l.since = 0; l.p = there(l.o[0], clamp(l.o[2], -0.14, 0.14 + reach)); l.set = 0.045; l.from4 = [...l.o]; } }
      const carry = busy && own < duty; l.since = (l.since || 0) + dt;
      if (l.up < 0) { // it stands
        const q = here(l.p), far = hypot(...q); if ((busy && !carry && l.since > 0.03) || far > (g > 0.5 ? 0.31 : 0.235)) { l.up = 0; l.T = clamp((1 - duty) / max(0.7, cad), 0.10, 0.30); l.b0 = q; l.h0 = 0; }
        else if (!busy && far > 0.03 && this.legs.every((o) => o === l || o.up < 0) && (this.fix = (this.fix || 0) - dt) < 0) { l.up = 0; l.T = 0.15; l.b0 = q; l.h0 = 0; this.fix = 0.03; }
      }
      if (l.up >= 0) { // it swings, seen from her: trails behind for a moment, folds, reaches ahead and already moves back when it comes down
        l.up += dt / l.T; const u = min(1, l.up), z1 = (stay / 2 / S) * 1.0 + (hind ? 0.012 : 0.0) * g, z0 = l.b0[1], m1 = -((speed * l.T) / S) * mix(0.35, 0.62, g), u2 = u * u, u3 = u2 * u, z = z0 * (2 * u3 - 3 * u2 + 1) + m1 * (u3 - 2 * u2 + u) + z1 * (3 * u2 - 2 * u3) + m1 * (u3 - u2), tx = turnOut * (hind ? -1 : 1), x = mix(l.b0[0], tx, u * u * (3 - 2 * u)), big = clamp((speed * l.T) / 0.35, 0.25, 1), hi = mix(mix(0.052, 0.075, this.trot), hind ? 0.105 : 0.120, g) * big * (1 - 0.45 * crawl), up = l.h0 * (1 - u) ** 2 + hi * sin(PI * u ** 0.82) ** 1.15, tip = mix(mix(0.55, 1.05, g) * big * sin(PI * min(1, u * 1.25) ** 0.7), -0.16 * big, sstep(0.55, 1, u)); l.o = [x, up, z, tip];
        if (u >= 1) { l.up = -1; l.since = 0; l.p = there(x, z1); l.high = 0; l.set = 0; } else { l.p = there(x, z); l.high = up * S; }
      }
      if (l.up < 0) { const q = here(l.p), push = busy ? clamp((own / duty - 0.45) / 0.55) : 0; l.high = 0; l.o = [q[0], 0, q[1], push * push * mix(0.35, 0.85, g) * clamp(speed / 2)]; if (l.set > 0) { l.set -= dt; const e = clamp(l.set / 0.045); for (let i = 0; i < 4; i++) l.o[i] = mix(l.o[i], l.from4[i], e * e); } }
    });
  }
  airPose(P, speed) { // which mixture of poses fits this moment
    if (P.mode === 'dash') return [['dash', 1]]; if (P.mode === 'bonk') return [['hit', 1]]; const vy = P.v[1], r = clamp(vy / this.v0, -1, 1), run = sstep(1, 3.8, speed), off = sstep(0.35, 0.95, r), down = sstep(-0.15, -0.75, r), mid = max(0, 1 - off - down), far = P.p[1] - this.room.floor(P.p[0], P.p[2], P.p[1] + 0.02), hang = P.full ? 1 : 0; void far;
    return [['off', off * (1 - hang)], ['spring', off * hang], ['top', mid * (1 - 0.8 * run)], ['fly', mid * 0.8 * run + down * 0.25 * run], ['down', down]];
  }
  paws() { // for the skeleton: how far each paw is from where it rests, in her own frame
    const o = {}; this.legs.forEach((l, n) => { const g = this.under_(l.p[0], l.p[1]) - this.y; o[l.k] = l.air ? [...l.o] : [l.o[0], l.o[1] + (l.high || l.up < 0 ? g / S : 0), l.o[2], l.o[3]]; void n; }); return o;
  }

  /* back, neck, tail: added to what the dog does anyway (brain.js calls this from act) */
  also(s, dt) {
    const { k, i } = this, P = this.P || { mode: 'free', v: [0, 0, 0] }, T = this.pose_, ph = this.phase, g = k.g * (1 - k.air) * (1 - k.slide), A = k.air, amp = clamp(k.speed / 4.4, 0.5, 1.25), spring = (q, w, z) => { for (let n = 0; n < 4; n++) { const d = dt / 4; q[1] += (-w * w * q[0] - 2 * z * w * q[1]) * d; q[0] += q[1] * d; } return q[0]; }, squash = clamp(spring(this.squash, 25, 0.52), -0.085, 0.05), nose = clamp(spring(this.nose, 21, 0.6), -0.2, 0.25), W = this.c.walk[0];
    // gallop
    const c1 = cos(TAU * (ph - OPEN)), c2 = cos(2 * TAU * (ph - OPEN)); let bob = g * (0.024 * amp * c2 - 0.012), pitch = -g * 0.115 * amp * cos(TAU * (ph - 0.10)), arch = -g * (0.25 * amp * c1 - 0.03); s.roll += g * 0.03 * sin(TAU * (ph - 0.2)); s.spineBend = mix(s.spineBend, 0.12 * sin(TAU * ph), g); s.hipSway = mix(s.hipSway, 0.25 * sin(TAU * ph), g);
    // air
    k.pitch = near(k.pitch, T.pitch, k.dash > 0.3 ? 30 : 15, dt); k.arch = near(k.arch, T.arch, k.dash > 0.3 ? 30 : 15, dt); pitch = mix(pitch, k.pitch, A); arch = mix(arch, k.arch, A);
    // low: crouching, crawling, sliding on the belly, coiled like a spring
    const low = k.low * (1 - A), sl = k.slide, deep = i === 1 ? 0.150 : 0.095; bob -= low * (deep * (1 - sl) + (i === 1 ? 0.235 : 0.128) * sl); pitch += low * (1 - sl) * (i === 1 ? -0.10 * k.coil + 0.02 : 0.02) + sl * -0.03; arch += low * (1 - sl) * (0.10 + 0.10 * k.coil) - sl * 0.10; if (k.coil > 0.3) bob += 0.0035 * sin(this.t * 52) * clamp((P.lowFor || 0) * 3) * k.coil;
    // getting ready to charge, charging
    const wind = P.mode === 'windup' ? 1 : 0, ch = P.mode === 'charge' ? 1 : 0; k.head = near(k.head, wind + ch, 18, dt); pitch += 0.10 * k.head; bob -= 0.035 * k.head;
    s.bob = s.bob * (1 - max(g, A)) + bob + squash; s.pitch = s.pitch * (1 - max(g, A)) + pitch + nose * (1 - A); s.arch = arch - 1.1 * min(0, squash) * 1.6; s.rear = (s.rear || 0) * (1 - 0.7 * max(g, A));
    k.lean = near(k.lean, clamp(-this.rate * k.speed * 0.012, -0.30, 0.30) * (1 - A), 14, dt); s.roll += k.lean;
    // the head rides quietly on all of that: it looks where she goes
    const chest = s.arch + 0.2 * s.pitch, fast = max(g, A), stretch = g * 0.30 + k.dash * 0.62 + sl * 0.92 + k.head * 0.62; s.neckPitch += -chest * mix(0.55, 0.85, fast) + stretch + low * (1 - sl) * (i === 1 ? 0.42 : 0.86) - (1 - k.dash) * A * 0.05; s.headPitch += -stretch * 0.86 - low * (1 - sl) * (i === 1 ? 0.30 : 0.74) - 0.12 * s.pitch * fast + g * 0.03 * sin(TAU * (ph - 0.2)); s.headYaw *= 1 - 0.6 * k.dash; s.headRoll *= 1 - 0.7 * fast; if (P.mode === 'bonk') s.headRoll += 0.32 * sin(P.since * 34) * exp(-P.since * 5);
    // wind in the face
    k.stream = near(k.stream, clamp((k.speed - 2) / 5) * 0.55 + k.dash * 0.6 + sl * 0.25 + 0.35 * low + 0.35 * k.head, 14, dt); this.want.ear = (this.want.ear || 0); s.squint = max(s.squint, 0.30 * k.dash + 0.15 * k.stream); s.shift *= 1 - fast; s.breath *= 1 - 0.6 * fast;
    if (i === 1) { const st = k.stream * (1 - k.coil); s.tailUp = mix(s.tailUp, 0.30 - 0.5 * A * clamp(P.v[1] / 5, -1, 1), clamp(st + 0.6 * A)); s.tailCurl = mix(s.tailCurl, 0.15 + 0.35 * sin(TAU * ph) * g, clamp(st * 1.1)); if (k.coil > 0.02) { s.tailUp = mix(s.tailUp, 0.75, k.coil); s.tailCurl = mix(s.tailCurl, 1.5, k.coil); } if (P.full && A > 0.2) { const u = clamp(P.v[1] / 6, 0, 1); s.tailUp = mix(s.tailUp, -1, u * A); s.tailCurl = mix(s.tailCurl, -0.9, u * A); } }
    s.feet = this.paws();
  }
  /* wishes for head and face. look: a place to look at when there is nothing else to do; until `meets` she looks there in any case */
  mood(dt, look, tired = 0) {
    const k = this.k, h = this.headAt(), w = (this.want ||= {}), run = k.speed > 0.6 || k.air > 0.2, t = this.t; let turn = clamp(wrap((this.P?.yaw ?? this.yaw) - this.yaw), -0.7, 0.7), nod = run ? 0 : 0.03; if (!run && look && this.still > 0.35 && (frac(t / 7.3 + this.i * 0.4) < 0.72 || t < (this.meets || 0))) { turn = clamp(wrap(atan2(look[0] - h[0], look[2] - h[2]) - this.yaw), -1.15, 1.15); nod = clamp(-atan2(look[1] - h[1], hypot(look[0] - h[0], look[2] - h[2])) * 0.9, -0.5, 0.45); if (abs(wrap(atan2(look[0] - h[0], look[2] - h[2]) - this.yaw)) > 1.9) turn = 0; }
    this.puffed = clamp((this.puffed || 0) + dt * (k.speed > 2 ? 0.10 : -0.05)); w.turn = turn; w.nod = nod; w.quick = run ? 14 : 8.5; w.happy = clamp(0.30 + 0.70 * this.puffed + 0.60 * k.g + tired); /* running is fun */ w.ear = 0.42 * k.stream * 2 - (run ? 0 : 0.05) - 0.10 * k.air + 0.75 * k.low; w.earOut = 0.10 * k.stream; w.wag = run ? 0.25 : 0.55; w.brow = 0.45; w.squint = 0; w.smile = this.who.smile + 0.12; w.tailUp = 0.6; w.tailCurl = 1.05; w.low = 0; w.neck = 0; this.c.walk[0] = 0; return w;
  }
  play(P, dt, look) { this.follow(P, dt); this.mood(dt, look); const W = sstep(0.03, 0.62, this.v) * (1 - max(this.k.g, this.k.air, this.k.slide)) * (1 - 0.5 * this.k.low); this.c.walk = [W, 0]; return (this.state = this.act(dt)); }
}
const FEETS = ['FL', 'FR', 'HL', 'HR']; void sign;
