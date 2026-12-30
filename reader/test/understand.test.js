import test from 'node:test';
import assert from 'node:assert/strict';
import { createReader, solve, toText } from '../src/index.js';
import { mend, crosses } from '../src/segment.js';
import { write } from '../train/layout.js';
import { rng, draw } from '../train/augment.js';
const seg = (a, b, n = 20) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
const reader = createReader();

test('mends a line broken in the middle, a line drawn twice and a speck', () => {
  assert.equal(mend([seg([0, 0], [50, 0]), seg([51, 0], [100, 0])]).length, 1);
  assert.equal(mend([seg([0, 0], [0, 100]), seg([2, 98], [2, 4])]).length, 1);
  assert.equal(mend([seg([0, 0], [0, 100]), [[1, 50], [2, 50]]]).length, 1);
  assert.deepEqual(mend([seg([0, 0], [50, 0]), seg([51, 0], [100, 0])])[0].from, [0, 1]);
});
test('leaves real pairs alone', () => {
  assert.equal(mend([seg([0, 0], [80, 0]), seg([0, 30], [80, 30])]).length, 2, '=');
  assert.equal(mend([seg([0, 0], [80, 80]), seg([80, 0], [0, 80])]).length, 2, 'x');
  assert.equal(mend([seg([0, 0], [0, 100]), seg([25, 0], [25, 100])]).length, 2, '11');
  assert.equal(crosses(seg([0, 0], [80, 80]), seg([80, 0], [0, 80])), true); assert.equal(crosses(seg([0, 0], [80, 0]), seg([80, 0], [80, 80])), false);
});
test('a plus with a broken arm is still a plus, and every stroke is accounted for', () => {
  const { symbols } = reader.understand([seg([50, 0], [50, 100]), seg([0, 50], [62, 50]), seg([63, 50], [100, 48])]);
  assert.equal(symbols.length, 1); assert.equal(symbols[0].label, '+'); assert.deepEqual(symbols[0].strokes, [0, 1, 2]);
});
test('tells π from ∏ by what is around it', () => { const R = rng(9); let n = 0; for (let i = 0; i < 40; i++) n += reader.understand(draw('π', R, 1)).lines[0].text === 'π'; assert.ok(n >= 38, `${n}/40`); });
test('half-written lines keep their signs', () => { const R = rng(6); for (const [t, want] of [['+', '+'], ['3+', '3+'], ['3x+', '3x+'], ['3x+5=', '3x+5=']]) { let n = 0; for (let i = 0; i < 20; i++) n += reader.understand(write(t, R).strokes).lines.map(l => l.text.replace(/\s/g, '')).join('|') === want; assert.ok(n >= 17, `${t}: ${n}/20`); } });
test('never corrects your sums', () => { const R = rng(4); let n = 0; for (let i = 0; i < 20; i++) { const { lines } = reader.understand(write('7-3=5', R).strokes); n += lines[0]?.text.replace(/\s/g, '') === '7-3=5'; } assert.ok(n >= 17, `${n}/20`); });
test('reads calculus better than symbol by symbol, and solves it', () => {
  const R = rng(8); let n = 0; for (let i = 0; i < 20; i++) n += solve(reader.understand(write('I{0/1}x^2dx', R).strokes).lines)[0]?.answers[0]?.text.replace(/\s/g, '') === '=1/3'; assert.ok(n >= 15, `${n}/20`);
});
test('odd input never crashes', () => {
  for (const s of [[], [[]], [[[0, 0]]], [[[0, 0]], [[0, 0]]], [[[5, 5], [5, 5]]], [{ points: [{ x: 1, y: 1 }] }], Array.from({ length: 30 }, () => [[1, 1]])]) { const r = reader.understand(s); assert.ok(Array.isArray(r.symbols) && Array.isArray(r.lines)); assert.ok(Array.isArray(reader.read(s))); }
});
test('a crowded page stays quick', () => {
  const R = rng(2), all = []; ['3x+5=20', 'I{0/1}x^2dx', 'x={y-3/2}', 'x^2-5x+6=0', 'S{i=1/n}i^2', '{d/dx}x^3', '√{x+1}=3', '7-3=4'].forEach((t, i) => all.push(...write(t, R).strokes.map(s => s.map(p => [p[0] + (i % 2) * 1100, p[1] + (i >> 1) * 420]))));
  const t0 = performance.now(), { lines } = reader.understand(all), ms = performance.now() - t0; console.log('   crowded page:', all.length, 'strokes', ms.toFixed(0), 'ms', lines.map(l => l.text).join(' | ')); assert.ok(ms < 1500, ms + ' ms');
});
