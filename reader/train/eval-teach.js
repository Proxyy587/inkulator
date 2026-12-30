// Does teaching help real people? For each unseen writer, teach up to 2 of their samples per symbol and test on their others.
import { createReader } from '../src/index.js';
import { load, fold, CROWD, FOLDS } from './real.js';
const M = await Promise.all([...Array(FOLDS).keys()].map(async i => (await import(`./data/fold${i}/model.js`)).default)), by = {};
for (const d of load()) if (d.u !== CROWD) ((by[d.u] ??= {})[d.l] ??= []).push(d.s);
let n = 0, a = 0, b = 0, w = 0;
for (const [u, all] of Object.entries(by)) {
  const r = createReader({ model: M[fold(u)] }), sets = Object.entries(all).filter(([l, s]) => s.length > 2 && r.labels.includes(l)); if (!sets.length) continue; w++;
  const test = sets.flatMap(([l, s]) => s.slice(2).map(x => [l, x])), right = () => test.filter(([l, x]) => r.classify(x)[0].label === l).length;
  n += test.length; a += right(); for (const [l, s] of sets) s.slice(0, 2).forEach(x => r.teach(l, x)); b += right();
}
console.log(`${w} writers, ${n} symbols: ${(100 * a / n).toFixed(1)}% before teaching, ${(100 * b / n).toFixed(1)}% after 2 examples of each`);
