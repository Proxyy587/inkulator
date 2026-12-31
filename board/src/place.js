// Where an answer goes: right after the "=" (or "?"), level with it, and never on top of anything.
import { boxOf } from './index.js';

/** Long strokes as a row of small boxes, so free space beside a slanted line counts as free. */
export function chunks(points, step) {
  const out = []; let part = [points[0]], from = points[0];
  const push = () => { const b = boxOf(part); out.push(b); };
  for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let j = 1; j <= n; j++) { const p = [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]; part.push(p); if (Math.hypot(p[0] - from[0], p[1] - from[1]) >= step) { push(); part = [p]; from = p; } } }
  if (part.length > 1 || !out.length) push(); return out;
}
const hit = (a, b, m) => a.x < b.x + b.w + m && a.x + a.w > b.x - m && a.y < b.y + b.h + m && a.y + a.h > b.y - m;

/** How the line climbs, from where its symbols sit. Below 5 degrees counts as level. */
export function climb(spots, size) {
  const n = spots.length; if (n < 2) return 0; const mx = spots.reduce((t, p) => t + p[0], 0) / n, my = spots.reduce((t, p) => t + p[1], 0) / n; let xx = 0, xy = 0; for (const [x, y] of spots) { xx += (x - mx) ** 2; xy += (x - mx) * (y - my); }
  if (Math.sqrt(xx / n) < .6 * size) return 0; const a = Math.atan(xy / xx); return Math.abs(a) < Math.PI / 36 ? 0 : Math.max(-.7, Math.min(.7, a));
}

/**
 * line: { spots: centres of its symbols, end: centre of the last one, right, left, bottom }. draw(k) and parts(k) give strokes with the writing line at y = 0.
 * full: boxes to keep clear of. sight: what the person can see. Returns strokes, or null if there is no room anywhere near.
 */
export function place(line, { size, asked, apart, draw, parts, full, sight }) {
  const tilt = climb(line.spots, size), lean = Math.max(-.09, Math.min(.09, tilt * .4)), c = Math.cos(lean), s = Math.sin(lean), start = line.right + (apart ? .9 : .32) * size;
  const mid = asked || !tilt ? line.end[1] : line.end[1] * .5 + .5 * (line.spots.reduce((t, p) => t + p[1], 0) / line.spots.length + Math.tan(tilt) * (line.end[0] - line.spots.reduce((t, p) => t + p[0], 0) / line.spots.length)), y = mid + Math.tan(tilt) * (start - line.end[0]);
  const near = full.filter(b => b.x < line.right + 40 * size && b.x + b.w > line.left - 2 * size && b.y < line.bottom + 8 * size && b.y + b.h > y - 9 * size);
  const beside = (g, k) => { const h = .47 * size * k; return g.map(l => l.map(([a, b]) => [start + a * c - (b + h) * s, y + a * s + (b + h) * c])); };
  const pile = k => { const p = parts(k), B = p.map(g => boxOf(g.flat())), gap = .35 * size * k, h = B.reduce((t, b) => t + b.h, 0) + gap * (B.length - 1); let top = y - h / 2; return p.flatMap((g, i) => { const m = g.map(l => l.map(([a, b]) => [start + a - B[i].x, b - B[i].y + top])); top += B[i].h + gap; return m; }); };
  const below = (k, d) => { const g = draw(k), b = boxOf(g.flat()); return g.map(l => l.map(([a, v]) => [line.left + a, v - b.y + line.bottom + d * size])); };
  const tries = [1, .85, .7].map(k => () => beside(draw(k), k)); if (parts) tries.push(() => pile(.8), () => pile(.62)); tries.push(() => beside(draw(.55), .55)); for (const k of [1, .75]) for (const d of [.4, .9, 1.5]) tries.push(() => below(k, d));
  let first = null;
  for (const t of tries) { const g = t(), b = boxOf(g.flat()), close = near.filter(o => hit(b, o, .1 * size)); if (close.length && g.some(l => chunks(l, .3 * size).some(q => close.some(o => hit(q, o, .1 * size))))) continue; const r = { strokes: g, box: b }; if (!sight || (b.x >= sight.x && b.y >= sight.y && b.x + b.w <= sight.x + sight.w && b.y + b.h <= sight.y + sight.h)) return r; first ??= r; }
  return first;
}

/** Question marks: a hook with a dot under it. Returns the other strokes, and the marks. */
export function questions(strokes) {
  const box = strokes.map(s => boxOf(s.points)), dim = box.map(b => Math.max(b.w, b.h)), used = new Set(), marks = [];
  strokes.forEach((s, i) => {
    const b = box[i], p = s.points; if (p.length < 5 || b.h < b.w * .8 || b.w < .2 * b.h) return; const a = p[0], z = p.at(-1), q = p[Math.floor(p.length * .8)], top = p.reduce((m, v) => v[1] < m[1] ? v : m), far = p.reduce((m, v) => v[0] > m[0] ? v : m);
    // Starts at the left, goes over the top and round the right, then straight down at the end.
    if (a[0] > b.x + .45 * b.w || a[1] > b.y + .55 * b.h || far[1] > b.y + .7 * b.h || z[1] < b.y + .9 * b.h || z[0] > b.x + .85 * b.w || top[1] > a[1] || z[1] - q[1] < Math.abs(z[0] - q[0])) return;
    const j = box.findIndex((d, k) => k !== i && !used.has(k) && dim[k] < .22 * b.h && d.y > b.y + b.h - .05 * b.h && d.y < b.y + 1.6 * b.h && Math.abs(d.x + d.w / 2 - z[0]) < .3 * b.h); if (j < 0) return;
    used.add(i); used.add(j); marks.push({ ids: [s.id, strokes[j].id], box: boxOf([...p, ...strokes[j].points]) });
  });
  return { rest: marks.length ? strokes.filter((_, i) => !used.has(i)) : strokes, marks };
}

/** Cuts a long piece of writing into lines, so that only the line being written is read again. Things that may belong together, such as a fraction, stay together. */
export function pieces(strokes) {
  if (strokes.length < 13) return [strokes];
  const box = strokes.map(s => boxOf(s.points)), dim = box.map(b => Math.max(b.w, b.h)), solid = dim.filter(d => d > 4).sort((a, b) => a - b), usual = solid[Math.floor(solid.length * .6)] ?? 20, root = strokes.map((_, i) => i), find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  const flat = box.map((b, i) => b.w > .7 * usual && b.h < .4 * b.w), over = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  // The two bars of "=" and the bar of "+" hold nothing above or below them.
  const bar = box.map((b, i) => flat[i] && !box.some((o, j) => j !== i && over(b, o) > .5 * Math.min(b.w, o.w) && ((flat[j] && Math.abs(o.y + o.h / 2 - b.y - b.h / 2) < .6 * usual && o.w < 1.8 * b.w && b.w < 1.8 * o.w) || (o.y < b.y && o.y + o.h > b.y + b.h && o.h > .3 * b.w))));
  for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length; j++) {
    const a = box[i], b = box[j], dx = Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w), dy = Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h), small = Math.min(dim[i], dim[j]) < .6 * usual;
    if ((dx < 1.7 * usual && dy < (small ? .25 : .08) * usual) || (dx < .1 * usual && dy < (bar[i] || bar[j] ? .9 : small ? .8 : .2) * usual)) root[find(i)] = find(j);
  }
  const parts = new Map(); strokes.forEach((s, i) => { const r = find(i); (parts.get(r) ?? parts.set(r, []).get(r)).push(i); }); const lists = [...parts.values()].map(l => ({ l, b: boxOf(l.flatMap(i => [[box[i].x, box[i].y], [box[i].x + box[i].w, box[i].y + box[i].h]])) })).sort((a, b) => b.l.length - a.l.length);
  // One or two loose strokes go to whatever is nearest.
  const main = lists.filter(p => p.l.length > 2); if (main.length < 2) return [strokes];
  for (const p of lists) if (p.l.length < 3) { const far = q => Math.max(0, q.b.x - p.b.x - p.b.w, p.b.x - q.b.x - q.b.w) + 2 * Math.max(0, q.b.y - p.b.y - p.b.h, p.b.y - q.b.y - q.b.h); main.reduce((m, q) => far(q) < far(m) ? q : m).l.push(...p.l); }
  return main.map(p => p.l.sort((a, b) => a - b).map(i => strokes[i]));
}
