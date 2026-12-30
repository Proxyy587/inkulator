import { learnGaps } from './gaps.js';
// How often is a whole line grouped and read correctly?
//   node train/lines.js [model.js]    lines made of our own drawn shapes
//   node train/lines.js --real        lines made of real people's symbols, read by models that never saw those people
import { createReader } from '../src/index.js';
import { draw, line, rng } from './augment.js';
import { load, fold, CROWD, FOLDS } from './real.js';
const get = async p => (await import(new URL(p, 'file://' + process.cwd() + '/'))).default, real = process.argv[2] === '--real';
const readers = real ? await Promise.all([...Array(FOLDS).keys()].map(async i => createReader({ gaps: learnGaps(i), tune: process.env.TUNE ? Object.fromEntries(process.env.TUNE.split(',').map(p => p.split(':')).map(([k, v]) => [k, +v])) : undefined, model: await get(process.argv[3] ?? `train/data/fold${i}/model.js`) }))) : [createReader({ model: process.argv[2] ? await get(process.argv[2]) : undefined })];
const bank = readers.map(() => ({})); if (real) for (const d of load()) if (d.u !== CROWD) (bank[fold(d.u)][d.l] ??= []).push(d.s);
const use = process.env.USE ? process.env.USE.split('').map(Number) : [0, 1, 2, 3];
const R = rng(77), miss = {}; const why = {}; let lines = 0, okL = 0, sym = 0, okS = 0, okG = 0, ms = 0, worst = 0;
// The letter o is written 0 here: same shape, told apart later by context.
const EX = ['12+7=', '3x+5=20', '45-18=', '(a+b)=c', '96÷8=', 'x=2y-7', 'sin(x)=1/2', '∫3xdx', '7≤x<30', '2πr', '√81=9', 'c0s(θ)+4', '5(x-3)=10', '100-64='];
for (let i = 0; i < 840; i++) {
  const f = use[(i + Math.floor(i / EX.length)) % use.length];
  const t = [...EX[i % EX.length]], { strokes, truth } = line(t, R, .8, real ? (l, R, w) => bank[f][l] ? R.pick(bank[f][l]) : draw(l, R, w) : draw), t0 = performance.now(), got = readers[f % readers.length].read(strokes), d = performance.now() - t0;
  ms += d; worst = Math.max(worst, d); let all = got.length === truth.length;
  if (process.env.WHY) for (const q of got) { const o = truth.filter(z => z.strokes.some(k => q.strokes.includes(k))), k = o.map(z => z.label + (z.strokes.every(j => q.strokes.includes(j)) ? '' : '(part)')).join(' '); if (o.length > 1 || k.includes('part')) why[k + ' ⇒ ' + q.label] = (why[k + ' ⇒ ' + q.label] ?? 0) + 1; }
  for (const s of truth) { sym++; const g = got.find(g => g.strokes.join() === s.strokes.join()); if (g) okG++; if (g?.label === s.label) okS++; else { all = false; const k = s.label + ' → ' + (g ? g.label : 'wrong grouping'); miss[k] = (miss[k] ?? 0) + 1; } }
  lines++; okL += all;
}
if (process.env.WHY) { console.log(Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 25).map(e => e.join(' ×')).join('   ')); }
const pc = (a, b) => (100 * a / b).toFixed(1) + '%';
console.log(`symbols grouped ${pc(okG, sym)}   symbols read ${pc(okS, sym)}   whole lines ${pc(okL, lines)}   ${(ms / lines).toFixed(1)} ms average, ${worst.toFixed(0)} ms worst`);
console.log(Object.entries(miss).sort((a, b) => b[1] - a[1]).slice(0, 12).map(e => e.join(': ')).join('   '));
