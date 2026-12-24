// Koba through the kitchen cameras, both dogs in the same moment of the video, and both from the side at one scale:
//   node measure/koba/kitchen/stills.mjs  -> frames/kitchen_*.jpg   (then: python3 scripts/kobacards.py)      quick: only his three pictures
// Both dogs are drawn one after the other, each in its own page; scripts/kobacards.py lays them into one picture.
import { open } from '../../../scripts/browser.mjs'; import { roomCam } from './roomcam.mjs'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const HERE = fileURLToPath(new URL('.', import.meta.url)), OUT = path.join(HERE, '../../../frames/'), rd = (f) => JSON.parse(fs.readFileSync(HERE + f)), jobs = rd('jobs.json'), fit = rd('fit.json'), save = (n, u) => fs.writeFileSync(OUT + 'kitchen_' + n + '.jpg', Buffer.from(u.split(',')[1], 'base64'));
export const BOX = { side: [360, 500, 820, 930], mat: [310, 350, 720, 830], front: [180, 380, 760, 1000], both: [110, 480, 770, 1420] }; // the part of each picture that is shown; nobody but the dogs is in it
const WARM = { key: [1, 0.93, 0.82], ki: 1.75, sky: [0.50, 0.49, 0.47], low: [0.17, 0.13, 0.10], bg: [0.012, 0.010, 0.009] }, DAY = { key: [1, 0.95, 0.86], ki: 1.55, sky: [0.50, 0.51, 0.53], low: [0.20, 0.19, 0.18], bg: [0.30, 0.31, 0.32] }, STUDIO = { key: [1, 0.98, 0.95], ki: 1.95, sky: [0.52, 0.53, 0.55], bg: [0.30, 0.31, 0.32] };
const FEET = { both_koba: { HLz: 0.16, HRz: -0.10, FRq: -0.35 } }; // paws nobody can see, and the front paw he is just setting down
export const SIDE = { world: true, yaw: Math.PI / 2, pitch: 0.035, at: [0, 0.44, -0.10], span: 1.30, dist: 13, w: 1300, h: 1040, ss: 1.4 }; // 800 pixels to the unit
const quick = process.argv[2] === 'quick'; for (const [dog, page] of [['koba', 'koba.html'], ['prana', 'lookdev.html']].slice(0, quick ? 1 : 2)) {
  const { b, p } = await open(page, 900, 900); await p.evaluate(roomCam);
  await p.evaluate(() => { window.layer = (v) => { const fl = v === 'floor' || v === 'empty'; cfg.sc.traverse((q) => { if (q.isMesh && q.geometry.parameters && q.geometry.parameters.width === 14) q.material.visible = fl; }); for (const k in dog.root.userData.contact) dog.root.userData.contact[k].visible = v === 'floor'; dog.root.visible = v !== 'empty'; }; window.put = (st) => { const feet = {}; for (const k of ['FL', 'FR', 'HL', 'HR']) feet[k] = [st[k + 'x'] || 0, st[k + 'y'] || 0, st[k + 'z'] || 0, st[k + 'q'] || 0]; pose({ smile: 0, ...st, feet }); }; });
  const layers = ['floor', 'empty', 'black', 'white'], light = (L, v) => ({ ...L, bg: v === 'black' ? [0, 0, 0] : v === 'white' ? [1, 1, 1] : L.bg }); // floor with dog, floor alone, dog on black, dog on white
  if (dog === 'koba') for (const n of ['side', 'mat', 'front']) { const j = jobs.find((q) => q.name === n), st = fit[n].st; save(n, await p.evaluate(([n, cam, st, box, L]) => { setLight(L); put(st); addBodyCam(n, roomCam(cam, st)); return bodyPhoto(n, box, 900, 1.4, [-0.5, 4, 2]); }, [n, j.cam, st, BOX[n], WARM])); console.log(n); }
  if (quick) { await b.close(); break; }
  { const n = 'both_' + dog, j = jobs.find((q) => q.name === n), st = { ...fit[n].st, ...(FEET[n] || {}) }; for (const v of layers) save(n + '_' + v, await p.evaluate(([n, cam, st, box, L, v]) => { setLight(L); put(st); layer(v); addBodyCam(n, roomCam(cam, st)); const u = bodyPhoto(n, box, 660, 1.4, [-1.0, 4, 2.4]); layer('floor'); return u; }, [n, j.cam, st, BOX.both, light(DAY, v), v])); console.log(n); }
  for (const v of layers) save('size_' + dog + '_' + v, await p.evaluate(([O, L, v]) => { setLight(L); pose({ smile: 0, neckPitch: -0.02, headPitch: -0.04 }); layer(v); const u = shot(O); layer('floor'); return u; }, [SIDE, light(STUDIO, v), v])); console.log('size ' + dog);
  await b.close();
}
