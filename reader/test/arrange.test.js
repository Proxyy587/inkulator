import test from 'node:test';
import assert from 'node:assert/strict';
import { createReader, arrange, toMathML } from '../src/index.js';
import { rng, draw } from '../train/augment.js';
import { GLYPHS } from '../train/glyphs.js';
import { strokes, parts } from './ink/user-lim.js';
import { write, CASES } from '../train/layout.js';
const box = s => { const p = s.flat(), x = p.map(q => q[0]), y = p.map(q => q[1]), a = Math.min(...x), b = Math.min(...y); return { x: a, y: b, w: Math.max(...x) - a, h: Math.max(...y) - b }; };
const told = (t, R, dy = 0) => { const w = write(t.replace('×', 'x'), R); return w.truth.map(q => { const b = box(q.strokes.map(i => w.strokes[i])); return { label: q.label, box: { ...b, y: b.y + dy } }; }); };

for (const [kind, cases] of Object.entries(CASES)) test(`arranges ${kind}`, () => {
  const R = rng(21); for (const [t, want] of Object.entries(cases)) { let n = 0; for (let i = 0; i < 20; i++) n += arrange(told(t, R)).map(l => l.latex).join(';') === want; assert.ok(n >= 17, `${want}: ${n}/20`); }
});
test('keeps separate lines separate, top to bottom', () => {
  const R = rng(4), got = arrange([...told('x=7-3', R, 260), ...told('3x+5=20', R)]);
  assert.deepEqual(got.map(l => l.latex), ['3x+5=20', 'x=7-3']);
});
test('reads and arranges a fraction, a root and a power from ink', () => {
  const r = createReader(), R = rng(31); for (const [t, want] of [['{x+1/2}', '\\frac{x+1}{2}'], ['√{x+4}', '\\sqrt{x+4}'], ['x^2+1', 'x^{2}+1']]) { let n = 0; for (let i = 0; i < 20; i++) n += arrange(r.read(write(t, R).strokes))[0].latex === want; assert.ok(n >= 16, `${want}: ${n}/20`); }
});
test('reads the lim written by the user on the live board', () => {
  const r = createReader(); assert.deepEqual(arrange(r.read(strokes)).map(l => l.latex), ['\\lim_{x\\to 0}']);
  const moved = strokes.map(s => s.map(([x, y]) => [x * 1.7 + 40, y * 1.7 - 30])); assert.deepEqual(arrange(r.read(moved)).map(l => l.latex), ['\\lim_{x\\to 0}']);
});
test('a line written under a lim stays a separate line', () => {
  const R = rng(8); assert.deepEqual(arrange([...told('L{x→2}3x', R), ...told('=6', R, 260)]).map(l => l.latex), ['\\lim_{x\\to 2} 3x', '=6']);
});
test('calculus read from ink', () => {
  const r = createReader(), R = rng(17); for (const t of ['L{x→0}x^2', 'I{0/1}x^2dx', 'S{i=1/n}i^2']) { const pen = (l, R, w) => l in GLYPHS ? draw(l, R, w) : parts[l], want = { ...CASES.limits, ...CASES.integrals, ...CASES.sums }[t]; let n = 0; for (let i = 0; i < 20; i++) n += arrange(r.read(write(t, R, pen).strokes)).map(l => l.latex).join(';') === want; assert.ok(n >= 14, `${want}: ${n}/20`); }
});
test('empty board, lone bar and unmatched bracket do not crash', () => {
  assert.deepEqual(arrange([]), []);
  assert.equal(arrange([{ label: '-', box: { x: 0, y: 0, w: 50, h: 1 } }])[0].latex, '-');
  assert.equal(arrange([{ label: '(', box: { x: 0, y: 0, w: 20, h: 100 } }, { label: '3', box: { x: 40, y: 0, w: 50, h: 100 } }])[0].latex, '(3');
  assert.equal(arrange([{ label: '√', box: { x: 0, y: 0, w: 50, h: 50 } }])[0].latex, '√');
});
test('MathML is escaped', () => assert.match(toMathML(arrange(told('x<3', rng(1)))[0].tree), /&lt;/));
