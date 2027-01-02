// The part every whiteboard plug-in shares. It knows nothing about Excalidraw or tldraw: a small adapter tells it what is on the board and adds what it asks for.
import { LOOKALIKES, createReader, createWriter, finalLabels, toMathML, solve, curves, sketch, findRoom, follower } from 'math-ink-reader';
import { chunks, pieces, place, questions } from './place.js';

const SIZE = 60, FAR = 1e5;      // the reader likes writing about 60 high, and coordinates above zero
const COLOR = ['#1971c2', '#e8590c', '#2f9e44', '#9c36b5', '#c2255c'];
export const boxOf = pts => { let x = Infinity, y = Infinity, X = -Infinity, Y = -Infinity; for (const [a, b] of pts) { x = Math.min(x, a); y = Math.min(y, b); X = Math.max(X, a); Y = Math.max(Y, b); } return { x, y, w: X - x, h: Y - y }; };
const PACE = { short: .6, normal: 1, long: 1.8 };
const middle = a => [...a].sort((p, q) => p - q)[a.length >> 1];
const holds = (a, b) => a.x <= b.x && a.y <= b.y && a.x + a.w >= b.x + b.w && a.y + a.h >= b.y + b.h;
const meets = (a, b, m = 0) => a.x < b.x + b.w + m && a.x + a.w > b.x - m && a.y < b.y + b.h + m && a.y + a.h > b.y - m;
export const hash = s => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = a * 33 ^ c; b = b * 31 ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
/** What people type on a keyboard for a sign that has no key. */
const SPELL = { '*': '×', '−': '-', '–': '-', pi: 'π', theta: 'θ', inf: '∞', int: '∫', sum: '∑', sqrt: '√', root: '√', '<=': '≤', '>=': '≥', '!=': '≠', '->': '→' }, spell = t => { t = String(t ?? '').trim(); return SPELL[t.toLowerCase()] ?? t; };
const number = () => Math.floor(Math.random() * 2 ** 31);
export const name = () => Array.from({ length: 4 }, () => number().toString(36)).join('').slice(0, 20);

/** Writing that stands close together belongs together. Far apart it is a separate block, with its own graph. */
export function blocks(strokes) {
  const box = strokes.map(s => boxOf(s.points)), dim = box.map(b => Math.max(b.w, b.h)), solid = dim.filter(d => d > 4), usual = solid.length ? middle(solid) : 20, root = strokes.map((_, i) => i);
  const find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length; j++) {
    const a = box[i], b = box[j], h = Math.min(Math.max(dim[i], dim[j], .6 * usual), 2.5 * usual);
    if (a.x - b.x - b.w < 2.2 * h && b.x - a.x - a.w < 2.2 * h && a.y - b.y - b.h < 1.5 * h && b.y - a.y - a.h < 1.5 * h) root[find(i)] = find(j);
  }
  const out = new Map(); strokes.forEach((s, i) => { const r = find(i); (out.get(r) ?? out.set(r, []).get(r)).push(s); }); return [...out.values()];
}

/** The box around a box after its corners have been moved. */
const turned = (q, ...moves) => boxOf([[q.x, q.y], [q.x + q.w, q.y], [q.x, q.y + q.h], [q.x + q.w, q.y + q.h]].map(p => moves.reduce((a, f) => f(a), p)));

/** A graph as one small picture. `skin` recolours it, and `skin.card === false` draws it straight on the board. */
function picture(pic, w, h, skin) {
  const plain = skin?.card === false, tone = svg => skin?.colors ? svg.replace(/#[0-9a-f]{3,6}\b/gi, c => skin.colors[c.toLowerCase()] ?? c) : svg;
  const n = v => +v.toFixed(1), line = (list, color, width, more = '') => list.map(s => s.length === 2 && Math.hypot(s[0][0] - s[1][0], s[0][1] - s[1][1]) < 1 ? `<circle cx="${n(s[0][0])}" cy="${n(s[0][1])}" r="${width * (width < 1.45 ? 1.25 : .8)}" fill="${color}"/>` : `<polyline points="${s.map(p => p.map(n).join()).join(' ')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${more}/>`).join('');
  let hue = 0; const tint = pic.curves.map(c => c ? COLOR[hue++ % COLOR.length] : null);
  return tone(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` + (plain ? '' : `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="10" fill="#fff" stroke="#ced4da" stroke-width="1.5"/>`) +
    line(pic.grid, '#e9ecef', 1) + pic.curves.map((c, i) => c ? line(c.shade, tint[i], 1.2, ' opacity=".28"') : '').join('') + line(pic.axes, '#495057', 1.5) +
    pic.ticks.map(t => { if (!t.strokes) return ''; const b = boxOf(t.strokes.flat()); return `<rect x="${n(b.x - 2)}" y="${n(b.y - 2)}" width="${n(b.w + 4)}" height="${n(b.h + 4)}" fill="#fff" opacity=".8"/>` + line(t.strokes, '#495057', 1.4); }).join('') +
    pic.curves.map((c, i) => c ? line(c.strokes, tint[i], 3, c.dashed ? ' stroke-dasharray="7 7"' : '') : '').join('') +
    pic.points.map(p => `<circle cx="${n(p.px)}" cy="${n(p.py)}" r="4.5" fill="${p.kind === 'meeting' ? '#1f2a44' : '#fff'}" stroke="#1f2a44" stroke-width="1.8"/>`).join('') + '</svg>');
}

/**
 * Starts reading what is written on a board. Returns controls; call stop() when the board goes away.
 * The adapter's calls are described in index.d.ts. All places and sizes are in the board's own units.
 */
/** Where a floating panel sits on the board, so answers are not written under it. */
const under = (el, view, root = el?.parentElement?.parentElement) => { const b = el?.getBoundingClientRect?.(), c = root?.getBoundingClientRect(); return b?.width && c ? [{ x: view.x + (b.left - c.left) / view.zoom, y: view.y + (b.top - c.top) / view.zoom, w: b.width / view.zoom, h: b.height / view.zoom }] : []; };
export function attach(board, { degrees = false, on = true, graphs = true, delay = 350, animate, cover = null, ask = true, pace = 'normal', storage = globalThis.localStorage ?? null, onUpdate = () => {} } = {}) {
  const covered = () => { const v = board.view(), { root, list = [] } = board.menus?.() ?? {}; return [...under(typeof cover === 'function' ? cover() : cover, v), ...[...list].flatMap(e => under(e, v, root))]; };
  const KEY = 'math-ink-reader', HAND = 'math-ink-writer', WAYS = 'math-ink-ways', load = k => { try { return JSON.parse(storage?.getItem(k)) ?? {}; } catch { return {}; } }, keep = (k, v) => { try { storage?.setItem(k, JSON.stringify(v)); } catch {} };
  const pins = new Map();      // what the person said some ink is: stroke ids -> label
  const reader = createReader({ samples: load(KEY) }), plain = createReader();      // knows nothing about this person, so it reads like a stranger would
  const twist = (g, a) => g.map(s => s.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)])), SAME = { x: '×', '×': 'x', 0: 'o', o: '0', 1: 'l' };
  const clearly = (l, g) => { const at = a => { const r = plain.classify(twist(g, a)); return r.filter(q => q.label === l || q.label === SAME[l]).reduce((n, q) => n + q.confidence, 0); }; return plain.labels.includes(l) ? .6 * at(0) + .2 * at(.1) + .2 * at(-.1) : null; };
  const writer = createWriter({ samples: load(HAND), judge: clearly });
  const calm = () => animate === false || (animate === undefined && !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const ways = load(WAYS); ask = ways.ask ?? ask; pace = PACE[ways.pace] ? ways.pace : pace;
  // offers: answers that are ready but not on the board yet. Someone has to show them (see offers.js); without that they are written at once.
  const offers = new Map(), beats = []; let shows = false, touched = 0, bell = 0;
  let timer = 0, pen = 0, last = '', read = new Map(), known = new Set(), made = new Set(), queue = [], state = { on, degrees, ask, pace, offers: [], notes: [], lines: [], unclear: null, latest: -1, selection: null, taught: Object.keys(reader.exportSamples()), hand: writer.known }, dead = false; const plotted = new Map();

  const change = (add = [], gone = new Set(), how = {}) => { if (add.length || gone.size) board.change(add, gone, how); };
  const tell = more => { state = { ...state, ...more }; onUpdate(state); };

  /** Reads one block. Sizes are doubled or halved until the writing has the height the reader likes. */
  function readBlock(strokes) {
    const key = strokes.map(s => s.id + ':' + s.version).join(); if (read.has(key)) return read.get(key); const whole = strokes, { rest, marks } = questions(strokes); strokes = rest; if (!strokes.length) { const none = { key, k: 1, symbols: [], lines: [], lost: [], box: boxOf(whole.flatMap(s => s.points)) }; read.set(key, none); return none; }
    const d = strokes.map(s => { const b = boxOf(s.points); return Math.max(b.w, b.h); }).sort((a, b) => b - a), k = 2 ** Math.round(Math.log2(SIZE / Math.max(d[d.length >> 2], 2)));
    const ink = strokes.map(s => ({ id: s.id, points: s.points.map(([x, y]) => [x * k + FAR, y * k + FAR]) })), page = reader.understand(ink, { pins }), upright = ink.map((s, i) => ({ id: s.id, points: page.strokes[i] })), final = new Map(page.lines.flatMap(l => finalLabels(l.tree)).map(f => [f.ids.join(), f.label]));
    for (const s of page.symbols) { const f = final.get(s.ids.join()); if (f && f !== s.label) { s.label = f; s.confidence = 1; } }
    const lines = page.lines.map(l => { const of = page.symbols.filter(s => { const x = s.box.x + s.box.w / 2, y = s.box.y + s.box.h / 2; return x >= l.box.x - 1 && x <= l.box.x + l.box.w + 1 && y >= l.box.y - 1 && y <= l.box.y + l.box.h + 1; }), sure = of.reduce((n, s) => n + s.confidence, 0) / Math.max(1, of.length); return { ...l, ids: of.flatMap(s => s.ids), of, sure, tall: l.box.h / k, scene: turned(l.box, page.back, ([x, y]) => [(x - FAR) / k, (y - FAR) / k]) }; });
    // A drawing is not a sum. Its shapes look like doubtful symbols, so such lines are left alone.
    const scrap = l => l.of.length < 2 || (l.of.length < 5 && !l.of.some(s => '=<>≤≥'.includes(s.label)) && l.of.some(s => /[α-ωΑ-Ω∂∇→]/.test(s.label) && !'πθΣ'.includes(s.label)));      // a stick man looks like 0/λ
    const good = lines.filter(l => !scrap(l) && l.sure > .7 && l.of.filter(s => s.confidence < .45).length <= Math.max(l.of.length / 5, l.of.length > 3 && l.of.some(s => s.label === '=') ? 1 : 0));
    // A line that ends in "=" is a question, not a drawing. If it is a little unclear it is still worth trying: the answer decides (see run).
    const asks = l => !scrap(l) && l.of.length > 2 && l.of.some(s => s.label === '=' && s.confidence > .5), maybe = lines.filter(l => !good.includes(l) && asks(l) && l.sure > .5 && l.of.filter(s => s.confidence < .45).length <= Math.max(1, l.of.length / 3)), lost = lines.filter(l => !good.includes(l) && !maybe.includes(l) && asks(l) && l.of.at(-1).label === '=' && l.sure > .4); for (const l of maybe) l.maybe = true;
    if (good.length && writer.learn(good.flatMap(l => l.of), upright)) keep(HAND, writer.exportSamples());
    // "5 + 3 ?" asks the same as "5 + 3 =", and the answer goes after the question mark.
    for (const m of marks) { const c = m.box.y + m.box.h / 2, l = [...good, ...maybe].filter(l => m.box.x > l.scene.x + .5 * l.scene.w && m.box.x - l.scene.x - l.scene.w < 3 * l.tall && c > l.scene.y - .6 * l.tall && c < l.scene.y + l.scene.h + .6 * l.tall).sort((a, b) => b.scene.x + b.scene.w - a.scene.x - a.scene.w)[0]; if (!l) continue; l.mark = m.box; l.ids = [...l.ids, ...m.ids]; if (!/[=<>≤≥≈]/.test(l.text)) { l.text += '='; l.tree = { ...l.tree, items: [...l.tree.items, { type: 'symbol', label: '=' }] }; } }
    const out = { key, k, ink: upright, level: page.level, back: page.back, symbols: page.symbols, lines: [...good, ...maybe], lost, box: boxOf(strokes.flatMap(s => s.points)) }; read.set(key, out); return out;
  }

  /** Two lines close together may lean differently, and one turn cannot level both. Such lines are read apart, if that makes more sense. */
  const parted = new Map();
  function apart(strokes) {
    const key = strokes.map(s => s.id + ':' + s.version).join(); if (parted.has(key)) return parted.get(key); if (parted.size > 200) parted.clear();
    const box = strokes.map(s => boxOf(s.points)), usual = middle(box.map(b => Math.max(b.w, b.h))), root = strokes.map((_, i) => i), find = i => { while (root[i] !== i) i = root[i]; return i; };
    for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length; j++) { const a = box[i], b = box[j]; if (Math.max(a.x - b.x - b.w, b.x - a.x - a.w) < 1.3 * usual && Math.max(a.y - b.y - b.h, b.y - a.y - a.h) < .3 * usual) root[find(i)] = find(j); }
    const parts = new Map(); strokes.forEach((s, i) => { const r = find(i); (parts.get(r) ?? parts.set(r, []).get(r)).push(s); }); let out = [strokes]; const lists = [...parts.values()];
    if (lists.length > 1 && lists.length < 8 && lists.every(l => l.length > 2)) {
      const k = SIZE / Math.max(usual, 2), look = l => reader.understand(l.map(s => ({ id: s.id, points: s.points.map(([x, y]) => [x * k + FAR, y * k + FAR]) }))), each = lists.map(look), tilts = each.map(p => p.tilt);
      if (Math.max(...tilts) - Math.min(...tilts) > 8 && each.reduce((n, p) => n + p.cost, 0) < look(strokes).cost) out = lists;
    }
    parted.set(key, out); return out;
  }

  const cut = new Map(), chunksOf = (s, step) => { const k = s.id + ':' + s.version + ':' + Math.round(step); if (!cut.has(k)) { if (cut.size > 4000) cut.clear(); cut.set(k, chunks(s.points, step)); } return cut.get(k); };
  const sceneOf = b => ([x, y]) => [(x - FAR) / b.k, (y - FAR) / b.k], middleOf = q => [q.x + q.w / 2, q.y + q.h / 2];
  /** Where the line ends: the place for an answer or a button. */
  function endOf(l) { const b = l.block, at = sceneOf(b), boxes = l.of.map(s => turned(s.box, b.back, at)), last = l.mark ?? boxes.reduce((m, q) => q.x + q.w > m.x + m.w ? q : m); return { x: Math.max(...boxes.map(q => q.x + q.w), l.mark ? l.mark.x + l.mark.w : -Infinity), y: last.y + last.h / 2 }; }
  /** Writes one answer so that a stranger could read it, right after its line. */
  function compose(l, a, full, sight) {
    const b = l.block, at = sceneOf(b), size = writer.hand(l, b.symbols).size / b.k, items = l.tree.items.map(t => t.type === 'power' || t.type === 'prime' ? t.base : t).filter(t => t?.box), spots = items.map(t => at(b.back(middleOf(t.box)))), end = endOf(l), asked = !!l.mark || l.tree.items.at(-1)?.label === '=';
    const list = []; a.answers.forEach((z, k) => { if (k) list.push({ type: 'symbol', label: ',' }); list.push(...z.tree.items); }); const tree = { type: 'row', items: list }, first = [...l.says, ...String(l.ids[0])].reduce((h, c) => h * 31 + c.codePointAt(0) >>> 0, 7);
    const want = lettersOf(tree); let plain_ = null, seed = first, loose = 1, g = writer.draw(tree, { size: 100, seed, loose }); if (!g) return null;
    // Read it back. Whatever a stranger would get wrong is written with a clean shape instead.
    let wrong = misread(g, want); for (const [n, how] of [[1, 1], [2, .7], [3, .4]]) { if (!wrong.size) break; seed = first + n * 977; loose = how; g = writer.draw(tree, { size: 100, seed, loose }); wrong = misread(g, want); }
    if (wrong.size) { plain_ = wrong; loose = .3; if (misread(writer.draw(tree, { size: 100, seed, loose, plain: plain_ }), want).size) { plain_ = true; loose = 0; } }
    const draw = k => writer.draw(tree, { size: size * k, seed, loose, plain: plain_ }), n = a.answers.length, parts = n > 1 && n < 5 ? k => a.answers.map(z => writer.draw(z.tree, { size: size * k, seed, loose, plain: plain_ })) : null;
    const last = l.mark ? middleOf(l.mark) : spots.at(-1) ?? [end.x, end.y], r = place({ spots: l.mark ? [...spots, last] : spots, end: last, right: end.x, left: l.scene.x, bottom: l.scene.y + l.scene.h }, { size, asked, apart: !asked, draw, parts, full, sight }); return r && { ...r, asked, near: end };
  }
  const lettersOf = t => { const out = [], go = t => { if (Array.isArray(t)) return t.forEach(go); if (!t || typeof t !== 'object') return; if (t.type === 'symbol') out.push(t.label); if (t.type === 'number') out.push(...t.value); if (t.type === 'function') out.push(...t.name); for (const k of ['items', 'top', 'bottom', 'inside', 'index', 'base', 'sup', 'sub', 'below', 'above', 'rows']) go(t[k]); }; go(t); return out; };
  function misread(g, want) {
    const page = plain.understand(g.map((points, id) => ({ id, points }))), final = new Map(page.lines.flatMap(l => finalLabels(l.tree)).map(f => [f.ids.join(), f.label])), got = page.symbols.map(s => final.get(s.ids.join()) ?? s.label), wrong = new Set();
    for (const l of want) { const i = got.findIndex(q => q === l || q === SAME[l] || (l === '·' && q === '.')); if (i < 0) wrong.add(l); else got.splice(i, 1); } return wrong;
  }

  function run() {
    timer = 0; if (dead || !state.on) return; if (board.busy()) { later(); return; } hurry();
    const ink = board.ink().map(s => ({ id: s.id, version: s.version, points: s.points })).filter(s => s.points.length), parts = blocks(ink).map(pieces);
    // A full board is read a little at a time, newest writing first, so the pen never has to wait.
    const t0 = performance.now(), keyOf = l => l.map(s => s.id + ':' + s.version).join(); for (const p of parts.flat().sort((a, b) => fresh(b) - fresh(a))) { if (known.has(keyOf(p))) continue; if (performance.now() - t0 > 24) { timer = setTimeout(run, 0); return; } apart(p).forEach(readBlock); known.add(keyOf(p)); } function fresh(p) { return ink.indexOf(p.at(-1)); }
    known = new Set(parts.flat().map(keyOf)); const inkBoxes = ink.map(s => boxOf(s.points)), ours = board.ours(), groups = parts.map(g => g.flatMap(apart).map(readBlock)), page = groups.flat(); read = new Map(page.map(b => [b.key, b]));
    // Top to bottom, then left to right, so a = 3 can be used in the lines that follow.
    const lines = page.flatMap(b => b.lines.map(l => ({ ...l, block: b }))).sort((a, b) => a.scene.y + a.scene.h / 2 - b.scene.y - b.scene.h / 2), rows = [], lost = page.flatMap(b => b.lost.map(l => ({ ...l, block: b })));
    for (const l of lines) { const y = l.scene.y + l.scene.h / 2, r = rows.at(-1); if (r && y < r.y + .35 * Math.min(r.h, l.tall)) r.list.push(l); else rows.push({ y, h: l.tall, list: [l] }); }
    const order = rows.flatMap(r => r.list.sort((a, b) => a.scene.x - b.scene.x)), doubtful = order.some(l => l.maybe), first = solve(order, { degrees: state.degrees });
    // An unclear line only counts if it makes sense as maths.
    if (doubtful) { const weak = order.filter((l, i) => l.maybe && (!first[i] || first[i].kind === 'unsolved')); for (const l of weak) { order.splice(order.indexOf(l), 1); l.block.lost.includes(l) || lost.push(l); } }
    const said = doubtful ? solve(order, { degrees: state.degrees }) : first, shapes = curves(order, { degrees: state.degrees });
    const wanted = new Set(), add = [], gone = new Set(), written = [], held = new Map(); for (const e of ours) { const t = e.data; (held.get(t.key) ?? held.set(t.key, []).get(t.key)).push(e); }
    const spot = e => e.box;
    // 1. Which answers are already there, and which are out of date?
    order.forEach((l, i) => { const a = said[i]; l.says = a?.answers.map(z => z.text).join() ?? ''; l.key = a?.answers.length && a.kind !== 'check' ? hash(['a', l.ids.join(), l.text, l.says, ...(shows ? [] : [l.scene.x, l.scene.y, l.scene.w].map(v => Math.round(v / 2)))].join('|')) : null; if (l.key) wanted.add(l.key); });
    const plots = graphs ? groups.map(g => { const mine = order.map((l, i) => g.includes(l.block) ? shapes[i] : null), b = { k: g[0].k, box: boxOf(g.flatMap(b => [[b.box.x, b.box.y], [b.box.x + b.box.w, b.box.y + b.box.h]])) }; const ids = order.flatMap((l, i) => mine[i] ? l.ids : []).sort(); return ids.length ? { b, mine, ids, key: hash(['g', state.degrees,  ...order.flatMap((l, i) => mine[i] ? [l.text + JSON.stringify(mine[i], (k, v) => typeof v === 'bigint' ? String(v) : v)] : [])].join('|') + ids[0]) } : null; }).filter(Boolean) : [];
    plots.forEach(p => wanted.add(p.key));
    // With someone there to say yes, what is on the board stays exactly as it is, like any other ink. Otherwise answers follow their line.
    if (!shows) for (const e of ours) if (!wanted.has(e.data.key)) gone.add(e.id);
    const kept = l => shows ? ours.filter(e => e.data.kind === 'answer' && e.data.of.some(i => l.ids.includes(i))) : [], fine = l => held.has(l.key) || kept(l).some(e => e.data.says === undefined || e.data.says === l.says);
    const tone_ = board.skin?.().name ?? '', bits = inkBoxes.length ? middle(inkBoxes.map(b => Math.max(b.w, b.h))) * .3 || 6 : 6, solid = ink.flatMap(s => chunksOf(s, bits)), moved = o => { const l = order.find(l => l.key === o.base); return l && Math.abs(l.scene.x - o.from.x) + Math.abs(l.scene.y - o.from.y) + Math.abs(l.scene.w - o.from.w) > .4 * l.tall; }, dropped = [];
    for (const [k, o] of offers) if (!wanted.has(k) || o.tone !== tone_ || (o.kind === 'answer' && moved(o)) || (solid.some(q => meets(q, o.box)) && (o.kind === 'graph' || o.strokes.some(s => chunks(s, bits).some(c => solid.some(q => meets(q, c, 1))))))) { offers.delete(k); dropped.push(o); }
    const offered = kind => [...offers.values()].filter(o => o.kind === kind);
    const stay = [...ours.filter(e => !gone.has(e.id) && e.data.kind === 'answer'), ...offered('answer')].map(spot), others = [...board.others(), ...covered()], graphsNow = [...ours.filter(e => e.data.kind === 'graph' && !gone.has(e.id)), ...offered('graph')];
    const removed = key => made.has(key) && !held.has(key);         // the person rubbed it out: leave it out
    // 2. Write the missing answers, right after the line, where the person can see them if there is room.
    const { zoom: closeup, ...window_ } = board.view(), rim = 8 / closeup, sight = { x: window_.x + rim, y: window_.y + rim, w: window_.w - 2 * rim, h: window_.h - 2 * rim };
    order.forEach((l, i) => {
      if (!l.key || fine(l) || offers.has(l.key) || removed(l.key)) return; const old = kept(l).map(e => e.id), full = [...solid, ...ours.filter(e => !gone.has(e.id) && !old.includes(e.id)).map(spot), ...offered('answer').flatMap(o => o.strokes.flatMap(s => chunks(s, bits))), ...offered('graph').map(spot), ...written, ...others.filter(q => !holds(q, l.scene))];
      const r = compose(l, said[i], full, sight); if (!r) return; const group = name(), home = board.page?.();
      const items = r.strokes.map((points, n) => ({ kind: 'answer', points, group, home, like: l.ids, last: n === r.strokes.length - 1, data: { kind: 'answer', key: l.key, says: l.says, of: l.ids } })); written.push(r.box);
      if (shows) offer({ kind: 'answer', base: l.key, box: r.box, items, strokes: r.strokes, pen: board.pen?.(l.ids) ?? { color: '#1971c2', width: 3 }, of: l.ids, from: l.scene, near: r.near, replaces: old, tone: tone_, asked: r.asked }); else { made.add(l.key); queue.push(...items); }
    });
    // 3. Draw the graphs. One the person moved or resized keeps its place and size.
    for (const p of plots) {
      const now = held.get(p.key)?.[0], place = now && spot(now), at = now?.data.at, own = e => { const a = e.data.at; return Math.abs(e.box.x - a[0]) + Math.abs(e.box.y - a[1]) + Math.abs(e.box.w - a[2]) + Math.abs(e.box.h - a[3]) > 1; };
      const skin = board.skin?.(), tint = skin?.name ?? '', stale = now && (now.data.skin ?? '') !== tint;      // the board went light or dark
      if (now && !stale && (shows || own(now) || !inkBoxes.some(b => meets(b, place)) && !written.some(w => meets(w, place)))) continue;
      if (!now && (removed(p.key) || offers.has(p.key))) continue;
      const W = 400, H = 290, u = 1 / p.b.k, before = now ?? ours.find(e => !wanted.has(e.data.key) && e.data.kind === 'graph' && e.data.of.some(id => p.ids.includes(id))); const free = r => !inkBoxes.some(b => meets(b, r)) && ![...stay, ...written, ...others].some(o => meets(o, r)); let q = !now && before && (shows || own(before) || free(spot(before))) ? spot(before) : null; if (stale && (shows || own(now) || free(place))) q = place; if (!q && !now) { const was = dropped.find(o => o.kind === 'graph' && o.of.some(i => p.ids.includes(i))); if (was && free(was.box)) q = was.box; }
      if (now ?? (shows && before)) gone.add((now ?? before).id); const kept = keptFrom(p, now ?? before, !!now), room = kept.free.length * 30;
      if (!q) {
        const { zoom, ...seen } = board.view(), near = p.b.box, taken = [...stay, ...written, ...others, ...graphsNow.filter(e => !gone.has(e.id)).map(spot), ...page.flatMap(b => b.lines.length ? b.lines.map(l => l.scene) : [b.box]), ...add.map(a => a.box)];
        const look = (r, small = 1) => { const u = small / p.b.k, t = 1 / u, f = findRoom(taken.map(o => ({ x: (o.x - r.x) * t, y: (o.y - r.y) * t, w: o.w * t, h: o.h * t })), { width: r.w * t, height: r.h * t, w: W, h: H + room, near: { x: (near.x + near.w - r.x) * t + 40, y: (near.y - r.y) * t } }); return f && { x: f.x * u + r.x, y: f.y * u + r.y, w: f.w * u, h: f.h * u * H / (H + room) }; };      // room for the sliders below
        const pad = Math.min(60 / zoom, seen.w * .03), view = { x: seen.x + pad, y: seen.y + 1.5 * pad, w: seen.w - 2 * pad, h: seen.h - 3 * pad };      // clear of the board's own buttons
        q = (meets(view, near) && (look(view) || look(view, .6))) || look({ x: near.x, y: near.y, w: near.w + 1100 * u, h: near.h + 700 * u }) || { x: near.x + near.w + 40 * u, y: near.y, w: W * u, h: H * u };
      }
      const { svg, wide, high } = render(p, q, kept), item = { kind: 'graph', box: q, svg, width: wide, height: high, home: board.page?.(), data: { kind: 'graph', key: p.key, ...(tint && { skin: tint }), ...remember(kept), of: p.ids, at: before && own(before) && (!now || stale) ? before.data.at : [q.x, q.y, q.w, q.h] } };
      if (shows && !now && !before) { const ls = order.filter((l, i) => p.mine[i]), l = ls.find(l => l.ids.includes(ink.at(-1)?.id)) ?? ls.at(-1); offer({ kind: 'graph', base: p.key, box: q, items: [item], svg: render(p, q, kept, true).svg, of: p.ids, near: endOf(l), tone: tone_ }); } else { made.add(p.key); add.push(item); }
    }
    remark(order, said, lost, l => fine(l));
    for (const k of made) if (!wanted.has(k)) made.delete(k);
    plotted.clear(); for (const p of plots) plotted.set(p.key, p); const newest = ink.at(-1)?.id;
    change(add, gone); reveal();
    const shape = (l, a, i) => ({ text: l.text, latex: l.latex, mathml: toMathML(l.tree), marked: toMathML(l.tree, l.of), sure: l.of.every(s => s.confidence > .7), symbols: l.of.map(s => ({ label: s.label, confidence: s.confidence, ids: s.ids })), ids: l.ids, kind: a?.kind ?? null, answers: (a?.kind === 'check' ? [] : a?.answers ?? []).map(a => ({ text: a.text, mathml: a.mathml, approx: a.approx })), note: a?.note, right: a?.right, graph: !!shapes[i], shown: !!l.key && !offers.has(l.key) && (fine(l) || queue.some(z => z.data.key === l.key) || (!shows && made.has(l.key))) });
    const dim = lost.find(l => l.ids.includes(newest)); ring(false); tell({ unclear: dim ? shape(dim, null, -1) : null, offers: ready(), notes: [...notes.values()].filter(n => n.ready && !n.gone), hand: writer.known, latest: order.findIndex(l => l.ids.includes(newest)), lines: order.map((l, i) => shape(l, said[i], i)) });
  }

  // ---- suggestions ----
  let count = 0; const byKey = k => [...offers.values()].find(o => o.key === k);
  const clock = () => performance.now(), ready = () => [...offers.values()].filter(o => o.ready);
  /** How long to wait after the last stroke. It follows the person's own rhythm: someone who writes slowly gets more time. */
  function pause() { const b = [...beats].sort((p, q) => p - q), usual = b.length > 5 ? 1.4 * b[Math.floor(b.length * .75)] : 750; return Math.max(400, Math.min(900, usual)) * PACE[state.pace]; }
  function offer(o) { offers.set(o.base, { ...o, key: o.base + '~' + ++count, due: o.asked ? Math.min(280, pause()) * (state.pace === 'long' ? 2.5 : 1) : pause(), ready: false }); }

  // ---- short replies beside a line that has no answer to write ----
  const notes = new Map();
  /** A line of maths never goes without a reply: what is wrong with it, or that it is right. Notes are not part of the drawing. */
  function remark(order, said, lost, fine) {
    const now = new Map(), put = (l, tone, text, due, read) => { const key = hash(['n', l.ids.join(), l.text, tone, text].join('|')), old = notes.get(key); now.set(key, { ...(old ?? { due, ready: false, gone: false }), key, tone, text, read, words: l.text, of: l.ids, near: endOf(l), box: l.scene, tall: l.tall }); }, slow = 2.2 * pause();
    if (shows) order.forEach((l, i) => {
      const a = said[i]; if (!a) return; const asked = !!l.mark || l.tree.items.at(-1)?.label === '=', due = asked ? Math.min(450, pause()) : slow;
      if (a.kind === 'check') put(l, a.right ? 'yes' : 'no', a.note, 1.2 * pause());
      else if (a.kind === 'unsolved') { if (asked || l.of.length > 3) put(l, 'info', a.note, due, toMathML(l.tree)); }
      else if (!a.answers.length && a.note && ['none', 'always'].includes(a.kind)) put(l, 'info', a.note, pause());
      else if (a.kind === 'function' && /^To see/.test(a.note ?? '')) put(l, 'info', a.note, slow);
      else if (l.key && !offers.has(l.key) && !made.has(l.key) && !fine(l)) put(l, 'info', `${a.answers.map(z => z.text).join(', ').replace(/^=\s*/, '= ')}`, due);
    });
    if (shows) for (const l of lost) put(l, 'info', 'I can’t read this line. Try writing it a little clearer.', slow);
    notes.clear(); for (const [k, n] of now) notes.set(k, n);
  }
  /** Shows each suggestion when its time has come and the pen is up. */
  function ring(say = true) {
    clearTimeout(bell); const t = clock() - touched, wait = [...offers.values(), ...notes.values()].filter(o => !o.ready); if (!wait.length || dead) return; const down = board.busy(); let any = false;
    if (!down) for (const o of wait) if (o.due <= t + 5) { o.ready = any = true; }
    const next = Math.min(...wait.filter(o => !o.ready).map(o => o.due - t)); if (next < Infinity) bell = setTimeout(ring, down ? 120 : Math.max(20, next)); if (any && say) tell({ offers: ready(), notes: [...notes.values()].filter(n => n.ready && !n.gone) });
  }
  const chose = {
    /** Someone is there to show suggestions. */
    show() { if (shows) return; shows = true; if (state.on) later(); },
    /** Puts a suggestion on the board as real ink. The person can undo it. */
    accept(key) { const o = byKey(key); if (!o) return false; offers.delete(o.base); made.add(o.base); change(o.items.map(i => ({ ...i, drawn: true })), new Set(o.replaces ?? []), { undo: true }); tell({ offers: ready(), lines: state.lines.map(l => o.kind === 'answer' && l.ids.join() === o.of.join() ? { ...l, shown: true } : l) }); return true; },
    /** Takes a note away until the line changes. */
    hush(key) { const n = notes.get(key); if (!n) return false; n.gone = true; tell({ notes: [...notes.values()].filter(n => n.ready && !n.gone) }); return true; },
    /** Leaves a suggestion out until the line changes. */
    dismiss(key) { const o = byKey(key); if (!o) return false; offers.delete(o.base); made.add(o.base); tell({ offers: ready() }); return true; },
  };

  // ---- graphs a person can play with ----
  const keptFrom = (p, old, same) => { const free = [...new Set(p.mine.flatMap(c => c?.free ?? []))].sort(), was = old?.data.set ?? {}; return { free, set: Object.fromEntries(free.map(n => [n, was[n] ?? 1])), view: (same && old?.data.view) || undefined }; };
  const remember = k => ({ ...(k.free.length && { set: k.set }), ...(k.view && { view: k.view }) });
  function render(p, box, { set, view }, now = false) {
    const k = p.b.k, wide = Math.max(240, Math.round(box.w * k)), high = Math.max(180, Math.round(box.h * k)), shapes = p.mine.map(c => c?.free ? { ...c, set } : c), pic = sketch(shapes, { x: 0, y: 0, w: wide, h: high, view, degrees: state.degrees, writer, size: 14 });
    return { svg: picture(pic, wide, high, now ? { ...board.skin?.(), ...board.skin?.().live } : board.skin?.()), wide, high, pic, shapes };
  }
  const plays = {
    /** The graphs on the board now, with the letters that have sliders. */
    list: () => state.on ? board.ours().filter(e => e.data.kind === 'graph' && !e.turned && plotted.has(e.data.key)).map(e => ({ id: e.id, key: e.data.key, box: e.box, ...keptFrom(plotted.get(e.data.key), e, true) })) : [],
    /** What a graph would look like in this box, with this view and these letters. */
    draw(key, box, how) { const p = plotted.get(key); if (!p) return null; const r = render(p, box, how, true); return { ...r, along: r.shapes.map(c => follower(c)) }; },
    /** Puts a changed graph on the board in place of the old one. */
    set(key, { box, view, set }) {
      const p = plotted.get(key), old = board.ours().find(e => e.data.key === key); if (!p || !old) return; const q = box ?? old.box, r = render(p, q, { set, view }), { view: _, set: __, ...data } = old.data, own = data.at.some((v, i) => Math.abs(v - [old.box.x, old.box.y, old.box.w, old.box.h][i]) > .3);
      change([{ kind: 'graph', box: q, svg: r.svg, width: r.wide, height: r.high, home: board.page?.(), still: true, data: { ...data, at: own || box ? data.at : [q.x, q.y, q.w, q.h], ...remember({ free: Object.keys(set ?? {}), set, view }) } }], new Set([old.id]));
    },
    hide: (id, on) => board.hide?.(id, on), view: () => board.view(), busy: () => board.busy(), menus: () => board.menus?.(), drawing: () => board.drawing?.() ?? false,
  };

  /** Answers appear stroke by stroke, like someone writing. */
  function reveal() { clearTimeout(pen); if (!queue.length) return; if (calm()) return hurry(); change([queue.shift()]); pen = setTimeout(reveal, 70); }
  function hurry() { clearTimeout(pen); if (queue.length) change(queue.splice(0)); }
  function later() { clearTimeout(timer); timer = setTimeout(run, shows ? Math.min(delay, 90) : delay); }

  let down = false, lift = 0; const beat = t => { const gap = t - touched; if (gap > 60 && gap < 2200) { beats.push(gap); if (beats.length > 40) beats.shift(); } };
  function seen() {
    if (dead) return;
    // While the pen is down nothing is looked at, so writing stays smooth on a full board.
    if (board.busy()) { const t = clock(); if (!down) { down = true; beat(t); } touched = t; clearTimeout(lift); lift = setTimeout(seen, 50); return; } clearTimeout(lift);
    const pick = board.selected().join(), at = pick ? boxOf(chosen().flatMap(s => s.points)) : null;
    if (pick !== (state.selection?.key ?? '')) { const picked = pick ? chosen() : [], s = picked.length && picked.length < 7 ? scaled(picked) : null; tell({ selection: s ? { key: pick, box: at, guesses: reader.classify(s).slice(0, 5).map(a => a.label) } : pick ? { key: pick, box: at, guesses: [] } : null }); }
    else if (at && (Math.abs(at.x - state.selection.box.x) + Math.abs(at.y - state.selection.box.y) > .5)) tell({ selection: { ...state.selection, box: at } });
    const key = board.version(); if (key === last) return; last = key; { const t = clock(); if (!down) beat(t); down = false; touched = t; } if (state.on) later();
  }
  const chosen = () => { const ids = new Set(board.selected()); return board.ink().filter(s => ids.has(s.id)); };
  const scaled = list => { const s = list.map(q => q.points), b = boxOf(s.flat()), k = SIZE / Math.max(b.w, b.h, 1); return s.map(q => q.map(([x, y]) => [(x - b.x) * k, (y - b.y) * k])); };
  const inkOf = ids => { const s = new Set(ids.map(String)); return board.ink().filter(q => s.has(String(q.id))); };
  const learn = (els, label) => { if (!els.length || !label) return false; reader.teach(label, scaled(els)); const ids = els.map(e => String(e.id)); for (const k of pins.keys()) if (k.split(',').some(i => ids.includes(i))) pins.delete(k); pins.set(ids.sort().join(), label); keep(KEY, reader.exportSamples()); tell({ taught: Object.keys(reader.exportSamples()) }); again(); return true; };
  const again = () => { read.clear(); clearTimeout(timer); run(); };
  const wipe = () => { clearTimeout(pen); clearTimeout(bell); queue = []; offers.clear(); notes.clear(); tell({ offers: [], notes: [] }); made.clear(); if (!shows) change([], new Set(board.ours().map(e => e.id))); };
  const off = board.watch(seen);
  const maths = {
    get state() { return state; }, graphs: plays, offers: chose,
    /** True shows the answer faintly. False only shows a Solve or Graph button. Either way nothing is written without a yes. */
    setAsk(v) { keep(WAYS, { ...load(WAYS), ask: v }); tell({ ask: v }); },
    /** 'short', 'normal' or 'long': the pause before an answer comes. */
    setPace(v) { if (!PACE[v]) return; keep(WAYS, { ...load(WAYS), pace: v }); tell({ pace: v }); },
    /** Turning it off stops suggestions. Accepted answers stay. */
    setOn(v) { if (v === state.on) return; tell({ on: v, lines: v ? state.lines : [], unclear: null }); if (v) again(); else { clearTimeout(timer); wipe(); } },
    setDegrees(v) { tell({ degrees: v }); if (state.on) again(); },
    /** What else could this ink be? Best first, without what it is read as now. */
    guesses(ids) { const els = inkOf(ids); if (!els.length) return []; const is = [...state.lines, state.unclear].flatMap(l => l?.symbols ?? []).find(s => s.ids.join() === ids.join())?.label ?? '', flip = /^[a-z]$/i.test(is) && is.toLowerCase() !== is.toUpperCase() ? (is === is.toLowerCase() ? is.toUpperCase() : is.toLowerCase()) : null; return [...new Set([...reader.classify(scaled(els)).filter((a, i) => i < 3 || a.confidence > .005).map(a => a.label), ...(LOOKALIKES[is] ?? []), flip])].filter(l => l && l !== is && [...l].length === 1).slice(0, 4); },
    /** Says what this ink is. It is read that way from now on, and the shape is remembered. */
    correct(ids, label) { label = spell(label); return !!label && [...label].length === 1 && learn(inkOf(ids), label); },
    /** Teaches the reader what the selected strokes are. */
    teach(label) { return learn(chosen(), spell(label)); },
    forget() { pins.clear(); reader.forget(); writer.forget(); keep(KEY, {}); keep(HAND, {}); tell({ taught: [], hand: [] }); if (state.on) again(); },
    refresh: again,
    stop() { hurry(); dead = true; clearTimeout(lift); clearTimeout(bell); clearTimeout(timer); clearTimeout(pen); off(); },
  };
  seen(); return maths;
}
export { mountPanel } from './panel.js';
export { addStyle, setHTML } from './dom.js';
