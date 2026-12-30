import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { attachMaths, isOurs } from '../src/index.js'; import { decode, encode } from '../src/path.js';
import { write } from '../../reader/train/layout.js'; import { rng } from '../../reader/train/augment.js';
const packed = JSON.parse(readFileSync(new URL('packed.json', import.meta.url)));      // packed by Python, not by our own code

/** Stands in for tldraw's editor: only the calls the plug-in uses, behaving as its public source describes. */
function fake() {
  let shapes = new Map(), all = new Map(), subs = new Set(), n = 0, changes, tool = 'draw.idle', selected = [], page = 'page:a', readonly = false; const history = [];
  const reset = () => { changes = { added: {}, updated: {}, removed: {} }; }, flush = () => { const c = changes; reset(); if (Object.keys(c.added).length + Object.keys(c.updated).length + Object.keys(c.removed).length) queueMicrotask(() => subs.forEach(f => f({ changes: c }))); }; reset();
  const put = s => { const old = shapes.get(s.id); s = { typeName: 'shape', rotation: 0, ...s }; shapes.set(s.id, s); if (old) changes.updated[s.id] = [old, s]; else changes.added[s.id] = s; }, drop = id => { changes.removed[id] = shapes.get(id); shapes.delete(id); };
  const matrix = s => { const c = Math.cos(s.rotation), k = Math.sin(s.rotation), own = { a: c, b: k, c: -k, d: c, e: s.x, f: s.y }, up = shapes.get(s.parentId); if (!up) return own; const m = matrix(up); return { a: m.a * own.a + m.c * own.b, b: m.b * own.a + m.d * own.b, c: m.a * own.c + m.c * own.d, d: m.b * own.c + m.d * own.d, e: m.a * own.e + m.c * own.f + m.e, f: m.b * own.e + m.d * own.f + m.f }; };
  const local = s => s.type === 'draw' ? s.props.segments.flatMap(decode).map(([x, y]) => [x * (s.props.scaleX ?? 1), y * (s.props.scaleY ?? 1)]) : [[0, 0], [s.props.w, 0], [0, s.props.h], [s.props.w, s.props.h]];
  const root = s => { const up = shapes.get(s.parentId); return up ? root(up) : s.parentId; };
  const e = {
    history, assets: all, store: { listen: f => { subs.add(f); return () => subs.delete(f); }, allRecords: () => [...shapes.values(), ...all.values()] },
    run(f, o) { history.push(o?.history); f(); flush(); }, getCurrentPageShapes: () => [...shapes.values()].filter(s => root(s) === page), getShape: id => shapes.get(id), getShapePageTransform: matrix, getCurrentPageId: () => page, getIsReadonly: () => readonly, getZoomLevel: () => 1, getSelectedShapeIds: () => selected,
    getShapePageBounds(s) { const m = matrix(s), p = (s.type === 'group' ? [] : local(s)).map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]), X = p.map(v => v[0]), Y = p.map(v => v[1]); return p.length ? { x: Math.min(...X), y: Math.min(...Y), w: Math.max(...X) - Math.min(...X), h: Math.max(...Y) - Math.min(...Y) } : undefined; },
    getViewportPageBounds: () => ({ x: 0, y: 0, w: 1400, h: 900 }), isIn: p => tool === p || tool.startsWith(p + '.'), isInAny: (...p) => p.some(e.isIn),
    createShapes(l) { for (const s of l) { assert.ok(s.parentId, 'a shape without a parent may land inside a frame'); assert.doesNotThrow(() => JSON.stringify(s.meta)); put(s); } }, deleteShapes(ids) { ids.forEach(drop); for (const s of [...shapes.values()]) if (s.type === 'group' && ![...shapes.values()].some(c => c.parentId === s.id)) drop(s.id); },
    groupShapes(ids) { const id = 'shape:g' + n++, b = ids.map(i => e.getShapePageBounds(shapes.get(i))), x = Math.min(...b.map(q => q.x)), y = Math.min(...b.map(q => q.y)); put({ id, type: 'group', parentId: page, x, y, props: {}, meta: {} }); for (const i of ids) { const s = shapes.get(i); put({ ...s, parentId: id, x: s.x - x, y: s.y - y }); } },
    getAsset: id => all.get(id), createAssets: l => l.forEach(a => all.set(a.id, a)), deleteAssets: l => l.forEach(a => all.delete(a)),
    // what the person does
    ink(q, x, y, { k = .5, parent = page, dim } = {}) { const s = write(q, rng(3)).strokes, p = s.flat(), a = Math.min(...p.map(v => v[0])), b = Math.min(...p.map(v => v[1])), ids = []; for (const z of s) { const l = z.map(v => [(v[0] - a) * k + x, (v[1] - b) * k + y]), id = 'shape:ink' + n++; ids.push(id); put({ id, type: 'draw', parentId: parent, x: l[0][0], y: l[0][1], meta: {}, props: { size: 'l', color: 'black', scale: 1, scaleX: 1, scaleY: 1, isComplete: true, segments: [dim === 'old' ? { type: 'free', points: l.map(v => ({ x: v[0] - l[0][0], y: v[1] - l[0][1], z: .5 })) } : encode(l.map(v => [v[0] - l[0][0], v[1] - l[0][1]]))] } }); } flush(); return ids; },
    edit(ids, f) { ids.forEach(i => { const s = shapes.get(i); put({ ...s, ...f(s) }); }); flush(); }, erase(ids) { ids.forEach(drop); flush(); }, add(s) { put(s); flush(); }, tool: t => { tool = t; }, select: ids => { selected = ids; subs.forEach(f => f({ changes: { added: {}, updated: { x: [{ typeName: 'instance_page_state' }, { typeName: 'instance_page_state' }] }, removed: {} } })); }, go(p) { page = p; subs.forEach(f => f({ changes: { added: {}, updated: { x: [{ typeName: 'instance' }, { typeName: 'instance' }] }, removed: {} } })); },
    ours: () => e.getCurrentPageShapes().filter(isOurs), count: () => subs.size, every: () => [...shapes.values()],
  }; return e;
}
const wait = (ms = 60) => new Promise(z => setTimeout(z, ms)), start = (e, more) => attachMaths(e, { delay: 5, animate: false, storage: null, ...more }), texts = m => m.state.lines.map(l => l.text + '→' + l.answers.map(a => a.text).join());
const top = e => Math.min(...e.ours().map(s => e.getShapePageBounds(s).y)), pics = e => e.ours().filter(s => s.type === 'image');

test('unpacks pen lines packed by another program', () => { for (const l of packed.lines) decode({ type: 'free', path: l.path, dim: l.dim }).forEach((p, i) => { assert.ok(Math.hypot(p[0] - l.points[i][0], p[1] - l.points[i][1]) < .05, `dim ${l.dim} point ${i}`); }); });
test('packs small numbers exactly as another program does', () => { for (const [v, bits] of packed.halves) { const d = new DataView(Uint8Array.from(atob(encode([[0, 0], [v, 0]]).path), c => c.charCodeAt(0)).buffer); assert.equal(d.getUint16(12, true), bits, String(v)); } });
test('a long line keeps its shape after packing', () => { const p = Array.from({ length: 900 }, (_, i) => [i * .37 + 5000, 3000 + 80 * Math.sin(i / 9)]); decode(encode(p)).forEach((q, i) => assert.ok(Math.hypot(q[0] - p[i][0], q[1] - p[i][1]) < .02)); });
test('the answer is grouped pen strokes of the same thickness, outside the undo history', async () => {
  const e = fake(), m = start(e); e.ink('3x+5=20', 100, 100); await wait(); assert.deepEqual(texts(m), ['3x+5=20→x=5']); const o = e.ours(); assert.ok(o.length >= 4 && o.every(s => s.type === 'draw' && s.props.color === 'blue' && s.props.size === 'l')); assert.equal(new Set(o.map(s => s.parentId)).size, 1); assert.ok(o[0].parentId.startsWith('shape:g'));
  assert.ok(e.history.every(h => h === 'ignore')); const calls = e.history.length; await wait(120); assert.equal(e.history.length, calls, 'it must not react to its own writing'); m.stop(); assert.equal(e.count(), 0);
});
test('answers follow the ink: moved, erased, and older boards with plain points', async () => {
  const e = fake(), m = start(e), ids = e.ink('3x+5=20', 100, 100, { dim: 'old' }); await wait(); const y = top(e); e.edit(ids, s => ({ y: s.y + 300 })); await wait(); assert.ok(Math.abs(top(e) - y - 300) < 8); e.erase(ids); await wait(); assert.equal(e.every().length, 0); m.stop();
});
test('ink inside a moved frame is read where it is seen', async () => {
  const e = fake(), m = start(e); e.add({ id: 'shape:frame', type: 'frame', parentId: 'page:a', x: 300, y: 200, props: { w: 900, h: 500 }, meta: {} }); e.ink('3x+5=20', 40, 40, { parent: 'shape:frame' }); await wait(); assert.deepEqual(texts(m), ['3x+5=20→x=5']); const y = top(e); assert.ok(y > 230 && y < 300, String(y));
  e.edit(['shape:frame'], () => ({ y: 400 })); await wait(); assert.ok(Math.abs(top(e) - y - 200) < 8); m.stop();
});
test('stretched ink is read as it looks', async () => { const e = fake(), m = start(e), ids = e.ink('3x+5=20', 0, 0); e.edit(ids, s => ({ x: 100 + s.x * 2, y: 100 + s.y * 2, props: { ...s.props, scaleX: 2, scaleY: 2 } })); await wait(); assert.deepEqual(texts(m), ['3x+5=20→x=5']); m.stop(); });
test('waits while the pen is down', async () => { const e = fake(), m = start(e); e.tool('draw.drawing'); e.ink('2+3=', 100, 100); await wait(); assert.equal(e.ours().length, 0); e.tool('draw.idle'); await wait(); assert.ok(e.ours().length); m.stop(); });
test('one graph per block keeps its place, and old pictures are cleared away', async () => {
  const e = fake(), m = start(e); e.ink('y=x^2-3', 100, 100); await wait(); const g = pics(e)[0]; assert.ok(g && e.assets.get(g.props.assetId)); e.ink('y=2x', 100, 190); await wait(); let now = pics(e); assert.equal(now.length, 1); assert.deepEqual([now[0].x, now[0].y], [g.x, g.y]); assert.equal(e.assets.size, 1);
  e.edit([now[0].id], s => ({ x: s.x + 300, props: { ...s.props, w: 500, h: 360 } })); e.ink('A=⟦[1,2;3,4⟧', 100, 300); await wait(); now = pics(e); assert.deepEqual([now[0].x, now[0].props.w], [g.x + 300, 500]); m.stop();
});
test('a picture that a pasted copy still uses is kept', async () => { const e = fake(), m = start(e), ids = e.ink('y=2x', 100, 100); await wait(); const g = pics(e)[0]; e.add({ ...g, id: 'shape:copy', y: 700 }); await wait(); e.erase(ids); await wait(); assert.equal(pics(e).length, 0); assert.ok(e.assets.has(g.props.assetId)); m.stop(); });
test('each page has its own maths, even when it is left mid-answer', async () => {
  const e = fake(), m = start(e, { animate: true }); e.ink('3x+5=20', 100, 100); await wait(40); e.go('page:b'); await wait(400); assert.equal(e.ours().length, 0); assert.deepEqual(texts(m), []); e.go('page:a'); await wait(900); const n = e.ours().length; assert.ok(n >= 4); assert.equal(new Set(e.ours().map(s => JSON.stringify([s.props.segments, s.meta.mathInk.key]))).size, n, 'nothing written twice'); m.stop();
});
test('selecting a symbol offers guesses, and teaching it is kept', async () => { const kept = {}, e = fake(), m = start(e, { storage: { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } } }), ids = e.ink('7', 100, 100); await wait(); e.select(ids); assert.ok(m.state.selection.guesses.includes('7')); assert.equal(m.teach('7'), true); assert.deepEqual(Object.keys(JSON.parse(kept['math-ink-reader'])), ['7']); m.stop(); });

test('graphs have no card, follow light and dark, keep their place and stay erased', async () => {
  const e = fake(); let dark = false; e.user = { getIsDarkMode: () => dark }; const m = start(e); e.ink('y=2x', 100, 100); await wait(); const svg = () => atob(e.assets.get(pics(e)[0].props.assetId).props.src.split(',')[1]);
  assert.ok(!svg().includes('rx="10"') && svg().includes('#1971c2')); const at = [pics(e)[0].x, pics(e)[0].y];
  const flip = async () => { dark = !dark; e.select([]); await wait(); }; await flip(); assert.ok(svg().includes('#6ea8ff') && !svg().includes('#f9fafb')); assert.deepEqual([pics(e)[0].x, pics(e)[0].y], at);
  e.erase([pics(e)[0].id]); await wait(); await flip(); assert.equal(pics(e).length, 0); m.stop();
});

test('a line that climbs is read next to a level one, and its answer climbs too', async () => {
  const e = fake(), m = start(e); e.ink('7+8=', 100, 420); const ids = e.ink('9+3=', 100, 100), a = -.4, all = e.every().filter(s => ids.includes(s.id)); all.forEach(s => e.edit([s.id], z => ({ x: 100 + (z.x - 100) * Math.cos(a) - (z.y - 100) * Math.sin(a), y: 250 + (z.x - 100) * Math.sin(a) + (z.y - 100) * Math.cos(a), rotation: a })));
  await wait(200); assert.deepEqual(texts(m).sort(), ['7+8=→15', '9+3=→12']); const ends = all.map(s => e.getShapePageBounds(e.getShape(s.id))), right = Math.max(...ends.map(b => b.x + b.w)), last = ends.find(b => b.x + b.w === right), mine = e.ours().map(s => e.getShapePageBounds(s)).filter(b => b.y < 400).sort((p, q) => p.x - q.x)[0]; assert.ok(mine.y < last.y + 20, 'the answer goes on up the slope'); m.stop();
});
