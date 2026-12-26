// Draws moments of the game without a graphics card (slow, for checking correctness only; speed is measured on a real one).
//   node scripts/shot.mjs out.png 'w=960&h=540&view=hero' [more pairs …]
import { createRequire } from 'module'; import fs from 'fs'; import { serve } from './serve.mjs';
const req = createRequire(import.meta.url); let pw; try { pw = req('playwright'); } catch { pw = req('/opt/npm-tools/node_modules/playwright'); }
export async function browser(o = {}) { return pw.chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog', '--js-flags=--max-old-space-size=4096'], ...o }); }
export async function page(b, port, query, w = 960, h = 540) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.setDefaultTimeout(900000); const seen = {};
  p.on('console', (m) => { const t = m.text(); seen[t] = (seen[t] || 0) + 1; if (seen[t] < 2) console.log('  [page]', t.slice(0, +(process.env.LOG || 1800))); }); p.on('pageerror', (e) => console.log('  [error]', (e.stack || String(e)).slice(0, 1500)));
  await p.goto(`http://localhost:${port}/index.html?${query}`); return p;
}
if (process.argv[1].endsWith('shot.mjs')) {
  const A = process.argv.slice(2), s = await serve(), b = await browser(); for (let i = 0; i < A.length; i += 2) { const q = new URLSearchParams(A[i + 1] || ''), w = +(q.get('w') || 960), h = +(q.get('h') || 540), t = Date.now(), p = await page(b, s.port, `shot=1&${A[i + 1] || ''}`, w, h);
    await p.waitForFunction('window.ready===true || window.failed', null, { timeout: 900000 }); const f = await p.evaluate(() => window.failed); if (f) console.log('FAILED', f); else { const u = await p.evaluate(() => window.shot()); fs.writeFileSync(A[i], Buffer.from(u.split(',')[1], 'base64')); console.log(A[i], ((Date.now() - t) / 1000).toFixed(1), 's'); } await p.close(); }
  await b.close(); s.close();
}
