// The part every whiteboard plug-in shares. It knows nothing about Excalidraw or tldraw: a small adapter tells it what is on the board and adds what it asks for.
import { createReader, createWriter, finalLabels, toMathML, solve, curves, sketch, findRoom, follower } from 'math-ink-reader';

const SIZE = 60, FAR = 1e5;      // the reader likes writing about 60 high, and coordinates above zero
const COLOR = ['#1971c2', '#e8590c', '#2f9e44', '#9c36b5', '#c2255c'];
export const boxOf = pts => { let x = Infinity, y = Infinity, X = -Infinity, Y = -Infinity; for (const [a, b] of pts) { x = Math.min(x, a); y = Math.min(y, b); X = Math.max(X, a); Y = Math.max(Y, b); } return { x, y, w: X - x, h: Y - y }; };
const middle = a => [...a].sort((p, q) => p - q)[a.length >> 1];
const holds = (a, b) => a.x <= b.x && a.y <= b.y && a.x + a.w >= b.x + b.w && a.y + a.h >= b.y + b.h;
const meets = (a, b, m = 0) => a.x < b.x + b.w + m && a.x + a.w > b.x - m && a.y < b.y + b.h + m && a.y + a.h > b.y - m;
export const hash = s => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = a * 33 ^ c; b = b * 31 ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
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
export function attach(board, { degrees = false, on = true, graphs = true, delay = 350, animate, cover = null, storage = globalThis.localStorage ?? null, onUpdate = () => {} } = {}) {
  const covered = () => { const v = board.view(), { root, list = [] } = board.menus?.() ?? {}; return [...under(typeof cover === 'function' ? cover() : cover, v), ...[...list].flatMap(e => under(e, v, root))]; };
  const KEY = 'math-ink-reader', HAND = 'math-ink-writer', load = k => { try { return JSON.parse(storage?.getItem(k)) ?? {}; } catch { return {}; } }, keep = (k, v) => { try { storage?.setItem(k, JSON.stringify(v)); } catch {} };
  const reader = createReader({ samples: load(KEY) }), writer = createWriter({ samples: load(HAND) });
  const calm = () => animate === false || (animate === undefined && !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  let timer = 0, pen = 0, last = '', read = new Map(), made = new Set(), queue = [], state = { on, degrees, lines: [], latest: -1, selection: null, taught: Object.keys(reader.exportSamples()), hand: writer.known }, dead = false; const plotted = new Map();

  const change = (add = [], gone = new Set()) => { if (add.length || gone.size) board.change(add, gone); };
  const tell = more => { state = { ...state, ...more }; onUpdate(state); };

  /** Reads one block. Sizes are doubled or halved until the writing has the height the reader likes. */
  function readBlock(strokes) {
    const key = strokes.map(s => s.id + ':' + s.version).join(); if (read.has(key)) return read.get(key);
    const d = strokes.map(s => { const b = boxOf(s.points); return Math.max(b.w, b.h); }).sort((a, b) => b - a), k = 2 ** Math.round(Math.log2(SIZE / Math.max(d[d.length >> 2], 2)));
    const ink = strokes.map(s => ({ id: s.id, points: s.points.map(([x, y]) => [x * k + FAR, y * k + FAR]) })), page = reader.understand(ink), upright = ink.map((s, i) => ({ id: s.id, points: page.strokes[i] })), final = new Map(page.lines.flatMap(l => finalLabels(l.tree)).map(f => [f.ids.join(), f.label]));
    for (const s of page.symbols) { const f = final.get(s.ids.join()); if (f && f !== s.label) { s.label = f; s.confidence = 1; } }
    const lines = page.lines.map(l => { const of = page.symbols.filter(s => { const x = s.box.x + s.box.w / 2, y = s.box.y + s.box.h / 2; return x >= l.box.x - 1 && x <= l.box.x + l.box.w + 1 && y >= l.box.y - 1 && y <= l.box.y + l.box.h + 1; }), sure = of.reduce((n, s) => n + s.confidence, 0) / Math.max(1, of.length); return { ...l, ids: of.flatMap(s => s.ids), of, sure, tall: l.box.h / k, scene: turned(l.box, page.back, ([x, y]) => [(x - FAR) / k, (y - FAR) / k]) }; });
    // A drawing is not a sum. Its shapes look like doubtful symbols, so such lines are left alone.
    const scrap = l => l.of.length < 2 || (l.of.length < 5 && !l.of.some(s => '=<>≤≥'.includes(s.label)) && l.of.some(s => /[α-ωΑ-Ω∂∇→]/.test(s.label) && !'πθΣ'.includes(s.label)));      // a stick man looks like 0/λ
    const good = lines.filter(l => !scrap(l) && l.sure > .7 && l.of.filter(s => s.confidence < .45).length <= Math.max(l.of.length / 5, l.of.length > 3 && l.of.some(s => s.label === '=') ? 1 : 0));
    if (good.length && writer.learn(good.flatMap(l => l.of), upright)) keep(HAND, writer.exportSamples());
    const out = { key, k, ink: upright, level: page.level, back: page.back, symbols: page.symbols, lines: good, skipped: lines.length - good.length, box: boxOf(strokes.flatMap(s => s.points)) }; return out;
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

  function run() {
    timer = 0; if (dead || !state.on) return; if (board.busy()) { later(); return; } hurry();
    const ink = board.ink().map(s => ({ id: s.id, version: s.version, points: s.points })).filter(s => s.points.length), inkBoxes = ink.map(s => boxOf(s.points)), ours = board.ours(), page = blocks(ink).flatMap(apart).map(readBlock); read = new Map(page.map(b => [b.key, b]));
    // Top to bottom, then left to right, so a = 3 can be used in the lines that follow.
    const lines = page.flatMap(b => b.lines.map(l => ({ ...l, block: b }))).sort((a, b) => a.scene.y + a.scene.h / 2 - b.scene.y - b.scene.h / 2), rows = [];
    for (const l of lines) { const y = l.scene.y + l.scene.h / 2, r = rows.at(-1); if (r && y < r.y + .35 * Math.min(r.h, l.tall)) r.list.push(l); else rows.push({ y, h: l.tall, list: [l] }); }
    const order = rows.flatMap(r => r.list.sort((a, b) => a.scene.x - b.scene.x)), said = solve(order, { degrees: state.degrees }), shapes = curves(order, { degrees: state.degrees });
    const wanted = new Set(), add = [], gone = new Set(), written = [], held = new Map(); for (const e of ours) { const t = e.data; (held.get(t.key) ?? held.set(t.key, []).get(t.key)).push(e); }
    const spot = e => e.box;
    // 1. Which answers are already there, and which are out of date?
    order.forEach((l, i) => { const a = said[i]; l.key = a?.answers.length && a.kind !== 'check' ? hash(['a', l.ids.join(), l.text, a.answers.map(z => z.text).join(), ...[l.scene.x, l.scene.y, l.scene.w].map(v => Math.round(v / 2))].join('|')) : null; if (l.key) wanted.add(l.key); });
    const plots = graphs ? page.map(b => { const mine = order.map((l, i) => l.block === b ? shapes[i] : null); const ids = order.flatMap((l, i) => mine[i] ? l.ids : []).sort(); return ids.length ? { b, mine, ids, key: hash(['g', state.degrees,  ...order.flatMap((l, i) => mine[i] ? [l.text + JSON.stringify(mine[i], (k, v) => typeof v === 'bigint' ? String(v) : v)] : [])].join('|') + ids[0]) } : null; }).filter(Boolean) : [];
    plots.forEach(p => wanted.add(p.key));
    for (const e of ours) if (!wanted.has(e.data.key)) gone.add(e.id);
    const stay = ours.filter(e => !gone.has(e.id) && e.data.kind === 'answer').map(spot), others = [...board.others(), ...covered()], graphsNow = ours.filter(e => e.data.kind === 'graph' && !gone.has(e.id));
    const removed = key => made.has(key) && !held.has(key);         // the person rubbed it out: leave it out
    // 2. Write the missing answers, where the person can see them if there is room.
    const { zoom: closeup, ...window_ } = board.view(), rim = 8 / closeup, sight = { x: window_.x + rim, y: window_.y + rim, w: window_.w - 2 * rim, h: window_.h - 2 * rim };
    for (const b of page) {
      const need = b.lines.map(l => order.find(o => o.block === b && o.text === l.text && o.ids.join() === l.ids.join())), todo = need.map(l => l.key && !held.has(l.key) && !removed(l.key) ? said[order.indexOf(l)] : null); if (!todo.some(Boolean)) continue;
      const to = q => turned(q, ([x, y]) => [x * b.k + FAR, y * b.k + FAR], b.level), avoid = [...stay, ...written, ...others.filter(q => !b.lines.some(l => holds(q, l.scene))), ...graphsNow.map(spot), ...page.filter(o => o !== b).flatMap(o => o.lines.length ? o.lines.map(l => l.scene) : [o.box])].map(to);
      writer.answers({ symbols: b.symbols, lines: need }, todo, { avoid, view: to(sight) }).forEach((r, i) => {
        if (!r) return; const l = need[i], group = name(), home = board.page?.(), back = r.strokes.map(s => s.map(b.back).map(([x, y]) => [(x - FAR) / b.k, (y - FAR) / b.k]));
        written.push(boxOf(back.flat())); made.add(l.key); queue.push(...back.map((points, n) => ({ kind: 'answer', points, group, home, like: l.ids, last: n === back.length - 1, data: { kind: 'answer', key: l.key, of: l.ids } })));
      });
    }
    // 3. Draw the graphs. One the person moved or resized keeps its place and size.
    for (const p of plots) {
      const now = held.get(p.key)?.[0], place = now && spot(now), at = now?.data.at, own = e => { const a = e.data.at; return Math.abs(e.box.x - a[0]) + Math.abs(e.box.y - a[1]) + Math.abs(e.box.w - a[2]) + Math.abs(e.box.h - a[3]) > 1; };
      const skin = board.skin?.(), tint = skin?.name ?? '', stale = now && (now.data.skin ?? '') !== tint;      // the board went light or dark
      if (now && !stale && (own(now) || !inkBoxes.some(b => meets(b, place)) && !written.some(w => meets(w, place)))) continue;
      if (!now && removed(p.key)) continue;
      const W = 400, H = 290, u = 1 / p.b.k, before = now ?? ours.find(e => gone.has(e.id) && e.data.kind === 'graph' && e.data.of.some(id => p.ids.includes(id))); const free = r => !inkBoxes.some(b => meets(b, r)) && ![...stay, ...written, ...others].some(o => meets(o, r)); let q = !now && before && (own(before) || free(spot(before))) ? spot(before) : null; if (stale && (own(now) || free(place))) q = place;
      if (now) gone.add(now.id); const kept = keptFrom(p, now ?? before, !!now), room = kept.free.length * 30;
      if (!q) {
        const { zoom, ...seen } = board.view(), near = p.b.box, taken = [...stay, ...written, ...others, ...graphsNow.filter(e => !gone.has(e.id)).map(spot), ...page.flatMap(b => b.lines.length ? b.lines.map(l => l.scene) : [b.box]), ...add.map(a => a.box)];
        const look = (r, small = 1) => { const u = small / p.b.k, t = 1 / u, f = findRoom(taken.map(o => ({ x: (o.x - r.x) * t, y: (o.y - r.y) * t, w: o.w * t, h: o.h * t })), { width: r.w * t, height: r.h * t, w: W, h: H + room, near: { x: (near.x + near.w - r.x) * t + 40, y: (near.y - r.y) * t } }); return f && { x: f.x * u + r.x, y: f.y * u + r.y, w: f.w * u, h: f.h * u * H / (H + room) }; };      // room for the sliders below
        const pad = Math.min(60 / zoom, seen.w * .03), view = { x: seen.x + pad, y: seen.y + 1.5 * pad, w: seen.w - 2 * pad, h: seen.h - 3 * pad };      // clear of the board's own buttons
        q = (meets(view, near) && (look(view) || look(view, .6))) || look({ x: near.x, y: near.y, w: near.w + 1100 * u, h: near.h + 700 * u }) || { x: near.x + near.w + 40 * u, y: near.y, w: W * u, h: H * u };
      }
      const { svg, wide, high } = render(p, q, kept); made.add(p.key);
      add.push({ kind: 'graph', box: q, svg, width: wide, height: high, home: board.page?.(), data: { kind: 'graph', key: p.key, ...(tint && { skin: tint }), ...remember(kept), of: p.ids, at: before && own(before) && (!now || stale) ? before.data.at : [q.x, q.y, q.w, q.h] } });
    }
    for (const k of made) if (!wanted.has(k)) made.delete(k);
    plotted.clear(); for (const p of plots) plotted.set(p.key, p); const newest = ink.at(-1)?.id;
    change(add, gone); reveal();
    tell({ hand: writer.known, latest: order.findIndex(l => l.ids.includes(newest)), lines: order.map((l, i) => ({ text: l.text, latex: l.latex, mathml: toMathML(l.tree), sure: l.of.every(s => s.confidence > .7), kind: said[i]?.kind ?? null, answers: (said[i]?.kind === 'check' ? [] : said[i]?.answers ?? []).map(a => ({ text: a.text, mathml: a.mathml, approx: a.approx })), note: said[i]?.note, right: said[i]?.right, graph: !!shapes[i], symbols: l.of.map(s => ({ label: s.label, confidence: s.confidence, ids: s.ids })), shown: !!l.key && (held.has(l.key) || queue.some(z => z.data.key === l.key) || made.has(l.key)), ids: l.ids })) });
  }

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
    hide: (id, on) => board.hide?.(id, on), view: () => board.view(), busy: () => board.busy(),
  };

  /** Answers appear stroke by stroke, like someone writing. */
  function reveal() { clearTimeout(pen); if (!queue.length) return; if (calm()) return hurry(); change([queue.shift()]); pen = setTimeout(reveal, 70); }
  function hurry() { clearTimeout(pen); if (queue.length) change(queue.splice(0)); }
  function later() { clearTimeout(timer); timer = setTimeout(run, delay); }

  function seen() {
    if (dead) return; const pick = board.selected().join(), at = pick ? boxOf(chosen().flatMap(s => s.points)) : null;
    if (pick !== (state.selection?.key ?? '')) { const picked = pick ? chosen() : [], s = picked.length && picked.length < 7 ? scaled(picked) : null; tell({ selection: s ? { key: pick, box: at, guesses: reader.classify(s).slice(0, 5).map(a => a.label) } : pick ? { key: pick, box: at, guesses: [] } : null }); }
    else if (at && (Math.abs(at.x - state.selection.box.x) + Math.abs(at.y - state.selection.box.y) > .5)) tell({ selection: { ...state.selection, box: at } });
    const key = board.version(); if (key === last) return; last = key; if (state.on) later();
  }
  const chosen = () => { const ids = new Set(board.selected()); return board.ink().filter(s => ids.has(s.id)); };
  const scaled = list => { const s = list.map(q => q.points), b = boxOf(s.flat()), k = SIZE / Math.max(b.w, b.h, 1); return s.map(q => q.map(([x, y]) => [(x - b.x) * k, (y - b.y) * k])); };
  const again = () => { read.clear(); clearTimeout(timer); run(); };
  const wipe = () => { clearTimeout(pen); queue = []; made.clear(); change([], new Set(board.ours().map(e => e.id))); };
  const off = board.watch(seen);
  const maths = {
    get state() { return state; }, graphs: plays,
    /** Turning it off takes the answers away; turning it on brings them back. */
    setOn(v) { if (v === state.on) return; tell({ on: v, lines: v ? state.lines : [] }); if (v) again(); else { clearTimeout(timer); wipe(); } },
    setDegrees(v) { tell({ degrees: v }); if (state.on) again(); },
    /** Teaches the reader what the selected strokes are. */
    teach(label) { const els = chosen(); label = label.trim(); if (!els.length || !label) return false; reader.teach(label, scaled(els)); keep(KEY, reader.exportSamples()); tell({ taught: Object.keys(reader.exportSamples()) }); again(); return true; },
    forget() { reader.forget(); writer.forget(); keep(KEY, {}); keep(HAND, {}); tell({ taught: [], hand: [] }); if (state.on) again(); },
    refresh: again,
    stop() { hurry(); dead = true; clearTimeout(timer); clearTimeout(pen); off(); },
  };
  seen(); return maths;
}
export { mountPanel } from './panel.js';
export { addStyle, setHTML } from './dom.js';
