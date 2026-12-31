import test from 'node:test'; import assert from 'node:assert/strict';
import { attachMaths, isOurs } from '../src/index.js';
import { write } from '../../reader/train/layout.js'; import { rng } from '../../reader/train/augment.js';

/** Stands in for Excalidraw: a list of elements and the few calls the plug-in uses. */
function board() {
  let list = [], subs = new Set(), n = 0; const app = { selectedElementIds: {}, zoom: { value: 1 }, scrollX: 0, scrollY: 0, width: 1400, height: 900 }, files = [], modes = [];
  const tell = () => subs.forEach(f => f(api.getSceneElements(), app));
  const api = { app, files, modes, getSceneElements: () => list.filter(e => !e.isDeleted), getSceneElementsIncludingDeleted: () => list, getAppState: () => app, addFiles: f => files.push(...f), onChange: f => { subs.add(f); return () => subs.delete(f); },
    updateScene({ elements, captureUpdate }) { list = elements; modes.push(captureUpdate); queueMicrotask(tell); },
    ink(q, x, y, k = .5, seed = 3) { const s = write(q, rng(seed)).strokes, p = s.flat(), a = Math.min(...p.map(v => v[0])), b = Math.min(...p.map(v => v[1])), ids = []; list = [...list, ...s.map(z => { const pts = z.map(v => [(v[0] - a) * k, (v[1] - b) * k]), id = 'ink' + n++; ids.push(id); return { id, type: 'freedraw', x: x + pts[0][0], y: y + pts[0][1], angle: 0, width: 1, height: 1, points: pts.map(v => [v[0] - pts[0][0], v[1] - pts[0][1]]), version: 1, strokeWidth: 1, groupIds: [], isDeleted: false }; })]; tell(); return ids; },
    edit(ids, f) { list = list.map(e => ids.includes(e.id) ? { ...e, ...f(e), version: e.version + 1 } : e); tell(); }, ours: () => api.getSceneElements().filter(isOurs), count: () => subs.size };
  return api;
}
const wait = (ms = 60) => new Promise(z => setTimeout(z, ms));
const start = (b, more) => attachMaths(b, { delay: 5, animate: false, storage: null, ...more });
const texts = m => m.state.lines.map(l => l.text + '→' + l.answers.map(a => a.text).join());

test('an answer appears beside the line, in ordinary pen strokes, outside the undo history', async () => {
  const b = board(), m = start(b); b.ink('3x+5=20', 100, 100); await wait();
  assert.deepEqual(texts(m), ['3x+5=20→x=5']); const o = b.ours(); assert.ok(o.length >= 4 && o.every(e => e.type === 'freedraw' && e.strokeColor === '#1971c2')); assert.equal(new Set(o.map(e => e.groupIds[0])).size, 1);
  assert.ok(b.modes.every(k => k === 'NEVER')); const calls = b.modes.length; await wait(120); assert.equal(b.modes.length, calls, 'it must not react to its own writing'); m.stop(); assert.equal(b.count(), 0);
});
test('answers follow the ink: changed, moved, erased', async () => {
  const b = board(), m = start(b), ids = b.ink('3x+5=20', 100, 100); await wait(); const y = Math.min(...b.ours().map(e => e.y));
  b.edit(ids, e => ({ y: e.y + 300 })); await wait(); assert.ok(Math.abs(Math.min(...b.ours().map(e => e.y)) - y - 300) < 8);
  b.edit(ids, () => ({ isDeleted: true })); await wait(); assert.equal(b.ours().length, 0); m.stop();
});
test('an answer the person rubs out stays away', async () => {
  const b = board(), m = start(b); b.ink('3x+5=20', 100, 100); await wait(); b.edit(b.ours().map(e => e.id), () => ({ isDeleted: true })); await wait(); assert.equal(b.ours().length, 0);
  b.ink('2+3=', 100, 500); await wait(); assert.equal(new Set(b.ours().map(e => e.groupIds[0])).size, 1); m.stop();
});
test('a value written far away is used further down', async () => {
  const b = board(), m = start(b); b.ink('a=3', 100, 100); b.ink('2a+1=', 700, 600); await wait(); assert.ok(texts(m).some(t => /2a\+1=→=?7$/.test(t)), texts(m).join()); m.stop();
});
test('one graph per block, which keeps its place', async () => {
  const b = board(), m = start(b); b.ink('y=x^2-3', 100, 100); await wait(); const g = b.ours().find(e => e.type === 'image'); assert.ok(g); assert.match(b.files[0].dataURL, /^data:image\/svg/);
  b.ink('y=2x', 100, 190); await wait(); let now = b.ours().filter(e => e.type === 'image'); assert.equal(now.length, 1); assert.deepEqual([now[0].x, now[0].y], [g.x, g.y]);
  b.edit([now[0].id], e => ({ x: e.x + 300, y: e.y + 200, width: 500, height: 360 })); b.ink('A=⟦[1,2;3,4⟧', 100, 300); await wait(); now = b.ours().filter(e => e.type === 'image'); assert.deepEqual([now[0].x, now[0].y, now[0].width], [g.x + 300, g.y + 200, 500]); m.stop();
});
test('reads small and large writing the same way', async () => { for (const k of [.12, .5, 2.5]) { const b = board(), m = start(b); b.ink('3x+5=20', 50, 50, k); await wait(); assert.deepEqual(texts(m), ['3x+5=20→x=5'], 'size ' + k); m.stop(); } });
test('off takes the answers away, on brings them back, and a saved board is not answered twice', async () => {
  const b = board(), m = start(b); b.ink('3x+5=20', 100, 100); await wait(); const n = b.ours().length; m.setOn(false); await wait(); assert.equal(b.ours().length, 0); m.setOn(true); await wait(); assert.equal(b.ours().length, n);
  m.stop(); const again = start(b); await wait(); assert.equal(b.ours().length, n); again.stop();
});
test('teaching a selected symbol is kept in the given storage only', async () => {
  const kept = {}, storage = { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } }, b = board(), m = start(b, { storage }); const ids = b.ink('7', 100, 100); assert.equal(m.teach('7'), false); b.app.selectedElementIds = Object.fromEntries(ids.map(i => [i, true])); assert.equal(m.teach('7'), true); await wait();
  assert.deepEqual(Object.keys(JSON.parse(kept['math-ink-reader'])), ['7']); m.stop();
});

test('a graph can be looked around in, slid and moved, and remembers it', async () => {
  const b = board(), m = start(b); b.ink('y=ax^2+c', 100, 100); await wait(); let [g] = m.graphs.list(); assert.deepEqual(g.set, { a: 1, c: 1 }); assert.equal(g.view, undefined);
  const view = { x0: -2, x1: 2, y0: -1, y1: 9 }; m.graphs.set(g.key, { view, set: { a: 2, c: 0 }, box: { ...g.box, x: g.box.x + 50 } }); await wait(); const [h] = m.graphs.list(); assert.equal(m.graphs.list().length, 1); assert.deepEqual([h.view, h.set, h.box.x], [view, { a: 2, c: 0 }, g.box.x + 50]);
  const p = m.graphs.draw(h.key, h.box, h); assert.deepEqual(p.pic.view, view); assert.equal(p.along[0](3), 18); assert.ok(b.modes.every(k => k === 'NEVER'));
  b.ink('2+3=', 100, 700); await wait(); assert.deepEqual(m.graphs.list()[0].view, view, 'writing elsewhere leaves it alone'); m.stop();
  const again = start(b); await wait(); assert.deepEqual([again.graphs.list()[0].view, again.graphs.list()[0].set], [view, { a: 2, c: 0 }], 'and so does opening the board again'); again.stop();
});
test('imaginary answers and endless sums are written on the board', async () => {
  const b = board(), m = start(b); b.ink('x^2-6x+13=0', 100, 100); await wait(); assert.deepEqual(texts(m), ['x^2-6x+13=0→x=3±2i']); assert.ok(b.ours().length > 5); b.ink('S{n=1/∞}n', 100, 500); await wait(); assert.match(texts(m).join(), /→=∞,-1\/12 ?\(R\)/); m.stop();
});

test('with something to show them, answers wait for a yes', async () => {
  const b = board(), m = start(b), quick = () => wait(1300); m.offers.show(); const ids = b.ink('3x+5=20', 100, 100); await wait(100); assert.equal(m.state.offers.length, 0, 'not while the person may still be writing'); await quick();
  assert.equal(m.state.offers.length, 1); assert.equal(b.ours().length, 0); assert.ok(m.offers.accept(m.state.offers[0].key)); await wait(); assert.ok(b.ours().length >= 4); assert.equal(b.modes.at(-1), 'IMMEDIATELY'); assert.equal(m.state.offers.length, 0);
  const was = JSON.stringify(b.ours().map(e => [e.id, e.x, e.y])), same = () => JSON.stringify(b.ours().map(e => [e.id, e.x, e.y])) === was;
  b.edit(ids, e => ({ y: e.y + 300 })); await quick(); assert.ok(same(), 'an accepted answer never moves'); b.edit(ids, e => ({ y: e.y - 300 })); await quick(); assert.ok(same()); assert.equal(m.state.offers.length, 0);
  b.edit(ids, () => ({ isDeleted: true })); await quick(); assert.ok(same(), 'and it stays when its line is rubbed out'); m.setOn(false); await wait(); assert.ok(same()); m.stop();
});
test('the answer goes right after the "=" or "?", level with it', async () => {
  const right = l => Math.max(...l.map(e => e.x + Math.max(...e.points.map(p => p[0])))), left = l => Math.min(...l.map(e => e.x + Math.min(...e.points.map(p => p[0])))), mid = l => { const y = l.flatMap(e => e.points.map(p => e.y + p[1])); return (Math.min(...y) + Math.max(...y)) / 2; };
  const b = board(), m = start(b), ids = b.ink('8-5=', 100, 300), ink = b.getSceneElements().filter(e => ids.includes(e.id)); await wait(100); const o = b.ours(); assert.ok(left(o) > right(ink) && left(o) - right(ink) < 40, `${left(o) - right(ink)}`); assert.ok(Math.abs(mid(o) - mid(ink.slice(-2))) < 12); m.stop();
});
test('what it writes can be read, even after messy samples', async () => {
  const cross = [[[50, 0], [50, 50], [50, 100]], [[0, 50], [50, 50], [100, 50]]], store = { getItem: k => k === 'math-ink-writer' ? JSON.stringify({ x: [cross, cross] }) : null, setItem() {} };
  const b = board(), m = start(b, { storage: store }); b.ink('3x+5=20', 100, 100); await wait(100); const one = b.ours().slice(0, 2).map(e => e.points); assert.ok(!one.every(p => { const w = Math.abs(p.at(-1)[0] - p[0][0]), h = Math.abs(p.at(-1)[1] - p[0][1]); return Math.min(w, h) < .1 * Math.max(w, h); }), 'an x that looks like a plus is not used'); m.stop();
});
test('a suggestion turned down stays away', async () => {
  const b = board(), m = start(b); m.offers.show(); b.ink('8-5=', 100, 100); await wait(1300); m.offers.dismiss(m.state.offers[0].key); m.refresh(); await wait(1300); assert.equal(m.state.offers.length, 0); assert.equal(b.ours().length, 0); m.stop();
});
