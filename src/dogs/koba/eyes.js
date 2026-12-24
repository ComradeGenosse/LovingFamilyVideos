// Koba's eyes: Prana's, smaller for his head (measured, see measure/koba/warp.py) and with a warm brown iris (photographs of him in the sun)
import { makeEyes as make } from 'base:eyes.js';
import { EYE_SIZE } from './head.js';
export * from 'base:eyes.js';
export function makeEyes(attach) {
  const o = make(attach); for (const k of ['L', 'R']) { o.eyes[k].ball.scale.setScalar(EYE_SIZE); o.eyes[k].ball.traverse((q) => { for (const m of [].concat(q.material || [])) { const f = m.onBeforeCompile; if (!f || m.userData.koba) continue; m.userData.koba = true; m.onBeforeCompile = (s, r) => { f.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('vec3(0.0150, 0.0088, 0.0068), vec3(0.0560, 0.0302, 0.0218)', 'vec3(0.0260, 0.0125, 0.0070), vec3(0.1150, 0.0520, 0.0240)'); }; } }); } return o;
}
