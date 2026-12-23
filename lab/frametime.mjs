// frametime.mjs 225,400 : where the time goes in whole film frames (seconds). Use it to judge what another dog or a longer film will cost.
import { open } from '../scripts/browser.mjs';
const list = (process.argv[2] || '225,400').split(',').map(Number); let warm = false; const { b, p } = await open('index.html?render=1');
for (const f of [list[0], ...list]) { // the first one is only a warm-up
  const r = await p.evaluate((f) => { const { furPass, post, renderer: r } = film, g = r.getContext(), px = new Uint8Array(4), sync = () => { r.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); }, T = {}, back = [];
    for (const [o, n, k] of [[furPass, 'prepare', 'fur: light on coat and skin'], [furPass, 'render', 'fur: drawing the hairs'], [post, 'render', 'motion blur, focus, colour']]) { const old = o[n]; back.push(() => { o[n] = old; }); o[n] = (...a) => { sync(); const t = performance.now(), v = old.apply(o, a); sync(); T[k] = (performance.now() - t) / 1000; return v; }; }
    T.all = timeFrame(f) / 1000; back.forEach((q) => q()); T['set, skin, shadows and the rest'] = 2 * T.all - Object.values(T).reduce((a, v) => a + v, 0); T.hairs = furPass.count; return T; }, f);
  if (!warm) { warm = true; continue; } console.log(`frame ${f}:`, Object.entries(r).map(([k, v]) => `${k} ${k === 'hairs' ? v : v.toFixed(1) + ' s'}`).join(' | '));
}
await b.close();
