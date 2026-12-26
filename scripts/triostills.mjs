// The still pictures with two or three dogs: who stands where and how, the camera and the light. Drawn by scripts/trio.mjs -> frames/t_<name>.jpg; laid out by scripts/naracards.py.
// Places in metres: the garage door is at z = 0, the drive runs toward +z, x grows to the right of someone looking at the house. yaw 0 looks down the drive, away from the house; + turns toward +x.
// A pose is what poseDog() takes; watch: whom or what a dog looks at ('camera', a dog's name, a place), headYaw and headPitch come on top; nose: stands nose to nose with that dog, so many metres apart.
// Nara's postures come from scripts/naraposes.mjs (sit, arooo …); as long as that file is missing she simply stands.
import { existsSync } from 'fs'; import { actor } from '../src/scene/actor.js'; import { BPM, SCALE, PAWS } from '../src/scene/config.js'; import { TROT } from '../src/scene/walk.js';
const own = existsSync(new URL('./naraposes.mjs', import.meta.url)) ? await import('./naraposes.mjs') : {}, nara = (name, more = {}) => ({ ...(own.POSES?.[name]?.st || {}), ...more });
const REST = { smile: 0.24 }, HAPPY = { smile: 0.62, jaw: 0.25, tongue: 0.25, squint: 0.12, browL: 0.25, browR: 0.25, pant: 0.5, earL: 0.10, earR: 0.10 }, UP = { tailUp: 0.9, tailCurl: 1.5, tailYaw: 0.10 } /* Koba's tail when he is happy */;
const SONG = { neckPitch: -0.30, headPitch: -0.86, jaw: 0.52, smile: 0.35, tongue: 0.10, earL: 0.75, earR: 0.75, lidL: 0.55, lidR: 0.55 }; // head right back, mouth open, ears flat
// a moment out of a trot toward us, from the walking code of the film
const PAW = { ...PAWS, nara: own.PAWS || PAWS.prana }, trot = (name, t, more) => { const { x, z, yaw, ...s } = actor({ paws: PAW[name], scale: SCALE, seed: 0, carry: [-0.02, -0.02], bounce: 1, wiggle: 0.3, pant: 3.2, smile: 0.24, tongue: 0.2, earYaw: name === 'koba' ? -0.4 : 0, earsBack: 0.3, brush: name === 'koba' }, [{ from: 0, to: 16, path: (u) => [0, 0.57 * u, 0], speed: () => 1, gaits: [{ from: -2, to: 14, cad: BPM / 60, ...TROT }], happy: 1, tailUp: 0.9, tailCurl: 1.4 }]).pose(t); return { ...s, headYaw: 0, headRoll: 0, headPitch: undefined, lookX: undefined, lookY: undefined, ...more }; };
export const STILLS = {
  // from the side, one behind the other, with lines every five inches
  row: { set: 'studio', w: 2400, h: 620, ss: 1.2, lines: 5, top: 20, label: 0.034, caption: 'Koba, Nara and Prana at one scale. Lines every 5 inches',
    camera: { pos: [13, 0.62, -0.08], at: [0, 0.312, -0.08], fov: 3.36 }, dogs: { koba: { ...REST, z: 0.96, neckPitch: -0.02, headPitch: -0.04 }, nara: { ...REST, z: 0.05, neckPitch: -0.02, headPitch: -0.04 }, prana: { ...REST, z: -0.84, neckPitch: -0.02, headPitch: -0.04 } } },
  // all three on the drive, looking into the camera
  together: { caption: 'All three on the drive', camera: { pos: [0.02, 0.46, 4.58], at: [0.0, 0.315, 2.6], fov: 26, focus: 'nara' }, look: { like: 'pair', aim: [0, 0.36, 2.6], wide: 0.62, key: 17 },
    dogs: { prana: { ...REST, x: -0.43, z: 2.50, yaw: 0.16, watch: 'camera', headRoll: -0.30, browL: 0.9, shift: 0.5 }, nara: { ...HAPPY, x: 0.0, z: 2.62, yaw: 0, watch: 'camera', headRoll: 0.10 }, koba: { ...REST, ...UP, x: 0.44, z: 2.48, yaw: -0.18, watch: 'camera', headRoll: 0.30, browR: 0.9, shift: -0.4 } } },
  // the three faces
  faces: { caption: 'The three faces', camera: { pos: [0.0, 0.445, 4.12], at: [0.0, 0.415, 2.8], fov: 27, focus: 'nara', blur: 0.5 }, look: { like: 'pair', aim: [0, 0.38, 2.6], wide: 0.60, key: 16 },
    dogs: { prana: { ...HAPPY, x: -0.37, z: 2.50, yaw: 0.16, watch: 'camera', headRoll: 0.06 }, nara: { ...REST, x: 0.0, z: 2.54, yaw: 0, watch: 'camera', headRoll: -0.12 }, koba: { ...HAPPY, x: 0.375, z: 2.53, yaw: -0.16, watch: 'camera', headRoll: -0.05, tailUp: 0.4, tailCurl: 1.0 } } },
  // she has squeezed in between them and sits
  between: { caption: 'Nara sits down between them', camera: { pos: [0.10, 0.46, 4.52], at: [0.0, 0.305, 2.6], fov: 26, focus: 'nara' }, look: { like: 'pair', aim: [0, 0.34, 2.6], wide: 0.60, key: 17 },
    dogs: { prana: { ...REST, x: -0.40, z: 2.48, yaw: 0.22, watch: 'nara', reach: 0.8, headRoll: -0.10 }, nara: { ...nara('sit'), ...HAPPY, headYaw: 0, x: 0.0, z: 2.60, yaw: 0, watch: 'camera' }, koba: { ...REST, x: 0.41, z: 2.44, yaw: -0.22, watch: 'nara', reach: 0.8, headRoll: 0.12, tailUp: 0.2, tailCurl: 0.6 } } },
  // nose to nose: the light of the garage behind her
  noses: { caption: 'Nara and Koba, nose to nose', camera: { pos: [2.25, 0.37, 2.02], at: [0, 0.32, 1.98], fov: 30, focus: 'nara' }, look: { like: 'meet', aim: [0, 0.32, 1.95] },
    dogs: { nara: { ...REST, x: 0, z: 1.56, yaw: 0, neckPitch: 0.50, headPitch: -0.46, earL: 0.05, earR: 0.05 }, koba: { ...REST, x: 0, z: 2.43, yaw: Math.PI, neckPitch: 0.62, headPitch: -0.58, nose: 'nara', apart: 0.004, tailUp: 0.6, tailCurl: 1.1 } } },
  // Nara and Prana, cheek to cheek
  girls: { caption: 'Nara and Prana', camera: { pos: [0.10, 0.47, 3.95], at: [0.0, 0.365, 2.6], fov: 26, focus: 'nara' }, look: { like: 'pair', aim: [0, 0.38, 2.7], wide: 0.50 },
    dogs: { prana: { ...HAPPY, x: -0.185, z: 2.50, yaw: 0.10, watch: 'camera', headRoll: 0.12 }, nara: { ...REST, x: 0.185, z: 2.54, yaw: -0.12, watch: 'camera', headRoll: -0.24 } } },
  // her entrance: light from behind, wind in her hair, and the other two stare
  entrance: { caption: 'Her entrance: light from behind, and the other two stare', camera: { pos: [-0.06, 0.38, 3.55], at: [-0.10, 0.39, 0.9], fov: 28, focus: 'nara', blur: 0.7 }, look: { like: 'meet', key: 5, aim: [0.45, 0.32, 0.9], from: [-1.6, 1.9, 2.2], wide: 0.5, hemi: 0.42, exp: 1.12, through: 1.6, back: { aim: 'nara', from: [0.10, 0.95, -1.05], power: 24, wide: 0.75 } },
    dogs: { prana: { ...REST, x: -0.80, z: 1.26, yaw: 1.10, watch: 'nara', headRoll: 0.22 }, koba: { ...REST, x: -0.54, z: 0.72, yaw: 1.25, watch: 'nara', headRoll: 0.22, tailUp: 0.3, tailCurl: 0.8 }, nara: { ...REST, x: 0.50, z: 0.85, yaw: -0.35, watch: 'camera', headPitch: -0.04, headRoll: -0.08, smile: 0.35, squint: 0.2, gust: [1.0, 0.30, 0.10] } } },
  // "did you hear that?": the two look at each other, she goes on behind them
  looks: { caption: '"Did you hear that?"', camera: { pos: [0.0, 0.45, 4.35], at: [0.0, 0.40, 2.6], fov: 26, focus: 'prana', blur: 0.42 }, look: { like: 'pair', aim: [0, 0.38, 2.4], wide: 0.62 },
    dogs: { prana: { ...REST, x: -0.42, z: 2.62, yaw: 0.10, watch: 'koba', reach: 0.9, browL: 0.8, browR: 0.8, headPitch: 0.03 }, koba: { ...REST, x: 0.44, z: 2.60, yaw: -0.10, watch: 'prana', reach: 0.9, browL: 0.8, browR: 0.8, tailUp: 0.2, tailCurl: 0.6 }, nara: { ...SONG, ...nara('arooo'), headYaw: 0, x: -0.10, z: 1.75, yaw: 1.05 } } },
  // heads back, all three
  song: { caption: 'All three sing', collar: 1.4, camera: { pos: [0.05, 0.40, 4.75], at: [0.0, 0.35, 2.6], fov: 26, focus: 'nara', blur: 0.8 }, look: { like: 'pair', aim: [0, 0.40, 2.6], wide: 0.62, key: 17 },
    dogs: { prana: { ...SONG, x: -0.56, z: 2.50, yaw: 0.95, neckPitch: -0.12, headPitch: -0.80 }, nara: { ...SONG, ...nara('arooo'), headYaw: 0, x: 0.0, z: 2.56, yaw: 0.55 }, koba: { ...SONG, ...UP, x: 0.58, z: 2.50, yaw: -0.95 } } },
  // from behind, looking home
  behind: { caption: 'From behind', camera: { pos: [0.10, 0.62, 4.75], at: [0.0, 0.30, 2.5], fov: 28, focus: [0, 0.3, 2.70], blur: 0.5 }, look: { like: 'call', aim: [0, 0.35, 2.5], from: [-1.8, 2.1, 1.6], wide: 0.62 },
    dogs: { prana: { ...REST, x: -0.42, z: 2.42, yaw: Math.PI - 0.06, headYaw: -0.25, headRoll: 0.10 }, nara: { ...REST, x: 0.0, z: 2.45, yaw: Math.PI, headYaw: 0.10 }, koba: { ...REST, x: 0.42, z: 2.40, yaw: Math.PI + 0.08, headYaw: 0.35, ...UP } } },
  // low and wide: shoulder to shoulder out of the garage, in step, wind in the hair
  heroes: { caption: 'Out of the garage, in step', camera: { pos: [0.0, 0.13, 3.72], at: [0.0, 0.40, 2.3], fov: 42, focus: 'nara', blur: 0.12 }, look: { like: 'pair', key: 15, aim: [0, 0.36, 2.4], from: [1.3, 1.9, 2.0], wide: 0.66, hemi: 0.52, exp: 1.06, through: 0.9 },
    dogs: { prana: trot('prana', 3.02, { x: -0.41, z: 2.30, yaw: 0.05, watch: [-0.10, 0.44, 4.4] }), nara: trot('nara', 3.02, { x: 0.0, z: 2.46, yaw: 0, watch: [0, 0.42, 4.4], gust: [1.0, 0.25, -0.5] }), koba: trot('koba', 3.02, { x: 0.42, z: 2.29, yaw: -0.05, watch: [0.10, 0.44, 4.4] }) } },
};
