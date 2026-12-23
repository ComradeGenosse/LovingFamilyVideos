import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const req = createRequire(import.meta.url); let pw; try { pw = req('playwright'); } catch { pw = req('/opt/npm-tools/node_modules/playwright'); }
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
fs.mkdirSync(path.join(root, 'frames'), { recursive: true }); // where stills and test pictures go
export async function open(file, w = 1920, h = 1080) {
  const gpu = process.env.GPU === '1';
  const b = await pw.chromium.launch({ args: ['--ignore-gpu-blocklist', '--allow-file-access-from-files', '--disable-gpu-watchdog', ...(gpu ? ['--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])] });
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('console', (m) => { const t = m.text(); if (!/GPU stall|GL Driver/.test(t)) console.log('[page]', t.slice(0, 900)); }); p.on('pageerror', (e) => console.log('[error]', e.stack.slice(0, 900)));
  p.setDefaultTimeout(600000); p.setDefaultNavigationTimeout(600000); await p.goto('file://' + root + '/' + file); await p.waitForFunction('window.ready===true', null, { timeout: 300000 }); return { b, p };
}
