// Everything that is written over the picture: loading, names, buttons, the menu, results.
export const LIGHTS = { golden: 'Golden hour', late: 'Late afternoon', last: 'Last light', mist: 'Morning mist' }, LEVELS = ['low', 'medium', 'high', 'ultra', 'cinematic'];
const icon = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS = { call: icon('<ellipse cx="6.300" cy="11.200" rx="1.700" ry="2.200"/><ellipse cx="9.900" cy="7" rx="1.700" ry="2.400"/><ellipse cx="14.100" cy="7" rx="1.700" ry="2.400"/><ellipse cx="17.700" cy="11.200" rx="1.700" ry="2.200"/><path d="M12 12.200c2.200 0 4.600 2.600 4.600 4.800 0 1.500-1.100 2.200-2.300 2.200-.9 0-1.500-.5-2.300-.5s-1.400.5-2.300.5c-1.200 0-2.300-.7-2.300-2.200 0-2.200 2.400-4.800 4.600-4.800z"/>'), photo: icon('<path d="M4 7.500h3.400L9 5h6l1.600 2.500H20v11.500H4z"/><circle cx="12" cy="13" r="3.600"/>'), film: icon('<rect x="3.500" y="6.500" width="11.500" height="11" rx="1.600"/><path d="M15 10.600l5.500-3v8.800l-5.500-3z"/>'), menu: icon('<path d="M4 7.500h9M17.500 7.500H20M4 16.500h2.500M11 16.500h9"/><circle cx="15.200" cy="7.500" r="2.200"/><circle cx="8.800" cy="16.500" r="2.200"/>') };
const touch = () => matchMedia('(hover: none) and (pointer: coarse)').matches, el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
export class UI {
  constructor(root) {
    this.root = root; const T = touch(); root.innerHTML = `
<section class="load" aria-live="polite"><div class="sun"><i></i></div><div class="line"><b></b></div><h1>Working title</h1><p class="who">Prana, Koba &amp; Nara</p><p class="step">Opening the gate</p><button class="go" hidden>Start the game</button></section>
<div class="live" hidden>
  <output class="rate" hidden></output><p class="hint"></p><p class="toast" role="status"></p>
  <nav class="names" aria-label="Whom the camera follows"><button data-do="follow" data-who="0">Prana</button><button data-do="follow" data-who="1">Koba</button><button data-do="follow" data-who="2">Nara</button><button data-do="follow" data-who="-1">All three</button></nav>
  <div class="tools"><button data-do="call" aria-label="Call the dogs" data-tip="Call the dogs · C">${ICONS.call}</button><button data-do="film" aria-label="Film camera" data-tip="Film camera · O" aria-pressed="false">${ICONS.film}</button><button data-do="photo" aria-label="Photo" data-tip="Photo · P">${ICONS.photo}</button><button data-do="menu" aria-label="Menu" data-tip="Menu · M" aria-expanded="false">${ICONS.menu}</button></div>
  <div class="shot" hidden><span class="count"></span><button data-do="save">Save picture</button><button data-do="photo">Carry on</button></div>
  <aside class="menu" hidden aria-label="Menu">
    <header><h2>Working title</h2><button class="shut" data-do="menu" aria-label="Close the menu">${icon('<path d="M6 6l12 12M18 6L6 18"/>')}</button></header>
    <h3 id="w">Place</h3><div class="row pick" role="group" aria-labelledby="w"><button data-do="place" data-place="room">Block room, to play</button><button data-do="place" data-place="meadow">Meadow, to look at</button></div>
    <h3 id="q">Picture</h3><div class="row pick" role="group" aria-labelledby="q">${LEVELS.map((k) => `<button data-do="level" data-level="${k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div><p class="note about"></p>
    <label class="slide"><span>Resolution</span><input type="range" min="50" max="150" step="5" data-set="scale"><output></output></label>
    <label class="slide"><span>Lens</span><input type="range" min="16" max="60" step="1" data-set="fov"><output></output></label>
    <label class="slide"><span>Background blur</span><input type="range" min="0" max="10" step="1" data-set="blur"><output></output></label>
    <label class="tick"><input type="checkbox" data-set="steady"><span>Lower the resolution when the frame rate drops</span></label>
    <label class="tick"><input type="checkbox" data-set="rate"><span>Show the frame rate</span></label>
    <h3 id="l">Light</h3><div class="row pick" role="group" aria-labelledby="l">${Object.entries(LIGHTS).map(([k, v]) => `<button data-do="light" data-light="${k}">${v}</button>`).join('')}</div>
    <h3 class="meadow-only">Measure</h3><button class="wide meadow-only" data-do="bench">Run the benchmark (24 seconds)</button><div class="result" hidden></div>
    <h3 class="meadow-only">${T ? 'Fingers' : 'Keys'}</h3><dl class="meadow-only">${(T ? [['Drag', 'look around'], ['Pinch', 'closer, further away'], ['Two fingers', 'shift the picture'], ['Tap a dog', 'follow her or him']] : [['Drag', 'look around'], ['Wheel', 'closer, further away'], ['Right drag', 'shift the picture'], ['W A S D', 'walk; Q E down and up; Shift faster'], ['1 2 3 4', 'Prana, Koba, Nara, all three'], ['C', 'call the dogs'], ['O', 'film camera'], ['P', 'photo'], ['H', 'hide everything'], ['F', 'full screen'], ['B', 'benchmark']]).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>
    <h3 class="room-only">Keys</h3><dl class="room-only">${[['W A S D, arrows', 'run'], ['Mouse', 'look around'], ['Space', 'jump; hold for the full height'], ['Shift', 'Zoomies, Charge'], ['C', 'crouch, slide while running'], ['E', 'change the dog'], ['Q', 'camera behind her'], ['T', 'tuning; arrows choose and change'], ['Backspace', 'start the course again'], ['P', 'photo'], ['H', 'hide everything'], ['F', 'full screen'], ['R', 'frame rate']].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><h3 class="room-only">Controller</h3><dl class="room-only">${[['Left stick', 'run'], ['Right stick', 'look around'], ['A', 'jump; hold for the full height'], ['RT, RB, X', 'Zoomies, Charge'], ['LT, LB, B', 'crouch, slide while running'], ['Y', 'change the dog'], ['Right stick click', 'camera behind her'], ['Menu', 'tuning; the cross chooses and changes'], ['View', 'start the course again'], ['Steam Controller', 'grips too: jump, Zoomies, crouch, change; right pad looks around']].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>
    <div class="share"><claude-share></claude-share></div>
  </aside>
  <div class="seen" hidden><img alt="The photo"><p>${T ? 'Hold the picture to save it.' : 'Right-click the picture to save it.'}</p><button data-do="unsee">Back</button></div>
</div>`;
    this.$ = (s) => root.querySelector(s); this.all = (s) => [...root.querySelectorAll(s)]; this.idle = 0;
  }
  bind(game) {
    this.game = game; if (this.bound) return; this.bound = true; this.root.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (!b) return; const g = this.game, k = b.dataset.do; ({ follow: () => g.follow(+b.dataset.who), call: () => g.call(), film: () => g.film(), photo: () => g.photo(), save: () => g.save(), menu: () => this.menu(), level: () => g.level(b.dataset.level), light: () => g.light(b.dataset.light), place: () => g.go(b.dataset.place), bench: () => g.bench(), unsee: () => { this.$('.seen').hidden = true; } })[k]?.(); if (k !== 'menu') b.blur(); });
    this.root.addEventListener('input', (e) => { const k = e.target.dataset?.set; if (!k) return; this.game.set(k, e.target.type === 'checkbox' ? e.target.checked : +e.target.value); this.show(); });
  }
  loading(p, text) { this.$('.load').hidden = false; this.$('.load').classList.remove('gone'); this.$('.load').style.setProperty('--p', p); if (text) this.$('.step').textContent = text; }
  ready() { const l = this.$('.load'); l.style.setProperty('--p', 1); l.classList.add('gone'); setTimeout(() => { l.hidden = true; }, 1600); this.$('.live').hidden = false; this.hint(this.root.classList.contains('in-room') ? '' : touch() ? 'Drag to look around. Pinch to come closer. Tap a dog to follow.' : 'Drag to look around, scroll to come closer, W A S D to walk. Click a dog to follow.'); }
  // on a phone nothing heavy starts by itself
  gate(go) { const l = this.$('.load'), b = this.$('.go'); l.classList.add('gate'); this.$('.step').textContent = 'Made for a computer with a strong graphics card. On a phone it may be slow or not run at all. Loads 28 MB.'; b.hidden = false; b.onclick = () => { b.hidden = true; l.classList.remove('gate'); go(); }; }
  fail(title, text) { const l = this.$('.load'); l.hidden = false; l.classList.remove('gone'); l.classList.add('fail'); this.$('.load h1').textContent = title; this.$('.load .who').textContent = text; this.$('.step').textContent = ''; }
  hint(t) { const h = this.$('.hint'); h.textContent = t; h.classList.add('on'); clearTimeout(this.hintT); this.hintT = setTimeout(() => h.classList.remove('on'), 9000); }
  toast(t) { const h = this.$('.toast'); h.textContent = t; h.classList.add('on'); clearTimeout(this.toastT); this.toastT = setTimeout(() => h.classList.remove('on'), 2600); }
  get open() { return !this.$('.menu').hidden; }
  menu(on = !this.open) { this.$('.menu').hidden = !on; this.$('.tools [data-do=menu]').setAttribute('aria-expanded', on); this.root.classList.toggle('with-menu', on); if (on) this.show(); }
  show() { // the menu says what is set
    const s = this.game.settings; this.all('[data-level]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.level === s.level)); this.all('[data-light]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.light === s[this.game.light_])); this.all('[data-place]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.place === s.place)); this.all('[data-who]').forEach((b) => b.setAttribute('aria-pressed', !this.game.eye?.free && +b.dataset.who === this.game.eye?.who));
    const say = { scale: (v) => `${v} %`, fov: (v) => `${Math.round(12 / Math.tan((v * Math.PI) / 360))} mm`, blur: (v) => (v ? `f/${(22 / 2 ** (v * 0.4)).toFixed(1).replace('.0', '')}` : 'off') }; this.all('input[data-set]').forEach((i) => { const v = s[i.dataset.set]; if (i.type === 'checkbox') i.checked = !!v; else { i.value = v; i.nextElementSibling.textContent = say[i.dataset.set](v); i.style.setProperty('--v', (v - i.min) / (i.max - i.min)); } });
    this.$('.note').textContent = this.game.about?.() || '';
  }
  rate(t) { const r = this.$('.rate'); r.hidden = !t; if (t) r.textContent = t; }
  result(r) { const d = this.$('.result'); d.hidden = !r; if (!r) return; d.replaceChildren(el(`<table>${r.rows.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</table>`), el(`<p class="note">${r.note}</p>`)); const c = el('<button class="wide">Copy the numbers</button>'); c.onclick = async () => { const text = r.rows.map(([a, b]) => `${a}: ${b}`).join('\n'); try { await navigator.clipboard.writeText(text); this.toast('Copied'); } catch { const t = document.createElement('textarea'); t.value = text; d.append(t); t.select(); } }; d.append(c); }
  shot(text, done = false) { const b = this.$('.shot'); b.hidden = !text; if (text) { this.$('.count').textContent = text; b.classList.toggle('done', done); } this.root.classList.toggle('in-photo', !!text); }
  picture(url) { this.$('.seen img').src = url; this.$('.seen').hidden = false; }
  quiet(on) { this.root.classList.toggle('quiet', on); document.body.classList.toggle('no-mouse', on); }
}
