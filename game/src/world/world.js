// Puts the meadow together and draws one frame of it.
import * as THREE from 'three/webgpu';
import { Stage, OUTPUTS } from '../engine/stage.js'; import { F, set, get, slot } from '../engine/frame.js'; import { Post } from '../engine/post.js';
import { Land } from './land.js'; import { Sky } from './sky.js'; import { Grass } from './grass.js'; import { makeGround, grain } from './ground.js'; import { Trees } from './trees.js'; import { Flora } from './flora.js'; import { Herd } from '../dog/herd.js'; import { Air } from './air.js';
export const halton = (i, b) => { let f = 1, s = 0; while (i > 0) { f /= b; s += f * (i % b); i = Math.floor(i / b); } return s; };
const rest = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });

export class World {
  constructor(r, q) { this.r = r; this.q = q; this.stage = new Stage(r, q); this.time = 0; this.way = [0, 0]; this.windDir = [0.83, 0.56]; this.wind = 0.42; this.frame = 0; this.focus = new THREE.Vector3(0, 0.2, 0); this.sunAz = -2.02; this.sunEl = 0.255; this.haze = 1.6; this.cover = 0.44; this.still = false; this.mist = [0.0007, 0.011, 0.55]; this.jitterN = 32; this.parts = { herd: true, grass: true, trees: true, flora: true }; }
  async build(say = () => {}, base = './') {
    const { r, q, stage } = this; stage.size(this.w || 1280, this.h || 720); const herd = new Herd(r, null, q), hair = herd.load.bind(herd); say(0.04, 'Shaping the land'); await rest(); const land = (this.land = new Land()); this.sky = new Sky(r, q);
    const w = (this.ctx = { land, csm: stage.csm.depthTexture, coatBody: stage.coatBody.depthTexture, coatNear: stage.coatNear.depthTexture, coatLayers: stage.coatLayers.texture, coatRes: q.coatRes, env: this.sky.env.texture, sky: this.sky.map.texture, outputs: OUTPUTS, which: stage.which, grain: grain() }); herd.world = w; const dogs = hair(base, (p, d) => say(0.10 + 0.5 * p, `Brushing ${d[0].toUpperCase() + d.slice(1)}`)); dogs.catch(() => {});
    await rest(); this.grass = new Grass(r, w, q); await rest(); this.trees = new Trees(r, w, q, this.sunAz); await rest(); this.flora = new Flora(r, w); await rest(); this.ground = makeGround(w); this.herd = await dogs; say(0.66, 'Painting the sky'); await rest();
    this.scene = new THREE.Scene(); this.scene.add(herd.group, this.trees.group, this.flora.group, this.grass.group, this.ground); this.glass = new THREE.Scene(); this.glass.add(herd.glass); const cast = (this.casters = new THREE.Scene()); cast.add(herd.casters, this.trees.casters, this.flora.casters, this.grass.casters); const only = (o, s) => o.traverse((m) => { m.userData.squares ??= s; }); only(herd.casters.children[0], [0, 1, 2]); only(herd.casters.children[1], [0, 1]); only(this.flora.casters, [0, 1]); only(this.grass.casters, [0, 1]);
    await this.setLight(); this.post = new Post(r, stage, w, q); this.post.size(stage.w, stage.h, this.W, this.H); this.air = new Air(w, stage, this.post, this.flora.tops, q.motes ?? 700); this.scene.add(this.air.group); this.post.extra = (rt) => this.air.draw(rt); this.ready = true; return this;
  }
  async setLight({ el = this.sunEl, az = this.sunAz, haze = this.haze, cover = this.cover } = {}) { this.sunEl = el; this.sunAz = az; this.haze = haze; this.cover = cover; const L = await this.sky.make({ el, az, haze, cover }); this.stage.sun.copy(this.sky.sun); this.post?.snap && (this.post.snap.value = 1); return L; }
  size(w, h, W = w, H = h) { this.w = w; this.h = h; this.W = W; this.H = H; if (this.post) { this.stage.size(w, h); this.post.size(w, h, W, H); this.air.makeDust(); this.cut = true; } }
  /* moves time on: wind, dogs, trampled grass. acts: what the dogs do (see dog/brain.js) */
  step(dt) { this.time += dt; this.air.step(dt, this.time); const v = 2.1 * this.wind + 0.5, [x, z] = this.way; this.way = [x + this.windDir[0] * v * dt, z + this.windDir[1] * v * dt]; F[slot.cam].w = this.time; F[slot.sun].w = Math.max(1e-4, dt); set('wind', this.windDir[0], this.windDir[1], this.wind, 1); set('wind2', this.way[0], this.way[1], x, z); }
  /* one picture of the world into post.old[…]; how: { jitter, dof, reset } */
  draw(cam, { jitter = null, shift = [0, 0], time = (n, f) => f(), reset = false, accumulate = -1 } = {}) { // accumulate: number of this picture in a photograph
    const { r, stage, herd, grass, trees, flora, post, q } = this, n = this.frame++, P = this.parts, k = (n % this.jitterN) + 1, [jx, jy] = jitter || [halton(k, 2) - 0.5, halton(k, 3) - 0.5]; reset = reset || this.cut; if (this.cut) stage.fresh = true; stage.frame = n; stage.camera(cam, jx, jy, ...shift);
    const squares = reset || n < 4 ? [0, 1, 2, 3] : [[0, 1], [0, 2], [0, 1], [0, 3]][n % 4]; /* the shadow around the dogs is new in every picture, the wider ones take turns */ stage.cascades(cam, this.focus, squares); set('fog', ...this.mist, 0); set('tune0', 1, q.hairMin || 0.55, this.still ? 0 : 1, accumulate < 0 ? 0 : 1); set('tune1', q.grassCastFar[1], q.far, 0, 0); r.setClearColor(0x000000, 0);
    if (P.herd) { herd.aim(stage.sun); herd.choose(cam); if (!this.still) time('dogs', () => r.compute(herd.moveKernels())); } time('plants', () => { grass.update(this.focus); trees.update(cam); trees.pick(); trees.castPick(); flora.pick(); grass.cast(); });
    time('sun', () => { stage.castAll(this.casters, cam, squares); if (P.herd) { stage.draw(herd.shadeScenes.body, cam, stage.coatBody, true); stage.draw(herd.shadeScenes.near, cam, stage.coatNear, true); stage.draw(herd.shadeScenes.layers, cam, stage.coatLayers, true); } });
    if (P.herd) time('hair', () => herd.light(r)); herd.group.visible = herd.glass.visible = P.herd; grass.group.visible = P.grass; trees.group.visible = P.trees; flora.group.visible = P.flora;
    time('picture', () => { stage.draw(this.scene, cam, stage.main, true); stage.draw(this.glass, cam, stage.over); }); time('air', () => { post.shade(); post.compose(); }); time('steady', () => (accumulate < 0 ? post.steady(reset) : post.mean(accumulate))); this.cut = false;
  }
  finish(rt, time = (n, f) => f()) { time('lens', () => { this.post.lens(); this.post.bloom(); this.post.finish(rt); }); }
  aimLens(cam, dist, stops, on = true) { const h = this.stage.h, fl = 0.012 / Math.tan((cam.fov * Math.PI) / 360), c = ((fl * fl) / (stops * Math.max(0.05, dist - fl))) / 0.024; this.post.K.set(dist, c * h * 0.5, Math.min(30, h * 0.021), on ? 1 : 0); }
}
void get;
