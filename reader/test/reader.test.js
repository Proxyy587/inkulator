import test from 'node:test';
import assert from 'node:assert/strict';
import { createReader, fromExcalidraw } from '../src/index.js';
import { draw, line, rng } from '../train/augment.js';
import { GLYPHS } from '../train/glyphs.js';

const text = (r, s) => r.read(s).map(x => x.label).join('');
// A 3 nobody taught the model: a zigzag with a long tail.
const odd3 = R => draw3(R).map(s => s.map(([x, y]) => [x * 1.3 + 200, y * 1.3 + 50]));
const draw3 = R => { const c = [[0, 0], [60, 20], [10, 45], [70, 70], [0, 75], [-40, 120]].map(p => [p[0] + R.n() * 4, p[1] + R.n() * 4]), o = [];
  for (let i = 0; i < c.length - 1; i++) for (let t = 0; t < 1; t += .1) o.push([c[i][0] + (c[i + 1][0] - c[i][0]) * t, c[i][1] + (c[i + 1][1] - c[i][1]) * t]); return [o]; };

test('empty board, single tap and broken points do not crash', () => {
  const r = createReader();
  assert.deepEqual(r.read([]), []);
  assert.deepEqual(r.read([[]]), []);
  assert.equal(r.read([[[5, 5]]])[0].label, '.');
  assert.equal(r.read([[[NaN, 1]], [[5, 5]]])[0].strokes[0], 1);
});
test('reads a line and says which strokes made each symbol', () => {
  const { strokes, truth } = line([...'3x+5=20'], rng(3), .4), got = createReader().read(strokes);
  assert.equal(got.map(g => g.label).join(''), '3x+5=20');
  assert.deepEqual(got.map(g => g.strokes), truth.map(t => t.strokes));
});
test('stroke order, drawing direction, size and position do not matter', () => {
  const { strokes } = line([...'x=7+4'], rng(5), .4), r = createReader();
  assert.equal(text(r, strokes), 'x=7+4');
  assert.equal(text(r, [...strokes].reverse()), 'x=7+4');
  assert.equal(text(r, strokes.map(s => [...s].reverse())), 'x=7+4');
  assert.equal(text(r, strokes.map(s => s.map(p => [p[0] * 4 - 900, p[1] * 4 + 5000]))), 'x=7+4');
});
test('accepts {x,y} points and keeps your ids', () => {
  const s = draw('7', rng(2), .3, 0).map((p, i) => ({ id: 'ink' + i, points: p.map(([x, y]) => ({ x, y })) }));
  assert.deepEqual(createReader().read(s)[0].ids, ['ink0']);
});
test('learns an unusual 3 from three examples without forgetting other digits', () => {
  const r = createReader(), R = rng(8), right = () => { let n = 0; for (let i = 0; i < 40; i++) n += r.classify(odd3(R))[0].label === '3'; return n; };
  const digits = () => { const Q = rng(4); let n = 0; for (let i = 0; i < 200; i++) { const d = String(i % 10); n += r.classify(draw(d, Q, .8))[0].label === d; } return n; };
  const before = right(), d0 = digits();
  for (let i = 0; i < 3; i++) r.teach('3', odd3(R));
  const after = right(), d1 = digits();
  console.log(`   unusual 3: ${before}/40 before, ${after}/40 after;  normal digits: ${d0}/200 before, ${d1}/200 after`);
  assert.ok(before < 20 && after >= 38 && d1 >= d0 - 2);
});
test('learns a brand new symbol, and samples survive saving', () => {
  const r = createReader(), R = rng(12), star = () => [[[50 + R.n() * 3, 0], [20, 95 + R.n() * 3], [98, 35 + R.n() * 3], [2, 35], [80, 95 + R.n() * 3], [50, 0]]];
  for (let i = 0; i < 3; i++) r.teach('★', star());
  const again = createReader({ samples: JSON.parse(JSON.stringify(r.exportSamples())) });
  assert.equal(again.classify(star())[0].label, '★');
  again.forget(); assert.notEqual(again.classify(star())[0].label, '★');
});
test('reads Excalidraw pen strokes and ignores everything else', () => {
  const el = draw('+', rng(6), .3, 0).map((p, i) => ({ id: 'e' + i, type: 'freedraw', x: p[0][0] + 300, y: p[0][1] + 40, angle: 0, points: p.map(q => [q[0] - p[0][0], q[1] - p[0][1]]) }));
  const got = createReader().read(fromExcalidraw([...el, { type: 'rectangle' }, { ...el[0], isDeleted: true }]));
  assert.equal(got.length, 1); assert.equal(got[0].label, '+'); assert.deepEqual(got[0].ids, ['e0', 'e1']);
});
// π alone can look exactly like ∏. understand() settles that from what is around it (see understand.test.js).
test('knows every starter symbol', () => {
  const r = createReader(), R = rng(9);
  for (const l of Object.keys(GLYPHS)) { let n = 0; for (let i = 0; i < 20; i++) n += r.classify(draw(l, R, .5))[0].label === l; assert.ok(n >= (l === 'π' ? 15 : 17), `${l}: ${n}/20`); }
});
