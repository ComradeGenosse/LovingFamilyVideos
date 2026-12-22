// renders the model through the lenses of the reference photographs: node scripts/pairs.mjs grass,office [ss] [state json]  -> frames/m_<name>.jpg at 900 px over the PH box
import { open } from './browser.mjs'; import fs from 'fs'; import { PH, POSES } from './look.mjs';
const names = process.argv[2].split(','), ss = +(process.argv[3] || 1), st = JSON.parse(process.argv[4] || '{}'), { b, p } = await open('lookdev.html', 900, 900);
const S = { smile: { jaw: 0.46, smile: 1 } }, away = ['office', 'profile'];
for (const n of names) { await p.evaluate((s) => pose(s), { ...(S[n] || {}), ...st }); const u = await p.evaluate(([n, c, l, g, ss]) => photo(n, c, 900, ss, l, g), [n, PH[n], away.includes(n) ? [-1, 5, 4] : [2.6, 5, 5], !away.includes(n), ss]); fs.writeFileSync(`frames/m_${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')); }
await b.close();
