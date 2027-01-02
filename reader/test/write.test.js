import test from 'node:test';
import assert from 'node:assert/strict';
import { createReader, createWriter, solve } from '../src/index.js';
import { bounds } from '../src/features.js';
import { tree } from '../train/notation.js';
import { write } from '../train/layout.js';
import { rng, draw } from '../train/augment.js';
const reader = createReader(), at = (s, x, y, k = .6) => { const b = bounds(s); return s.map(q => q.map(p => [(p[0] - b.x) * k + x, (p[1] - b.y) * k + y])); };
const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, clean = s => s.replace(/\s|\\left|\\right/g, '');
const page = (list, seed = 3) => list.flatMap(([t, x, y]) => at(write(t, rng(seed)).strokes, x, y));

test('the reader can read back what it wrote', () => {
  const w = createWriter(); for (const q of ['3x+5=20', 'x^2-5x+6=0', '2x^2+3x-1=0', '√{8}+√{2}', '{d/dx}sin(x^2)', 'S{i=1/n}i^2', 'x^2-4>0', 'S{n=1/∞}{1/n^2}', 'x^3=5', 'I{0/1}e^{-x^2}dx']) for (const a of solve([tree(q)])[0].answers) for (const seed of [1, 2, 3]) assert.equal(clean(reader.understand(w.draw(a.tree, { size: 60, seed })).lines.map(l => l.latex).join(';')), clean(a.latex), q);
});
test('uses the person\'s own shapes', () => {
  const seven = [[[0, 0], [50, 0], [20, 100]], [[5, 50], [45, 50]]], w = createWriter(); assert.equal(w.draw(tree('7')).length, 1);
  assert.equal(w.learn([{ label: '7', confidence: .97, box: { w: 50, h: 100 }, strokes: [0, 1] }], seven), 1);
  assert.equal(w.draw(tree('7')).length, 2); assert.deepEqual(w.known, ['7']);
  assert.equal(createWriter({ samples: JSON.parse(JSON.stringify(w.exportSamples())) }).draw(tree('7')).length, 2, 'survives saving');
  w.forget(); assert.equal(w.draw(tree('7')).length, 1); assert.deepEqual(w.known, []);
});
test('ignores doubtful symbols, repeats and half-written ones', () => {
  const v = [[50, 0], [50, 60], [50, 100]], h = [[0, 50], [50, 50], [100, 50]], w = createWriter(), s = (label, strokes, confidence = .97) => ({ label, confidence, box: { w: 100, h: 100 }, strokes });
  assert.equal(w.learn([s('1', [0], .5)], [v]), 0); assert.equal(w.learn([s('1', [0])], [v]), 1); assert.equal(w.learn([s('1', [0])], [v]), 0);
  w.learn([s('+', [0, 1])], [v, h]); assert.deepEqual(w.known, ['+']);
});
test('answers never cover ink or leave the board, and stay put', () => {
  let drawn = 0, asked = 0;
  for (let seed = 1; seed < 16; seed++) {
    const w = createWriter(), ink = page([['3x+5=20', 20, 20], ['x^2-5x+6=0', 20, 140], ['{1/2}+{1/3}=', 20, 270], ['I{0/1}x^2dx', 600, 20]], seed), p = reader.understand(ink), said = solve(p.lines), size = { width: 1150, height: 560 }, out = w.answers(p, said, size), boxes = p.symbols.map(s => s.box);
    said.forEach((a, i) => { if (a?.answers.length && a.kind !== 'check') { asked++; drawn += !!out[i]; } });
    const got = out.filter(Boolean); got.forEach((r, i) => { const b = bounds(r.strokes); assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= 1150 && b.y + b.h <= 560, 'inside'); assert.ok(!boxes.some(o => hit(o, b)), 'clear of ink'); assert.ok(!got.some((q, j) => j !== i && hit(bounds(q.strokes), b)), 'clear of each other'); });
    assert.deepEqual(w.answers(p, said, size).map(r => r?.strokes), out.map(r => r?.strokes));
  }
  console.log('   answers with room found:', drawn + '/' + asked); assert.ok(drawn >= asked * .95);
});
test('size follows the writing', () => { const h = k => { const p = reader.understand(at(write('3x+5=20', rng(3)).strokes, 20, 20, k)); return createWriter().answers(p, solve(p.lines))[0].box.h; }; const r = h(.9) / h(.45); assert.ok(r > 1.8 && r < 2.2, r); });
test('odd input', () => { const w = createWriter(); assert.equal(w.draw({ type: 'row', items: [{ type: 'symbol', label: '♞' }] }), null); assert.deepEqual(w.answers({ lines: [], symbols: [] }, []), []); assert.deepEqual(w.draw({ type: 'row', items: [] }), []); });

test('an answer stays in view by stepping past what is in the way', () => {
  const p = reader.understand(page([['5+3=', 300, 300]])), b = p.lines[0].box, wall = { x: b.x + b.w + 8, y: b.y - 200, w: 60, h: 500 }, view = { x: b.x - 20, y: b.y - 200, w: b.w + 600, h: b.h + 215 };
  const a = createWriter().answers(p, solve(p.lines), { avoid: [wall], view })[0];
  assert.ok(a.box.x > wall.x + wall.w && a.box.x + a.box.w < view.x + view.w && a.box.y + a.box.h < view.y + view.h);
});
