// The block room: a course of plain blocks to find out how running, jumping and the dogs' powers feel. Everything in it is a box, written down in metres.
// x to the right, y up, z toward the viewer; the course starts in the middle and leads away along -z. Knows nothing about drawing (blocks.js does that), so it can be tested without a screen.
const { min, max, abs, hypot, sin, PI, floor } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), ease = (t) => t * t * (3 - 2 * t);
export const DEEP = -8;                               // how far down the blocks go; under them lies the mist
/* one box. kind: floor, block, low (a beam to crawl under), crack (Koba's charge breaks it), press (comes down), lift (moves), bed */
const box = (x0, x1, y0, y1, z0, z1, kind = 'block', more = {}) => ({ x0, x1, y0, y1, z0, z1, kind, ...more });
const deck = (x0, x1, z0, z1, top = 0, more = {}) => box(x0, x1, DEEP, top, z0, z1, 'floor', more);

function course() {
  const B = [], R = [], G = [], S = [];
  const bone = (x, y, z, name) => G.push({ p: [x, y + 0.34, z], name, got: false }), vac = (x, y, z, more = {}) => R.push({ p: [x, y, z], home: [x, y, z], yaw: more.yaw ?? 0, wide: 0.19, tall: 0.12, away: 0, dip: 0, on: false, ...more });
  // a press: waits up there, comes down fast, stays, goes up again. up, down: seconds; at: when in the round it starts
  const press = (x0, x1, z0, z1, floorY, { up = 1.1, down = 0.55, rise = 0.55, at = 0, high = 1.5, tall = 1.3 } = {}) => { const fall = 0.11, round = up + fall + down + rise; B.push(box(x0, x1, floorY + high, floorY + high + tall, z0, z1, 'press', { path: (t) => { let u = (t + at) % round; if (u < up) return [0, u > up - 0.16 ? 0.03 * sin((u - up) * 90) : 0, 0]; u -= up; if (u < fall) return [0, -high * (u / fall) ** 2, 0]; u -= fall; if (u < down) return [0, -high, 0]; u -= down; return [0, -high * (1 - ease(u / rise)), 0]; }, round, up })); };
  const lift = (x0, x1, y0, y1, z0, z1, way, round, at = 0) => B.push(box(x0, x1, y0, y1, z0, z1, 'lift', { path: (t) => { const u = 0.5 - 0.5 * Math.cos(((t / round + at) % 1) * 2 * PI); return way.map((w) => w * u); }, round }));

  /* the yard in the middle */
  B.push(deck(-4, 4, -4, 4)); B.push(box(2.55, 3.55, 0, 0.11, 2.35, 3.45, 'bed')); /* Nara's bed */
  for (const [x, z, h] of [[-3.4, 3.4, 0.45], [-2.6, 3.4, 0.9]]) B.push(box(x - 0.4, x + 0.4, 0, h, z - 0.4, z + 0.4)); // two steps to hop on
  vac(-1.6, 0, 2.2, { on: true, way: [[-2.6, 2.1], [0.9, 2.1]], speed: 0.45 });

  /* 1  steps and gaps, straight ahead */
  B.push(deck(-1.3, 1.3, -7.6, -5.3)); B.push(deck(-1.2, 1.2, -11.2, -9.2, 0.45)); B.push(deck(-1.1, 1.1, -14.7, -13.0, 0.95)); B.push(deck(-1.0, 1.0, -18.4, -16.8, 0.95)); B.push(deck(-1.3, 1.3, -23.4, -21.2, 0.95));
  /* ... and from there side-on. The camera looks toward +z, so that the sun shines on what one sees; to the right is -x. Here `side(a, b, …)`: from a to b metres on the way */
  const z0 = -23.4, z1 = -21.2, zm = (z0 + z1) / 2, side = (a, b, top, more) => B.push(deck(-b, -a, z0 + 0.35, z1 - 0.35, top, more)), pr = (a, b, y, o) => press(-b, -a, z0 + 0.45, z1 - 0.45, y, o);
  side(2.9, 5.1, 0.95); side(6.9, 8.0, 1.65); side(9.6, 10.6, 2.3); side(12.3, 17.6, 2.3); pr(13.4, 14.5, 2.3, { up: 0.95, at: 0 }); pr(15.4, 16.5, 2.3, { up: 0.95, at: 1.0 });
  lift(-19.9, -18.7, 2.1, 2.3, z0 + 0.55, z1 - 0.55, [-2.3, 0, 0], 4.2); side(24.6, 27.4, 2.3); B.push(box(-26.9, -25.7, 2.3 + 0.35, 2.3 + 2.6, z0 + 0.35, z1 - 0.35, 'low'));
  for (const [a, y] of [[29.0, 2.0], [31.0, 2.3], [33.0, 2.6]]) vac(-a, y, zm, { post: true, yaw: -PI / 2 }); side(34.6, 36.8, 3.1); bone(-36.0, 3.1, zm, 'side');
  S.push({ x0: -37.4, x1: -1.9, z0: z0 - 1, z1: z1 + 1, y0: -4, y1: 12, line: [2, zm], look: PI });

  /* 2  presses, to the left: the middle pair is only open for a moment */
  B.push(deck(-17.2, -4, -1.2, 1.2)); press(-6.6, -5.5, -1.1, 1.1, 0, { up: 1.2 }); for (const x of [-9.5, -10.6]) press(x, x + 1.1, -1.1, 1.1, 0, { up: 0.02, down: 0.85, rise: 0.27, at: 0.3 }); /* open for a third of a second: whoever runs is too slow */ press(-13.1, -12.0, -1.1, 1.1, 0, { up: 0.7, at: 0 }); press(-15.0, -13.9, -1.1, 1.1, 0, { up: 0.7, at: 0.5 }); bone(-16.5, 0, 0, 'press');
  S.push({ x0: -17.6, x1: -4.6, z0: -1.7, z1: 1.7, y0: -2, y1: 7, line: [2, 0], look: PI });

  /* a platform 5.9 m away: a jump out of a dash gets 5 m far, so this one needs the dash in the air as well */
  B.push(deck(-10.4, -8.8, -8.7, -7.1)); bone(-9.6, 0, -7.9, 'far');

  /* 3  vacuums over nothing, to the right */
  B.push(deck(4, 6.2, -1.0, 1.0)); [[7.7, 0.0, 0], [9.5, 0.15, 0.3], [11.3, 0.3, -0.3], [13.1, 0.55, 0]].forEach(([x, y, z]) => vac(x, y, z, { post: true })); B.push(deck(14.4, 16.6, -1.1, 1.1, 0.8)); bone(15.9, 0.8, 0, 'vacuum');

  /* 4  Prana's way, toward the viewer: under the wall, then a slide under three beams */
  B.push(deck(-1.6, 1.6, 4, 14.4)); B.push(box(-1.6, 1.6, 0.35, 2.2, 5.6, 6.5, 'low')); for (const z of [8.6, 10.6, 12.2]) B.push(box(-1.6, 1.6, 0.35, 1.0, z, z + 0.7, 'low')); bone(0, 0, 13.8, 'low');

  /* 5  Koba's corner: a wall that only gives way to a charge, and ledges twice as high as a jump */
  B.push(deck(-13.4, -5.6, 6.0, 9.0)); B.push(deck(-5.6, -1.6, 6.9, 8.1)); B.push(box(-9.4, -9.0, 0, 1.7, 6.0, 9.0, 'crack')); B.push(box(-9.4, -9.0, 1.7, 2.3, 6.0, 9.0, 'block')); B.push(box(-13.4, -13.0, 0, 2.3, 6.0, 9.0, 'block')); B.push(box(-13.0, -9.4, 0, 2.3, 8.7, 9.0, 'block')); B.push(box(-13.0, -9.4, 0, 2.3, 6.0, 6.3, 'block')); for (let x = -13.4; x < -9.1; x += 0.5) B.push(box(x, x + 0.3, 2.3, 2.46, 6.0, 9.0, 'block')); /* beams for a roof, so that nobody drops in from the ledges */ bone(-12.2, 0, 7.4, 'wall');
  B.push(box(-7.4, -5.9, 0, 1.4, 8.99, 10.4, 'floor')); B.push(box(-9.4, -7.6, 0, 2.8, 9.2, 10.8, 'floor')); B.push(box(-12.2, -10.2, 0, 4.2, 9.2, 10.9, 'floor')); bone(-11.2, 4.2, 10.05, 'tower');
  return { boxes: B, robots: R, bones: G, sides: S };
}

export class Room {
  constructor() { Object.assign(this, course()); this.start = [0, 0, 1.6, PI]; this.deep = -3.2; this.t = 0; this.events = []; this.boxes.forEach((b, i) => { b.i = i; b.base = [b.x0, b.x1, b.y0, b.y1, b.z0, b.z1]; b.moved = b.path ? [0, 0, 0] : null; }); this.solids = this.boxes; this.movers = this.boxes.filter((b) => b.path); this.reset(); }
  reset() { for (const b of this.boxes) { b.off = false; b.cracked = b.kind === 'crack'; } for (const g of this.bones) g.got = false; for (const r of this.robots) { r.p = [...r.home]; r.away = 0; r.dip = 0; r.fly = null; } this.step(0); }
  step(dt) {
    this.t += dt; for (const b of this.movers) { const [x, y, z] = b.path(this.t), o = b.base, n = [o[0] + x, o[2] + y, o[4] + z]; b.moved[0] = n[0] - b.x0; b.moved[1] = n[1] - b.y0; b.moved[2] = n[2] - b.z0; b.x0 = n[0]; b.x1 = o[1] + x; b.y0 = n[1]; b.y1 = o[3] + y; b.z0 = n[2]; b.z1 = o[5] + z; if (b.kind === 'press') { const down = b.y0 < o[2] - 0.5 * 1.5; if (b.moved[1] === 0 && b.was < 0 && down) this.events.push({ what: 'slam', at: [(b.x0 + b.x1) / 2, b.y0, (b.z0 + b.z1) / 2], box: b }); b.was = b.moved[1]; } }
    for (const r of this.robots) {
      if (r.away > 0) { r.away -= dt; if (r.fly) { r.fly[1] -= 9.8 * dt; for (let k = 0; k < 3; k++) r.p[k] += r.fly[k] * dt; r.roll = (r.roll || 0) + dt * 9; } if (r.away <= 0) { r.p = [...r.home]; r.fly = null; r.roll = 0; } } r.dip *= Math.exp(-dt * 7);
      if (r.way && !(r.away > 0)) { const [a, b] = r.way, long = hypot(b[0] - a[0], b[1] - a[1]), T = long / r.speed + 0.7, u = (this.t / T) % 2, k = clamp((u < 1 ? u : 2 - u) * (T / (T - 0.7)) - 0.35 / (T - 0.7)); const want = Math.atan2(b[0] - a[0], b[1] - a[1]) + (u < 1 ? 0 : PI), d = want - r.yaw; r.yaw += (d - 2 * PI * Math.round(d / (2 * PI))) * min(1, dt * 7); r.p[0] = a[0] + (b[0] - a[0]) * k; r.p[2] = a[1] + (b[1] - a[1]) * k; }
    }
  }
  smash(b, dir, at) { b.off = true; b.cracked = false; this.events.push({ what: 'smash', box: b, dir: [...dir], at: [...at] }); }
  stomp(r) { r.dip = 1; r.away = r.post ? 0 : 2.2; r.stop = this.t; this.events.push({ what: 'stomp', at: [...r.p], robot: r }); }
  fling(r, dir) { r.away = 3; r.fly = [dir[0] * 6, 3.6, dir[1] * 6]; this.events.push({ what: 'fling', at: [...r.p], robot: r }); }
  sideAt(p) { return this.sides.find((s) => p[0] > s.x0 && p[0] < s.x1 && p[2] > s.z0 && p[2] < s.z1 && p[1] > s.y0 && p[1] < s.y1); }
  /* the top of the highest thing at (x, z) that is not above y */
  floor(x, z, y) { let h = -99; for (const b of this.solids) if (!b.off && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 <= y && b.y1 > h) h = b.y1; return h; }
  /* how far one can go from a in direction d (length 1) before hitting something, at most `far`. r: how thick the feeler is */
  feel(a, d, far, r = 0) { let best = far; for (const b of this.solids) { if (b.off) continue; let t0 = 0, t1 = best; for (const [k, lo, hi] of [[0, b.x0, b.x1], [1, b.y0, b.y1], [2, b.z0, b.z1]]) { if (abs(d[k]) < 1e-9) { if (a[k] < lo - r || a[k] > hi + r) { t1 = -1; break; } continue; } const u = (lo - r - a[k]) / d[k], v = (hi + r - a[k]) / d[k]; t0 = max(t0, min(u, v)); t1 = min(t1, max(u, v)); if (t0 > t1) break; } if (t0 <= t1 && t0 < best) best = t0; } return best; }
}
void floor;
