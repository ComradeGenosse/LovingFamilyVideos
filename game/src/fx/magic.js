// The signature effect: decides what happens when. The star swallows one whole dog, squashes to a dot and pops the next one out. How it looks is in magic.wgsl.js.
// Everything follows from the time alone: the effect can stand still for a photograph, and one can walk around it.
import { F, set, slot } from '../engine/frame.js'; import { STRAYS } from '../dog/herd.js';
const { min, max, exp, sin, cos, hypot, random } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), ease = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); }, span = ([a, b], t) => ease((t - a) / max(1e-4, b - a)), mix = (a, b, t) => a + (b - a) * t;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = hypot(...a) || 1; return a.map((x) => x / l); }, turn = (v, k, a) => { const c = cos(a), s = sin(a), q = cross(k, v), d = dot(k, v) * (1 - c); return v.map((x, i) => x * c + q[i] * s + k[i] * d); };
/* white hair glows white and tan hair golden, but black hair has no colour that could glow: it burns like embers. The ring of the star is cold against all that warmth */
const EMBER = [[1.0, 0.44, 0.11], [1.0, 0.25, 0.055], [0.62, 0.50, 1.0]], RING = [0.60, 0.80, 1.0], REACH = 0.52;

/* Until 'in' the first dog leaves. Times below are seconds from the press, or from the pop for spring, wave, flash and loose.
   gulp: start, spread across the dog, duration. spring: start, spread, angular frequency, damping ratio.
   wobble: start, amplitude, decay, Hz. go: first copy leaves, spread, flight time. orbit: inner and outer radii in metres.
   wave: reach, speed, width, strength, lifetime. loose: count, speed, lifetime, light. drawn: count, distance, light. */
function quick(T = 1, squish = 1) {
  T = clamp(T, 0.5, 2);
  const times = (...a) => a.map(x => x * T), damping = squish <= 1 ? mix(0.98, 0.60, squish) : mix(0.60, 0.47, squish - 1);
  return {
    T, in: 0.62 * T, gulp: [...times(0.08, 0.02, 0.24), 0], spring: [0, 0.008 * T, 30 / T, damping],
    star: 0.24, grow: times(0, 0.26), boop: times(0.46, 0.58), dot: 0.012, points: 0.12,
    wobble: [0.23 * T, 0.18 * squish, 7 / T, 6 / T], squash: 0.25 * squish,
    pull: times(0, 0.10), go: times(0.02, 0.16, 0.22), orbit: [0.32, 0.62], spin: 16 / T, tilt: 0.55, roll: 0.28, fall: times(0.46, 0.57), trail: 0.02 * T,
    glow: 2.2, ring: 15, dark: 0.8, wave: [3.2, 2.2 / T, 0.09, 0.06, 0.9 * T], flash: [1.5, 0.12 * T], core: [8, 0.05 * T],
    loose: [3200, 6 / T, 1.3 * T, 6], drawn: [450, 1.0, 2.6],
  };
}
// G keeps its existing one-dog camera, timing and daylight cue. It uses the same intact coats.
const BIG = {
  T: 4.7, in: 2.95, gulp: [0.76, 0.055, 1.12, 0], spring: [0.02, 0.028, 8.5, 0.64],
  star: 0.165, grow: [0.75, 1.85], boop: [2.80, 2.95], dot: 0.012, points: 0.20,
  pull: [0.05, 0.75], go: [0.45, 0.85, 0.80], orbit: [0.30, 0.62], spin: 6.4, tilt: 0.52, roll: 0.26, fall: [2.42, 2.90], trail: 0.055,
  glow: 2.4, ring: 15, dark: 0.85, wave: [5.5, 1.9, 0.13, 0.075, 1.5], flash: [3.3, 0.34], core: [15, 0.09], loose: [1500, 7.5, 2.6, 7], drawn: [520, 1.05, 2.4], dusk: [0.15, 1.70, 0.84], dawn: [0.12, 1.35],
};

export class Magic {
  constructor(herd, post) { Object.assign(this, { herd, post, warm: 3, calm: !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches }); this.clear(); } // warm: for its first three pictures, still behind the loading screen, everything is drawn once, so that the first change of dogs does not wait for the graphics card to learn it
  clear() { this.run = null; this.bursts = [null, null]; this.next = 0; this.last = -9; this.clock = 0; this.on = false; }
  /* from goes, to comes. o: at() where the star is, v() how fast it moves along, ground: height of the floor, eye: where it is seen from, turns: by how much the camera will have gone around when the star is there (radians), T: how long it takes, big: the great version, light: brightness of the burst (1), arrive: nobody leaves, she only appears, boom(): called when it bursts */
  start(from, to, o) {
    const r = this.run; if (r && !r.burst && !o.arrive) { r.to = to; return; } /* changed her mind before the star has burst: then somebody else comes out of it */
    const P = o.big ? BIG : quick(o.T, o.squish), C = o.at(), c = turn(unit(o.eye.map((x, i) => x - C[i])), [0, 1, 0], o.turns || 0), up = unit([0, 1, 0].map((x, i) => x - c[i] * c[1])), side = cross(c, up), way = this.way = -(this.way || 1), roll = P.roll * way, U = up.map((x, i) => x * cos(roll) + side[i] * sin(roll)), axis = unit(U.map((x, i) => x * cos(P.tilt) + c[i] * sin(P.tilt)));
    // A fast repeat can put the bright disc and the pop of several switches into the same second.
    // Soften both, including the reflected light and the bend, without delaying input.
    const interval = min(P.T, this.clock - this.last);
    this.last = this.clock;
    const full = o.big ? 1 : span([0.72, 1.02], interval);
    const calm = this.calm ? 0.3 : 1;
    const soft = mix(0.06, 1, full) * calm * (o.light ?? 1), light = mix(0.22, 1, full) * calm;
    this.run = { from, to, o, P, t: o.arrive ? P.in : 0, C, axis, way, burst: false, spin: way * P.spin, soft, light, seed: random() * 6 };
  }
  step(dt) {
    this.clock += dt; const r = this.run; for (const b of this.bursts) if (b) b.t += dt; this.bursts = this.bursts.map((b) => (b && b.t > max(b.P.loose[2], b.P.wave[4]) ? null : b));
    if (r) { r.t += dt; r.C = r.o.at(); if (!r.burst && r.t >= r.P.in) { r.burst = true; const v = r.o.v(); this.bursts[this.next++ % 2] = { t: r.t - r.P.in, C: [...r.C], v, P: r.P, low: r.o.ground(), who: [r.from, r.to], soft: r.soft }; r.o.boom?.(r); } if (r.t > r.P.in + this.home(r.P)) { r.o.done?.(r); this.run = null; } }
    this.on = !!this.run || this.bursts.some(Boolean);
  }
  home(P) { return P.T - P.in; }
  // Degrees of lens movement. No kick or camera cut for a normal switch.
  get pulse() {
    const r = this.run; if (!r || this.calm) return 0;
    const { P, t } = r, x = t - P.in;
    if (P === BIG) return x < 0 ? -4.68 * ease(t / P.in) ** 2 : 6.48 * r.soft * exp(-x / 0.28) - 4.68 * exp(-x / 0.03);
    return x < 0 ? -1.1 * ease(t / P.in) ** 2 : 1.5 * min(r.soft, 1) * exp(-x / (0.085 * P.T)) - (r.o.arrive ? 0 : 1.1 * exp(-x / (0.03 * P.T)));
  }
  /* how much daylight is left, 1: all of it */
  get day() { const r = this.run; if (!r?.P.dusk) return 1; const { P, t } = r, k = r.burst ? 1 - span(P.dawn, t - P.in) : span(P.dusk, t); return 1 - P.dusk[2] * (this.calm ? 0.5 : 1) * k; }
  /* is this dog in the picture? */
  shows(i) { const r = this.run; return r ? i === (r.burst ? r.to : r.from) : null; }
  get star() {
    const r = this.run; if (!r || r.burst) return 0;
    const { P, t } = r;
    return mix(P.star * span(P.grow, t), P.dot, span(P.boop, t));
  }
  get squash() {
    const r = this.run; if (!r || r.burst || !r.P.wobble) return 0;
    const { P, t } = r, [start, amount, decay, hz] = P.wobble, x = max(0, t - start);
    const flat = span(P.boop, t);
    return amount * exp(-decay * x) * sin(2 * Math.PI * hz * x) * (1 - flat) + P.squash * 4 * flat * (1 - flat);
  }

  /* hands it all to the graphics card; once a picture, after the dogs have been posed */
  write() {
    const { herd, run: r, post } = this, D = herd.D; herd.fx = null; for (let i = 0; i < 3; i++) D[i * 128 + 121].w = 0; const day = this.day, own = day ** -0.65; /* what shines by itself does not get darker with the day */ if (post) { post.L.y = 0.34 + 0.33 * (1 - day); post.L.z = 1; post.G.z = day; } set('shock', 0); set('shockC', 0); set('glow', 0); set('starB', 0); set('soil', 0); F[slot.star].w = 0; F[slot.starC].set(...RING, r?.P.points ?? 0.12); herd.loose = false; for (const b of herd.B) b.w = -1; if (this.warm > 0) { this.warm--; herd.loose = this.on = true; } if (!this.on) return;
    if (r) {
      const { P, C, axis, light, burst: come } = r, i = come ? r.to : r.from, b = i * 128, t = come ? r.t - P.in : r.t;
      const R = this.star, S = come ? P.spring : P.gulp, speed = P === BIG ? 1 : 1 / P.T;
      F[slot.star].set(...C, R); set('disk', ...axis, r.way); set('soil', r.o.ground(), this.squash, 0.12 * r.way, come ? 0 : 1);
      D[b + 121].set(...C, come ? 2 : 1); D[b + 122].set(...axis, r.spin); D[b + 123].set(t, ...P.go);
      D[b + 124].set(R, ...P.orbit, span(P.fall, t)); D[b + 125].set(P.glow * own * light, P.trail, come ? 0 : span(P.pull, t), speed);
      D[b + 126].set(...EMBER[i], REACH); D[b + 127].set(...S);
      herd.fx = [null, null, null]; herd.fx[i] = { leaving: !come, skin: (p) => this.skin(p, t, S, come, C) };
      if (!come) {
        const u = span(P.grow, t), last = span(P.boop, t);
        const angle = 0.25 * r.way * (t / P.in) * (P === BIG ? 3 : 1) + 0.1 * sin(r.seed);
        // Wait until her face is covered before bending the background. Leave only the outlined dot at the end.
        const bend = span([P.grow[1] * 0.76, P.grow[1] * 1.21], t) * (1 - last) * light;
        const rim = 1 + 2.5 * last * (1 - last) * r.soft;
        set('starB', angle, bend, P.ring * own * u * light * rim, P.dark * u * (1 - last) * light);
        set('glow', 1.0, 0.62, 0.30, 0.22 * own * u * light * (1 - last));
        if (post) post.L.z = 1 + (0.9 + 1.1 * (1 - day)) * u * light;
        this.streaks(r, own * light);
      }
    }
    this.bursts.forEach((q, k) => { if (!q) return; const { P, t, C, soft } = q, W = P.wave, x = t / W[4], a = k * 4, B = herd.B, first = herd.first[q.who[1]], n = herd.dogs[q.who[1]].count.short; if (x < 1 && q === this.newest()) { set('shock', W[0] * (1 - exp(-W[1] * t)), W[2] * (1 + 2.5 * x), W[3] * (1 - x) ** 1.5 * (0.4 + 0.6 * soft), 1.1 * soft * (1 - x) ** 2); set('shockC', ...C, P.core[0] * own * soft * exp(-t / P.core[1])); const f = P.flash[0] * own * soft * exp(-t / P.flash[1]), h = exp(-t / (P.flash[1] * 0.6)); set('glow', 1.0, mix(0.36, 0.66, h), mix(0.10, 0.36, h), f); if (!r || r.burst) { F[slot.star].set(...(r ? r.C : C), 0); } if (post) post.L.z = 1 + 0.7 * soft * exp(-t / P.flash[1]); /* more than this lies over the picture like fog */ } if (t < P.loose[2]) { herd.loose = true; B[a].set(...C, t); B[a + 1].set(...q.v, q.low); B[a + 2].set(min(STRAYS, P.loose[0]), P.loose[1], P.loose[2], P.loose[3] * own * soft); B[a + 3].set(first, n, 0, 0); } });
  }
  newest() { const [a, b] = this.bursts; return !a ? b : !b ? a : a.t < b.t ? a : b; }
  streaks(r, own) { const { P, t, C } = r, B = this.herd.B; this.herd.loose = true; B[8].set(...C, t); B[9].set(0, 0, 0, 0); B[10].set(min(STRAYS, P.drawn[0]), P.drawn[1], 1, P.drawn[2] * own); B[11].set(this.herd.first[r.from], this.herd.dogs[r.from].count.short, 1, P.fall[1]); }
  // Match fx_size in magic.wgsl.js for the eyes, collar, tag and tongue. Ease the last fraction of the spring to rest even at maximum squish.
  skin(p, t, S, come, C) {
    const v = p.map((x, i) => x - C[i]), far = min(hypot(...v) / REACH, 1);
    const [start, spread, rate, damping] = S;
    let k;
    if (!come) {
      const x = clamp((t - start - spread * far) / rate);
      k = x ** 3 * (x * (6 * x - 15) + 10);
    } else {
      const x = rate * max(0, t - start - spread * (1 - far)), w = Math.sqrt(1 - damping * damping);
      k = exp(-damping * x) * (cos(w * x) + damping / w * sin(w * x)) * (1 - ease((x - 7) / 4));
    }
    const size = max(0.015, 1 - k);
    return { k: 1 - size, at: C.map((c, i) => c + v[i] * size) };
  }
  draw(rt) { this.herd.flyOut.value.set(rt.width, rt.height); this.post.go(this.herd.flying, rt); }
}
