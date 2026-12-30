import test from 'node:test';
import assert from 'node:assert/strict';
import { createReader, solve, curves } from '../src/index.js';
import { tree } from '../train/notation.js';
import * as ink from './ink/user-curly.js';
const reader = createReader(), page = q => solve(q.split(' ; ').map(z => tree(z)));

test('the user\'s page with a one-stroke x: y = 2x, x = 1', () => {
  const { lines } = reader.understand(ink.page), said = solve(lines);
  assert.deepEqual(lines.map(l => l.text), ['y=2x', 'x=1']); assert.equal(said[0].answers[0].text.replace(/\s/g, ''), '=2'); assert.ok(curves(lines)[0]);
  for (const k of ['X1', 'X2']) assert.equal(reader.classify(ink[k])[0].label, 'x', k);
});
test('uses values written below', () => {
  const said = q => page(q)[0].answers[0]?.text.replace(/\s/g, '');
  assert.equal(said('y=2x ; x=1'), '=2'); assert.equal(said('y=mx+c ; m=2 ; x=3 ; c=1'), '=7'); assert.equal(said('y=x^2 ; x=3 ; x=4'), '=9', 'the nearest one');
  assert.match(page('y={1/x} ; x=0')[0].note, /no value at x = 0/); assert.equal(page('y=x^2 ; y=2x+3')[0].answers.length, 0);
  assert.ok(curves(['y=x+a', 'a=2'].map(z => tree(z)))[0], 'a graph can use a letter given below');
});
test('a symbol above a tall bracket is not the dot of an "i"', async () => {
  const { write } = await import('../train/layout.js'), { rng } = await import('../train/augment.js'); let ok = 0;
  for (let seed = 1; seed <= 12; seed++) { const R = rng(seed), put = (q, y) => { const s = write(q, R).strokes, p = s.flat(), a = Math.min(...p.map(v => v[0])), b = Math.min(...p.map(v => v[1])); return s.map(z => z.map(v => [v[0] - a, v[1] - b + y])); }; ok += createReader().understand([...put('y=2x', 0), ...put('A=⟦[1,2;3,4⟧', 210)]).lines.map(l => l.text).join(';') === 'y=2x;A=[1, 2; 3, 4]'; }
  assert.ok(ok >= 10, ok + '/12');
});
