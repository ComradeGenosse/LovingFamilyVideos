// Renders the whole film on this computer and first fetches what is still missing: a browser to draw the frames and FFmpeg to pack them.
// Both go into this folder and nowhere else; delete the folder and they are gone.
// Windows: double-click "Render Prana.cmd". Anywhere with Node.js 20 or newer: npm run film
// The scene with both dogs: node scripts/film.mjs --film scene        with all three: node scripts/film.mjs --film nara [--quick]
import { spawnSync, spawn } from 'child_process'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), win = process.platform === 'win32', args = process.argv.slice(2), film = args.includes('--film') ? args[args.indexOf('--film') + 1] : '', scene = film === 'scene', nara = film === 'nara';
const stop = (t) => { console.error('\n' + t + '\n'); process.exit(1); };
if (+process.versions.node.split('.')[0] < 20) stop(`This needs Node.js 20 or newer, and this computer has ${process.version}. Get the current one from https://nodejs.org and start this again.`);
if (args[0] === '--check') process.exit(0);
{ const k = Object.keys(process.env).find((n) => n.toLowerCase() === 'path') || 'PATH'; process.env[k] = path.dirname(process.execPath) + path.delimiter + (process.env[k] || ''); } // npm and what it starts look for "node" by name: let them find the one that runs this, even when it was only fetched into tools/node
const run = (exe, list, more = {}) => spawnSync(exe, list, { cwd: root, stdio: 'inherit', ...more }).status === 0;
function npm(...list) { const home = path.dirname(process.execPath), cli = ['node_modules/npm/bin/npm-cli.js', '../lib/node_modules/npm/bin/npm-cli.js'].map((f) => path.join(home, f)).find((f) => fs.existsSync(f)); return cli ? run(process.execPath, [cli, ...list]) : run('npm', list, { shell: win }); }

const has = (f) => fs.existsSync(path.join(root, f));
if (!has('node_modules/playwright/cli.js') || !has('node_modules/@ffmpeg-installer/ffmpeg/index.js')) {
  console.log('Getting ready, only the first time: fetching FFmpeg …');
  if (!npm('install', ...(has('node_modules') ? [] : ['--omit=dev']), '--no-audit', '--no-fund', '--loglevel=error')) stop('That download did not work. Check the internet connection and start this again.');
}
if (![...(nara ? ['dist/nara-scene.js', 'dist/koba/sculpt.js', 'dist/nara/sculpt.js'] : scene ? ['dist/scene.js', 'dist/koba/sculpt.js'] : ['dist/film.js']), 'dist/sculpt.js'].every(has)) { // a fresh copy from git: the generated files are not in there
  console.log('Getting ready, only the first time: building the dogs …');
  if (!['node_modules/esbuild/package.json', 'node_modules/@esbuild', 'node_modules/three/package.json'].every(has) && !npm('install', '--no-audit', '--no-fund', '--loglevel=error')) stop('That download did not work. Check the internet connection and start this again.');
  if (!npm('run', nara ? 'nara-scene' : scene ? 'scene' : 'build')) stop('Building did not work. The lines above say why.');
}
const browsers = path.join(root, 'tools', 'browser'), ready = () => fs.existsSync(browsers) && fs.readdirSync(browsers).some((d) => d.startsWith('chromium_headless_shell') && fs.existsSync(path.join(browsers, d, 'INSTALLATION_COMPLETE')));
if (!ready()) {
  console.log('Getting ready, only the first time: fetching the browser that draws the frames …');
  if (!run(process.execPath, [path.join(root, 'node_modules', 'playwright', 'cli.js'), 'install', '--only-shell', 'chromium'], { env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: browsers } })) { fs.rmSync(browsers, { recursive: true, force: true }); console.log('That download did not work, so this tries the Chrome or Edge that is already on this computer.'); }
}
if (!run(process.execPath, [path.join(root, 'scripts', 'render.mjs'), ...args])) process.exit(1);
if (win && args.filter((a) => a !== '--quick').length === (scene || nara ? 2 : 0)) spawn('explorer.exe', [`/select,"${path.join(root, 'out', nara ? `Nara_Comes_Out_${args.includes('--quick') ? 'quick' : '1080p'}.mp4` : scene ? 'Koba_Comes_Out_1080p.mp4' : 'Prana_Steps_Out_1080p.mp4')}"`], { detached: true, stdio: 'ignore', windowsVerbatimArguments: true }).unref(); // shows the film in its folder
