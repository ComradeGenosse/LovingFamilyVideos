import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const own = path.join(root, 'tools', 'browser'); if (fs.existsSync(own)) process.env.PLAYWRIGHT_BROWSERS_PATH ??= own; // the browser that "npm run film" fetches lives inside the project
const req = createRequire(import.meta.url); let pw; try { pw = req('playwright'); } catch { pw = req('/opt/npm-tools/node_modules/playwright'); }
fs.mkdirSync(path.join(root, 'frames'), { recursive: true }); // where stills and test pictures go
async function launch(o) { let first; for (const channel of [undefined, 'chrome', 'msedge']) try { return await pw.chromium.launch({ ...o, channel }); } catch (e) { first ??= e; } throw first; } // else the Chrome or Edge that is already on this computer
export async function open(file, w = 1920, h = 1080) {
  const gpu = process.env.GPU === '1'; // otherwise the processor draws the frames, so they come out alike on every computer (swiftshader-webgl: only the picture itself; plain swiftshader draws the whole browser that way and takes twice as long)
  const b = await launch({ args: ['--ignore-gpu-blocklist', '--allow-file-access-from-files', '--disable-gpu-watchdog', ...(gpu ? ['--enable-gpu'] : ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'])] });
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('console', (m) => { const t = m.text(); if (!/GPU stall|GL Driver/.test(t)) console.log('[page]', t.slice(0, 900)); }); p.on('pageerror', (e) => console.log('[error]', e.stack.slice(0, 900)));
  p.setDefaultTimeout(600000); p.setDefaultNavigationTimeout(600000); const [page, query] = file.split('?'); await p.goto(pathToFileURL(path.join(root, page)).href + (query ? '?' + query : '')); await p.waitForFunction('window.ready===true', null, { timeout: 300000 }); return { b, p };
}
