// Pictures for the website, drawn by running the real engine on the sample ink. Nothing here is faked by hand.
import { readFileSync } from 'node:fs'; import { createReader, createWriter, solve, curves, sketch, finalLabels } from '../dist/index.js';
export const samples = JSON.parse(readFileSync(new URL('src/samples.json', import.meta.url))); const reader = createReader();
const n = v => +v.toFixed(1), esc = s => String(s).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
const box = s => { const p = s.flat(), x = p.map(q => q[0]), y = p.map(q => q[1]), a = Math.min(...x), b = Math.min(...y); return { x: a, y: b, w: Math.max(...x) - a, h: Math.max(...y) - b }; };
export const line = (s, cls, extra = '') => s.map(p => p.length < 2 || p.every(q => Math.hypot(q[0] - p[0][0], q[1] - p[0][1]) < 1.5) ? `<circle class="${cls} dot" cx="${n(p[0][0])}" cy="${n(p[0][1])}" r="2.3"/>` : `<polyline class="${cls}" points="${p.map(q => n(q[0]) + ',' + n(q[1])).join(' ')}"${extra} pathLength="1"/>`).join('');
const svg = (w, h, inner, label, pad = 14) => `<svg viewBox="${-pad} ${-pad} ${n(w + 2 * pad)} ${n(h + 2 * pad)}" role="img" aria-label="${label}">${inner}</svg>`;
export const page = k => { const s = samples[k].strokes, p = reader.understand(s), final = new Map(p.lines.flatMap(l => finalLabels(l.tree)).map(f => [f.ids.join(), f.label])); for (const q of p.symbols) q.label = final.get(q.ids.join()) ?? q.label; return p; };
const shown = l => l === '-' ? '−' : l;

/** Every point the pen reported. */
export const dots = k => { const s = samples[k].strokes, b = box(s); return svg(b.w, b.h, line(s, 'faint') + s.flat().map(p => `<circle class="point" cx="${n(p[0])}" cy="${n(p[1])}" r="1.5"/>`).join(''), 'The pen lines as a row of points'); };
/** Which strokes belong together, and what each group says. */
export const symbols = k => { const s = samples[k].strokes, p = page(k), b = box(s); return svg(b.w, b.h + 26, line(s, 'ink') + p.symbols.map((q, i) => { const c = q.box; return `<g class="found" style="--i:${i}"><rect x="${n(c.x - 4)}" y="${n(c.y - 4)}" width="${n(c.w + 8)}" height="${n(c.h + 8)}" rx="4"/></g>`; }).join('') + p.symbols.map((q, i) => `<text class="tag found" style="--i:${i}" x="${n(q.label === '√' ? q.box.x + 12 : q.box.x + q.box.w / 2)}" y="${n(b.h + 22)}">${esc(q.label === '√' ? '√' : shown(q.label))}</text>`).join(''), 'Boxes around each symbol that was found'); };
export const count = k => ({ points: samples[k].strokes.flat().length, strokes: samples[k].strokes.length, symbols: page(k).symbols.length });

/** The meaning as a family tree. */
export function tree(k) {
  const NAMES = { frac: 'fraction', root: 'root', power: 'power', group: 'brackets', big: 'sum', matrix: 'matrix', row: 'line' };
  const kids = t => t.type === 'row' ? t.items : t.type === 'frac' ? [t.top, t.bottom] : t.type === 'root' ? [t.inside] : t.type === 'power' ? [t.base, t.sup] : t.type === 'group' ? [t.inside] : [];
  const node = t => { if (t.type === 'row' && t.items.length === 1) return node(t.items[0]); const c = kids(t).filter(Boolean).map(node); return { text: t.type === 'number' ? t.value : t.type === 'symbol' ? shown(t.label) : NAMES[t.type] ?? t.name, leaf: !c.length, c }; };
  let x = 0, deep = 0; const W = 62, H = 62, place = (t, d) => { deep = Math.max(deep, d); t.y = d * H; if (t.leaf) { t.x = x; x += W; } else { t.c.forEach(q => place(q, d + 1)); t.x = (t.c[0].x + t.c.at(-1).x) / 2; } return t; }; const root = place(node(page(k).lines[0].tree), 0); let links = '', nodes = '', i = 0;
  const walk = t => { const w = t.leaf ? 34 : t.text.length * 8.6 + 22; for (const c of t.c) links += `<path class="link" style="--i:${i}" d="M${n(t.x)} ${t.y + 15}C${n(t.x)} ${t.y + 40} ${n(c.x)} ${c.y - 40} ${n(c.x)} ${c.y - 16}"/>`; nodes += `<g class="node${t.leaf ? ' leaf' : ''}" style="--i:${i++}" transform="translate(${n(t.x)},${t.y})"><rect x="${n(-w / 2)}" y="-16" width="${n(w)}" height="32" rx="${t.leaf ? 16 : 6}"/><text y="5.5">${esc(t.text)}</text></g>`; t.c.forEach(walk); }; walk(root);
  return svg(x - W, deep * H, links + nodes, 'The line as a tree: a root and a power, added', 34);
}
/** Ink with the engine's own answer, written in that person's hand. */
export function answered(keys, gap = 60) {
  const writer = createWriter(); let y = 0, all = '', wide = 0; const placed = keys.map(k => { const s = samples[k].strokes, b = box(s), o = { k, s: s.map(p => p.map(q => [q[0] + 2000, q[1] + 2000 + y])) }; y += b.h + gap; return o; }), strokes = placed.flatMap(p => p.s), pg = reader.understand(strokes), said = solve(pg.lines); writer.learn(pg.symbols, strokes); const ans = writer.answers(pg, said); let i = 0;
  const shift = s => s.map(p => p.map(q => [q[0] - 2000, q[1] - 2000])); all += line(shift(strokes), 'ink'); for (const a of ans) if (a) for (const p of shift(a.strokes)) all += line([p], 'answer', ` style="--i:${i++}"`); const b = box([...strokes, ...ans.filter(Boolean).flatMap(a => a.strokes)]); wide = b.x + b.w - 2000;
  return { svg: svg(wide, b.y + b.h - 2000, all, pg.lines.map((l, j) => l.text + (said[j]?.answers.length ? ', answer ' + said[j].answers.map(z => z.text).join(' or ') : '')).join('; ')), w: wide, h: b.y + b.h - 2000, texts: pg.lines.map((l, j) => [l.text, said[j]?.answers.map(z => z.text).join(', ')]) };
}
/** A graph of one or more samples. */
export function graph(keys, w = 420, h = 300) { const lines = keys.map(k => page(k).lines[0]), q = sketch(curves(lines), { x: 0, y: 0, w, h, writer: createWriter(), size: 14 }); const L = (s, c, extra) => s.map(p => `<polyline class="${c}" points="${p.map(q => n(q[0]) + ',' + n(q[1])).join(' ')}"${extra ?? ''}/>`).join(''); return svg(w, h, L(q.grid, 'grid') + L(q.axes, 'axis') + q.ticks.map(t => t.strokes ? L(t.strokes, 'tick') : '').join('') + q.curves.map((c, i) => c ? L(c.strokes, 'curve c' + i, ' pathLength="1"') : '').join('') + q.points.map(p => `<circle class="key" cx="${n(p.px)}" cy="${n(p.py)}" r="4.500"/>`).join(''), 'Graph of ' + lines.map(l => l.text).join(' and '), 2).replaceAll('4.500', '4.5'); }
/** What the model thinks one symbol is. */
export const guesses = (k, i) => reader.classify(page(k).symbols[i].strokes.map(j => samples[k].strokes[j])).slice(0, 4);
