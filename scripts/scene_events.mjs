// The second scene: when each paw lands, who says boof, who sniffs, and how near and where in the picture it happens -> audio/scene_events.json
import fs from 'fs'; import { DOGS, camera } from '../src/scene/timeline.js'; import { BPM, DURATION, DOOR, DOOR2, SHOTS, CUTS, HEIGHT, WIDTH } from '../src/scene/config.js';
const r = (v) => Math.round(v * 1e4) / 1e4, hear = (t, x, z) => { const c = camera(t), [dx, dz] = [c.at[0] - c.pos[0], c.at[2] - c.pos[2]], n = Math.hypot(dx, dz), [px, pz] = [x - c.pos[0], z - c.pos[2]], ahead = (px * dx + pz * dz) / n, side = (pz * dx - px * dz) / n, half = Math.tan((c.fov * Math.PI) / 360) * WIDTH / HEIGHT;
  return { dist: r(Math.hypot(px, pz, c.pos[1] - 0.2)), pan: r(Math.max(-1, Math.min(1, side / Math.max(0.1, ahead) / half))) }; };
const steps = [], calls = [];
for (const who in DOGS) { for (const f of DOGS[who].falls()) steps.push({ t: r(f.t), who, foot: f.foot, amp: r(f.amp), ...hear(f.t, f.at[0], f.at[1]) });
  for (const q of DOGS[who].list) for (const kind of ['boofs', 'sniffs', 'licks']) for (const t of q[kind]) { const [x, z] = q.path(t); calls.push({ t: r(t), who, kind: kind.slice(0, -1), ...hear(t, x, z) }); } }
steps.sort((a, b) => a.t - b.t); calls.sort((a, b) => a.t - b.t);
fs.writeFileSync(new URL('../audio/scene_events.json', import.meta.url), JSON.stringify({ bpm: BPM, duration: DURATION, door: DOOR, door2: DOOR2, shots: SHOTS.map((s, i) => [s, r(CUTS[i])]), steps, calls }, null, 0).replace(/\{"t"/g, '\n{"t"')); console.log(steps.length, 'steps,', calls.length, 'boofs, sniffs and licks');
