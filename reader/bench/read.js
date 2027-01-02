// How often is a whole question read and answered right? The symbols are real people's handwriting (HWRT), put together into lines,
// and each model is only tested on people it never saw.   node bench/read.js [tries] [only,these,subjects]
import { createReader, solve, curves } from '../src/index.js'; import { learnGaps } from '../train/gaps.js'; import { load, fold, CROWD } from '../train/real.js';
import { rng, draw } from '../train/augment.js'; import { write } from '../train/layout.js'; import { tree } from '../train/notation.js'; import { SUBJECTS } from './questions.js'; import { existsSync } from 'node:fs';
const N = +(process.argv[2] ?? 40), only = process.argv[3]?.split(','), seed = +(process.env.SEED ?? 11), folds = [0, 1, 2, 3].filter(f => existsSync(new URL(`../train/data/fold${f}/model.js`, import.meta.url)));
const bank = {}, people = new Set(); for (const d of load()) if (d.u !== CROWD && folds.includes(fold(d.u))) { ((bank[fold(d.u)] ??= {})[d.l] ??= []).push(d.s); people.add(d.u); }
const read = {}; for (const f of folds) read[f] = createReader({ tune: JSON.parse(process.env.TUNE ?? '{}'), gaps: learnGaps(f), model: (await import(`../train/data/fold${f}/model.js`)).default });
const ARROW = [[[0, 50], [50, 50], [100, 50]], [[76, 26], [100, 50], [76, 74]]], say = (l, q) => JSON.stringify([solve(l)[0]?.answers.map(a => a.text), solve(l)[0]?.note, !!curves(l)[0]]), ms = [], out = { people: people.size, subjects: {}, questions: {} }; let drawn = 0, real = 0;
for (const [name, list] of Object.entries(SUBJECTS)) { if (only && !only.includes(name)) continue; let ok = 0, n = 0;
  for (const q of list) { const want = say([tree(q)]), R = rng(seed), bad = {}; let good = 0;
    for (let i = 0; i < N; i++) { const f = folds[i % folds.length], s = write(q.replaceAll('×', 'x'), R, (l, R, w) => { if (bank[f][l]) { real++; return R.pick(bank[f][l]); } drawn++; return l === '→' ? ARROW.map(s => s.map(([x, y]) => [x + R.n() * 2, y + R.n() * 2])) : draw(l, R, w); }).strokes, t = performance.now(), page = read[f].understand(s); const got = page.lines.length === 1 ? say(page.lines) : ''; ms.push(performance.now() - t); if (got === want) good++; else { const k = page.lines.map(l => l.text).join(' ; '); bad[k] = (bad[k] ?? 0) + 1; } }
    ok += good; n += N; out.questions[q] = good / N; if (process.env.WHY) console.error(`${good}/${N}`.padEnd(7), q.padEnd(24), Object.entries(bad).sort((a, b) => b[1] - a[1]).slice(0, 4).map(e => e[1] + '× ' + e[0]).join('   ')); }
  out.subjects[name] = [ok, n]; }
ms.sort((a, b) => a - b); out.ms = { middle: ms[ms.length >> 1], slow: ms[Math.floor(ms.length * .95)] }; out.real = real / (real + drawn); console.log(JSON.stringify(process.env.WHY ? { ...out, questions: undefined } : out));
