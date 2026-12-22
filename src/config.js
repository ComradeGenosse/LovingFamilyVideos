// Everything you are most likely to want to change lives here.
export const FPS = 30, DURATION = 15, WIDTH = 1920, HEIGHT = 1080;
export const BPM = 128;                    // 8 bars = 15 s; cuts and footsteps land on the beat
export const beat = (n) => (n * 60) / BPM; // beat number -> seconds

export const CUTS = [0, beat(6), beat(12), beat(20), beat(24.5), DURATION];
export const SHOTS = ['house', 'reveal', 'walk', 'side', 'closeup'];

export const DOOR = { start: 1.25, end: 4.8 };   // garage door opening
export const WALK = { start: 4.95, stop: 11.55, fromZ: -1.0 };

// Prana's coat: warm fawn and reddish tan, sampled from the photo of her on the grass (neutral daylight), sRGB
export const COAT = {
  red: '#c18a5b', redDeep: '#99623b', redLight: '#d6ab7e', cream: '#e8d3b5', smoke: '#8d7c6e', orange: '#c98f64', sand: '#cfa98a', pink: '#dfbdb4', earOut: '#d3925e', earIn: '#d99c69',
  white: '#efece8', ticking: '#b9ada0', skin: '#d8b0a6', noseBlack: '#141213', lip: '#1d1717',
  lidSkin: '#4d3d38', earSkin: '#e8c0b2', mouth: '#8e625f', tongue: '#d4918f', eyeWarm: '#2b150c',
};
export const DOG_SCALE = 0.66;             // makes her about 30 cm tall at the shoulder, like a real Pembroke; the house is in true metres
export const FUR = { density: 420000, width: 0.00033 }; // strands per square metre on the body (the face gets several times more), half width of the longest hairs (m)

// Metres added to her back between the ribs and the hips, fitted to the standing photographs (measure/bodycam.py). 0 = the earlier, shorter build. After a change: npm run build
export const BODY = { longer: 0.19 };
