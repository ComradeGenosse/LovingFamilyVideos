// Nara's poses for stills, by name:  import { POSES } from './naraposes.mjs'
//   st: her acting state, for poseDog() in src/dogs/nara/pose.js (x, z and yaw are left out: whoever puts her on a stage sets them)     view: camera, as for narasheet.mjs --view     caption: what one sees
//   node scripts/naraposes.mjs [regex] [query]     draws them -> frames/pose_<name>.jpg      (quick look: 'fur=0.35'; bare: 'bald=1'; without the browser: node lab/bodylab.mjs, see there)
import { actor } from '../src/scene/actor.js'; import { BPM, SCALE } from '../src/scene/config.js'; import { TROT } from '../src/scene/walk.js'; import { fileURLToPath } from 'url'; import fs from 'fs';
export const PAWS = { front: [0.080, 0.20], hind: [0.086, -0.48] }; // where her paws stand at rest, for src/scene/config.js: has to agree with LEG in src/dogs/nara/body.js
// a trot in mid-step, from the walking code of the film: left fore and right hind are down, the other two swing
const trot = (t) => { const a = actor({ paws: PAWS, scale: SCALE, seed: 2, carry: [0.04, -0.06], bounce: 1, wiggle: 0.55, pant: 3.2, smile: 0.2, tongue: 0.16, earYaw: 0, earsBack: 0.4 }, [{ from: 0, to: 16, path: (t) => [0, 0.57 * t, 0], speed: () => 1, gaits: [{ from: -2, to: 9, cad: BPM / 60, ...TROT }], happy: 1 }]), { x, z, yaw, ...s } = a.pose(t); return s; };
const V = (yaw, pitch, y, span, o = {}) => ({ world: true, yaw, pitch, at: [0, y, -0.08], span, dist: 6, w: 1000, h: 900, ...o });
export const POSES = {
  side: { caption: 'Standing, her left side', view: V(1.5708, 0.05, 0.40, 1.14, { w: 1160 }), st: { neckPitch: 0.10, headPitch: -0.12 } },
  front: { caption: 'Standing, from the front', view: V(0, 0.06, 0.40, 1.14, { w: 760 }), st: { neckPitch: 0.10, headPitch: -0.12, smile: 0.1 } },
  stand: { caption: 'Standing at ease', view: V(1.0, 0.10, 0.41, 1.16, { w: 1100 }), st: { neckPitch: 0.10, headPitch: -0.12, headYaw: 0.28, smile: 0.15, shift: 0.5, feet: { FL: [0, 0, 0.012, 0], FR: [0, 0, -0.020, 0], HL: [0.004, 0, -0.030, 0], HR: [0, 0, 0.034, 0] } } },
  trot: { caption: 'Trotting', view: V(1.05, 0.10, 0.41, 1.16, { w: 1100 }), st: trot(2.985) },
  sit: { caption: 'Sitting', view: V(0.72, 0.12, 0.41, 1.06), st: { sit: 1, headYaw: 0.18, smile: 0.15 } },
  sit_tilt: { caption: 'Sitting, head tilted: did you say something?', view: V(0.12, 0.08, 0.41, 1.06, { w: 860 }), st: { sit: 1, headYaw: 0.12, headRoll: 0.42, headPitch: -0.24, browL: 0.8, browR: 0.3, earL: -0.06, earR: -0.06 } },
  arooo: { caption: 'Arooo: head thrown back, ears flat, jaws snapping (as in the video)', view: V(-1.35, 0.10, 0.42, 1.12, { w: 1100 }), st: { sit: 1, neckPitch: 0.36, headPitch: -1.36, headYaw: 0.10, earL: 1.15, earR: 1.15, earTipL: 0.10, earTipR: 0.10, earYawL: -1.1, earYawR: -1.1, jaw: 1.2, tongue: 0.10, squint: 0.25, lookY: 0.3, smile: 0.05 } },
  lie: { caption: 'Lying like a sphinx', view: V(0.95, 0.14, 0.30, 1.10, { w: 1200, h: 860 }), st: { lie: 1, headYaw: 0.20, smile: 0.15 } },
  lie_chin: { caption: 'Lying, chin on her paws', view: V(0.80, 0.20, 0.22, 1.00, { w: 1200, h: 800 }), st: { lie: 1, neckPitch: 1.20, headPitch: -0.86, headYaw: 0.06, lidL: 0.25, lidR: 0.25, browL: 0.5, browR: 0.5, lookY: 0.25, earL: 0.25, earR: 0.25 } },
  splat: { caption: 'Flat on the floor, hind legs out', view: V(0.22, 0.52, 0.16, 1.10, { w: 1000 }), st: { splat: 1, neckPitch: 1.02, headPitch: -1.20, headYaw: -0.05, lookY: 0.35, earL: 0.15, earR: 0.15, browL: 0.6, browR: 0.6 } },
  curl: { caption: 'Asleep in a ball', view: V(-0.75, 0.50, 0.12, 0.98, { w: 1100, h: 820, at: [-0.20, 0.12, 0] }), st: { curl: 1, neckPitch: 1.12, headPitch: -0.66, headYaw: -2.25, lidL: 1, lidR: 1, earL: 0.35, earR: 0.35 } },
  bow: { caption: 'Play with me!', view: V(0.95, 0.10, 0.35, 1.14, { w: 1200 }), st: { bow: 1, neckPitch: 0.10, headPitch: -0.22, headYaw: 0.25, smile: 0.9, jaw: 0.42, tongue: 0.30, squint: 0.2, browL: 0.6, browR: 0.6 } },
  look_back: { caption: 'Looking back over her shoulder', view: V(2.45, 0.16, 0.41, 1.16, { w: 1100 }), st: { headYaw: 1.85, neckPitch: 0.18, headPitch: -0.12, spineBend: 1.2, smile: 0.2 } },
  happy: { caption: 'Mouth open and happy', view: V(0.35, 0.08, 0.42, 1.04, { w: 900 }), st: { sit: 1, headYaw: 0.08, headPitch: -0.28, smile: 0.95, jaw: 0.45, tongue: 0.32, squint: 0.35, browL: 0.4, browR: 0.4, earL: 0.25, earR: 0.25, earOutL: 0.1, earOutR: 0.1 } },
};
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { open } = await import('./browser.mjs'), only = process.argv[2] && new RegExp(process.argv[2]), Q = process.argv[3] || '', { b, p } = await open('nara.html' + (Q ? '?' + Q : ''), 900, 900); console.log(await p.evaluate(() => infoText));
  for (const [n, { st, view }] of Object.entries(POSES)) { if (only && !only.test(n)) continue; const u = await p.evaluate(([st, o]) => { setLight({ key: [1, 0.98, 0.95], ki: 1.95, sky: [0.52, 0.53, 0.55], bg: [0.30, 0.31, 0.32] }); pose({ smile: 0, ...st }); return shot(o); }, [st, { ss: 1.3, ...view }]); fs.writeFileSync(`frames/pose_${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')); console.log(`frames/pose_${n}.jpg`); }
  await b.close();
}
