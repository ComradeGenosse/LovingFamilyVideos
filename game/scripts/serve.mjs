// npm start: serves play/ on this computer only and opens it in the browser.
import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { spawn } from 'child_process';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'play'), TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.bin': 'application/octet-stream', '.png': 'image/png', '.jpg': 'image/jpeg' };
export function serve(port = 0) {
  return new Promise((ok, no) => { const s = http.createServer((q, r) => { const f = path.join(root, path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^([/\\])+/, '') || 'index.html'); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('not found'); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache', 'content-length': fs.statSync(f).size }); fs.createReadStream(f).pipe(r); }); s.on('error', no); s.listen(port, '127.0.0.1', () => ok({ port: s.address().port, close: () => s.close() })); });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { port } = await serve(+(process.env.PORT || 8123)).catch(() => serve(0)), url = `http://localhost:${port}/`; console.log('Golden Hour is running at', url, '\nClose this window to stop it.');
  if (process.argv.includes('--open')) { const [c, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]]; try { spawn(c, a, { stdio: 'ignore', detached: true }).on('error', () => {}); } catch { /* the address is printed above */ } }
}
