// Decides which strokes belong together: the two bars of "=", the two lines of "x".
import { bounds } from './features.js';
import { separated } from './structure.js';

const MAX_STROKES = 4, MAX_TOUCHING = 6;   // an x with little feet can take 6 strokes

export function even(s, n = 20) {           // evenly spaced points: fast strokes record only a few
  const d = [0]; for (let i = 1; i < s.length; i++) d.push(d[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]));
  const len = d.at(-1); if (!len) return [s[0]];
  const out = []; let k = 1;
  for (let i = 0; i < n; i++) { const t = len * i / (n - 1); while (k < s.length - 1 && d[k] < t) k++; const u = (t - d[k - 1]) / (d[k] - d[k - 1] || 1); out.push([s[k - 1][0] + (s[k][0] - s[k - 1][0]) * u, s[k - 1][1] + (s[k][1] - s[k - 1][1]) * u]); }
  return out;
}
export function gap(A, B) {                 // smallest distance between two strokes
  let m = Infinity;
  for (const p of A) for (const q of B) { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (d < m) m = d; }
  return Math.sqrt(m);
}

/** Widest empty space inside a group of strokes, compared with the size of the whole group. */
export function loose(strokes) {
  const p = strokes.map(s => even(s)), b = bounds(strokes), left = p.slice(1), joined = [p[0]]; let worst = 0;
  while (left.length) { let g = Infinity, k = 0; left.forEach((q, i) => joined.forEach(j => { const e = gap(q, j); if (e < g) { g = e; k = i; } })); worst = Math.max(worst, g); joined.push(...left.splice(k, 1)); }
  return worst / (Math.max(b.w, b.h) || 1);
}

/** Repairs slips of the pen: a line broken in the middle, a line drawn twice, a speck on top of ink.
 *  Returns [{ points, from }], where from lists the original strokes. */
export function mend(strokes) {
  const out = strokes.map((points, i) => ({ points, from: [i] })), boxes = strokes.map(s => bounds([s])), dim = b => Math.max(b.w, b.h), usual = 1.5 * (boxes.map(dim).sort((a, b) => a - b)[strokes.length >> 1] ?? 0);
  const heading = (p, reach) => { const a = p[0]; let k = 1; while (k < p.length - 1 && Math.hypot(p[k][0] - a[0], p[k][1] - a[1]) < reach) k++; return Math.atan2(p[k][1] - a[1], p[k][0] - a[0]); };
  const turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), flip = p => [...p].reverse();
  for (let i = 0; i < out.length; i++) for (let j = 0; j < out.length; j++) {
    const a = out[i], b = out[j]; if (i === j || !a || !b) continue;
    const A = boxes[i], B = boxes[j], size = Math.min(Math.max(dim(A), dim(B)), usual), tiny = dim(A) < .08 * usual && dim(B) < .08 * usual, near = tiny ? .1 * usual : .05 * size;   // a long fraction bar must not make letters look like specks
    if (!usual || Math.max(A.x - B.x - B.w, B.x - A.x - A.w, A.y - B.y - B.h, B.y - A.y - A.h) > near) continue;
    let points = null;
    const over = n => { const p = even(b.points, 40); return even(a.points, n).filter(q => gap([q], p) < near).length; };
    if (tiny || (dim(A) < .08 * size ? over(3) > 0 : dim(A) <= dim(B) && dim(A) > .5 * dim(B) && over(12) >= 11)) points = b.points;
    else if (a.points.length > 1 && b.points.length > 1 && dim(B) > .08 * size) for (const p of [a.points, flip(a.points)]) for (const q of [b.points, flip(b.points)]) {
      if (!points && Math.hypot(p.at(-1)[0] - q[0][0], p.at(-1)[1] - q[0][1]) < Math.min(near, .1 * Math.min(dim(A), dim(B))) && turn(heading(flip(p), .12 * size) + Math.PI, heading(q, .12 * size)) < .6) points = [...p, ...q];
    }
    if (points) { out[j] = { points, from: [...a.from, ...b.from].sort((p, q) => p - q) }; boxes[j] = bounds([points]); out[i] = null; }
  }
  return out.filter(Boolean);
}

/** Do two strokes truly cross, not just touch at the tips? */
export function crosses(A, B) {
  for (let i = 2; i < A.length - 2; i++) for (let j = 2; j < B.length - 2; j++) {
    const [a, b, c, d] = [A[i - 1], A[i], B[j - 1], B[j]], side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    if (side(a, b, c) < 0 !== side(a, b, d) < 0 && side(c, d, a) < 0 !== side(c, d, b) < 0) return true;   // also counts when they meet exactly on a pen point
  }
  return false;
}

/** classify(indices) must return { cost } where a lower cost is a more believable symbol. */
export function segment(strokes, classify, perSymbol = .7, holders = new Map(), want = 1, crossing = 1.5, contact = 1) {
  const n = strokes.length;
  if (!n) return [];
  const box = strokes.map(s => bounds([s])), dim = box.map(b => Math.max(b.w, b.h));
  const order = [...strokes.keys()].sort((i, j) => box[i].x + box[i].w / 2 - box[j].x - box[j].w / 2);
  const sizes = [...dim].sort((a, b) => a - b), typical = sizes[n >> 1], tall = sizes[Math.floor((n - 1) * .8)];
  const bars = [...holders].filter(h => h[1] === '-').map(h => h[0]);
  // Strokes that touch usually belong together: a T is not a minus on top of a 1.
  const crossed = [], joined = [], touch = new Set(), near = strokes.map(() => []), pts = strokes.map(s => even(s)), mid = box.map(b => b.x + b.w / 2);
  const inside = (i, j) => mid[i] >= box[j].x && mid[i] <= box[j].x + box[j].w;   // i sits above or below j
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    if (holders.has(i) || holders.has(j) || bars.some(k => separated(box[i], box[j], box[k]))) continue;
    let lim = .75 * Math.max(Math.min(dim[i], dim[j]), .6 * Math.min(typical, Math.max(dim[i], dim[j])));
    const dx = Math.max(box[i].x, box[j].x) - Math.min(box[i].x + box[i].w, box[j].x + box[j].w);
    const dy = Math.max(box[i].y, box[j].y) - Math.min(box[i].y + box[i].h, box[j].y + box[j].h);
    // One above the other ("=", "i", "÷"): allow a bigger space between them.
    if (inside(i, j) || inside(j, i) || Math.abs(mid[i] - mid[j]) < .2 * Math.max(dim[i], dim[j])) lim = Math.max(lim, 1.2 * Math.min(Math.max(dim[i], dim[j]), tall));
    if (dx > lim || dy > lim) continue;
    const g = gap(pts[i], pts[j]);
    if (g < .05 * tall) { touch.add(i * n + j).add(j * n + i); if (crosses(pts[i], pts[j])) crossed.push([i, j]); else joined.push([i, j]); }
    if (g <= lim) { near[i].push([g, j]); near[j].push([g, i]); }
  }
  const friends = near.map(l => new Set(l.sort((a, b) => a[0] - b[0]).slice(0, 5).map(e => e[1])));
  friends.forEach((s, i) => s.forEach(j => friends[j].add(i)));

  // Every connected group of up to 4 strokes is a possible symbol.
  const groups = new Map();
  const grow = g => {
    const key = [...g].sort((a, b) => a - b).join();
    if (groups.has(key)) return;
    groups.set(key, g);
    if (g.length < MAX_TOUCHING) for (const i of g) for (const j of friends[i]) if (!g.includes(j) && (g.length < MAX_STROKES || touch.has(i * n + j))) grow([...g, j]);
  };
  for (let i = 0; i < n; i++) grow([i]);

  const rank = []; order.forEach((s, r) => rank[s] = r);
  const byFirst = strokes.map(() => []);
  for (const g of groups.values()) {
    const r = g.map(i => rank[i]), c = classify([...g].sort((a, b) => a - b));
    byFirst[Math.min(...r)].push({ g, mask: r.reduce((m, i) => m | 1n << BigInt(i), 0n), cost: c.cost + perSymbol + crossing * crossed.filter(([a, b]) => g.includes(a) !== g.includes(b)).length + contact * joined.filter(([a, b]) => g.includes(a) !== g.includes(b)).length });
  }
  // Cheapest way to use every stroke exactly once, going left to right.
  let states = new Map([[0n, [{ cost: 0, list: null }]]]); const beam = want > 1 ? 250 : 400;
  for (let r = 0; r < n; r++) {
    const bit = 1n << BigInt(r), next = new Map();
    const put = (m, s) => { const o = next.get(m); if (!o) next.set(m, [s]); else if (o.length < want || s.cost < o.at(-1).cost) { let k = o.length; while (k && o[k - 1].cost > s.cost) k--; o.splice(k, 0, s); if (o.length > want) o.pop(); } };
    for (const [m, l] of states) {
      if (m & bit) { l.forEach(s => put(m, s)); continue; }
      for (const c of byFirst[r]) if (!(m & c.mask)) for (const s of l) put(m | c.mask, { cost: s.cost + c.cost, list: [c.g, s.list] });
    }
    // Keep only the most promising layouts so a crowded board stays fast.
    states = next.size > beam ? new Map([...next].sort((a, b) => a[1][0].cost - b[1][0].cost).slice(0, beam)) : next;
  }
  const plans = [...states.values()].flat().sort((a, b) => a.cost - b.cost).slice(0, want).map(s => { const out = []; for (let l = s.list; l; l = l[1]) out.push([...l[0]].sort((a, b) => a - b)); return { groups: out.reverse(), cost: s.cost }; });
  return want > 1 ? plans : plans[0].groups;
}
