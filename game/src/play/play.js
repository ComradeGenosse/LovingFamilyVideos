// The game you play: buttons go to body.js in steps of the same length, moves.js lets the dog follow. There is one dog at a time; changing dogs plays the signature effect (src/fx/magic.js). Nara watches from her bed.
import * as THREE from 'three/webgpu'; import { Dog } from '../dog/brain.js'; import { Body, STEP } from './body.js'; import { Runner } from './moves.js'; import { View } from './view.js'; import { Pad } from './pad.js'; import { Tune } from './tune.js'; import { Panel } from './panel.js'; import { Sound } from './sound.js'; import { SCALE } from '../dog/size.js';
const { min, max, hypot, sin, cos, atan2, exp, PI, abs } = Math, V3 = THREE.Vector3, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI));
/* said once, the first time one gets there: [x0, x1, z0, z1, words] */
const SIGNS = [[-17, -4.4, -1.4, 1.4, 'Presses, seen from the side. The double one only opens for a blink: dash through.'], [4.4, 17, -1.6, 1.6, 'Bounce from vacuum to vacuum. Every bounce refills the dash.'], [-1.6, 1.6, 4.3, 14, 'Low places. Prana crawls, or slides while she runs. Koba does not fit.'], [-13, -5, 6, 11, 'Koba breaks the cracked wall with a charge. The ledges are for his Spring Tail.'], [-37, -1.9, -25, -20, 'Side view from here on. Ride the lift, or jump and dash over the gap.']];
export class Play {
  constructor(game, world, room) {
    Object.assign(this, { game, world, room, herd: world.herd }); const L = world.herd.dogs.map((d) => d.legs), S = room.start; this.tune = new Tune().load(); this.body = new Body(room, this.tune); const mute = typeof document === 'undefined'; /* tests play without a page */ this.sound = mute ? NOBODY : new Sound(); this.pad = mute ? NOBODY : new Pad(); this.pad.news = (t) => this.toast(t); this.view = new View(game.cam, room, this.tune);
    this.runners = [0, 1].map((i) => { const r = new Runner(i, L[i], room, S); r.tune = this.tune; return r; }); this.magic = world.magic; const bed = room.boxes.find((b) => b.kind === 'bed'), nx = (bed.x0 + bed.x1) / 2, nz = (bed.z0 + bed.z1) / 2 + 0.06; this.nara = new Dog(2, L[2], { height: () => bed.y1 }, [nx, nz, -2.45]); this.nara.c.sit = [1, 0]; this.nara.want = { sit: 1 }; this.dogs = [...this.runners, this.nara]; this.states = [];
    this.acc = 0; this.freeze = 0; this.afterPop = 0; this.hits = {}; this.was = [...this.body.p]; this.time = 0; this.told = new Set(); this.panel = mute ? NOBODY : new Panel(game.ui.root, this); this.here(); this.falls = 0; this.last = { held: {}, hit: {}, look: [0, 0], swipe: [0, 0], x: 0, z: 0 };
  }
  stop() { this.pad.stop(); this.sound.stop(); this.panel.remove(); }
  toast(t) { this.game.ui.toast(t); }
  get lead() { return this.runners[this.body.who]; } get other() { return this.runners[1 - this.body.who]; }
  again() { this.room.reset(); this.body.place(...this.room.start); this.was = [...this.body.p]; this.view.first = true; this.view.a = PI; this.here(); this.toast('Once more'); }
  // both dogs are where the controls are; only one of them is in the picture
  here() { const { body } = this, [x, y, z] = body.p, P = { p: [x, y, z], v: [0, 0, 0], yaw: body.yaw, ground: true, mode: 'free', since: 1, low: false, lowFor: 0, dir: [...body.dir], speed: 0 }; this.P = P; this.grand = false; this.magic?.clear(); this.runners.forEach((r, i) => { r.jumpTo(x, y, z, body.yaw); this.states[i] = r.play(P, 1 / 60, null); r.fresh = true; }); this.seen = null; }

  /* time passes. dt: seconds since the last picture; gives back how far away the camera should be sharp */
  tick(dt, I = this.pad.read()) {
    dt = max(dt, 0.0005); /* two pictures at the same moment: speeds would be divided by nothing, and a dog whose numbers are broken never comes back */
    if (this.grand) I = { ...I, x: 0, z: 0, held: {}, hit: {} }; this.last = I; const { body, room, view, panel, magic } = this, real = dt; dt *= this.pace(); this.time += dt; if (I.hit.menu) panel.toggle(); this.pad.menu = panel.open; if (panel.open) panel.steer(I, real); else if (I.hit.up && this.pad.kind !== 'keys') this.great(); if (I.hit.home) this.again(); if (I.hit.behind) view.behind(body.yaw); for (const k of ['jump', 'crouch', 'rush', 'swap']) if (I.hit[k]) this.hits[k] = true;
    if (this.sound.wake && !this.sound.ok && Object.keys(I.hit).length) this.sound.wake(); const way = view.way(I), side = room.sideAt(body.p); if (side) { const k = side.line[0] === 2 ? 0 : 1, l = hypot(...way); way[k] = abs(way[k]) > 0.35 * l ? Math.sign(way[k]) * l : 0; way[1 - k] = 0; } if (this.freeze > 0) this.freeze -= dt; else this.acc = min(this.acc + dt, 0.1);
    // Before the pop another press can change who comes out. Count the hold from the frame that actually showed the flash, in real seconds.
    body.canSwap = !this.grand && this.afterPop <= 0;
    while (this.acc >= STEP) { this.acc -= STEP; const h = this.hits; this.was = [...body.p]; room.step(STEP); body.step({ x: way[0], z: way[1], jump: !!I.held.jump, crouch: !!I.held.crouch, jumpHit: !!h.jump, crouchHit: !!h.crouch, rushHit: !!h.rush, swapHit: !!h.swap }); this.hits = {}; if (body.events.length) this.hear(); if (room.events.length) this.hearRoom(); if (this.freeze > 0) { this.acc = 0; break; } }
    // At high frame rates a slow-motion frame can contain the pop but no physics step.
    // Honour a press in that frame before the effect picks its next dog.
    if (this.hits.swap && body.canSwap && body.mode !== 'gone') { this.hits.swap = false; body.swap(); this.hear(); }
    this.afterPop = max(0, this.afterPop - real);
    const k = this.acc / STEP, p = hypot(body.p[0] - this.was[0], body.p[1] - this.was[1], body.p[2] - this.was[2]) > 0.6 ? [...body.p] : body.p.map((x, i) => mix(this.was[i], x, k)), P = (this.P = { p, v: [...body.v], yaw: body.yaw, ground: body.ground, mode: body.mode, since: body.since, low: body.low, lowFor: body.lowFor, dir: [...body.dir], full: body.full, riding: !!body.on?.path, speed: body.speed });
    if (P.mode === 'gone' && magic?.run) { magic.clear(); this.grand = false; } const cam = this.game.cam.position, look = [cam.x, cam.y, cam.z], shown = magic?.shows(1 - body.who); this.states[body.who] = this.lead.play(P, dt, look); if (shown) this.states[1 - body.who] = this.other.play({ ...P, mode: 'free', full: false }, dt, look); /* the one who leaves keeps running while she does */ this.watch(dt); this.runners.forEach((r, i) => { if (i === body.who || shown) for (const u of r.puffs) this.world.blocks.puff(u.at, u.n, u.v); r.puffs.length = 0; }); magic?.step(real);
    this.trail(dt, P); view.pulse = magic?.pulse || 0; const far = view.update(dt, I, { ...P, dir: P.dir }, this.lead, this.grand ? real : 0); this.world.blocks.update(dt, this.dogs.map((d, i) => ({ x: d.x, y: this.shows(i) ? d.y : -99, z: d.z })), this.below(P)); const b = room.bones.filter((g) => g.got).length; panel.hud(body.who, b, room.bones.length, this.pad.kind, this.tune.powers); SIGNS.forEach((s, i) => { if (!this.told.has(i) && P.ground && p[0] > s[0] && p[0] < s[1] && p[2] > s[2] && p[2] < s[3]) { this.told.add(i); this.game.ui.hint(s[4]); } }); return far;
  }
  // where a jump would come down
  below(P) { if (P.ground || P.mode === 'gone') return null; const [x, y, z] = P.p; let h = -99; for (const [a, b] of [[0, 0], [0.08, 0], [-0.08, 0], [0, 0.08], [0, -0.08]]) h = max(h, this.room.floor(x + a, z + b, y + 0.05)); for (const r of this.room.robots) if (!(r.away > 0) && hypot(x - r.p[0], z - r.p[2]) < r.wide + 0.1 && r.p[1] + r.tall <= y + 0.05) h = max(h, r.p[1] + r.tall); return h > -20 ? [x, h, z] : null; }
  trail(dt, P) { this.dust = (this.dust || 0) - dt; if (this.dust > 0 || !P.ground) return; const b = this.world.blocks, q = [P.p[0] - P.dir[0] * 0.25, P.p[1], P.p[2] - P.dir[1] * 0.25]; if (P.mode === 'charge') { b.puff(q, 2, 0.5, [-P.dir[0], -P.dir[1]], 1.2); this.dust = 0.035; } else if (P.mode === 'slide') { b.puff(q, 1, 0.35, null, 0.9); this.dust = 0.05; } else if (P.mode === 'windup') { b.puff(q, 1, 0.8, [-P.dir[0] * 1.5, -P.dir[1] * 1.5]); this.dust = 0.06; } else if (P.speed > this.tune.run * 0.9 && P.mode === 'free') { b.puff(q, 1, 0.2, null, 0.5); this.dust = 0.13; this.sound.play('paw', 1); } }

  /* what just happened */
  hear() {
    const { body, sound, world: { blocks }, view, pad } = this; for (const e of body.events) {
      const w = e.what, at = e.at; if (w === 'land') { if (e.v > 1.2) { sound.play('land', e.v); if (e.v > 5) pad.shake(0.12, 0.10, 45); } } else if (w === 'bone') { sound.play('bone'); pad.shake(0.1, 0.5, 120); const n = this.room.bones.filter((g) => g.got).length; this.toast(n === this.room.bones.length ? 'All golden bones!' : `Golden bone ${n} of ${this.room.bones.length}`); } else if (w === 'nofit') { sound.play(w); this.toast('Koba does not fit in here'); } else if (w !== 'swap') sound.play(w, e.v);
      if (w === 'jump' || w === 'longjump') blocks.puff(at, 3, 0.4, null, 0.7); if (w === 'spring') { blocks.puff(at, 12, 1.3, null, 1.2); pad.shake(0.3, 0.6, 110); } if (w === 'dash') { blocks.puff(at, 7, 0.5, [-body.dir[0] * 1.6, -body.dir[1] * 1.6]); pad.shake(0.15, 0.5, 80); } if (w === 'smash') { this.freeze = 0.055; view.bump(0.75); pad.shake(1, 0.7, 220); } if (w === 'bonk') { view.bump(0.4); pad.shake(0.7, 0.3, 130); blocks.puff(at, 8, 1); } if (w === 'ouch') { this.freeze = 0.045; view.bump(0.35); pad.shake(0.6, 0.6, 130); } if (w === 'stomp' || w === 'fling') { this.freeze = 0.032; view.bump(w === 'fling' ? 0.5 : 0.14); pad.shake(0.4, 0.4, 80); blocks.puff(at, 5, 0.9); } if (w === 'crush') { view.bump(0.5); pad.shake(1, 0.4, 200); blocks.puff(at, 14, 1.4); }
      if (w === 'swap') this.change(); if (w === 'back') { this.was = [...body.p]; this.here(); this.magic?.start(body.who, body.who, { ...this.around(), arrive: true }); } }
    body.events.length = 0;
  }
  hearRoom() { for (const e of this.room.events) { const d = e.at ? hypot(e.at[0] - this.body.p[0], e.at[2] - this.body.p[2]) : 0; if (e.what === 'slam') { if (d < 9) { this.sound.play('slam', 1 / (1 + d * d * 0.12)); if (d < 3) { this.view.bump(0.16 * (1 - d / 3)); } this.world.blocks.puff([e.at[0], e.at[1], e.at[2]], 8, 1.6, null, 1.1); } } else if (e.what === 'smash') this.world.blocks.burst(e.box, e.dir, e.at); } this.room.events.length = 0; }

  /* one dog goes, the other comes: same place, same speed, same stride */
  change(big = false) {
    const { body, magic, sound } = this, from = 1 - body.who, r = magic?.run;
    if (!r || r.burst || r.from !== body.who) this.lead.like(this.other); // leave the visible dog in stride if the player changes their mind
    magic?.start(from, body.who, this.around(big));
    if (!r || r.burst) sound.leave(magic?.run?.P.in ?? (big ? 2.95 : 0.62 * this.tune.boopTime), big);
  }
  // what the effect wants to know about this place, and what happens when the star bursts
  around(big = false) {
    const cam = this.game.cam.position, first = this.other, ground = () => { const [x, y, z] = this.P.p, h = this.room.floor(x, z, y + 0.1); return h > -20 ? h : y - 3; };
    return { T: this.tune.boopTime, big, light: this.tune.boopLight, squish: this.tune.boopSquish, turns: big ? 0.8 : 0, eye: [cam.x, cam.y, cam.z], v: () => this.P.v, ground,
      at: () => {
        // Follow the collar tag until the star has grown. Even in a crouch keep its centre clear of the floor.
        const { p, yaw, low } = this.P, m = [p[0] + sin(yaw) * 0.09, p[1] + (low ? 0.15 : 0.235), p[2] + cos(yaw) * 0.09], q = this.magic.run;
        if (q && !q.burst) {
          const k = clamp(1 - q.t / q.P.grow[1]), d = this.herd.dogs[first.i];
          if (k > 0 && d.bones) {
            const t = (this.tagAt ||= new V3()).copy(d.tag.userData.home).applyMatrix4(d.bones.neck.matrixWorld);
            if (hypot(t.x - m[0], t.y - m[1], t.z - m[2]) < 0.6) m.forEach((x, i) => { m[i] = mix(x, t.getComponent(i), k * k * (3 - 2 * k)); });
          }
          m[1] = max(m[1], ground() + 0.95 * this.magic.star);
        }
        return m;
      },
      boom: (q) => {
        this.afterPop = 0.15 * q.P.T;
        if (big) { this.lead.meets = this.lead.t + 5; this.view.bump(1); } // the quick change leaves the camera to the player
        const C = q.C, low = q.o.ground(), k = q.soft;
        this.sound.burst(this.body.who, big ? 1.6 : q.o.arrive ? 0.5 : 0.6 + 0.4 * k, big); this.pad.shake(big ? 1 : 0.35, big ? 1 : 0.6, big ? 500 : 110);
        if (C[1] - low < 0.7) for (let i = 0; i < (big ? 16 : 7); i++) { const a = (i / (big ? 16 : 7)) * 2 * PI + q.seed; this.world.blocks.puff([C[0] + sin(a) * 0.16, low, C[2] + cos(a) * 0.16], 1, 0.3, [sin(a) * (big ? 4 : 2), cos(a) * (big ? 4 : 2)], big ? 1.5 : 0.8); }
      }, done: () => { this.grand = false; } };
  }
  /* the great version: she stands still, the camera comes closer and walks around her */
  great() { const { body, magic } = this; if (!magic || magic.run || this.grand || body.mode === 'gone' || !body.ground || body.low) return; this.grand = true; body.v = [0, 0, 0]; body.turnTo('free'); body.who = 1 - body.who; this.change(true); }
  // changing dogs slows the world down for a moment, if one wants that
  pace() {
    const r = this.magic?.run; if (!r || r.o.big || r.o.arrive) return 1;
    const { t, P } = r, amount = t < P.in ? t / (0.05 * P.T) : 1 - (t - P.in) / (0.25 * P.T);
    return 1 - this.tune.boopSlow * clamp(amount);
  }
  shows(i) { return i > 1 || (!this.lead.vis.hidden && (this.magic?.shows(i) ?? i === this.body.who)); }

  // Nara sits on her bed and follows everything with her eyes
  watch(dt) { const n = this.nara, p = this.lead.headAt(), h = n.headAt(), far = hypot(p[0] - h[0], p[2] - h[2]), t = n.t, cam = this.game.cam.position, who = far < 9 && sin(t * 0.37) > -0.75 ? p : [cam.x, cam.y, cam.z], turn = wrap(atan2(who[0] - h[0], who[2] - h[2]) - n.yaw); n.vWant = 0; n.yawWant = n.yaw; n.want = { sit: 1, turn: clamp(turn, -1.2, 1.2), nod: clamp(-atan2(who[1] - h[1], max(0.3, far)) * 0.9, -0.5, 0.4), happy: 0.55 + 0.45 * sin(t * 0.21), wag: 0.4, brow: 0.5, ear: 0, smile: n.who.smile + 0.1, quick: 7 }; n.move(dt); this.states[2] = n.act(dt); }

  /* hands the poses to the graphics card */
  show() { const seen = this.dogs.map((d, i) => this.shows(i)); this.magic?.write(); this.dogs.forEach((d, i) => { const hid = !seen[i], a = [sin(d.yaw), cos(d.yaw)], g = i < 2 ? [d.under_(d.x + a[0] * 0.13, d.z + a[1] * 0.13), d.under_(d.x - a[0] * 0.31, d.z - a[1] * 0.31)] : [d.y, d.y]; if (d.fresh || (seen[i] && !this.seen?.[i])) { this.herd.dogs[i].fresh = true; d.fresh = false; } this.herd.pose(i, this.states[i], { x: d.x, z: d.z, y: hid ? -60 : d.y, yaw: d.yaw, tilt: d.tilt_ || [0, 0], ground: hid ? [-99, -99] : g, open: (d.open = d.open == null ? 1 : mix(d.open, this.sky(d), 0.15)) }); }); this.seen = seen; this.herd.after(); }
  sky(d) { let n = 0; for (const [x, y, z] of RAYS) if (this.room.feel([d.x, d.y + 0.16, d.z], [x, y, z], 6, 0.02) > 5.9) n++; return 0.30 + 0.70 * (n / RAYS.length); }
  /* what the free camera and the rest of the game ask for */
  step() { return this.states; } get cam() { return this.game.cam.position; } middle(o = new V3()) { const d = this.lead; return o.set(d.x, d.y, d.z); } call() { this.sound.play('bone'); }
}
const NOBODY = { open: false, kind: 'pad', play() {}, shake() {}, hud() {}, stop() {}, remove() {}, toggle() {}, steer() {}, leave() {}, burst() {}, read: () => ({ x: 0, z: 0, look: [0, 0], swipe: [0, 0], held: {}, hit: {} }) };
const RAYS = Array.from({ length: 14 }, (_, i) => { const y = 0.25 + (0.72 * (i + 0.5)) / 14, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [cos(a) * r, y, sin(a) * r]; }); void SCALE;
