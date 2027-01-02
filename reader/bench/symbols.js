// One symbol at a time, from people the model never saw.   node bench/symbols.js
import { createReader } from '../src/index.js'; import { load, fold, CROWD } from '../train/real.js'; import { existsSync } from 'node:fs';
const folds = [0, 1, 2, 3].filter(f => existsSync(new URL(`../train/data/fold${f}/model.js`, import.meta.url))), R = {}; for (const f of folds) R[f] = createReader({ model: (await import(`../train/data/fold${f}/model.js`)).default });
let n = 0, a = 0, b = 0; const people = new Set(), t = performance.now(); for (const d of load()) { const r = R[fold(d.u)]; if (!r || d.u === CROWD || !r.labels.includes(d.l)) continue; people.add(d.u); const g = r.classify(d.s); n++; a += g[0].label === d.l; b += g.slice(0, 3).some(x => x.label === d.l); }
console.log(JSON.stringify({ people: people.size, samples: n, right: a / n, top3: b / n, labels: R[folds[0]].labels.length, ms: (performance.now() - t) / n }));
