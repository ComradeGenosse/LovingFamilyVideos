// The switch at both ends of the sliders and at the defaults. No graphics card required.
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector4 } from 'three/webgpu';
import { FILM } from '../src/dog/herd.js';
import { Magic } from '../src/fx/magic.js';
import { Play } from '../src/play/play.js';
import { Room } from '../src/play/room.js';
import { KOBA, PRANA } from '../src/play/body.js';
import { ITEMS } from '../src/play/tune.js';

function setup(T = 1, squish = 1) {
  const rows = (n) => Array.from({ length: n }, () => new Vector4());
  const herd = { D: rows(384), B: rows(12), first: [0, 1e5, 2e5], dogs: Object.values(FILM).map(({ LEG }) => ({ legs: LEG, count: { short: 1e5 } })) };
  const magic = new Magic(herd, null), cam = new PerspectiveCamera(46, 16 / 9, 0.06, 1200);
  const play = new Play({ cam, ui: { toast() {}, hint() {} } }, { herd, magic, blocks: { puff() {}, update() {} } }, new Room());
  Object.assign(play.tune, { boopTime: T, boopSquish: squish });
  const pops = [], leaves = [];
  play.sound = { play() {}, leave(dt) { leaves.push(dt); }, burst(who) { pops.push({ who, at: magic.clock }); } };
  const tick = (hit = {}, dt = 1 / 60, held = hit) => play.tick(dt, { x: 0, z: 0, look: [0, 0], swipe: [0, 0], held, hit });
  return { play, body: play.body, magic, herd, tick, pops, leaves };
}

// Sample the actual placement function for eyes, tag and collar and the values sent to the coat shader.
assert.equal(ITEMS.boopTime.a, 0.5);
assert.equal(ITEMS.boopTime.b, 2);
assert.equal(ITEMS.boopTime.v, 1);
for (const T of [0.5, 1, 2]) for (const squish of [0, 1, 2]) {
  const { magic, herd, play } = setup(T, squish);
  magic.start(PRANA, KOBA, play.around());
  const { P } = magic.run;
  assert.equal(P.in, 0.62 * T);
  for (let frame = 0; frame <= 500; frame++) {
    const t = frame / 500 * T;
    magic.step(t - magic.run.t);
    magic.write();
    const come = t >= P.in, i = come ? KOBA : PRANA, b = i * 128;
    const { C } = magic.run, reach = herd.D[b + 126].w;
    assert.equal(herd.D[b + 121].w, come ? 2 : 1);
    assert.equal(herd.D[(1 - i) * 128 + 121].w, 0);
    assert.ok(Math.abs(magic.pulse) <= 1.5);
    let last = 0;
    for (let n = 1; n <= 64; n++) {
      const d = reach * n / 64, p = [C[0] + d, C[1], C[2]], { at, k } = herd.fx[i].skin(p);
      const radius = at[0] - C[0];
      assert.ok(radius > last && Math.abs(radius - d * (1 - k)) < 1e-8, 'a point passed its neighbour');
      if (frame === 500) assert.ok(Math.abs(radius - d) < 0.0005, 'the dog did not settle within half a millimetre');
      last = radius;
    }
    if (t >= 0.24 * T && !come) {
      // Minimum of cos(5a) + 0.1 cos(10a) is -0.9, then take the shorter axis.
      const stretch = 1 + magic.squash, inside = magic.star * (1 - 0.9 * P.points) * Math.min(stretch, 1 / stretch);
      assert.ok(last < inside, `outside the star at ${t} s (duration ${T}, squish ${squish})`);
    }
  }
}
console.log('Boop geometry at 0.5, 1 and 2 s: points stay in order, the star covers the dog, and she finishes at full size');

{
  const { body, magic, play, tick, pops, leaves } = setup();
  tick({ swap: true, rush: true });
  assert.equal(body.who, KOBA);
  assert.equal(body.mode, 'windup'); // Koba can charge on the very same press
  assert.equal(play.shows(PRANA), true);
  const first = magic.run;
  for (let i = 0; i < 5; i++) tick();
  assert.ok(Math.abs(play.pace() - 0.35) < 1e-8);
  tick({ swap: true });
  assert.equal(magic.run, first);
  assert.equal(first.to, PRANA);
  assert.deepEqual(leaves, [0.62]);
  for (let i = 0; i < 40 && !pops.length; i++) tick();
  assert.equal(pops[0]?.who, PRANA);
  assert.ok(Math.abs(play.time - 0.23) < 0.02);
  tick({ swap: true }); // just missed the pop, keep this single press
  assert.equal(body.who, PRANA);
  for (let i = 0; i < 12; i++) tick();
  assert.equal(body.who, KOBA);
  assert.equal(leaves.length, 2);
}
{
  const { tick, magic, pops } = setup(), dt = 1 / 144;
  tick({ swap: true }, dt);
  while (magic.run.t + dt < magic.run.P.in) tick({}, dt);
  tick({ swap: true }, dt);
  assert.equal(pops[0]?.who, PRANA, 'a press in the very last frame should still change who appears');
}
{
  const { body, play, tick } = setup();
  Object.assign(play.tune, { dashWait: 0, dashTime: 0.06 });
  tick({ jump: true });
  for (let i = 0; i < 8; i++) tick({}, 1 / 60, { jump: true });
  tick({ rush: true });
  assert.equal(body.airUsed, true);
  tick({ swap: true }); tick(); tick({ swap: true });
  for (let i = 0; i < 16; i++) tick();
  assert.ok(!body.ground && body.t - body.dashAt[0] > play.tune.dashTime);
  tick({ rush: true });
  assert.equal(body.who, PRANA);
  assert.notEqual(body.mode, 'dash', 'switching gave back a spent air dash');
}
{
  const { body, tick, pops, leaves, magic } = setup();
  body.lose('fall');
  for (let i = 0; i < 28; i++) tick();
  assert.equal(leaves.length, 0);
  assert.equal(pops.length, 1);
  assert.ok(magic.run.o.arrive && magic.run.burst);
}
for (const T of [0.5, 1, 2]) {
  const { tick, pops } = setup(T);
  for (let i = 0; i < 400; i++) tick({ swap: !(i % 2) }, [1 / 120, 1 / 60, 1 / 20][i % 3]);
  assert.ok(pops.length >= 5);
  const shortest = Math.min(...pops.slice(1).map((p, i) => p.at - pops[i].at));
  assert.ok(shortest >= 0.34);
  console.log(`Mashing at ${T} s: closest pops ${shortest.toFixed(3)} s apart`);
}
