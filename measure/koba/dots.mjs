// Where his whiskers grow: dots marked on two photographs (pixels) thrown onto the head.  node measure/koba/dots.mjs  ->  measure/koba/dots.json  [z, y] in the coordinates of the form
import { open } from '../../scripts/browser.mjs'; import { HEADS } from '../../scripts/kobaheads.mjs'; import fs from 'fs';
const SIZE = { profR: [2196, 1653], smile: [1245, 1653] }, PX = {
  profR: [[1519, 825], [1488, 849], [1475, 863], [1455, 868], [1496, 868], [1514, 868], [1433, 866], [1418, 867], [1479, 878], [1456, 885], [1500, 885], [1518, 884], [1532, 888], [1542, 891], [1476, 893], [1494, 898], [1465, 903], [1524, 903]],
  smile: [[187, 388], [219, 424], [214, 480], [240, 486], [150, 492], [125, 505], [178, 507], [200, 507], [227, 510], [261, 510], [317, 516], [265, 528], [295, 523], [212, 533], [240, 536]],
};
const { b, p } = await open('koba.html?bald=1', 600, 600), out = {};
for (const n in PX) { const o = HEADS[n], [W, H] = SIZE[n]; out[n] = await p.evaluate(([n, o, W, H, q]) => { pose(o.st); photo(n, [0, 0, W, H], 600, 1, o.lt, !!o.look); return pick(q.map(([x, y]) => [x / W, y / H])); }, [n, o, W, H, PX[n]]); }
await b.close(); fs.writeFileSync('measure/koba/dots.json', JSON.stringify(out, null, 1)); for (const n in out) console.log(n, out[n].map((v) => (v ? v.slice(0, 3).map((x) => x.toFixed(3)).join(' ') : 'missed')).join(' | '));
