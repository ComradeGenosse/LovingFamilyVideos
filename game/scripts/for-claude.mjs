// Copies the built game into a folder that can be published as a page inside Claude: the same files, only the dogs are written as text, because such a page may not load files of an unknown kind.
//   node scripts/for-claude.mjs <folder>
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const play = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'play'), out = path.resolve(process.argv[2] || 'claude-page'); fs.mkdirSync(path.join(out, 'data'), { recursive: true });
for (const f of ['index.html', 'game.js', 'grow.worker.js', 'poster.jpg', 'data/fur.wasm']) fs.copyFileSync(path.join(play, f), path.join(out, f));
for (const d of ['prana', 'koba', 'nara']) fs.writeFileSync(path.join(out, 'data', `${d}.txt`), fs.readFileSync(path.join(play, 'data', `${d}.bin`)).toString('base64'));
console.log(out);
