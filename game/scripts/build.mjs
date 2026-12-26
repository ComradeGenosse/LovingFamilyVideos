// npm run build: bundles src/ into play/, next to the baked data. play/ is the whole game: any web server can serve it.
import esbuild from 'esbuild'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), dist = path.join(root, 'play'), dev = process.argv.includes('--dev');
fs.mkdirSync(path.join(dist, 'data'), { recursive: true });
// `import { x } from 'three'` and `three/webgpu` have to be one and the same library
const one = { name: 'one-three', setup(b) { b.onResolve({ filter: /^three(\/webgpu)?$/ }, () => ({ path: path.join(root, 'node_modules/three/build/three.webgpu.js') })); b.onResolve({ filter: /^three\/tsl$/ }, () => ({ path: path.join(root, 'node_modules/three/build/three.tsl.js') })); } };
const common = { bundle: true, format: 'esm', target: 'es2022', minify: !dev, sourcemap: dev ? 'inline' : false, plugins: [one], logLevel: 'warning', legalComments: 'none' };
await esbuild.build({ ...common, entryPoints: { game: path.join(root, 'src/main.js') }, outdir: dist });
await esbuild.build({ ...common, format: 'iife', entryPoints: { 'grow.worker': path.join(root, 'src/dog/grow.worker.js') }, outdir: dist });
for (const f of ['index.html', 'poster.jpg']) fs.copyFileSync(path.join(root, 'src', f), path.join(dist, f));
console.log('play/game.js', (fs.statSync(path.join(dist, 'game.js')).size / 1e6).toFixed(2), 'MB');
