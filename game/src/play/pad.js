// What the hands do: any game controller the browser knows, a Steam Controller spoken to directly, or keyboard and mouse. All of them end up as the same few wishes.
const { abs, hypot, min, max } = Math;
const DEAD = 0.16, round = (x, y) => { const l = hypot(x, y); if (l < DEAD) return [0, 0]; const k = min(1, (l - DEAD) / (0.94 - DEAD)) / l; return [x * k, y * k]; };
export const DOES = ['jump', 'rush', 'crouch', 'swap', 'behind', 'menu', 'home', 'up', 'down', 'left', 'right'];
/* the usual layout ("standard"): A jump, X or RT or RB rush, B or LT or LB crouch, Y swap */
const STANDARD = { jump: [0], rush: [2, 7, 5], crouch: [1, 6, 4], swap: [3], behind: [11], menu: [9], home: [8], up: [12], down: [13], left: [14], right: [15] };
const KEYS = { Space: 'jump', Enter: 'jump', ShiftLeft: 'rush', ShiftRight: 'rush', KeyC: 'crouch', KeyX: 'crouch', KeyE: 'swap', KeyQ: 'behind', KeyT: 'menu', Backspace: 'home', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

/* the Steam Controller of 2026, straight from the USB stick or cable (WebHID; Chrome and Edge). Without Steam it only plays mouse and keyboard; asked to stop that every two seconds, it tells everything. Layout of its messages: SDL, controller_structs.h (zlib licence) */
const VALVE = 0x28de, MODELS = [0x1304, 0x1302, 0x1303, 0x1305], BIT = { a: 0x1, b: 0x2, x: 0x4, y: 0x8, r3: 0x20, view: 0x40, r4: 0x80, r5: 0x100, r: 0x200, down: 0x400, right: 0x800, left: 0x1000, up: 0x2000, menu: 0x4000, l3: 0x8000, l4: 0x20000, l5: 0x40000, l: 0x80000, padR: 0x200000, padRclick: 0x400000, rt: 0x800000, lt: 0x8000000 };
const STEAM = { jump: BIT.a | BIT.r4, rush: BIT.x | BIT.r | BIT.r5, crouch: BIT.b | BIT.l | BIT.l4, swap: BIT.y | BIT.l5, behind: BIT.r3 | BIT.padRclick, menu: BIT.menu, home: BIT.view, up: BIT.up, down: BIT.down, left: BIT.left, right: BIT.right };
export class Steam {
  constructor() { this.devices = new Map(); this.at = 0; this.b = 0; this.hits = 0; this.stick = [0, 0]; this.look = [0, 0]; this.swipe = [0, 0]; this.lt = this.rt = 0; this.touch = null; this.count = 0; }
  get on() { return performance.now() - this.at < 1500; }
  static fits(d) { return d.vendorId === VALVE && MODELS.includes(d.productId) && d.collections.some((c) => c.usagePage === 0xff00 && c.usage !== 0x0002); }
  async connect(ask = false) { // true: something was opened
    if (!navigator.hid) return false; let list = (await navigator.hid.getDevices()).filter(Steam.fits); if (ask) list = [...new Set([...list, ...(await navigator.hid.requestDevice({ filters: MODELS.map((productId) => ({ vendorId: VALVE, productId })) })).filter(Steam.fits)])];
    for (const d of list) { if (this.devices.has(d)) continue; try { if (!d.opened) await d.open(); } catch { continue; } this.devices.set(d, true); d.addEventListener('inputreport', (e) => this.hear(e.reportId, e.data)); this.quiet(d); } if (this.devices.size && !this.timer) this.timer = setInterval(() => { for (const d of this.devices.keys()) this.quiet(d); }, 2000); return this.devices.size > 0;
  }
  quiet(d) { if (!d.opened) return; let bits = 0; const walk = (c) => { for (const r of c.featureReports || []) if (r.reportId === 1) bits = max(bits, r.items.reduce((s, i) => s + i.reportSize * i.reportCount, 0)); (c.children || []).forEach(walk); }; d.collections.forEach(walk); const o = new Uint8Array(bits ? bits / 8 : 63); o.set([0x87, 6, 9, 0, 0, 48, 0x18, 0]); d.sendFeatureReport(1, o).catch(() => {}); }
  hear(id, v) {
    if ((id !== 0x42 && id !== 0x45 && id !== 0x47) || v.byteLength < 17) return; const s = (o) => v.getInt16(o, true) / 32767, b = v.getUint32(1, true); this.hits |= b & ~this.b; this.b = b; this.lt = s(5); this.rt = s(7); this.stick = [s(9), s(11)]; this.look = [s(13), -s(15)]; this.at = performance.now(); this.count++;
    const o = id === 0x47 ? 19 : 17; if (v.byteLength >= o + 12) { const x = s(o + 6), y = s(o + 8); if (b & BIT.padR) { if (this.touch) { const dx = x - this.touch[0], dy = y - this.touch[1]; if (hypot(dx, dy) < 0.5) { this.swipe[0] += dx; this.swipe[1] -= dy; } } this.touch = [x, y]; } else this.touch = null; }
  }
}

export class Pad {
  constructor() { this.steam = new Steam(); this.keys = new Set(); this.tapped = new Set(); this.mouse = [0, 0]; this.was = {}; this.kind = 'keys'; this.off = []; this.steam.connect().catch(() => {}); }
  listen(canvas) {
    const on = (t, k, f, o) => { t.addEventListener(k, f, o); this.off.push(() => t.removeEventListener(k, f, o)); }; let drag = null;
    on(window, 'gamepadconnected', (e) => { if (e.gamepad?.mapping === 'standard') { this.kind = 'pad'; this.news?.('Controller connected'); } else this.news?.('This controller speaks a language of its own. Start the browser from Steam, then it works.'); }); if (this.pads().length) this.kind = 'pad';
    on(window, 'keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey || e.target?.closest?.('input, textarea')) return; const d = KEYS[e.code]; if (d || /^Key[WASD]$/.test(e.code)) { if (!e.repeat && d) this.tapped.add(d); this.keys.add(e.code); this.kind = 'keys'; if (d) e.preventDefault(); } }); on(window, 'keyup', (e) => this.keys.delete(e.code)); on(window, 'blur', () => this.keys.clear());
    on(canvas, 'pointerdown', (e) => { drag = [e.clientX, e.clientY]; if (e.pointerType === 'mouse' && !document.pointerLockElement) try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* dragging works as well */ } }); on(window, 'pointerup', () => { drag = null; });
    on(window, 'pointermove', (e) => { if (document.pointerLockElement === canvas) { this.mouse[0] += e.movementX * 0.0026; this.mouse[1] += e.movementY * 0.0022; this.kind = 'keys'; } else if (drag) { this.mouse[0] += (e.clientX - drag[0]) * 0.005; this.mouse[1] += (e.clientY - drag[1]) * 0.004; drag = [e.clientX, e.clientY]; } });
  }
  stop() { this.off.forEach((f) => f()); this.off = []; this.keys.clear(); if (document.pointerLockElement) document.exitPointerLock(); }
  /* once per picture: { x, z: where to (right, ahead), look: [turn, tilt] of the stick, -1 … 1, swipe: radians by mouse or touch pad, held, hit: pressed since last time } */
  read() {
    const o = { x: 0, z: 0, look: [0, 0], swipe: this.mouse, held: {}, hit: {} }, K = this.keys; this.mouse = [0, 0]; const walk = !this.menu, cross = (d) => walk && /^(up|down|left|right)$/.test(d), k = (...c) => (c.some((x) => K.has(x) && (walk || !x.startsWith('Arrow'))) ? 1 : 0); /* the arrows run, unless the panel is open. A Steam Controller that Steam treats as a mouse and keyboard sends them too */ for (const c of K) if (KEYS[c] && !cross(KEYS[c])) o.held[KEYS[c]] = true; for (const d of this.tapped) if (!cross(d)) o.hit[d] = true; this.tapped.clear(); o.x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'); o.z = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown'); { const l = hypot(o.x, o.z); if (l > 1) { o.x /= l; o.z /= l; } }
    const now = {}; let axes = null;
    for (const p of this.pads()) { const press = (i) => p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.35); for (const d in STANDARD) if (STANDARD[d].some(press)) now[d] = true; axes ??= [0, 0, 0, 0]; const m = round(p.axes[0] || 0, p.axes[1] || 0), l = round(p.axes[2] || 0, p.axes[3] || 0); if (hypot(...m) > hypot(axes[0], axes[1])) { axes[0] = m[0]; axes[1] = m[1]; } if (hypot(...l) > hypot(axes[2], axes[3])) { axes[2] = l[0]; axes[3] = l[1]; } if (Object.keys(now).length || hypot(...axes) > 0.2) this.kind = 'pad'; }
    const S = this.steam; if (S.on) { if (!this.met) { this.met = true; this.kind = 'steam'; this.news?.('Steam Controller connected'); } axes ??= [0, 0, 0, 0]; const m = round(S.stick[0], -S.stick[1]), l = round(S.look[0], S.look[1]); if (hypot(...m) > hypot(axes[0], axes[1])) { axes[0] = m[0]; axes[1] = m[1]; } if (hypot(...l) > hypot(axes[2], axes[3])) { axes[2] = l[0]; axes[3] = l[1]; } for (const d in STEAM) { if (S.b & STEAM[d]) now[d] = true; if (S.hits & STEAM[d]) o.hit[d] = true; } if (S.rt > 0.3) now.rush = true; if (S.lt > 0.3) now.crouch = true; S.hits = 0; o.swipe[0] += S.swipe[0] * 1.5; o.swipe[1] += S.swipe[1] * 1.1; if (S.b || hypot(...axes) > 0.2 || hypot(...S.swipe) > 0) this.kind = 'steam'; S.swipe = [0, 0]; }
    if (axes) { if (hypot(axes[0], axes[1]) > hypot(o.x, o.z)) { o.x = axes[0]; o.z = -axes[1]; } o.look = [axes[2], axes[3]]; } for (const d in now) { o.held[d] = true; if (!this.was[d]) o.hit[d] = true; } this.was = now; return o;
  }
  pads() { try { return [...(navigator.getGamepads?.() || [])].filter((p) => p?.connected && p.mapping === 'standard'); } catch { this.barred = true; return []; } }
  get plugged() { return this.steam.on || this.pads().length > 0; }
  // a short shake. strong, weak: 0 … 1
  shake(strong, weak, ms) { for (const p of this.pads()) p.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch?.(() => {}); }
}
void abs;
/* the names of the buttons, for the hints */
export const NAMES = { pad: { jump: 'A', rush: 'RT', crouch: 'LT', swap: 'Y', menu: 'Menu', home: 'View', great: 'D-pad up' }, steam: { jump: 'A', rush: 'R2', crouch: 'L2', swap: 'Y', menu: 'Menu', home: 'View', great: 'D-pad up' }, keys: { jump: 'Space', rush: 'Shift', crouch: 'C', swap: 'E', menu: 'T', home: 'Backspace', great: 'G' } };
