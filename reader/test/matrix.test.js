// |x|, capital letters and matrices.
import test from 'node:test'; import assert from 'node:assert/strict';
import { arrange, toLatex, solve, curves, sketch, createReader, createWriter } from '../src/index.js';
import { tree } from '../train/notation.js'; import { write } from '../train/layout.js'; import { rng, draw } from '../train/augment.js'; import { CAPITALS } from '../train/glyphs.js'; import { bounds } from '../src/features.js'; import ink from './ink/two-matrices.js';

const page = (q, R) => { const w = write(q, R); return w.truth.map(t => ({ label: t.label, box: bounds(t.strokes.map(k => w.strokes[k])), strokes: t.strokes })); };
const last = q => solve(q.split(' ; ').map(tree)).at(-1), text = q => { const a = last(q); return a.answers.map(z => z.text).join(' or ') || a.note; };

test('bars and matrices are laid out right, with true symbols', () => {
  const list = ['|x|', '|x-3|=5', '|x+1|+|x-2|=7', '|x|^2', '√{|x|}', '⟦[1,2;3,4⟧', 'A=⟦[1,2;3,4⟧', '⟦(1,-2;-3,4⟧', '⟦|1,2;3,4⟧=', '⟦[1,2;3,4⟧⟦[5,6;7,8⟧', '⟦[2,1,0;-1,3,5;4,-2,12⟧', '⟦[{1/2},{-1/3};{2/5},4⟧', '⟦[x;y⟧=⟦[5;6⟧', '⟦[1,2;3,4⟧^{-1}', '|A|=4'];
  let ok = 0, n = 0; const bad = {}; for (const q of list) { const R = rng(3), want = toLatex(tree(q)); for (let i = 0; i < 20; i++) { n++; if (arrange(page(q, R)).map(l => l.latex).join(' ; ') === want) ok++; else bad[q] = (bad[q] ?? 0) + 1; } }
  assert.ok(ok / n > .97, `${ok}/${n} ${JSON.stringify(bad)}`);
});
test('ordinary ones are not turned into bars', () => {
  for (const q of ['11+31', '151-1', '1y+21', '21x-11', '(x+1)(x-1)', '121+131']) { const R = rng(5); let bars = 0; for (let i = 0; i < 20; i++) bars += arrange(page(q, R)).some(l => l.latex.includes('|')); assert.ok(bars <= 1, `${q}: ${bars} of 20`); }
});
test('absolute values are solved', () => {
  const want = { '|-3|+2': '=5', '|x-3|=5': 'x=-2 or x=8', '|x|=-2': 'No real solution.', '|x-1|+|x+2|=5': 'x=-3 or x=2', '|x-1|+|x+2|=3': '-2≤x≤1', '|x|=2x-3': 'x=3', '|x|<3': '-3<x<3', '|x-2|≥5': 'x≤-3 or x≥7', '|x|=x': 'x≥0', 'I{-1/2}|x|dx': '=5/2', '√{x^2}': '=|x|', '|x|+|y|=1': 'y=1-|x| or y=|x|-1' };
  for (const [q, a] of Object.entries(want)) assert.equal(text(q), a, q);
});
test('matrices are solved', () => {
  const A = 'A=⟦[1,2;3,4⟧ ; ', want = {
    '⟦[1,2;3,4⟧+⟦[5,6;7,8⟧': '=[6, 8; 10, 12]', [A + 'A^{-1}']: '=[-2, 1; 3/2, -1/2]', [A + 'A^T']: '=[1, 3; 2, 4]', [A + 'A^2']: '=[7, 10; 15, 22]', [A + '|A|']: '=-2', [A + 'det A']: '=-2', [A + '|A|=-2']: 'Correct.',
    [A + 'B=⟦[0,1;1,0⟧ ; AB']: '=[2, 1; 4, 3]', [A + 'B=A^{-1} ; AB']: '=[1, 0; 0, 1]', 'A=⟦[2,1;1,1⟧ ; B=⟦[3;2⟧ ; AX=B': 'X=[1; 1]', '⟦[1,2;3,4⟧⟦[x;y⟧=⟦[5;6⟧': 'x=-4 or y=9/2', '⟦|a,b;c,d⟧': '=ad-bc', '⟦|x,2;3,4⟧=2': 'x=2',
    '⟦[1,2;2,4⟧^{-1}': 'This matrix has no inverse, because its determinant is 0.', '⟦[1,2;3,4⟧+1': 'A matrix and a plain number can’t be added together.', '⟦[1,2;3,4⟧^{{1/2}}': 'A matrix can only be raised to a whole number.' };
  for (const [q, a] of Object.entries(want)) assert.equal(text(q), a, q);
  assert.match(text('⟦[1,2;3,4⟧⟦[1,2,3⟧'), /can’t be multiplied/); assert.match(text('A=⟦[1,2;3⟧'), /same number of entries/);
});
test('y = |x| is drawn as a V', () => { const g = sketch(curves([tree('y=|x-1|')]), { w: 400, h: 280 }); assert.ok(g.points.some(p => p.kind === 'lowest' && Math.abs(p.x - 1) + Math.abs(p.y) < 1e-6), JSON.stringify(g.points));
  const flat = sketch(curves([tree('y=|x|+|x-3|')]), { w: 400, h: 280 }); assert.equal(flat.points.length, 0); assert.ok(flat.view.x0 < 0 && flat.view.x1 > 3, 'both corners are in the picture'); });
test('the reader can read back a matrix and bars the writer drew', () => {
  const R = createReader(), W = createWriter(); let ok = 0, n = 0;
  for (const q of ['=⟦[19,22;43,50⟧', '=⟦[-2,1;{3/2},-{1/2}⟧', '=|x|', '=⟦[2,0,1;-1,3,2;4,1,5⟧']) for (let s = 0; s < 8; s++) { n++; const g = W.draw(tree(q), { size: 60, seed: s * 7 + 1 }); assert.ok(g, q); if (R.understand(g).lines.map(l => l.latex).join(' ; ') === toLatex(tree(q))) ok++; }
  assert.ok(ok / n > .9, `${ok}/${n}`);
});
test('matrices back to back, and a π with loose legs, from ink', () => {
  const l = createReader().understand(ink).lines; assert.deepEqual(l.slice(0, 2).map(z => z.text), ['[1, 2; 3, 4][x; y]=[5; 6]', 'A=πr^2']); assert.deepEqual(solve(l)[0].answers.map(a => a.text), ['x=-4', 'y=9/2']);
});
test('a round E is not "is a member of"', () => {
  const box = (label, x, y, w, h) => ({ label, box: { x, y, w, h } }), eq = x => box('=', x, 40, 40, 18);
  assert.equal(arrange([box('∈', 0, 0, 55, 100), eq(80), box('5', 145, 5, 50, 95)])[0].text, 'E=5');
  assert.equal(arrange([box('x', 0, 35, 60, 60), box('∈', 85, 5, 55, 90), box('A', 165, 0, 70, 100)])[0].text, 'x∈A');
});
test('capitals are read whole, not in pieces', () => {
  const R = rng(8), r = createReader(); let ok = 0, n = 0; const bad = {};
  for (const l of 'ABDEFGHILMNQRT') for (let i = 0; i < 12; i++) { const s = draw(l, R, .6, undefined, CAPITALS); n++; const g = r.read(s).map(z => z.label).join(''); if (g === l) ok++; else bad[l + '→' + g] = (bad[l + '→' + g] ?? 0) + 1; }
  assert.ok(ok / n > .92, `${ok}/${n} ${JSON.stringify(bad)}`);
});
test('two matrices named side by side are two statements', () => {
  const R = rng(2), a = page('A=⟦[1,2;3,4⟧', R), b = page('B=⟦[5,0;1,2⟧', R), end = Math.max(...a.map(s => s.box.x + s.box.w)), start = Math.min(...b.map(s => s.box.x));
  assert.deepEqual(arrange([...a, ...b.map(s => ({ ...s, box: { ...s.box, x: s.box.x - start + end + 150 } }))]).map(l => l.text), ['A=[1, 2; 3, 4]', 'B=[5, 0; 1, 2]']);
});
