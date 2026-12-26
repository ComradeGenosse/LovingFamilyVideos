// Are both finished films still as the owner approved them? Draws frames of "Prana Steps Out" and "Koba Comes Out", compares them with reference pictures and says in plain words
// whether Prana, Koba, the house, the garage and the light are unchanged:
//   node scripts/guard.mjs                   five frames of film 1 and ten of the scene with Koba                    (npm run guard)
//   node scripts/guard.mjs quick             one frame of film 1 and two of the scene, for in between                (npm run guard -- quick)
//   node scripts/guard.mjs film 225 scene 506 997      only these frames
//   node scripts/guard.mjs --save            makes the references of the scene anew. Only from a state the owner has approved!
// Run it after every merge and after every change to a file that the two films use. It brings both films up to date first, so it never judges an old build.
// Exit code 1 when anything differs; such a frame is kept as frames/guard_<film>_<frame>.jpg, and beside it …_where.jpg: the reference, and now, with the changed places framed.
// References: film 1 has the approved stills docs/approved/frame_*.jpg. The scene has docs/approved/koba/: small copies to look at, squares.bin (the average colours of the full pictures) and
// fingerprints.json. On a computer like the one that drew them a frame has to be the same to the last bit. Another browser draws single hairs a little differently; there the average colours of
// small squares are compared, with the limits of check.mjs.
import esbuild from 'esbuild'; import fs from 'fs'; import os from 'os'; import path from 'path'; import crypto from 'crypto'; import { execFileSync } from 'child_process';
import { open, root } from './browser.mjs'; import { dogs, build as buildDog } from './dogs.mjs';
const MOST = 5.5, MANY = 1.5; // the limits of check.mjs: levels of 255 in any one square; per cent of the squares off by more than 1.5 levels
const FILMS = {
  film: { title: 'Prana Steps Out', page: 'index.html?render=1', ref: (n) => `docs/approved/frame_${String(n).padStart(3, '0')}.jpg`, all: [60, 130, 225, 313, 400], quick: [225], first: 60 /* always drawn first: the shadow of the porch lamp is worked out once, with the garage door as it stands in the first frame that is drawn. Frame 225 on its own comes out a trace different at the edge of the slab */ },
  scene: { title: 'Koba Comes Out', page: 'scene.html?render=1', ref: (n) => `docs/approved/koba/${n4(n)}.jpg`, all: [70, 183, 309, 428, 506, 588, 703, 823, 997, 1094], quick: [506, 997] },
};
const n4 = (n) => String(n).padStart(4, '0'), THINGS = { prana: 'Prana', koba: 'Koba', house: 'the house', garage: 'the garage', light: 'the light on the drive and in the sky' }, at = (f) => path.join(root, f), sha = (u) => crypto.createHash('sha256').update(Buffer.from(u.split(',')[1], 'base64')).digest('hex').slice(0, 32), url = (f) => 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64'), store = (f, u) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); };
const args = process.argv.slice(2), save = args.includes('--save'), quick = args.includes('quick'), ask = { film: [], scene: [] }; { let k = null; for (const a of args) if (a in FILMS) ask[k = a] ??= []; else if (/^\d+$/.test(a) && k) ask[k].push(+a); }
const picked = args.some((a) => a in FILMS), list = (k) => (quick ? FILMS[k].quick : !picked ? FILMS[k].all : args.includes(k) ? (ask[k].length ? ask[k] : FILMS[k].all) : []), book = at('docs/approved/koba/fingerprints.json'), bin = at('docs/approved/koba/squares.bin'), known = fs.existsSync(book) ? JSON.parse(fs.readFileSync(book)) : { computer: '', scene: {} };
const PER = 80 * 45 * 3, squaresOf = (n) => { const b = fs.readFileSync(bin), i = FILMS.scene.all.indexOf(n) * PER * 2; return Array.from({ length: PER }, (_, j) => b.readUInt16LE(i + j * 2) / 256); }; // average red, green and blue of 80 x 45 squares, in 256ths of a level
for (const k in FILMS) for (const n of list(k)) if (!FILMS[k].all.includes(n)) { console.error(`There are references for these frames of ${FILMS[k].title}: ${FILMS[k].all.join(', ')}.`); process.exit(2); }

/* both films as the sources are now (nothing happens where nothing has changed) */
const bundle = (from, to) => esbuild.build({ entryPoints: [at(from)], bundle: true, minify: true, outfile: at(to), plugins: [dogs], logLevel: 'error' });
execFileSync(process.execPath, [at('scripts/bake.mjs')], { cwd: root, stdio: 'inherit' }); if (list('film').length) await bundle('src/main.js', 'dist/film.js'); if (list('scene').length) { await buildDog('koba'); await bundle('src/scene/main.js', 'dist/scene.js'); }

/* these run inside the page */
const inPage = () => {
  const CELLS = [80, 45], load = async (u) => { const i = new Image(); i.src = u; await i.decode(); return i; }, board = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d', { willReadFrequently: true }); k.imageSmoothingQuality = 'high'; return [c, k]; };
  const squares = async (u) => { const i = await load(u), [W, H] = CELLS, q = i.width / W, [, k] = board(i.width, i.height); k.drawImage(i, 0, 0); const d = k.getImageData(0, 0, i.width, i.height).data, s = new Float64Array(W * H * 3), m = new Float64Array(W * H); for (let y = 0; y < i.height; y++) for (let x = 0; x < i.width; x++) { const o = (y * i.width + x) * 4, e = Math.min(H - 1, (y / q) | 0) * W + Math.min(W - 1, (x / q) | 0); for (let c = 0; c < 3; c++) s[e * 3 + c] += d[o + c]; m[e]++; } return s.map((v, j) => v / m[(j / 3) | 0]); };
  window.guard = { squares: async (u) => Array.from(await squares(u)),
    small: async (u, w) => { const i = await load(u), [c, k] = board(w, Math.round((w * i.height) / i.width)); k.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.93); },
    // the difference in every square, and the numbers check.mjs goes by
    compare: async (a, b) => { const A = typeof a === 'string' ? await squares(a) : a, B = await squares(b), d = Array.from({ length: A.length / 3 }, (_, q) => Math.max(...[0, 1, 2].map((c) => Math.abs(A[q * 3 + c] - B[q * 3 + c])))); let at = 0; d.forEach((v, q) => { if (v > d[at]) at = q; }); return { d, most: d[at], at: [(at % CELLS[0]) * 24 + 12, ((at / CELLS[0]) | 0) * 24 + 12], many: (100 * d.filter((v) => v > 1.5).length) / d.length }; },
    // what each square shows: the set is drawn once more, very small, every surface in the colour of the place it stands at
    shows: () => {
      const { THREE, scene, cam, renderer: r } = film, W = CELLS[0] * 3, H = CELLS[1] * 3, rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType }), M = {}, back = [], hide = [], id = new Map(), auto = r.shadowMap.autoUpdate, cast = film.cast ? film.cast.map((c) => [c.name, c.dog.root]) : [['prana', film.dog.root]];
      cast.forEach(([, o], i) => o.traverse((m) => id.set(m, 2 + i))); if (film.garage) film.garage.group.traverse((m) => id.set(m, 9));
      const paint = (i) => (M[i] ||= new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying vec3 w; void main(){ vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\n p=instanceMatrix*p;\n#endif\n p=modelMatrix*p; w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: `varying vec3 w; void main(){ gl_FragColor=vec4(w,${i}.); }` }));
      scene.traverseVisible((o) => { if (!o.material) return; if (!o.isMesh || [].concat(o.material)[0].transparent) { hide.push(o); return; } back.push([o, o.material]); o.material = paint(id.get(o) || 1); }); for (const o of hide) o.visible = false;
      const old = r.getClearColor(new THREE.Color()), oa = r.getClearAlpha(), px = new Float32Array(W * H * 4); r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(scene, cam); r.readRenderTargetPixels(rt, 0, 0, W, H, px); r.setRenderTarget(null); r.setClearColor(old, oa); r.shadowMap.autoUpdate = auto; for (const [o, m] of back) o.material = m; for (const o of hide) o.visible = true; rt.dispose(); for (const i in M) M[i].dispose();
      const name = (x, y) => { const o = ((H - 1 - y) * W + x) * 4, [a, b, c, i] = px.subarray(o, o + 4); return i >= 9 ? 'garage' : i >= 2 ? cast[i - 2][0] : i < 1 || Math.hypot(a, b, c) > 55 || (b < 0.03 && c > -0.02) ? 'light' : c < -0.13 && c > -7.3 && a > -1.92 && a < 5.02 && b < 3.85 ? 'garage' : 'house'; }, out = [];
      for (let y = 0; y < CELLS[1]; y++) for (let x = 0; x < CELLS[0]; x++) { const n = {}; for (let j = -2; j < 5; j++) for (let i = -2; i < 5; i++) { const u = x * 3 + i, v = y * 3 + j, inside = i >= 0 && j >= 0 && i < 3 && j < 3; if (u < 0 || v < 0 || u >= W || v >= H) continue; const k = name(u, v), dog = k === 'prana' || k === 'koba'; if (inside || dog) n[k] = (n[k] || 0) + (dog ? 100 : 1); } /* a dog's hair reaches a little beyond its skin, and its shade lies beside it */ out.push(Object.keys(n).sort((p, q) => n[q] - n[p])[0]); } return out; },
    // the reference on the left, the frame as it is now on the right, changed places framed
    where: async (a, b, d, over) => { const w = 1200, h = 675, [c, k] = board(2 * w + 6, h), q = w / CELLS[0]; k.fillStyle = '#fff'; k.fillRect(0, 0, c.width, h); k.drawImage(await load(a), 0, 0, w, h); k.drawImage(await load(b), w + 6, 0, w, h); k.strokeStyle = '#ff2a2a'; k.lineWidth = 2; const on = (x, y) => x >= 0 && y >= 0 && x < CELLS[0] && y < CELLS[1] && d[y * CELLS[0] + x] > over; k.beginPath(); for (let y = 0; y < CELLS[1]; y++) for (let x = 0; x < CELLS[0]; x++) if (on(x, y)) { const X = w + 6 + x * q, Y = y * q; for (const [i, j, p] of [[-1, 0, [X, Y, X, Y + q]], [1, 0, [X + q, Y, X + q, Y + q]], [0, -1, [X, Y, X + q, Y]], [0, 1, [X, Y + q, X + q, Y + q]]]) if (!on(x + i, y + j)) { k.moveTo(p[0], p[1]); k.lineTo(p[2], p[3]); } } k.stroke(); return c.toDataURL('image/jpeg', 0.92); },
  };
};

const found = [], saved = []; let computer = '';
for (const k in FILMS) {
  const F = FILMS[k], frames = list(k); if (!frames.length) continue; const { b, p } = await open(F.page); computer = `${b.browserType().name()} ${b.version()}, ${process.platform}, ${os.cpus()[0].model.trim()}`; await p.evaluate(inPage); console.log(`\n${F.title}`);
  if (F.first && !save) await p.evaluate((f) => { renderFrame(f); }, F.first); if (save && k === 'film') { console.log('  its references are the approved stills, they stay as they are'); await b.close(); continue; }
  for (const n of frames) {
    const now = await p.evaluate((f) => renderFrame(f), n), print = sha(now), ref = at(F.ref(n));
    if (save) { store(ref, await p.evaluate((u) => guard.small(u, 960), now)); store(at(`frames/guard_${k}_${n4(n)}.jpg`), now); known.scene[n] = print; const q = await p.evaluate((u) => guard.squares(u), now), o = Buffer.alloc(PER * 2); q.forEach((v, i) => o.writeUInt16LE(Math.min(65535, Math.round(v * 256)), i * 2)); saved[F.all.indexOf(n)] = o; console.log(`  frame ${n4(n)}  saved`); continue; }
    if (!fs.existsSync(ref)) { console.error(`No reference for frame ${n}: ${F.ref(n)} is missing.`); process.exit(2); }
    const r = { k, n, same: (k === 'film' ? sha(url(ref)) : known.scene[n]) === print, shows: await p.evaluate(() => guard.shows()) }; found.push(r); if (r.same) { console.log(`  frame ${n4(n)}  the same to the last bit`); continue; }
    Object.assign(r, await p.evaluate(([a, c]) => guard.compare(a, c), [k === 'film' ? url(ref) : squaresOf(n), now]));
    r.over = Math.min(1.5, 0.35 * r.most); /* what counts as changed when the places are named */ r.ok = r.most < MOST && r.many < MANY; const spot = {}; r.d.forEach((v, q) => { if (v > r.over) { const t = r.shows[q]; spot[t] = Math.max(spot[t] || 0, v); } }); r.spot = spot;
    r.file = `frames/guard_${k}_${n4(n)}`; store(at(r.file + '.jpg'), now); store(at(r.file + '_where.jpg'), await p.evaluate(([a, c, d, o]) => guard.where(a, c, d, o), [url(ref), now, r.d, r.over]));
    console.log(`  frame ${n4(n)}  ${r.ok ? 'not the same to the last bit' : 'DIFFERENT'}: largest difference ${r.most.toFixed(1)} of 255 at ${r.at.join(',')}, ${r.many.toFixed(1)} % of the picture changed${Object.keys(spot).length ? ' (' + Object.keys(spot).map((t) => `${THINGS[t]} ${spot[t].toFixed(1)}`).join(', ') + ')' : ''}; see ${r.file}_where.jpg`);
  }
  await b.close();
}
if (save) { if (saved.filter(Boolean).length !== FILMS.scene.all.length) { console.error('References are saved all together: node scripts/guard.mjs --save'); process.exit(2); } known.computer = computer; fs.writeFileSync(bin, Buffer.concat(saved)); fs.writeFileSync(book, JSON.stringify(known, null, 1) + '\n'); console.log(`\nReferences saved, drawn by ${computer}.`); process.exit(0); }

/* the answer, thing by thing */
const like = computer === known.computer || found.some((r) => r.same), bad = found.filter((r) => !r.same && (like || !r.ok)), out = [];
for (const t in THINGS) {
  const seen = found.filter((r) => r.shows.filter((s) => s === t).length > 12), hit = bad.filter((r) => r.spot[t] !== undefined);
  out.push(`${(THINGS[t][0].toUpperCase() + THINGS[t].slice(1)).padEnd(40)}${!seen.length ? 'not in these frames' : hit.length ? `CHANGED in ${hit.map((r) => `${r.k} ${r.n}`).join(', ')} (by up to ${Math.max(...hit.map((r) => r.spot[t])).toFixed(1)} of 255)` : `unchanged (${seen.length} frame${seen.length > 1 ? 's' : ''})`}`);
}
console.log('\n' + out.join('\n')); const wide = bad.filter((r) => r.many > 60);
if (wide.length) console.log(`In ${wide.map((r) => `${r.k} ${r.n}`).join(', ')} nearly the whole picture has changed: that points to the light, the lens or the colours, not to one dog.`);
if (!like) console.log(`This computer (${computer}) is not the one that drew the references (${known.computer}), so only differences one can see count here.`);
console.log(bad.length ? `\n${bad.length} of ${found.length} frames differ from the approved films: ${bad.map((r) => `${r.k} ${r.n}`).join(', ')}.` : `\nBoth films look as approved${found.every((r) => r.same) ? ', to the last bit' : ''} (${found.length} frames).`); process.exit(bad.length ? 1 : 0);
