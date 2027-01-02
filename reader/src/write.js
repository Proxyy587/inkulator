// Turns an answer tree back into pen strokes, in the person's own handwriting where we have it.
import { bounds } from './features.js';
import { even } from './segment.js';
import { GLYPHS, EXTRA, curve } from './font.js';

const FLAT = '-=+÷±→≈≠<>≤≥×·', LOW = 'ypgqjβμ', KEEP = 6;
// How tall people write each symbol, when a digit is 100 tall.
const tall = l => l === '·' || l === '.' ? 3 : l === '-' ? 6 : 'acemnrsuvwxzoαγεσωπμ∞'.includes(l) ? 64 : l === '×' ? 50 : '=≈'.includes(l) ? 32 : '+±≠<>'.includes(l) ? 58 : '≤≥÷'.includes(l) ? 66 : l === ',' ? 24 : l === '°' ? 46 : l === "'" ? 34 : l === 't' ? 84 : l === 'i' ? 86 : l === '→' ? 30 : '()[]|'.includes(l) ? 118 : 100;
const wide = l => '-=≈'.includes(l) ? 52 : l === '→' ? 80 : Infinity;
const random = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const hash = s => { let h = 7; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h; };
const move = (g, dx, dy) => g.map(s => s.map(p => [p[0] + dx, p[1] + dy]));
const map = (g, f) => g.map(s => s.map(f));
const right = b => b.x + b.w, low = b => b.y + b.h, middle = a => [...a].sort((p, q) => p - q)[a.length >> 1];
const overlap = (a, b, pad = 0) => a.x < right(b) + pad && right(a) > b.x - pad && a.y < low(b) + pad && low(a) > b.y - pad;
const boxOf = g => bounds(g);

/** judge(label, strokes) says how clearly strokes show that symbol, 0 to 1, or null if it cannot tell. Samples that are hard to read are then never used. */
export function createWriter({ samples = {}, judge = null } = {}) {
  const marks = new WeakMap(), clear = (l, g) => { if (!judge) return 1; if (!marks.has(g)) marks.set(g, judge(l, g) ?? 1); return marks.get(g); };
  let free = 0;    // 0 writes evenly, 1 as loosely as people do
  let neat = null; // symbols to draw with the clean starter shapes, or true for all
  /** The person's own samples of a symbol that anyone could read, the clearest first. */
  const good = l => neat === true || neat?.has(l) ? [] : (mine.get(l) ?? []).filter(g => clear(l, g) >= (free && l !== '1' ? .6 : .85)).sort((a, b) => clear(l, b) - clear(l, a)).slice(0, free ? 5 : 2);
  const mine = new Map(), seen = new Map(), written = new Map();
  let lean = 0;

  // ---- The person's own symbols ----
  function add(label, strokes) {
    // A symbol from a slanted line is kept at the angle at which it is easiest to read.
    if (judge && !FLAT.includes(label)) { let top = clear(label, strokes) + .02; const from = strokes; for (const a of [-.2, -.1, .1, .2]) { const g = map(from, p => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)]), c = clear(label, g); if (c > top) { top = c; strokes = g; } } }
    const b = boxOf(strokes), k = 100 / Math.max(b.w, b.h, 1e-6);
    if (b.w + b.h === 0) return;
    const list = mine.get(label) ?? []; list.push(strokes.map(s => even(s, Math.min(40, Math.max(2, s.length))).map(p => [+((p[0] - b.x) * k).toFixed(1), +((p[1] - b.y) * k).toFixed(1)])));
    mine.set(label, list.length > KEEP && judge ? [...list].sort((a, b) => clear(label, b) - clear(label, a)).slice(0, KEEP) : list.slice(-KEEP)); tilt(); return list.at(-1);
  }
  function tilt() {
    // How far do their upright lines lean?
    const up = [...(mine.get('1') ?? [])].filter(g => g.length === 1).map(([s]) => { const t = s[0], e = s.at(-1); return Math.abs(e[1] - t[1]) > 60 ? (t[0] - e[0]) / (e[1] - t[1]) : 0; });
    lean = up.length ? Math.max(-.3, Math.min(.3, middle(up))) : 0;
  }
  /** Remembers how this person writes, from symbols the reader is sure about. Nothing leaves the device. */
  function learn(symbols, strokes, finals = new Map()) {
    const pts = i => (strokes[i].points ?? strokes[i]).map(p => Array.isArray(p) ? p : [p.x, p.y]);
    let n = 0;
    const drop = r => { const l = (mine.get(r.label) ?? []).filter(g => g !== r.sample); l.length ? mine.set(r.label, l) : mine.delete(r.label); r.keys.forEach(k => seen.delete(k)); tilt(); };
    for (const s of symbols) {
      const label = finals.get(s.ids?.join()) ?? s.label, known = label in GLYPHS || label in EXTRA;
      const g = s.strokes.map(pts).filter(q => q.length), keys = g.map(q => q.length + ':' + q[0].map(Math.round) + ':' + q.at(-1).map(Math.round));
      // Half a "+" looks like a "1". If this ink now means something else, forget what it seemed to be.
      const old = new Set(keys.map(k => seen.get(k)).filter(Boolean)); let same = false;
      for (const r of old) if (r.label === label && r.keys.length === keys.length && r.keys.every(k => keys.includes(k))) same = true; else drop(r);
      if (same || !g.length) continue;
      // Lines and roofs change size with what they hold, so those are always drawn fresh.
      if ('√∫∑∏.·'.includes(label) || (label === '-' && s.box.w > 0 && s.box.h > .3 * s.box.w) || (label !== s.label && !(s.alternatives ?? []).some(a => a.label === label && a.confidence > .3) && known)) continue;
      if (s.confidence < (known ? .85 : .5)) continue;
      const sample = add(label, g); if (sample) { const r = { label, sample, keys }; keys.forEach(k => seen.set(k, r)); n++; }
    }
    return n;
  }

  // ---- One symbol ----
  const has = l => good(l).length > 0;
  /** Shapes the person never wrote, built from ones they did: C from c, = from two dashes. */
  function borrowed(l, pick) {
    const from = f => has(f) ? pick(good(f)) : null, dash = () => from('-');
    if (l === '×') return from('x'); if ('CKPSUVWXYZ'.includes(l) && has(l.toLowerCase()) && !'PY'.includes(l)) return from(l.toLowerCase());
    if (l === 'o') { const z = from('0'); return z?.length === 1 ? z : null; }
    if (l === '=' && has('-')) return [...dash(), ...move(dash(), 0, 55)];
    if ((l === '≤' || l === '≥') && has(l === '≤' ? '<' : '>') && has('-')) { const a = from(l === '≤' ? '<' : '>'), b = boxOf(a), d = dash(), k = b.w / 100; return [...a, ...move(map(d, p => [p[0] * k, p[1] * k]), 0, b.h + 18)]; }
    if (l === '±' && has('+') && has('-')) { const a = from('+'), b = boxOf(a); return [...a, ...move(map(dash(), p => [p[0] * b.w / 100, p[1] * b.w / 100]), 0, b.h + 16)]; }
    return null;
  }
  const drawable = l => has(l) || l in GLYPHS || l in EXTRA || (l === '×' && 'x' in GLYPHS);
  function shape(l, rnd) {
    const pick = a => a[Math.floor(rnd() * a.length)];
    let g = has(l) ? pick(good(l)) : borrowed(l, pick);
    if (!g) {
      const list = (GLYPHS[l] ?? EXTRA[l] ?? (l === '×' ? GLYPHS.x : null));
      if (!list) throw new Error('no shape for ' + l); const first = l === '1' ? 1 : 0, spec = free && !(neat === true || neat?.has(l)) ? pick(l === '1' ? [list[1], list[1], list[3] ?? list[1]] : list.slice(0, 3)) : list[first];
      const wob = () => (rnd() - .5) * (4 + 5 * free * (FLAT.includes(l) ? .6 : 1));
      g = spec.split('|').map(s => curve(s.split(' ').map(t => { const [x, y] = t.replace('!', '').split(',').map(Number); return [x + wob(), y + wob(), t.endsWith('!')]; })));
      if (!FLAT.includes(l)) g = map(g, p => [p[0] - lean * p[1], p[1]]);
    }
    if (free) {
      // Nobody writes the same symbol twice: a little turn, slant and stretch each time, and a slow drift along the line.
      const n = () => (rnd() + rnd() - 1), b = boxOf(g), a = n() * .07 * free, s = n() * .1 * free, w = 1 + n() * .12 * free, big = Math.max(b.w, b.h, 1), p1 = rnd() * 6.3, p2 = rnd() * 6.3, d = .012 * free * big, flat = FLAT.includes(l), mx = b.x + b.w / 2, my = b.y + b.h / 2;
      g = g.map(q => { const t = flat ? n() * .05 * free : 0; return q.map(([x, y]) => { const u = (x - mx) * w - (flat ? 0 : s * (y - my)), v = y - my, z = a + t; return [mx + u * Math.cos(z) - v * Math.sin(z) + d * Math.sin(v / big * 5 + p1), my + u * Math.sin(z) + v * Math.cos(z) + d * Math.sin(u / big * 5 + p2)]; }); });
    }
    return g;
  }
  function symbol(l, size, rnd, height) {
    const g = shape(l, rnd), b = boxOf(g), H = (height ?? tall(l) * size), k0 = '-→'.includes(l) ? wide(l) * size / Math.max(b.w, 1) : Math.min(H / Math.max(b.h, 1), '=≈'.includes(l) ? wide(l) * size / Math.max(b.w, 1) : Infinity), k = k0 * (.97 - .05 * free + (.06 + .1 * free) * rnd());
    if (l === '.' || l === '·') return [[[0, l === '.' ? -2 * size : -34 * size], [1.5 * size, l === '.' ? -1 * size : -33 * size]]];
    const h = b.h * k, lift = (rnd() - .5) * (4 + 6 * free) * size, top = FLAT.includes(l) ? -36 * size - h / 2 : height ? 0 : LOW.includes(l) ? -h * .66 : '()[]|'.includes(l) ? -h * .88 : l === ',' ? -6 * size : l === '°' ? -h - 26 * size : -h;
    return map(g, p => [(p[0] - b.x) * k, (p[1] - b.y) * k + top + lift]);
  }

  // ---- Laying things out. Every piece sits on a writing line at y = 0. ----
  const word = (letters, size, rnd, gap) => { const out = []; let x = 0; for (const l of letters) { const g = symbol(l, size, rnd), b = boxOf(g); out.push(...move(g, x - b.x, 0)); x += b.w + gap * size * (.85 + .3 * rnd()); } return out; };
  function row(items, size, rnd) {
    const out = []; let x = 0, before = null;
    items.forEach((it, i) => {
      const g = piece(it, size, rnd); if (!g.length) return; const b = boxOf(g), l = it.type === 'symbol' ? it.label : '', sign = FLAT.includes(l) && l && !(l === '-' && (!before || (before.type === 'symbol' && FLAT.includes(before.label)))), was = before?.type === 'symbol' && FLAT.includes(before.label) && !(before.sole);
      const gap = !before ? 0 : l === ',' ? 14 : l === '·' || before.label === '·' ? 17 : sign || was ? 26 : before.label === ',' ? 60 : before.type === 'function' ? 16 : 17;
      out.push(...move(g, x + gap * size - b.x, 0)); x += gap * size + b.w; before = l === '-' && !sign ? { type: 'symbol', label: '-', sole: true } : it;
    });
    return out;
  }
  function piece(t, size, rnd) {
    switch (t.type) {
      case 'row': return row(t.items, size, rnd);
      case 'number': return word(t.value, size, rnd, 15);
      case 'symbol': return symbol(t.label, size, rnd);
      case 'function': return word(t.name, size, rnd, 13);
      case 'frac': {
        const s = size * (size < .7 ? .95 : .82), a = piece(t.top, s, rnd), b = piece(t.bottom, s, rnd), A = boxOf(a), B = boxOf(b), w = Math.max(A.w, B.w, 30 * size) + 22 * size, y = -36 * size, gap = 15 * size, tip = () => (rnd() - .5) * 4 * size;
        return [...move(a, (w - A.w) / 2 - A.x, y - gap - low(A)), curve([[0, y + tip()], [w / 2, y + tip() / 2], [w, y + tip()]]), ...move(b, (w - B.w) / 2 - B.x, y + gap - B.y)];
      }
      case 'root': {
        const a = piece(t.inside, size * .95, rnd), A = boxOf(a), top = A.y - 14 * size, bot = Math.max(low(A), 0) + 2 * size, h = bot - top, hook = 38 * size, end = hook + A.w + 20 * size;
        const s = curve([[0, top + h * .56], [hook * .25, top + h * .5, true], [hook * .55, bot, true], [hook, top, true], [(hook + end) / 2, top - 1 * size], [end, top + 1 * size]]), out = [s, ...move(a, hook + 9 * size - A.x, 0)];
        if (t.index) { const n = piece(t.index, size * .42, rnd), N = boxOf(n); out.push(...move(n, hook * .42 - right(N), top + h * .4 - low(N))); } return out;
      }
      case 'matrix': {
        const s = size * (size < .7 ? .95 : .86), cells = t.rows.map(r => r.map(c => piece(c, s, rnd))), B = cells.map(r => r.map(boxOf)), cols = cells[0].map((_, j) => Math.max(...B.map(r => r[j].w))), out = []; let y = 0;
        cells.forEach((r, i) => { const top = Math.min(-60 * s, ...B[i].map(b => b.y)), end = Math.max(0, ...B[i].map(low)); if (i) y += 34 * size - top; let x = 0; r.forEach((g, j) => { out.push(...move(g, x + (cols[j] - B[i][j].w) / 2 - B[i][j].x, y)); x += cols[j] + 62 * size; }); y += end; });
        const A = boxOf(out), h = A.h + 30 * size, side = (l, left) => { const g = symbol(l, size, rnd, h), b = boxOf(g), w = l === '|' ? Math.min(b.w, 5 * size) : 20 * size, k = w / Math.max(b.w, 1e-6), ky = h / Math.max(b.h, 1e-6); return map(g, p => [(p[0] - b.x) * k + (left ? A.x - 16 * size - w : right(A) + 16 * size), (p[1] - b.y) * ky + A.y - 15 * size]); };
        const all = [...side(t.open, true), ...out, ...side(t.close, false)]; return move(all, 0, -36 * size - A.y - A.h / 2);
      }
      case 'group': {
        const a = piece(t.inside, size, rnd), A = boxOf(a), far = t.open === '|' ? 14 * size : 0, top = Math.min(A.y, -72 * size) - 9 * size - far, h = Math.max(low(A), 0) + 11 * size + far - top;      // bars must not look like 1s
        const o = symbol(t.open, size, rnd, h), c = symbol(t.close, size, rnd, h), O = boxOf(o), C = boxOf(c), thin = (g, b) => { const most = 34 * size, k = Math.min(1, most / Math.max(b.w, 1e-6)); return map(g, p => [(p[0] - b.x) * k, p[1] - b.y]); }, ow = Math.min(O.w, 34 * size);
        return [...move(thin(o, O), 0, top), ...move(a, ow + 13 * size - A.x, 0), ...move(thin(c, C), ow + 26 * size + A.w, top)];
      }
      case 'power': {
        const g = piece(t.base, size, rnd), B = boxOf(g), small = Math.max(.34, size * .56), out = [...g], up = t.base.type === 'symbol' && tall(t.base.label) < 80 ? 48 : t.base.type === 'group' ? null : 62;
        if (t.sup) { const s = piece(t.sup, small, rnd), S = boxOf(s); out.push(...move(s, right(B) + 7 * size - S.x, up === null ? B.y + 24 * size : -up * size)); }
        if (t.sub) { const s = piece(t.sub, small, rnd), S = boxOf(s); out.push(...move(s, right(B) + 6 * size - S.x, 28 * size)); }
        return out;
      }
      case 'prime': { const g = piece(t.base, size, rnd), B = boxOf(g); for (let i = 0; i < t.count; i++) g.push(...move(symbol("'", size, rnd, 28 * size), right(B) + (6 + 13 * i) * size, B.y - 4 * size)); return g; }
      case 'big': {
        const g = t.name === 'lim' ? word('lim', size, rnd, 11) : symbol(t.name, size, rnd, (t.name === '∫' ? 150 : 110) * size), b0 = boxOf(g), sign = t.name === 'lim' ? g : move(g, 0, -36 * size - b0.y - b0.h / 2), B = boxOf(sign), out = [...sign], s = size * .5;
        if (t.below) { const a = piece(t.below, s, rnd), A = boxOf(a); out.push(...move(a, t.name === '∫' ? right(B) + 4 * size - A.x : B.x + B.w / 2 - A.x - A.w / 2, low(B) + 14 * size - (t.name === '∫' ? A.h * .6 : 0) - A.y)); }
        if (t.above) { const a = piece(t.above, s, rnd), A = boxOf(a); out.push(...move(a, t.name === '∫' ? right(B) + 6 * size - A.x : B.x + B.w / 2 - A.x - A.w / 2, B.y - 14 * size + (t.name === '∫' ? A.h * .6 : 0) - low(A))); } return out;
      }
    }
    throw new Error('cannot write ' + t.type);
  }
  const can = t => { if (Array.isArray(t)) return t.every(can); if (!t || typeof t !== 'object') return true; const l = t.type === 'symbol' ? [t.label] : t.type === 'number' ? [...t.value] : t.type === 'function' ? [...t.name] : t.type === 'group' || t.type === 'matrix' ? [t.open, t.close] : []; return l.every(drawable) && ['items', 'top', 'bottom', 'inside', 'index', 'base', 'sup', 'sub', 'below', 'above', 'rows'].every(k => can(t[k])); };

  /** `plain` draws every symbol (true) or a Set of them with clean starter shapes. */
  /** Pen strokes for a tree. x is the left edge, y the writing line, size the height of a digit. Null if a symbol has no known shape. */
  function draw(tree, { x = 0, y = 0, size = 60, seed = 1, plain = null, loose = 0 } = {}) {
    if (!can(tree)) return null; neat = plain; free = loose; let g; try { g = piece(tree, 1, random(seed)); } finally { neat = null; free = 0; } const k = size / 100, b = boxOf(g); return map(g, p => [(p[0] - b.x) * k + x, p[1] * k + y]);
  }

  /** How big does this person write, and where is their writing line? */
  function hand(line, symbols) {
    const inside = symbols.filter(s => overlap(s.box, line.box)), tops = line.tree.items.map(t => t.type === 'power' || t.type === 'prime' ? t.base : t).filter(t => t.box && (t.type === 'number' || (t.type === 'symbol' && !FLAT.includes(t.label) && !"√∫∑∏.,'".includes(t.label) && !LOW.includes(t.label))));
    const all = inside.filter(s => /^[0-9a-z]$/.test(s.label) && !LOW.includes(s.label)).map(s => s.box.h / tall(s.label) * 100), size = middle(tops.length ? tops.map(t => t.box.h / tall(t.type === 'number' ? '1' : t.label) * 100) : all.length ? all.map(h => h / .82) : [60]);
    const signs = line.tree.items.filter(t => t.box && t.type === 'symbol' && '=+-'.includes(t.label)), mid = signs.length ? middle(signs.map(t => t.box.y + t.box.h / 2)) : line.box.y + line.box.h / 2;
    return { size: Math.max(16, Math.min(160, size)), y: tops.length ? middle(tops.map(t => low(t.box))) : mid + .36 * Math.max(16, Math.min(160, size)) };
  }

  /**
   * Writes every answer beside its line, or below it when there is no room. page is what understand() returned, solved what solve() returned.
   * Returns one { strokes, box } or null per line. An answer stays exactly as written until its line or its answer changes.
   */
  function answers(page, solved, { width = Infinity, height = Infinity, left = 0, avoid = [], view = null } = {}) {
    const used = new Set(), out = [], ink = [...page.symbols.map(s => s.box), ...avoid], taken = [];
    page.lines.forEach((line, i) => {
      const a = solved[i]; if (!a?.answers.length || a.kind === 'check') { out.push(null); return; }
      const asked = line.tree.items.at(-1)?.label === '=', list = [];
      a.answers.forEach((z, k) => { if (k) list.push({ type: 'symbol', label: ',' }); list.push(...z.tree.items); });
      const tree = { type: 'row', items: list }, key = [line.text, a.answers.map(z => z.text).join(), ...[line.box.x, line.box.y, line.box.w].map(v => Math.round(v / 3)), width, height].join('|'), clear = b => right(b) <= width && low(b) <= height && b.x >= left && b.y >= 0 && ![...ink, ...taken].some(o => overlap(b, o, 5));
      let r = written.get(key); if (r && !clear(r.box)) r = null;
      if (!r && can(tree)) {
        const { size, y } = hand(line, page.symbols), apart = ['solutions', 'range'].includes(a.kind) && !asked, g = draw(tree, { size, seed: hash(line.text + a.answers.map(z => z.text)) });
        const at = (x, y, k = 1) => { const s = map(g, p => [p[0] * k + x, p[1] * k + y]); return { strokes: s, box: boxOf(s) }; }, b = boxOf(g), start = right(line.box) + (apart ? .95 : .3) * size;
        const tries = [1, .85, .7].map(k => () => at(start, y, k));
        // Several answers can also stand on top of each other.
        const pile = k => { const parts = a.answers.map((z, j) => draw(z.tree, { size: size * k, seed: hash(line.text + j) })), B = parts.map(boxOf), h = B.reduce((t, b) => t + b.h, 0) + (B.length - 1) * .35 * size * k; let top = y - .36 * size - h / 2; const s = parts.flatMap((p, j) => { const m = move(p, start - B[j].x, top - B[j].y); top += B[j].h + .35 * size * k; return m; }); return { strokes: s, box: boxOf(s) }; };
        if (a.answers.length > 1 && a.answers.length < 5) tries.push(...[.8, .62].map(k => () => pile(k)));
        tries.push(() => at(start, y, .55));
        for (const k of [1, .8, .62]) for (const x of [line.box.x + .4 * size, line.box.x, left + 12]) for (const d of [.35, .8, 1.4]) tries.push(() => at(x, low(line.box) + d * size - b.y * k, k));
        // Or further right, past whatever stands in the way.
        for (const k of [1, .85, .7]) tries.push(() => { let t = at(start, y, k); for (let n = 0; n < 12; n++) { const hit = [...ink, ...taken].filter(o => overlap(t.box, o, 5)); if (!hit.length) break; t = at(Math.max(...hit.map(right)) + .5 * size - b.x * k, y, k); } return t; });
        // First somewhere the person can see it now, then anywhere that is free.
        const seen = b => b.x >= view.x && b.y >= view.y && right(b) <= right(view) && low(b) <= low(view), spots = tries.map(f => f()).filter(t => clear(t.box)); r = (view && spots.find(t => seen(t.box))) || spots[0] || r;
      }
      if (r) { used.add(key); written.set(key, r); taken.push(r.box); } out.push(r ?? null);
    });
    for (const k of written.keys()) if (!used.has(k)) written.delete(k);
    return out;
  }

  const api = {
    learn, draw, answers, hand,
    /** Symbols it can already write in this person's hand. */
    get known() { return [...mine.keys()]; },
    exportSamples: () => Object.fromEntries(mine),
    importSamples(all) { for (const [l, list] of Object.entries(all)) for (const g of list) add(l, g); return api; },
    forget() { mine.clear(); seen.clear(); written.clear(); lean = 0; },
  };
  return api.importSamples(samples);
}
