// Streams the HWRT archive into one small file:   node train/import-hwrt.js ../datasets/hwrt
import { spawn } from 'node:child_process'; import { createInterface } from 'node:readline';
import { createWriteStream, readFileSync } from 'node:fs'; import { join } from 'node:path';
import map from './hwrt-map.js';
const dir = process.argv[2], name = {};
for (const l of readFileSync(join(dir, 'symbols.csv'), 'utf8').split('\n').slice(1)) { const p = l.split(';'); if (p.length >= 4) name[p[0]] = p.slice(1, -2).join(';').replace(/^'|'$/g, ''); }
const out = createWriteStream(join(dir, 'strokes.jsonl')); let bad = 0; const n = {};
async function run(file) {
  const tar = spawn('tar', ['-xOf', join(dir, 'data.tar'), file], { stdio: ['ignore', 'pipe', 'inherit'] });
  for await (const line of createInterface({ input: tar.stdout })) {
    const a = line.indexOf(';'), b = line.indexOf(';', a + 1), l = map[name[line.slice(0, a)]];
    if (!l) continue;
    try {
      const i = line.indexOf('[[', b), j = line.lastIndexOf(']]'), raw = JSON.parse(line.slice(i, j + 2).replace(/""/g, '"'));
      const s = raw.map(s => { const o = []; for (const p of s) { const q = [Math.round(p.x), Math.round(p.y)]; if (!Number.isFinite(q[0] + q[1])) throw 0; if (!o.length || q[0] !== o.at(-1)[0] || q[1] !== o.at(-1)[1]) o.push(q); } return o; }).filter(s => s.length);
      if (!s.length || s.length > 10) throw 0;
      const t = file.startsWith('test') ? 1 : 0; out.write(JSON.stringify({ l, t, u: line.slice(a + 1, b), s }) + '\n'); (n[l] ??= [0, 0])[t]++;
    } catch { bad++; }
  }
}
await Promise.all([run('test-data.csv'), run('train-data.csv')]); out.end();
console.log(Object.entries(n).map(([l, c]) => l + ' ' + c.join('/')).join('  ')); console.log('skipped', bad);
