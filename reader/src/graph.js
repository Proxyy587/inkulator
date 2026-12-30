// Draws curves: finds a good view, traces each curve into pen strokes, and finds the points worth looking at.
import { ev } from './algebra.js';

const ok = Number.isFinite, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Turns a shape from curves() into plain functions of numbers. */
const ready = c => { if (!c) return null; const set = Object.fromEntries((c.free ?? []).map(n => [n, c.set?.[n] ?? 1])); if (c.f) { const env = { ...set }, f = x => { env[c.v] = x; return ev(c.f, env); }; return { ...c, at: f, G: (x, y) => y - f(x) }; } const env = { ...set }; return { ...c, G: (x, y) => { env.x = x; env.y = y; return ev(c.F, env); } }; };

/** Is there a break between a and b? Zoom in on the biggest jump: a real curve gets flatter, a break does not. */
function broken(f, a, ya, b, yb) {
  const first = Math.abs(yb - ya); let x0 = a, y0 = ya, x1 = b, y1 = yb;
  for (let i = 0; i < 30; i++) { const m = (x0 + x1) / 2, y = f(m); if (!ok(y)) return [x0, y0, x1, y1]; if (Math.abs(y - y0) > Math.abs(y1 - y)) { x1 = m; y1 = y; } else { x0 = m; y0 = y; } }
  return Math.abs(y1 - y0) > .3 * first ? [x0, y0, x1, y1] : null;
}
const halve = (h, a, b) => { let s = h(a); for (let i = 0; i < 70; i++) { const m = (a + b) / 2, y = h(m); if (y === 0) return m; if (!ok(y)) return null; if (y < 0 === s < 0) { a = m; s = y; } else b = m; } return (a + b) / 2; };

/** Where h(x) = 0 between a and b, including places where it only touches. */
function zeros(h, a, b, n = 1500) {
  const out = [], step = (b - a) / n, put = x => { if (x !== null && !out.some(o => Math.abs(o - x) < step * .6)) out.push(x); }, X = i => a + step * (i + .137), Y = Array.from({ length: n }, (_, i) => h(X(i)));
  const size = [...Y].filter(ok).map(Math.abs).sort((p, q) => p - q)[Math.floor(n * .3)] || 1;
  for (let i = 1; i < n; i++) {
    const p = Y[i - 1], q = Y[i]; if (!ok(p) || !ok(q)) continue;
    if (p < 0 !== q < 0) { const x = halve(h, X(i - 1), X(i)); if (x !== null && Math.abs(h(x)) < 1e-3 * (1 + Math.abs(p) + Math.abs(q)) && !broken(h, X(i - 1), p, X(i), q)) put(x); }
    else if (i > 1 && ok(Y[i - 2]) && Math.abs(p) <= Math.abs(Y[i - 2]) && Math.abs(p) <= Math.abs(q) && Y[i - 2] < 0 === q < 0) { const x = lowest(z => Math.abs(h(z)), X(i - 2), X(i)); if (Math.abs(h(x)) < 1e-9 * (1 + size) && Math.abs(h(x)) < 1e-4 * Math.min(Math.abs(Y[i - 2]), Math.abs(q))) put(x); }
  }
  return out.sort((p, q) => p - q);
}
function lowest(h, a, b) { const g = (Math.sqrt(5) - 1) / 2; for (let i = 0; i < 60; i++) { const c = b - g * (b - a), d = a + g * (b - a); if (h(c) < h(d)) b = d; else a = c; } return (a + b) / 2; }
/** Highest and lowest places, where the curve turns round. */
function turns(f, a, b, n = 1500) {
  const out = [], s = (b - a) / n, X = i => a + s * (i + .137), Y = Array.from({ length: n }, (_, i) => f(X(i)));
  for (let i = 1; i < n - 1; i++) { const [p, q, r] = [Y[i - 1], Y[i], Y[i + 1]]; if (![p, q, r].every(ok)) continue;
    // Where a level stretch begins or ends, like |x| + |x − 3|: worth showing, but not a highest or lowest point.
    const l = Math.abs(p - q), g = Math.abs(r - q), level = 1e-12 * (1 + Math.abs(q)), step = 1e-6 * (1 + Math.abs(q)); if ((l < level && g > step) || (g < level && l > step)) { if (!broken(f, X(i - 1), p, X(i + 1), r)) { let c = l < level ? X(i) : X(i - 1), d = l < level ? X(i + 1) : X(i); for (let k = 0; k < 50; k++) { const m = (c + d) / 2; if (Math.abs(f(m) - q) < level === l < level) c = m; else d = m; } out.push({ x: c, y: q, flat: true }); } continue; }
    const up = q > p && q >= r, down = q < p && q <= r; if (!up && !down) continue;
    const x = lowest(up ? z => -f(z) : f, X(i - 1), X(i + 1)), y = f(x), e = s / 50; if (!ok(y) || Math.abs(y - q) > 3 * (Math.abs(q - p) + Math.abs(q - r)) + 1e-9) continue;
    if (Math.max(Math.abs(p - q), Math.abs(r - q)) < 1e-11 * (1 + Math.abs(q)) || broken(f, X(i - 1), p, X(i + 1), r) && Math.abs(f(x - e) - f(x + e)) > .5 * Math.abs(p - r) + 1e-6) continue; out.push({ x, y, top: up }); }
  return out;
}

/** Every point where G(x, y) = 0 inside the view, joined into lines. */
function trace(G, v, n = 110) {
  const w = v.x1 - v.x0, h = v.y1 - v.y0, m = Math.max(20, Math.round(n * .72)), dx = w / n, dy = h / m, X = i => v.x0 + dx * (i - .5137), Y = j => v.y0 + dy * (j - .4871), W = n + 2, val = new Float64Array(W * (m + 2));
  for (let j = 0; j < m + 2; j++) for (let i = 0; i < W; i++) val[j * W + i] = G(X(i), Y(j));
  const points = new Map(), links = new Map();
  const edge = (i, j, across) => {
    const key = (j * W + i) * 2 + (across ? 1 : 0); if (points.has(key)) return points.get(key) ? key : null;
    let a = [X(i), Y(j)], b = across ? [X(i + 1), Y(j)] : [X(i), Y(j + 1)], p = val[j * W + i], q = val[across ? j * W + i + 1 : (j + 1) * W + i]; const before = Math.max(Math.abs(p), Math.abs(q));
    for (let k = 0; k < 26; k++) { const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], y = G(...c); if (y < 0 === p < 0) a = c; else b = c; }
    const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], left = Math.abs(G(...a)); points.set(key, left < .2 * before || left < 1e-9 ? c : null); return points.get(key) ? key : null;   // a jump is not a crossing
  };
  const link = (a, b) => { if (a === null || b === null) return; (links.get(a) ?? links.set(a, []).get(a)).push(b); (links.get(b) ?? links.set(b, []).get(b)).push(a); };
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const c = [val[j * W + i], val[j * W + i + 1], val[(j + 1) * W + i + 1], val[(j + 1) * W + i]]; if (!c.every(ok)) continue; const s = c.map(z => z < 0), k = s[0] + 2 * s[1] + 4 * s[2] + 8 * s[3]; if (k === 0 || k === 15) continue;
    const T = () => edge(i, j, true), R = () => edge(i + 1, j, false), B = () => edge(i, j + 1, true), L = () => edge(i, j, false);
    if (k === 5 || k === 10) { const mid = G(X(i + .5), Y(j + .5)) < 0; if (mid === (k === 5)) { link(T(), R()); link(B(), L()); } else { link(T(), L()); link(B(), R()); } continue; }
    const e = []; if (s[0] !== s[1]) e.push(T()); if (s[1] !== s[2]) e.push(R()); if (s[2] !== s[3]) e.push(B()); if (s[3] !== s[0]) e.push(L()); link(e[0], e[1]);
  }
  const out = [], used = new Set(), walk = start => { const line = [points.get(start)]; used.add(start); let at = start; for (;;) { const next = links.get(at).find(k => !used.has(k)); if (next === undefined) { if (line.length > 2 && links.get(at).includes(start)) line.push(points.get(start)); return line; } used.add(next); line.push(points.get(next)); at = next; } };
  for (const [k, l] of links) if (l.length === 1 && !used.has(k)) out.push(walk(k)); for (const k of links.keys()) if (!used.has(k)) out.push(walk(k));
  return out.filter(l => l.length > 1);
}

/** The pieces of y = f(x) inside the view. */
function follow(f, v, n) {
  const out = [], far = v.y1 - v.y0, X = i => v.x0 + (v.x1 - v.x0) * i / n; let run = [], px, py;
  const stop = () => { if (run.length > 1) out.push(run); run = []; };
  const brink = (a, b) => { for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (ok(f(m))) a = m; else b = m; } return [a, f(a)]; };   // where the curve starts or stops, like √x at 0
  for (let i = 0; i <= n; i++) {
    const x = X(i); let y = f(x);
    if (!ok(y)) { const e = (v.x1 - v.x0) * 1e-7, l = f(x - e), r = f(x + e); if (ok(l) && ok(r) && Math.abs(l - r) < 1e-3 * far) y = (l + r) / 2; }   // one missing point, like sin(x)/x at 0
    if (i && ok(y) !== ok(py)) { const [bx, by] = ok(y) ? brink(x, px) : brink(px, x); if (ok(y)) run = [[bx, by]]; else { run.push([bx, by]); stop(); } }
    if (i && ok(y) && ok(py) && Math.abs(y - py) > .2 * far) { const b = broken(f, px, py, x, y); if (b) { run.push([b[0], b[1]]); stop(); run = [[b[2], b[3]]]; } }
    if (ok(y)) run.push([x, y]); px = x; py = y;
  }
  stop(); return out;
}

/** Keeps only what is inside the box. */
function clip(line, b) {
  const out = []; let run = [];
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]], d = [q[0] - p[0], q[1] - p[1]]; let t0 = 0, t1 = 1, keep = true;
    for (const [a, c] of [[-d[0], p[0] - b.x], [d[0], b.x + b.w - p[0]], [-d[1], p[1] - b.y], [d[1], b.y + b.h - p[1]]]) { if (a === 0) { if (c < 0) keep = false; } else { const t = c / a; if (a < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); } }
    if (!keep || t0 > t1) { if (run.length > 1) out.push(run); run = []; continue; }
    const P = t => [p[0] + d[0] * t, p[1] + d[1] * t]; if (!run.length || t0 > 0) { if (run.length > 1) out.push(run); run = [P(t0)]; } run.push(P(t1)); if (t1 < 1) { out.push(run); run = []; }
  }
  if (run.length > 1) out.push(run); return out;
}

function meets(a, b, v) {
  if (a.at && b.at) return zeros(x => a.at(x) - b.at(x), v.x0, v.x1).map(x => ({ x, y: a.at(x) }));
  if (a.at || b.at) { const [f, g] = a.at ? [a, b] : [b, a]; return zeros(x => g.G(x, f.at(x)), v.x0, v.x1).map(x => ({ x, y: f.at(x) })); }
  const out = [], e = 1e-6;
  for (const l of trace(a.G, v, 140)) for (let i = 1; i < l.length; i++) { const p = b.G(...l[i - 1]), q = b.G(...l[i]); if (!ok(p) || !ok(q) || p < 0 === q < 0) continue; let [x, y] = l[i];
    for (let k = 0; k < 20; k++) { const A = a.G(x, y), B = b.G(x, y), ax = (a.G(x + e, y) - A) / e, ay = (a.G(x, y + e) - A) / e, bx = (b.G(x + e, y) - B) / e, by = (b.G(x, y + e) - B) / e, D = ax * by - ay * bx; if (!D) break; x -= (A * by - B * ay) / D; y -= (B * ax - A * bx) / D; }
    if (Math.abs(a.G(x, y)) + Math.abs(b.G(x, y)) < 1e-6 && !out.some(o => Math.hypot(o.x - x, o.y - y) < 1e-4)) out.push({ x, y }); }
  return out;
}

const SNAP = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12].map(d => [d, 1e-7 * d]);
const neat = x => { for (const [d, e] of SNAP) if (Math.abs(x * d - Math.round(x * d)) < e * Math.max(1, Math.abs(x))) return Math.round(x * d) / d + 0; return x; };
/** y at x for a curve from curves(), or null for one that is not y = f(x). */
export const follower = (c, set) => ready(c && set ? { ...c, set } : c)?.at ?? null;
/** Points worth looking at: where curves cross the axis, turn round, or meet each other. */
export function points(shapes, view) {
  const out = [], put = p => { p.x = neat(p.x); p.y = neat(p.y); if (ok(p.x) && ok(p.y) && p.y >= view.y0 && p.y <= view.y1) out.push(p); };
  const all = shapes.map(ready), few = a => a.length > 40 ? [] : a; all.forEach((c, i) => {
    if (!c) return; if (c.at && !c.loose) { few(zeros(c.at, view.x0, view.x1)).forEach(x => put({ x, y: 0, kind: 'crossing', of: [i] })); few(turns(c.at, view.x0, view.x1).filter(t => !t.flat)).forEach(t => put({ x: t.x, y: t.y, kind: t.top ? 'highest' : 'lowest', of: [i] })); }
    for (let j = i + 1; j < all.length; j++) if (all[j]) { const m = meets(c, all[j], view); if (m.length < 40) m.forEach(p => put({ ...p, kind: 'meeting', of: [i, j] })); }
  });
  return out;
}

/** Picks a window that shows the interesting part. aspect = width / height. */
export function bestView(shapes, { aspect = 1.4, degrees = false } = {}) {
  const all = shapes.map(ready).filter(Boolean), main = all.filter(c => !c.loose), full = main.length ? main : all, X = [], Y = [0]; let same = false;
  let turn = degrees ? 360 : 2 * Math.PI; const wave = full.some(c => c.at && c.wave);
  for (const c of full) {
    if (!c.at) { same = true; for (const R of [4, 12, 60, 400]) { const p = trace(c.G, { x0: -R, x1: R, y0: -R, y1: R }, 90).flat(); if (!p.length) continue; const xs = p.map(q => q[0]), ys = p.map(q => q[1]), a = Math.max(...xs.map(Math.abs)), b = Math.max(...ys.map(Math.abs)); if (Math.max(a, b) < R * .97 || R === 400) { X.push(Math.min(...xs), Math.max(...xs)); Y.push(Math.min(...ys), Math.max(...ys)); } else if (R < 400) { if (R === 4 && Math.max(a, b) >= R * .97) { const far = trace(c.G, { x0: -12, x1: 12, y0: -12, y1: 12 }, 60).flat(); if (far.length && Math.max(...far.flat().map(Math.abs)) < 11.6) continue; } X.push(-5, 5); Y.push(-4, 4); } break; } continue; }
    if (c.wave) { for (let i = 0; i < 12; i++) { const z = zeros(c.at, -turn, turn, 6000).length; if (z < 26) break; turn /= Math.max(2, z / 10); } continue; }   // fast waves need a closer look
    // Where the curve starts or stops, like 4 for √(x - 4): show a good piece of it.
    { const n = 480, g = i => -60 + i * .25 + .0137, live = Array.from({ length: n }, (_, i) => ok(c.at(g(i)))); if (live.includes(false)) for (let i = 1; i < n; i++) if (live[i] !== live[i - 1]) { let [a, b] = live[i] ? [g(i), g(i - 1)] : [g(i - 1), g(i)]; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (ok(c.at(m))) a = m; else b = m; } if (X.length < 12) X.push(a, a + (live[i] ? 1 : -1) * Math.max(3, Math.abs(a) * .8)); } }
    for (const R of [12, 120, 1200]) { const z = zeros(c.at, -R, R), t = turns(c.at, -R, R); X.push(...z.slice(0, 9), ...t.slice(0, 9).map(p => p.x)); Y.push(...t.slice(0, 9).map(p => p.y)); if (z.length + t.length) break; }
  }
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const m = meets(all[i], all[j], { x0: -30, x1: 30, y0: -30, y1: 30 }); if (m.length < 9) m.forEach(p => { X.push(p.x); Y.push(p.y); }); }
  let x0 = Math.min(0, ...X), x1 = Math.max(0, ...X); const pad = Math.max((x1 - x0) * .35, wave || same ? 0 : x1 - x0 < 1e-9 ? 5 : .6); x0 -= pad; x1 += pad;
  if (wave) { x0 = Math.min(x0, -turn * 1.08); x1 = Math.max(x1, turn * 1.08); }
  if (x1 - x0 < 1e-9) { x0 = -5; x1 = 5; }
  // Up and down: every key point, and most of the curve, but not the part that shoots away.
  for (const c of full) if (c.at) { const y = Array.from({ length: 200 }, (_, i) => c.at(x0 + (x1 - x0) * (i + .5) / 200)).filter(ok).sort((a, b) => a - b); if (y.length) Y.push(y[Math.floor(y.length * .14)], y[Math.floor(y.length * .86)]); }
  for (const c of all) if (c.loose && c.at) Y.push(c.at(0));
  let y0 = Math.min(...Y), y1 = Math.max(...Y); if (y1 - y0 < 1e-9) { y0 -= 1; y1 += 1; } const up = (y1 - y0) * .16; y0 -= up; y1 += up;
  // One step along should look like one step up when that is possible. A circle must look round.
  const k = (x1 - x0) / (y1 - y0) / aspect; if (same || (k > .4 && k < 2.5)) { if (k < 1) { const m = (x0 + x1) / 2, r = (x1 - x0) / k / 2; x0 = m - r; x1 = m + r; } else { const m = (y0 + y1) / 2, r = (y1 - y0) * k / 2; y0 = m - r; y1 = m + r; } }
  return { x0, x1, y0, y1 };
}

const step = (range, want) => { const r = range / want, p = 10 ** Math.floor(Math.log10(r)), m = r / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; };
const name = v => { const s = String(+v.toPrecision(6)); return s.replace('e+', 'e'); };

/**
 * Pen strokes for a whole graph inside the box { x, y, w, h }. shapes is what curves() returned.
 * Returns { view, axes, grid, ticks: [{ text, x, y, strokes }], curves: [{ line, strokes, dashed, shade }], points: [{ x, y, px, py, kind, of }] }.
 * With a writer, the numbers on the axes are in the person's own handwriting.
 */
export function sketch(shapes, { x = 0, y = 0, w = 360, h = 260, view, degrees = false, writer, size = 11 } = {}) {
  const v = view ?? bestView(shapes, { aspect: w / h, degrees }), box = { x, y, w, h }, px = a => x + (a - v.x0) / (v.x1 - v.x0) * w, py = b => y + h - (b - v.y0) / (v.y1 - v.y0) * h, all = shapes.map(ready);
  const ax = clamp(py(0), y, y + h), ay = clamp(px(0), x, x + w), grid = [], ticks = [], axes = [[[x, ax], [x + w, ax]], [[ay, y + h], [ay, y]]];
  axes.push([[x + w - 7, ax - 4], [x + w, ax], [x + w - 7, ax + 4]], [[ay - 4, y + 7], [ay, y], [ay + 4, y + 7]]);
  const pies = !degrees && all.some(c => c?.wave && c.at), turn = degrees && all.some(c => c?.wave && c.at), sx = pies ? Math.PI * Math.max(1, step((v.x1 - v.x0) / Math.PI, w / 75)) : turn && v.x1 - v.x0 > 200 ? 90 * Math.max(1, Math.round((v.x1 - v.x0) / 90 / (w / 60))) : step(v.x1 - v.x0, w / 62), sy = step(v.y1 - v.y0, h / 48);
  const label = (text, cx, cy, right) => { const items = [...text].reduce((a, c) => { if (/[\d.]/.test(c)) { if (a.at(-1)?.type === 'number') a.at(-1).value += c; else a.push({ type: 'number', value: c }); } else a.push({ type: 'symbol', label: c }); return a; }, []), g = writer?.draw({ type: 'row', items }, { size, seed: 5 }); let strokes = null; if (g?.length) { const X = g.flat().map(p => p[0]), Y = g.flat().map(p => p[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y), dx = right ? cx - b : cx - (a + b) / 2, dy = right ? cy - (c + d) / 2 : cy - c; strokes = g.map(s => s.map(p => [p[0] + dx, p[1] + dy])); } ticks.push({ text, x: cx, y: cy, side: right ? 'left' : 'below', strokes }); };
  for (let i = Math.ceil(v.x0 / sx); i * sx <= v.x1; i++) { const a = px(i * sx); grid.push([[a, y], [a, y + h]]); if (i && a > x + 8 && a < x + w - 12) { const k = Math.round(i * sx / Math.PI); label(pies ? (k === 1 ? 'π' : k === -1 ? '-π' : k + 'π') : name(i * sx), a, ax + 7 + size > y + h ? ax - 7 - size : ax + 6); } }
  for (let i = Math.ceil(v.y0 / sy); i * sy <= v.y1; i++) { const b = py(i * sy); grid.push([[x, b], [x + w, b]]); if (i && b > y + 10 && b < y + h - 8) label(name(i * sy), ay - 6 < x + 26 ? ay + 30 : ay - 6, b, true); }
  const drawn = all.map((c, line) => {
    if (!c) return null;
    const raw = c.at ? follow(c.at, v, Math.round(w * 1.5)) : trace(c.G, v, Math.round(clamp(w / 3, 60, 200))), strokes = raw.flatMap(l => clip(l.map(p => [px(p[0]), clamp(py(p[1]), y - 50 * h, y + 51 * h)]), box)), shade = [];
    if (c.side) { const less = '<≤'.includes(c.side), inside = (a, b) => { const g = c.G(v.x0 + (a - x) / w * (v.x1 - v.x0), v.y0 + (y + h - b) / h * (v.y1 - v.y0)); return less ? g < 0 : g > 0; };
      for (let d = 9; d < w + h; d += 13) { let from = null, last = null; const lo = Math.max(0, d - h), hi = Math.min(w, d); for (let t = lo; t <= hi; t += 2) { const p = [x + t, y + d - t]; if (inside(...p)) { from ??= p; last = p; } else if (from) { if (last !== from) shade.push([from, last]); from = null; } } if (from && last !== from) shade.push([from, last]); } }
    return { line, strokes, dashed: c.side === '<' || c.side === '>', shade };
  });
  return { view: v, box, axes, grid, ticks, curves: drawn, points: points(shapes, v).map(p => ({ ...p, px: px(p.x), py: py(p.y) })) };
}

const short = v => (Math.abs(v - +(+v).toFixed(3)) > 1e-9 ? '≈ ' : '') + String(+(+v).toFixed(3)).replace('-', '−');
/** The key points in plain words, one text per line (or null), and one for where curves meet. */
export function describe(shapes, found) {
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1), at = p => `(${short(p.x)}, ${short(p.y)})`;
  const lines = shapes.map((c, i) => { if (!c?.f || c.loose || c.side) return null; const of = k => found.filter(p => p.kind === k && p.of[0] === i), z = of('crossing'), t = [...of('lowest'), ...of('highest')].sort((a, b) => a.x - b.x); if (z.length > 4 || t.length > 4) return null;
    const out = []; if (z.length) out.push(`meets the ${c.v}-axis at ${list(z.map(p => short(p.x)))}`); for (const [k, w] of [['lowest', 'turns at its low point'], ['highest', 'turns at its high point']]) if (of(k).length) out.push(`${w}${of(k).length > 1 ? 's' : ''} ${list(of(k).map(at))}`); return out.length ? out.join('; ') : null; });
  const m = found.filter(p => p.kind === 'meeting').filter((p, i, a) => a.findIndex(q => Math.hypot(q.x - p.x, q.y - p.y) < 1e-6) === i); return { lines, meeting: m.length && m.length < 7 ? `The curves meet at ${list(m.map(at))}` : null };
}

/** Finds an empty place on the board for a graph. taken is a list of boxes. */
export function findRoom(taken, { width, height, w = 400, h = 290, near = { x: 0, y: 0 } }) {
  for (const k of [1, .85, .7]) { let best = null; const W = w * k, H = h * k; for (let y = 10; y + H <= height - 10; y += 15) for (let x = 10; x + W <= width - 10; x += 15) { if (taken.some(b => b.x < x + W + 14 && b.x + b.w > x - 14 && b.y < y + H + 14 && b.y + b.h > y - 14)) continue; const d = Math.hypot(Math.max(0, x - near.x), y - near.y) + .3 * Math.abs(x - near.x); if (!best || d < best.d) best = { d, x, y, w: W, h: H }; } if (best) return { x: best.x, y: best.y, w: W, h: H }; }
  return null;
}
