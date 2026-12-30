import test from 'node:test';
import assert from 'node:assert/strict';
import { curves, solve, sketch, describe, bestView, findRoom, follower, createWriter } from '../src/index.js';
import { tree } from '../train/notation.js';
const page = q => q.split(' ; ').map(z => tree(z)), make = (q, o) => sketch(curves(page(q), o), { w: 400, h: 280, ...o });
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e, has = (g, kind, x, y) => assert.ok(g.points.some(p => p.kind === kind && near(p.x, x) && near(p.y, y)), `${kind} (${x}, ${y}) in ${JSON.stringify(g.points)}`);

test('knows which lines are graphs', () => {
  for (const q of ['y=x^2', 'f(x)=x^2+1', 'x^2+y^2=9', '2x+y=7', 'y=sin x', 'y<x^2', 'x=y^2', 'xy=1', 'g(t)=t^3', 'm=2 ; y=mx+1', 'y={d/dx}x^3']) assert.ok(curves(page(q)).at(-1), q);
  for (const q of ['3x+5=20', 'x=3', 'y=3', '2+3=', 'x^2-5x+6=0', 'E=mc^2', 'a=5', 'I{0/1}x^2dx']) assert.ok(!curves(page(q)).some(Boolean), q);
  // Letters without a value can be slid.
  const [c] = curves(page('y=mx+c')); assert.deepEqual(c.free, ['c', 'm']); assert.match(solve(page('y=mx+c'))[0].note, /c and m/); assert.equal(follower(c)(3), 4); assert.equal(follower(c, { c: 1, m: 2 })(3), 7); assert.equal(sketch([{ ...c, set: { c: 0, m: 0 } }], { view: { x0: -1, x1: 1, y0: -1, y1: 1 } }).curves[0].strokes.length, 1);
});
test('finds crossings, turning points and meeting points', () => {
  let g = make('y=x^2-2x-3'); has(g, 'crossing', -1, 0); has(g, 'crossing', 3, 0); has(g, 'lowest', 1, -4); assert.equal(g.points.length, 3);
  g = make('y=x^3-3x'); has(g, 'highest', -1, 2); has(g, 'lowest', 1, -2); has(g, 'crossing', Math.sqrt(3), 0);
  g = make('y=x^2 ; y=2x+3'); has(g, 'meeting', -1, 1); has(g, 'meeting', 3, 9);
  g = make('y=x^2 ; y=2x-1'); has(g, 'meeting', 1, 1);
  g = make('x^2+y^2=25 ; y=x+1'); has(g, 'meeting', 3, 4); has(g, 'meeting', -4, -3);
  g = make('x^2+y^2=25 ; xy=12'); has(g, 'meeting', 3, 4); has(g, 'meeting', 4, 3);
  assert.equal(describe(curves(page('y=x^2 ; y=2x+3')), make('y=x^2 ; y=2x+3').points).meeting, 'The curves meet at (−1, 1) and (3, 9)');
});
test('every drawn point is on its curve', () => {
  const list = [['y=x^2', (x, y) => y - x * x], ['y=sin x', (x, y) => y - Math.sin(x)], ['x^2+y^2=9', (x, y) => Math.hypot(x, y) - 3], ['y={1/x}', (x, y) => y - 1 / x], ['y=ln x', (x, y) => y - Math.log(x)], ['y^2=x^3-x+1', (x, y) => (y * y - x ** 3 + x - 1) / Math.hypot(2 * y, 3 * x * x - 1)], ['y=√{9-x^2}', (x, y) => y - Math.sqrt(Math.max(0, 9 - x * x))]];
  for (const [q, f] of list) { const g = make(q), v = g.view, pts = g.curves[0].strokes.flat(); assert.ok(pts.length > 50, q); let bad = 0; for (const [a, b] of pts) { const x = v.x0 + a / 400 * (v.x1 - v.x0), y = v.y1 - b / 280 * (v.y1 - v.y0), edge = a < 1 || a > 399 || b < 1 || b > 279; assert.ok(a >= -1e-6 && a <= 400 + 1e-6 && b >= -1e-6 && b <= 280 + 1e-6, 'inside ' + q); if (!edge && Math.abs(f(x, y)) > (v.y1 - v.y0) * .006) bad++; } assert.equal(bad, 0, q); }
});
test('does not join across a break', () => {
  for (const [q, n] of [['y={1/x}', 2], ['y={x/x^2-4}', 3], ['y=x^2', 1], ['y={sin(x)/x}', 1], ['x^2+y^2=9', 1]]) assert.equal(make(q).curves[0].strokes.length, n, q);
  assert.ok(make('y=tan x').curves[0].strokes.length >= 4);
});
test('a circle looks round, and every graph gets a sensible view', () => {
  const v = make('x^2+y^2=9').view; assert.ok(near((v.x1 - v.x0) / 400, (v.y1 - v.y0) / 280, 1e-9));
  for (const q of ['y=2^x', 'y=x-50', 'y=0.001x', 'y=√{x-4}', 'y=sin(100x)', 'x^2+y^2=-1', 'y=e^{x^2}', 'y=10^{20}x', 'y=√{-x^2-1}', 'y=x^{x}']) { const w = make(q).view; assert.ok([w.x0, w.x1, w.y0, w.y1].every(Number.isFinite) && w.x1 > w.x0 && w.y1 > w.y0 && w.x1 - w.x0 < 300, q); }
});
test('shades the right side', () => {
  const side = q => { const g = make(q, { view: { x0: -5, x1: 5, y0: -5, y1: 5 } }), [a, b] = g.curves[0].shade.flat().reduce((s, p) => [s[0] + p[0], s[1] + p[1]], [0, 0]).map((t, _, all) => t / g.curves[0].shade.flat().length); return [a > 200 ? 'right' : 'left', b > 140 ? 'low' : 'high', g.curves[0].dashed]; };
  assert.deepEqual(side('y<x').slice(0, 3), ['right', 'low', true]); assert.deepEqual(side('y≥x'), ['left', 'high', false]); assert.deepEqual(side('x-y<0'), ['left', 'high', true]);
});
test('degrees, handwriting on the axes, and room on the board', () => {
  assert.ok(near(make('y=sin x', { degrees: true }).points.find(p => p.kind === 'highest' && p.x > 0).x, 90, 1e-4));
  assert.ok(make('y=x^2', { writer: createWriter() }).ticks.every(t => t.strokes)); assert.ok(bestView(curves(page('y=x^2'))).x0 < 0);
  assert.equal(findRoom([{ x: 0, y: 0, w: 500, h: 400 }], { width: 500, height: 400 }), null); const r = findRoom([{ x: 0, y: 0, w: 300, h: 400 }], { width: 900, height: 400 }); assert.ok(r.x > 300 && r.x + r.w <= 900);
});
