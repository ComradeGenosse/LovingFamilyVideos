// Every number that decides how the dogs feel to play. The sliders in the game change exactly these; levels are built around them.
// v: what it is now, a b: ends of the slider, s: one notch
const T = (name, v, a, b, s, unit = '') => ({ name, v, a, b, s, unit });
export const GROUPS = {
  Running: { run: T('Run speed', 4.4, 2, 8, 0.1, 'm/s'), grip: T('Time to full speed', 0.09, 0, 0.4, 0.01, 's'), stop: T('Time to stop', 0.07, 0, 0.4, 0.01, 's') },
  Jumping: { high: T('Jump height', 0.85, 0.4, 1.6, 0.05, 'm'), rise: T('Time to the top', 0.29, 0.16, 0.5, 0.01, 's'), fall: T('Falls faster by', 1.7, 1, 3, 0.05, '×'), cut: T('Short hop when you let go', 0.42, 0, 1, 0.02, ''), hang: T('Floats at the top', 0.5, 0, 0.9, 0.05, ''), air: T('Steering in the air', 0.8, 0.1, 1, 0.05, '') },
  Zoomies: { dashFar: T('Dash distance', 2.4, 1, 5, 0.1, 'm'), dashTime: T('Dash time', 0.16, 0.06, 0.4, 0.01, 's'), dashWait: T('Wait before the next', 0.30, 0, 1, 0.05, 's'), dashJump: T('Speed kept when jumping out', 1.45, 1, 2.2, 0.05, '×') },
  'Spring Tail': { spring: T('Height, times a jump', 2, 1.2, 3, 0.1, '×') },
  Charge: { charge: T('Charge speed', 7.6, 4, 12, 0.2, 'm/s'), windup: T('Wind-up', 0.18, 0, 0.5, 0.02, 's'), chargeFar: T('Charge distance', 4.6, 2, 9, 0.2, 'm') },
  Crouching: { crawl: T('Crawl speed', 1.7, 0.5, 4, 0.1, 'm/s'), slide: T('Belly slide distance', 2.1, 0.5, 5, 0.1, 'm') },
  'Changing dogs': { boopTime: T('How long it takes', 1, 0.5, 2, 0.02, 's'), boopSlow: T('Slow motion', 0.65, 0, 0.9, 0.05), boopSquish: T('Squishiness', 1, 0, 2, 0.1, '×'), boopLight: T('Brightness of the burst', 1, 0, 1.5, 0.1, '×') },
  'Hidden help': { coyote: T('Jump after leaving an edge', 0.09, 0, 0.25, 0.01, 's'), early: T('Press too early by', 0.12, 0, 0.3, 0.01, 's'), nudge: T('Nudge past corners', 0.08, 0, 0.2, 0.01, 'm'), bounce: T('Stomp bounce, times a jump', 1, 0.5, 2, 0.05, '×') },
  Camera: { camFar: T('Distance', 2.8, 1.4, 6, 0.1, 'm'), camTurn: T('Stick speed', 3, 0.8, 7, 0.1, ''), camHelp: T('Turns by itself', 0.5, 0, 1, 0.05, '') },
};
export const POWERS = { crouch: 'Crouch and slide', dash: 'Zoomies', airDash: 'Air dash', spring: 'Spring Tail', charge: 'Charge' };
export const ITEMS = Object.assign({}, ...Object.values(GROUPS));
const START = Object.fromEntries(Object.entries(ITEMS).map(([k, i]) => [k, i.v])), KEY = 'corgi-block-room';
/* the numbers as the game reads them: tune.run, tune.high … and tune.powers.dash */
export class Tune {
  constructor() { this.reset(false); }
  reset(keep = true) { Object.assign(this, START); this.powers = Object.fromEntries(Object.keys(POWERS).map((k) => [k, true])); if (keep) this.save(); }
  load() { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in ITEMS) if (Number.isFinite(o[k])) this[k] = Math.min(ITEMS[k].b, Math.max(ITEMS[k].a, o[k])); Object.assign(this.powers, o.powers || {}); } catch { /* no memory here */ } return this; }
  set(k, v) { const i = ITEMS[k]; this[k] = +Math.min(i.b, Math.max(i.a, Math.round(v / i.s) * i.s)).toFixed(4); this.save(); }
  power(k, on) { this.powers[k] = on; this.save(); }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ ...Object.fromEntries(Object.keys(ITEMS).map((k) => [k, this[k]])), powers: this.powers })); } catch { /* no memory here */ } }
  changed(k) { return Math.abs(this[k] - START[k]) > 1e-6; }
  text() { return Object.entries(GROUPS).map(([g, I]) => `${g}\n${Object.entries(I).map(([k, i]) => `  ${i.name}: ${+this[k].toFixed(3)}${i.unit ? ' ' + i.unit : ''}${this.changed(k) ? `  (was ${START[k]})` : ''}`).join('\n')}`).join('\n'); }
}
