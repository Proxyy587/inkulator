// Pages of two lines written close together, in real people's handwriting, read by models that never saw them.
//   node train/eval-pages.js          needs the four test models from folds.sh
//   node train/eval-pages.js --right  told the right symbols: tests only the line splitting
import { createReader, arrange } from '../src/index.js';
import { bounds } from '../src/features.js';
import { rng, draw } from './augment.js'; import { FAST } from './glyphs.js'; import { write } from './layout.js'; import { learnGaps } from './gaps.js';
import { load, fold, CROWD } from './real.js';
const right = process.argv.includes('--right'), R = rng(+(process.env.SEED ?? 5)), bank = [{}, {}, {}, {}]; for (const d of load()) if (d.u !== CROWD) (bank[fold(d.u)][d.l] ??= []).push(d.s);
const M = right ? [] : await Promise.all([0, 1, 2, 3].map(async f => createReader({ gaps: learnGaps(f), model: (await import(`./data/fold${f}${process.env.TAG ?? ''}/model.js`)).default })));
const PAGES = [['y=2x', 'x=1'], ['y=x^2', 'y=2x+3'], ['3x+5=20', 'x=5'], ['a=3', 'b=2a+1'], ['2x+y=7', 'x-y=2'], ['x^2-9=0', 'x=3'], ['y=3x-2', 'x=4'], ['12+7=', '45-18='], ['y={1/x}', 'x=2'], ['{1/2}+{1/3}=', '7+8=']];
const spin = (s, a) => s.map(q => q.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]));
const N = +(process.env.N ?? 60), tally = {}, bad = {}; for (const fast of [false, true]) for (const [i, p] of PAGES.entries()) for (let n = 0; n < N; n++) {
  const f = n % 4, pen = (l, R, w) => fast && FAST[l] && R.u() < .7 ? draw(l, R, 1, undefined, FAST) : bank[f][l] ? R.pick(bank[f][l]) : draw(l, R, w); let strokes = [], symbols = [], low = null; const want = p.map(t => arrange(ideal(t))[0].latex);
  for (const t of p) { const w = write(t, R, pen), s = spin(w.strokes, R.n() * .05), b = bounds(s), dx = low === null ? 0 : R.r(0, 120), dy = low === null ? 0 : low - b.y + R.r(12, 70), q = s.map(z => z.map(([x, y]) => [x + dx, y + dy])); symbols.push(...w.truth.map(z => ({ label: z.label, box: bounds(z.strokes.map(k => q[k])), strokes: z.strokes }))); strokes.push(...q); low = b.y + b.h + dy; }
  const got = (right ? arrange(symbols) : M[f].understand(strokes).lines).map(l => l.latex).join(' ; '), ok = got === want.join(' ; '), k = fast ? 'fast' : 'plain'; (tally[k] ??= [0, 0])[0] += ok; tally[k][1]++; if (!ok) bad[want.join(' ; ') + '   read: ' + got] = (bad[want.join(' ; ') + '   read: ' + got] ?? 0) + 1;
}
function ideal(t) { const w = write(t, rng(3), (l, R) => draw(l, R, .2, 0)); return w.truth.map(z => ({ label: z.label, box: bounds(z.strokes.map(k => w.strokes[k])), strokes: z.strokes })); }
for (const [k, [a, b]] of Object.entries(tally)) console.log(k, 'pages right', (100 * a / b).toFixed(1) + '%', `of ${b}`); console.log(Object.entries(bad).sort((a, b) => b[1] - a[1]).slice(0, +(process.env.SHOW ?? 10)).map(e => e[1] + '× ' + e[0]).join('\n'));
