// Reads real people's symbols.   node train/eval-real.js            the shipped model, on every named writer
//                                node train/eval-real.js --folds    4 models, each tested only on writers it never saw
import { createReader } from '../src/index.js';
import { load, fold, CROWD, KIND, FOLDS } from './real.js';
const folds = process.argv[2] === '--folds', path = folds ? null : process.argv[2];
const get = async p => (await import(new URL(p, 'file://' + process.cwd() + '/'))).default;
const readers = folds ? await Promise.all([...Array(FOLDS).keys()].map(async i => createReader({ model: await get(`train/data/fold${i}/model.js`) }))) : [createReader({ model: path ? await get(path) : undefined })];
const only = process.env.ONLY && new Set(createReader({ model: await get(process.env.ONLY) }).labels);
const res = {}, miss = {}, sure = [0, 0], writers = new Set(), per = {};
for (const d of load()) {
  const r = readers[folds ? fold(d.u) : 0];
  if (d.u === CROWD || (only && !only.has(d.l)) || !r.labels.includes(d.l)) continue;
  writers.add(d.u); const g = r.classify(d.s), ok = g[0].label === d.l, k = res[KIND(d.l)] ??= [0, 0, 0], a = res.all ??= [0, 0, 0], q = per[d.l] ??= [0, 0];
  const top3 = g.slice(0, 3).some(x => x.label === d.l);
  for (const t of [k, a]) { t[0]++; t[1] += ok; t[2] += top3; } q[0]++; q[1] += ok;
  if (g[0].confidence > .7) { sure[0]++; sure[1] += ok; }
  if (!ok) { const m = d.l + '→' + g[0].label; miss[m] = (miss[m] ?? 0) + 1; }
}
const pc = (a, b) => (100 * a / b).toFixed(1) + '%';
console.log(`${writers.size} writers`); for (const [k, [n, a, b]] of Object.entries(res)) console.log(`${k.padEnd(12)} ${String(n).padStart(5)} samples   right ${pc(a, n)}   in top 3 ${pc(b, n)}`);
console.log(`when it says it is sure (${pc(sure[0], res.all[0])} of the time) it is right ${pc(sure[1], sure[0])}`);
console.log('weakest:', Object.entries(per).filter(e => e[1][0] > 9).sort((a, b) => a[1][1] / a[1][0] - b[1][1] / b[1][0]).slice(0, 14).map(([l, [n, a]]) => `${l} ${pc(a, n)}`).join('  '));
console.log('mix-ups:', Object.entries(miss).sort((a, b) => b[1] - a[1]).slice(0, 18).map(e => e.join(' ')).join('  '));
