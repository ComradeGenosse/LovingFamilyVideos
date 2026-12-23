// perf.mjs : where the time goes when one picture is drawn (milliseconds per step of the fur engine)
import { open } from '../scripts/browser.mjs';
const { b, p } = await open('lookdev.html', 900, 900);
console.log(await p.evaluate(() => infoText));
console.log(await p.evaluate(() => { const E = window.furE; const T = {}; const w = (n) => { const f = E[n]; return (...a) => { const t = performance.now(), r = f(...a); T[n] = (T[n] || 0) + performance.now() - t; return r; }; }; window.furWrap(w); shot({ w: 900, h: 900, span: 3.3, at: [0, 0.10, -0.2], pitch: -0.07 }); for (const k in T) T[k] = 0; const t = performance.now(); shot({ w: 900, h: 900, span: 3.3, at: [0, 0.10, -0.2], pitch: -0.07 }); T.all = performance.now() - t; T.hairpass = lastMs[0]; return T; }));
await b.close();
