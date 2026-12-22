// writes the exact moments of paw-falls etc. so the sound lines up with the picture
import fs from 'fs'; import { footfalls } from '../src/timeline.js'; import { DOOR, BPM, DURATION } from '../src/config.js';
fs.writeFileSync(new URL('../audio/events.json', import.meta.url), JSON.stringify({ steps: footfalls(), door: DOOR, bpm: BPM, duration: DURATION }, null, 1));
