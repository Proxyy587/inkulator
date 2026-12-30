// Writes the practice set for train.py, using the package's own features so training and app always agree.
//   node train/make-data.js           everything (for the shipped model)
//   FOLD=2 node train/make-data.js    leaves out the writers of fold 2, to test on them later
import { mkdirSync, writeFileSync } from 'node:fs';
import { features, FEATURES } from '../src/features.js';
import { GLYPHS, FAST, CAPITALS } from './glyphs.js';
import { draw, junk, lift, lineJunk, rng, vary } from './augment.js';
import { layoutJunk, randomMaths, write } from './layout.js';
import { createReader } from '../src/index.js'; import { learnGaps } from './gaps.js';
import { load, fold, CROWD } from './real.js';
const F = process.env.FOLD, dir = new URL(F === undefined ? './data/final/' : `./data/fold${F}${process.env.TAG ?? ''}/`, import.meta.url); mkdirSync(dir, { recursive: true });
const PER = +(process.env.PER ?? 1300), R = rng(+(process.env.SEED ?? 1)), real = {};
for (const d of load()) if (F === undefined || d.u === CROWD || fold(d.u) !== +F) (real[d.l] ??= []).push(d.s);
const labels = [...new Set([...Object.keys(GLYPHS), ...Object.keys(real)])]; labels.push('junk');
const LIFTS = new Set([...'mnhuwyad5kbrp∑→∏π47rft√']);
/** One example: a real person's when we have one, sometimes a drawn one. */
const LIFT = +(process.env.LIFT ?? .12);
function example(l, R, wild) { const g = plain(l, R, wild); return LIFTS.has(l) && R.u() < LIFT ? lift(g, R) : g; }
const TALL = new Set([...'[]()']);    // brackets around a matrix are much taller than usual
function plain(l, R, wild = 1) { const g = normal(l, R, wild); if (!TALL.has(l) || R.u() > +(process.env.TALL ?? 0)) return g; const k = R.r(1.3, 3); return g.map(s => s.map(([x, y]) => [x, y * k])); }
function normal(l, R, wild = 1) {
  const r = real[l]; if (CAPITALS[l] && R.u() < +(process.env.DRAWN ?? .3)) return draw(l, R, R.r(.4, 1.6), undefined, CAPITALS);
  if (FAST[l] && R.u() < (l === 'x' ? .11 : .05) * +(process.env.FAST ?? 1)) return draw(l, R, R.r(.4, 1.6), undefined, FAST);
  if (l === '=' && real['-'] && R.u() < .5) { const a = vary(R.pick(real['-']), R, .8), b = vary(R.pick(real['-']), R, .8), g = R.r(18, 70), k = R.r(.8, 1.2); return [...a, ...b.map(s => s.map(([x, y]) => [x * k + R.r(0, 1), y + g]))]; }
  if (r && (!GLYPHS[l] || R.u() < (r.length > 400 ? .92 : .75))) return vary(R.pick(r), R, wild);
  return draw(l, R, R.r(.4, 1.5));
}
// Common symbols get more practice than rare ones, so a doubtful shape is read as the likelier symbol (9, not q).
const share = l => /^[0-9]$/.test(l) ? 2.2 : '+-=()xyπ√'.includes(l) ? 1.6 : 'gjq'.includes(l) ? .3 : l === '∏' ? .4 : 'klprsuvwmψ'.includes(l) ? .7 : /[A-Z]/.test(l) ? +(process.env.CAPS ?? .8) : 1;
const count = l => l === 'junk' ? PER * 34 : Math.round(PER * share(l));
const some = labels.slice(0, -1), usual = [...some, ...'0123456789+-=()xy0123456789+-=()xy123+-=()x'];
// Second lesson (LESSON=2): write practice pages, let the first model read them, and collect what it got wrong.
const hard = [], HARD = +(process.env.HARD ?? 11000);
if (process.env.LESSON === '2') {
  const model = (await import(new URL(F === undefined ? '../src/model.js' : `./data/fold${F}${process.env.TAG ?? ''}/model.js`, import.meta.url))).default, reader = createReader({ model, gaps: learnGaps(F === undefined ? -1 : +F) }), end = performance.now() + 1000 * +(process.env.MINE ?? 170); let pages = 0;
  const wide = g => { const p = g.flat(), xs = p.map(a => a[0]), ys = p.map(a => a[1]); return Math.max(...ys) - Math.min(...ys) < .25 * (Math.max(...xs) - Math.min(...xs)); };
  while (pages < HARD && performance.now() < end) {
    const { strokes, truth } = write(randomMaths(R), R, (l, R, w) => example(l, R, w)), got = reader.read(strokes), own = strokes.map((_, i) => truth.findIndex(t => t.strokes.includes(i))); pages++;
    for (const t of truth) if (some.includes(t.label) && got.find(g => g.strokes.join() === t.strokes.join())?.label !== t.label) hard.push([some.indexOf(t.label), t.strokes.map(i => strokes[i])]);
    for (const g of got) if (new Set(g.strokes.map(i => own[i])).size > 1 && !g.strokes.every(i => wide([strokes[i]]))) for (let j = 0; j < 3; j++) hard.push([labels.length - 1, g.strokes.map(i => strokes[i])]);
  }
  console.log(pages, 'pages gave', hard.length, 'mistakes to practise');
}
const total = hard.length + labels.reduce((a, l) => a + count(l), 0), X = new Float32Array(total * FEATURES), y = new Uint8Array(total); let k = 0;
const pool = []; function wrong() { const u = R.u(); if (u < .4) return lineJunk(R, usual, example); if (u < .58) return junk(R, some, example); while (!pool.length) pool.push(...layoutJunk(R, (l, R, w) => example(l, R, w))); return pool.pop(); }
labels.forEach((l, i) => { const n = count(l); for (let j = 0; j < n; j++) { X.set(features(l === 'junk' ? wrong() : example(l, R, R.r(.2, 1.4))), k * FEATURES); y[k++] = i; } });
for (const [i, g] of hard) { X.set(features(g), k * FEATURES); y[k++] = i; }
writeFileSync(new URL('train-x.bin', dir), X); writeFileSync(new URL('train-y.bin', dir), y); writeFileSync(new URL('meta.json', dir), JSON.stringify({ labels, features: FEATURES }));
console.log(labels.length - 1, 'symbols,', total, 'examples, real ones available:', Object.values(real).reduce((a, r) => a + r.length, 0));
