// node train/eval-arrange.js           arranger alone: told the right symbols, must find the structure
// node train/eval-arrange.js --real    reader + arranger, real people's symbols, models that never saw them
import { createReader, arrange } from '../src/index.js';
import { rng, draw } from './augment.js'; import { write, CASES as TUNE, EXAM } from './layout.js';
import { learnGaps } from './gaps.js';
import { load, fold, CROWD, FOLDS } from './real.js';
const only = process.env.KIND?.split(','), CASES0 = process.argv.includes('--exam') ? { exam: EXAM.exam } : process.argv.includes('--messy') ? { messy: EXAM.messy } : process.argv.includes('--calc') ? { calc: EXAM.calc } : process.argv.includes('--exam2') ? { exam2: EXAM.exam2 } : TUNE, CASES = only ? Object.fromEntries(Object.entries(CASES0).filter(([k]) => only.includes(k))) : CASES0, real = process.argv.includes('--real'), N = +(process.env.N ?? 40), use = process.env.USE ? process.env.USE.split('').map(Number) : [...Array(FOLDS).keys()], R = rng(+(process.env.SEED ?? 5)), lean = rng(1 + +(process.env.SEED ?? 5));      // its own dice, so level and slanted runs get the same lines
const bank = use.map(() => ({})), M = []; for (const d of load()) if (d.u !== CROWD && use.includes(fold(d.u))) (bank[use.indexOf(fold(d.u))][d.l] ??= []).push(d.s);
if (real) for (const f of use) M.push(createReader({ gaps: learnGaps(f), tune: process.env.TUNE ? Object.fromEntries(process.env.TUNE.split(',').map(p => p.split(':')).map(([k, v]) => [k, +v])) : undefined, model: (await import(`./data/fold${f}${process.env.TAG ?? ''}/model.js`)).default }));
const LL = { '1': ['l'] }, bounds = s => { const p = s.flat(), x = p.map(q => q[0]), y = p.map(q => q[1]), a = Math.min(...x), b = Math.min(...y); return { x: a, y: b, w: Math.max(...x) - a, h: Math.max(...y) - b }; };
const why = {}; let time = 0, worst = 0, A = 0, T = 0, G = 0, SY = 0, OK = 0; const bad = [];
for (const [kind, cases] of Object.entries(CASES)) {
  let ok = 0, n = 0;
  for (const [t, want] of Object.entries(cases)) { const wrong = {}; let c = 0;
    for (let i = 0; i < N; i++) {
      const k = i % use.length, w = write(t.replace('×', 'x'), R, (l, R, w) => bank[k][l] ? R.pick(bank[k][l]) : draw(l, R, w));
      let sym, page;
      if (+process.env.TILT) { const d = +process.env.TILT * (lean.u() < .5 ? -1 : 1) * Math.PI / 180, c = Math.cos(d), z = Math.sin(d); w.strokes = w.strokes.map(p => p.map(([x, y]) => [x * c - y * z + 2000, x * z + y * c + 2000])); }      // the whole line written at an angle
      if (real) { const t0 = performance.now(); if (process.env.PLAIN) sym = M[k].read(w.strokes); else ({ symbols: sym, lines: page } = M[k].understand(w.strokes)); const ms = performance.now() - t0; time += ms; worst = Math.max(worst, ms); for (const q of w.truth) { SY++; const g = sym.find(g => g.strokes.join() === q.strokes.join()); G += !!g; OK += g?.label === q.label; if (process.env.WHY && g?.label !== q.label) { const e = g ? `${q.label} read ${g.label}` : `${q.label} split: ` + sym.filter(o => o.strokes.some(j => q.strokes.includes(j))).map(o => o.label + '{' + w.truth.filter(z => z.strokes.some(j => o.strokes.includes(j))).map(z => z.label + (z.strokes.every(j => o.strokes.includes(j)) ? '' : '~')).join('') + '}').sort().join(' '); why[e] = (why[e] ?? 0) + 1; } } }
      else sym = w.truth.map(q => ({ label: q.label, box: bounds(q.strokes.map(j => w.strokes[j])), strokes: q.strokes }));
      const got = (page ?? arrange(sym)).map(l => l.latex).join(' ; '); n++; if (got === want) { ok++; c++; } else wrong[got] = (wrong[got] ?? 0) + 1;
    }
    const top = Object.entries(wrong).sort((a, b) => b[1] - a[1])[0]; if (c < N * .97) bad.push([c / N, `${(100 * c / N).toFixed(0)}%  ${want}   often: ${top[0]} ×${top[1]}`]);
  }
  A += ok; T += n; console.log(kind.padEnd(12), (100 * ok / n).toFixed(1) + '%');
}
console.log('ALL'.padEnd(12), (100 * A / T).toFixed(1) + '%', real ? `  symbols grouped ${(100 * G / SY).toFixed(1)}%  read ${(100 * OK / SY).toFixed(1)}%   ${(time / T).toFixed(0)} ms average, ${worst.toFixed(0)} worst` : '');
console.log(bad.sort((a, b) => a[0] - b[0]).slice(0, 18).map(b => b[1]).join('\n'));
if (process.env.WHY) console.log(Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 45).map(e => e.join(' ×')).join('   '));
