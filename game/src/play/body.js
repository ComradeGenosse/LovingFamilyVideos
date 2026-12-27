// The thing one really steers: an upright cylinder that answers at once. The dog one sees follows it (moves.js).
// Works in steps of the same length, 240 a second, whatever the picture does, so a jump is the same jump every time. Metres and seconds; needs neither a screen nor three.js (test/moves.mjs).
const { abs, min, max, hypot, sqrt, atan2, sin, cos } = Math, clamp = (x, a, b) => min(b, max(a, x)), wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
export const STEP = 1 / 240, PRANA = 0, KOBA = 1;
export const SIZE = { wide: 0.16, foot: 0.11, tall: 0.42, low: [0.27, 0.36] }; // half the width, half the width that can stand on an edge, height, height when crouching (Prana, Koba)
const SWAP_WAIT = 0.34; // seconds between two changes of dogs: the burst is bright, and nothing here may flash more than three times a second. Whoever presses earlier is served as soon as it is time
const STEP_UP = 0.07, HANG = 1.0;            // small kerbs are simply walked up; how slow (m/s) counts as the top of a jump
export const NOTHING = { x: 0, z: 0, jump: false, crouch: false, jumpHit: false, crouchHit: false, rushHit: false, swapHit: false };

export class Body {
  constructor(room, tune) { this.room = room; this.tune = tune; this.who = PRANA; this.events = []; this.falls = 0; this.place(...room.start); }
  place(x, y, z, yaw = 0) {
    Object.assign(this, { p: [x, y, z], v: [0, 0, 0], yaw, ground: true, on: null, mode: 'free', since: 0, low: false, lowFor: 0, t: this.t || 0, left: -9, jumpAt: -9, rushAt: -9, crouchAt: -9, dashAt: this.dashAt ?? [-9, -9], swapAt: -9, swapped: this.swapped ?? -9, airUsed: false, rising: false, full: false, dir: [sin(yaw), cos(yaw)], wall: null, gone: 0, top: y });
    this.safe = [x, y, z, yaw]; this.steady = 0;
  }
  get tall() { return this.low ? SIZE.low[this.who] : SIZE.tall; }
  get speed() { return hypot(this.v[0], this.v[2]); }
  say(what, more = {}) { this.events.push({ what, who: this.who, at: [...this.p], ...more }); }
  // gravity on the way up, and the push that ends exactly at height h
  pull() { const T = this.tune; return (2 * T.high) / (T.rise * T.rise); }
  push(h) { const g = this.pull(), k = 1 - this.tune.hang; return sqrt(max(0.01, 2 * g * h - (h > 0.1 ? HANG * HANG * (1 / k - 1) : 0))); }

  step(I, dt = STEP) {
    const T = this.tune, P = T.powers, t = (this.t += dt); this.since += dt; this.wall = null;
    if (I.jumpHit) this.jumpAt = t; if (I.rushHit) this.rushAt = t; if (I.crouchHit) this.crouchAt = t; if (I.swapHit) this.swapAt = t;
    if (this.mode === 'gone') { if (this.since > 0.42) { const s = this.safe; this.place(...s); this.say('back'); } return; }
    // what one stands on takes one along
    if (this.ground && this.on?.moved) { const m = this.on.moved; this.p[0] += m[0]; this.p[1] += m[1]; this.p[2] += m[2]; }
    if (t - this.swapAt <= SWAP_WAIT + 0.02 && t - this.swapped >= SWAP_WAIT) { this.swapAt = -9; this.swap(); }
    const force = min(1, hypot(I.x, I.z)), want = force > 0.01 ? [I.x / hypot(I.x, I.z), I.z / hypot(I.x, I.z)] : null;
    const jumpNow = t - this.jumpAt <= T.early, canJump = this.ground || t - this.left <= T.coyote, rushNow = t - this.rushAt <= T.early;

    if (this.mode === 'bonk') { this.v[0] *= 1 - 3.5 * dt; this.v[2] *= 1 - 3.5 * dt; if (this.since > 0.34 && this.ground) this.turnTo('free'); }
    else if (this.mode === 'windup') { this.brake(dt); if (want) this.dir = this.steer(want, 14 * dt); if (this.since >= T.windup) { this.turnTo('charge'); this.say('charge'); } }
    else if (this.mode === 'dash' || this.mode === 'charge') {
      const dash = this.mode === 'dash', v = dash ? T.dashFar / T.dashTime : T.charge; if (!dash && want) this.dir = this.steer(want, 1.3 * dt);
      this.v[0] = this.dir[0] * v; this.v[2] = this.dir[1] * v; if (dash) this.v[1] = 0;
      if (jumpNow && canJump && !this.under()) { const s = T.run * (dash ? T.dashJump : max(1, T.dashJump * 0.92)); this.v[0] = this.dir[0] * s; this.v[2] = this.dir[1] * s; this.turnTo('free'); this.jump(T.high); this.say('longjump'); }
      else if (this.since >= (dash ? T.dashTime : T.chargeFar / T.charge) - dt * 0.5 || (!dash && !this.ground && t - this.left > T.coyote)) { const s = T.run; this.v[0] = this.dir[0] * s; this.v[2] = this.dir[1] * s; this.turnTo('free'); if (dash && !this.ground) this.left = -9; }
    } else if (this.mode === 'slide') {
      const v0 = T.run * 1.25, long = T.slide / (v0 * (2 / 3)), u = this.since / long; if (want) this.dir = this.steer(want, 1.8 * dt); const v = v0 * max(0, 1 - u * u); this.v[0] = this.dir[0] * v; this.v[2] = this.dir[1] * v;
      if (jumpNow && canJump && !this.under()) { this.turnTo('free'); this.low = false; this.jump(T.high); } else if (v < T.crawl || !this.ground) { this.turnTo('free'); this.low = this.ground; }
      else if (rushNow && this.rush(want)) { /* off she goes */ }
    } else {
      // crouching: as long as the button is held, or something is in the way overhead
      const duck = (I.crouch && P.crouch && this.ground) || (this.low && this.under()); if (duck && !this.low && this.who === PRANA && t - this.crouchAt < 0.14 && this.speed > T.run * 0.55) { this.dir = [this.v[0] / this.speed, this.v[2] / this.speed]; this.low = true; this.turnTo('slide'); this.say('slide'); }
      else { this.lowFor = duck ? (this.low ? this.lowFor + dt : 0) : 0; if (duck && !this.low) this.say('duck'); this.low = duck; }
      if (this.mode === 'free') {
        this.drive(want, force * (this.low ? (this.who === KOBA ? T.crawl * 0.5 : T.crawl) : T.run), dt);
        if (jumpNow && canJump && !(this.low && this.under())) { if (this.low && this.who === KOBA && P.spring) { this.low = false; this.jump(T.high * T.spring, true); this.say('spring'); } else { this.low = false; this.jump(T.high); this.say('jump'); } }
        else if (rushNow) this.rush(want);
      }
    }
    // up and down
    if (!this.ground && this.mode !== 'dash') {
      const g = this.pull(), v0 = this.v[1]; if (this.rising && !this.full && !I.jump && v0 > 0) { this.v[1] *= T.cut; this.rising = false; }
      const k = this.v[1] > HANG ? 1 : this.v[1] > -HANG && (I.jump || this.full) ? 1 - T.hang : this.v[1] <= 0 ? T.fall : 1; let v1 = this.v[1] - g * k * dt; if (this.v[1] > HANG && v1 < HANG) { const a = (this.v[1] - HANG) / (g * k), kk = I.jump || this.full ? 1 - T.hang : 1; v1 = HANG - g * kk * (dt - a); } v1 = max(v1, -11); this.moveY(((this.v[1] + v1) / 2) * dt, v1);
    } else this.moveY(0, 0);
    this.moveXZ(this.v[0] * dt, this.v[2] * dt);
    if (this.mode === 'charge' && this.wall && this.wall.hard > 0.5) { if (this.wall.box.cracked && P.charge) { this.room.smash(this.wall.box, this.dir, this.p); this.say('smash'); const v = T.charge; this.v[0] = this.dir[0] * v; this.v[2] = this.dir[1] * v; } else { this.turnTo('bonk'); this.v = [-this.dir[0] * 2.4, 2.2, -this.dir[1] * 2.4]; this.ground = false; this.left = -9; this.say('bonk'); } }
    if (this.mode === 'dash' && this.wall && this.wall.hard > 0.85) this.turnTo('free');
    this.meet(I);
    // a side-on stretch keeps her on its line
    const side = this.room.sideAt?.(this.p); if (side) { const [ax, at] = side.line, d = at - this.p[ax]; this.p[ax] += clamp(d, -3 * dt, 3 * dt); if (abs(d) < 0.02) this.v[ax] = 0; }
    if (want && /free|dash|charge|windup|slide/.test(this.mode)) { const d = this.mode === 'free' ? want : this.dir; this.yaw = atan2(d[0], d[1]); if (this.mode === 'free') this.dir = d; }
    this.look();
  }
  turnTo(mode) { this.mode = mode; this.since = 0; }
  steer(want, most) { const a = atan2(this.dir[0], this.dir[1]), b = a + clamp(wrap(atan2(want[0], want[1]) - a), -most, most); return [sin(b), cos(b)]; }
  brake(dt) { const s = this.speed, a = (this.tune.run / max(0.01, this.tune.stop)) * dt; if (s <= a) { this.v[0] = this.v[2] = 0; } else { this.v[0] -= (this.v[0] / s) * a; this.v[2] -= (this.v[2] / s) * a; } }
  drive(want, most, dt) { // toward the speed the stick asks for
    const T = this.tune, tx = want ? want[0] * most : 0, tz = want ? want[1] * most : 0, dx = tx - this.v[0], dz = tz - this.v[2], d = hypot(dx, dz); if (d < 1e-6) return; const s = this.speed, along = s > 0.01 && want ? (this.v[0] * want[0] + this.v[2] * want[1]) / s : 1; let a;
    if (this.ground) a = !want || along < 0.2 || s > most + 0.05 ? T.run / max(0.004, T.stop) : T.run / max(0.004, T.grip);
    else a = (T.run / max(0.02, T.grip)) * T.air * (want ? 1 : 0.35); if (!this.ground && s > T.run * 1.02 && along > 0.6) { /* speed from a dash is not thrown away in the air */ a = 2.2 + (1 - along) * 40; } const k = min(1, (a * dt) / d); this.v[0] += dx * k; this.v[2] += dz * k;
  }
  jump(h, full = false) { this.v[1] = this.push(h); this.ground = false; this.on = null; this.left = -9; this.jumpAt = -9; this.rising = true; this.full = full; this.top = this.p[1]; }
  rush(want) {
    const T = this.tune, P = T.powers, t = this.t; if (want) this.dir = want; else this.dir = [sin(this.yaw), cos(this.yaw)];
    if (this.who === PRANA) { if (!P.dash || t - this.dashAt[0] < T.dashWait + T.dashTime) return false; if (!this.ground && t - this.left > T.coyote) { if (!P.airDash || this.airUsed) return false; this.airUsed = true; } this.dashAt[0] = t; this.rushAt = -9; this.turnTo('dash'); this.rising = false; this.say('dash'); return true; }
    if (!P.charge || !this.ground || this.low || t - this.dashAt[1] < 0.35) return false; this.dashAt[1] = t; this.rushAt = -9; this.turnTo('windup'); this.say('windup'); return true;
  }
  swap() { // any time, also in the air. Only where the other one does not fit it does not work
    const to = 1 - this.who; if (this.low && this.under(SIZE.low[to])) { this.say('nofit'); return; } this.who = to; this.swapped = this.t; if (this.mode === 'dash' || this.mode === 'charge' || this.mode === 'windup' || this.mode === 'slide') { const s = min(this.speed, this.tune.run * this.tune.dashJump), v = max(0.001, this.speed); this.v[0] *= s / v; this.v[2] *= s / v; this.turnTo('free'); } this.low = this.low && this.under(); this.say('swap');
  }

  /* what is in the way */
  near(b, r) { const x = clamp(this.p[0], b.x0, b.x1), z = clamp(this.p[2], b.z0, b.z1); return hypot(this.p[0] - x, this.p[2] - z) < r; }
  under(tall = SIZE.tall) { const y0 = this.p[1] + 0.02, y1 = this.p[1] + tall; for (const b of this.room.solids) if (!b.off && b.y0 < y1 && b.y1 > y0 && b.y0 >= this.p[1] + 0.1 && this.near(b, SIZE.wide - 0.02)) return b; return null; }
  moveXZ(dx, dz) {
    this.p[0] += dx; this.p[2] += dz; const r = SIZE.wide; for (let n = 0; n < 3; n++) {
      let hit = false; for (const b of this.room.solids) {
        if (b.off || this.p[1] >= b.y1 - 1e-4 || this.p[1] + this.tall <= b.y0 + 1e-4) continue; const cx = clamp(this.p[0], b.x0, b.x1), cz = clamp(this.p[2], b.z0, b.z1); let ex = this.p[0] - cx, ez = this.p[2] - cz, d = hypot(ex, ez); if (d >= r) continue;
        const up = b.y1 - this.p[1]; if (up <= (this.ground ? STEP_UP : this.v[1] <= 0.5 ? this.tune.nudge : 0) && this.free(b.y1)) { this.p[1] = b.y1; if (!this.ground) this.land(b, -this.v[1]); this.on = b; continue; }
        if (d < 1e-6) { /* the middle is inside: out by the shortest way */ const q = [[this.p[0] - b.x0, -1, 0], [b.x1 - this.p[0], 1, 0], [this.p[2] - b.z0, 0, -1], [b.z1 - this.p[2], 0, 1]].sort((u, v) => u[0] - v[0])[0]; ex = q[1]; ez = q[2]; this.p[0] += ex * (q[0] + r); this.p[2] += ez * (q[0] + r); d = 1; } else { this.p[0] += (ex / d) * (r - d); this.p[2] += (ez / d) * (r - d); ex /= d; ez /= d; }
        const vn = this.v[0] * ex + this.v[2] * ez, s = this.speed; if (vn < 0) { if (!this.wall || -vn / max(s, 0.01) > this.wall.hard) this.wall = { box: b, n: [ex, ez], hard: -vn / max(s, 0.01), v: -vn }; this.v[0] -= ex * vn; this.v[2] -= ez * vn; } hit = true;
      } if (!hit) break;
    }
  }
  free(y) { for (const b of this.room.solids) if (!b.off && b.y0 < y + this.tall && b.y1 > y + 1e-4 && this.near(b, SIZE.wide - 0.01)) return false; return true; }
  moveY(dy, v1) {
    const y0 = this.p[1], y1 = y0 + dy; if (this.ground || dy <= 0) {
      // the highest thing under the feet between where they were and where they are going
      const reach = this.ground ? y0 - STEP_UP : y1; let best = null; for (const b of this.room.solids) if (!b.off && b.y1 <= y0 + 2e-3 + max(0, b.moved?.[1] || 0) && b.y1 >= reach - 1e-4 && (!best || b.y1 > best.y1) && this.near(b, SIZE.foot)) best = b;
      if (best) { this.p[1] = best.y1; if (!this.ground) this.land(best, -v1); this.on = best; this.ground = true; this.v[1] = 0; this.airUsed = false; return; }
      if (this.ground) { this.ground = false; this.on = null; this.left = this.t; this.rising = false; this.top = y0; this.v[1] = 0; if (this.low && !this.under()) this.low = false; return; } this.p[1] = y1; this.v[1] = v1; return;
    }
    const h = this.tall; for (const b of this.room.solids) { if (b.off || b.y0 < y0 + h - 0.02 || b.y0 >= y1 + h || !this.near(b, SIZE.wide - 0.03)) continue;
      // the head hits an edge: slip past it if only a little is missing
      const cx = clamp(this.p[0], b.x0, b.x1), cz = clamp(this.p[2], b.z0, b.z1), ex = this.p[0] - cx, ez = this.p[2] - cz, d = hypot(ex, ez), need = SIZE.wide - 0.03 - d; if (d > 1e-4 && need <= this.tune.nudge) { this.p[0] += (ex / d) * (need + 0.002); this.p[2] += (ez / d) * (need + 0.002); continue; }
      this.p[1] = b.y0 - h - 1e-3; if (v1 > 1) this.say('head'); this.v[1] = 0; this.rising = false; return; }
    this.p[1] = y1; this.v[1] = v1; if (v1 > 0) this.top = max(this.top, y1);
  }
  land(box, v) { this.ground = true; this.on = box; this.airUsed = false; this.rising = false; this.full = false; this.say('land', { v }); this.v[1] = 0; }

  /* vacuums to bounce on, bones to pick up, crushers, pits */
  meet(I) {
    const T = this.tune, [x, y, z] = this.p;
    for (const r of this.room.robots) { if (r.away > 0) continue; const d = hypot(x - r.p[0], z - r.p[2]), top = r.p[1] + r.tall; if (d > r.wide + SIZE.foot + 0.03) continue;
      if (this.v[1] < 0.1 && !this.ground && y <= top + 0.02 && y > top - 0.13) { this.p[1] = top; this.jump(T.high * T.bounce); this.full = !I.jump; this.airUsed = false; this.dashAt = [-9, -9]; if (this.mode !== 'free') this.turnTo('free'); this.room.stomp(r); this.say('stomp'); return; }
      if (this.mode === 'charge' && abs(y - r.p[1]) < 0.2) { this.room.fling(r, this.dir); this.say('fling'); } else if (r.on && this.mode !== 'bonk' && y < top - 0.03 && y > r.p[1] - 0.2 && d < r.wide + 0.13) { const nx = (x - r.p[0]) / max(d, 0.01), nz = (z - r.p[2]) / max(d, 0.01); this.turnTo('bonk'); this.v = [nx * 2.6, 2, nz * 2.6]; this.ground = false; this.left = -9; this.say('ouch'); } }
    for (const b of this.room.bones) if (!b.got && hypot(x - b.p[0], y + 0.2 - b.p[1], z - b.p[2]) < 0.42) { b.got = true; this.say('bone', { bone: b }); }
    if (y < this.room.deep) this.lose('fall'); else for (const b of this.room.movers) if (!b.off && b.y0 < y + this.tall - 0.05 && b.y1 > y + 0.05 && this.near(b, SIZE.wide * 0.55)) { this.lose('crush'); break; }
  }
  lose(why) { this.falls++; this.say(why); this.turnTo('gone'); this.v = [0, 0, 0]; }
  look() { // the last place where one stood safely
    const b = this.on; this.steady = this.ground && this.mode === 'free' && b && !b.path && !b.cracked ? this.steady + STEP : 0; if (this.steady > 0.12) { const m = 0.18, [x, y, z] = this.p; if (x > b.x0 + m && x < b.x1 - m && z > b.z0 + m && z < b.z1 - m && !this.under()) this.safe = [x, y, z, this.yaw]; }
  }
}
