import { features, bounds, FEATURES } from './features.js';
import { segment, loose, mend } from './segment.js';
import { GAPS } from './gaps.js';
import { findHolders, meet } from './structure.js';
import { arrange } from './arrange.js';
import { oddness } from './sense.js';
export { solve, curves } from './solve.js';
export { sketch, bestView, describe, findRoom, follower } from './graph.js';
export { createWriter } from './write.js';
export { arrange, toLatex, toText, toMathML, finalLabels } from './arrange.js';
import defaultModel from './model.js';

/** Turns points about a middle. Angles are in degrees; y points down, so a line that climbs to the right has a negative angle. */
const turner = (deg, [mx, my]) => { const a = deg * Math.PI / 180, c = Math.cos(a), n = Math.sin(a); return ([x, y]) => [mx + (x - mx) * c - (y - my) * n, my + (x - mx) * n + (y - my) * c]; };

/** At which angles might this have been written? Straight, flat strokes (= - and the bar of a +) tell, and so does the way the symbols climb. */
function slopes(pts) {
  const box = pts.map(p => bounds([p])), dim = box.map(b => Math.max(b.w, b.h)), order = [...dim].sort((a, b) => b - a), usual = order[order.length >> 2] ?? 0, deg = (x, y) => Math.atan2(y, x) * 180 / Math.PI, middle = l => [...l].sort((a, b) => a - b)[l.length >> 1];
  const flat = pts.flatMap((p, i) => { if (p.length < 2 || dim[i] < .18 * usual) return []; let [a, b] = [p[0], p.at(-1)]; if (a[0] > b[0]) [a, b] = [b, a]; const chord = Math.hypot(b[0] - a[0], b[1] - a[1]); let long = 0; for (let k = 1; k < p.length; k++) long += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]); const d = deg(b[0] - a[0], b[1] - a[1]); return chord > .93 * long && Math.abs(d) < 50 ? [d] : []; });
  const big = box.filter((b, i) => dim[i] > .3 * usual).map(b => [b.x + b.w / 2, b.y + b.h / 2]), n = big.length, out = []; let climb = null;
  if (n > 2) { const mx = big.reduce((t, p) => t + p[0], 0) / n, my = big.reduce((t, p) => t + p[1], 0) / n; let xx = 0, xy = 0, yy = 0; for (const [x, y] of big) { xx += (x - mx) ** 2; xy += (x - mx) * (y - my); yy += (y - my) ** 2; } if (Math.sqrt(Math.max(xx, yy) / n) > .6 * usual) climb = deg(1, 0) + .5 * deg(xx - yy, 2 * xy); }
  const lean = flat.length ? middle(flat) : null; for (const d of [lean, climb, lean !== null && climb !== null ? (lean + climb) / 2 : null, ...flat]) if (d !== null && Math.abs(d) >= 5 && Math.abs(d) <= 50 && !out.some(o => Math.abs(o - d) < 4)) out.push(d);
  // Level bars speak against a tilt, and bars at that very angle speak for it.
  const near = (d, by) => flat.filter(f => Math.abs(f - d) < by).length, level = near(0, 7);
  return out.map(angle => ({ angle, votes: near(angle, 8) })).filter(o => !level || o.votes > level).sort((a, b) => b.votes - a.votes).slice(0, 4);
}

/** Tries other readings of the doubtful symbols, one at a time, and keeps whatever makes the page look least strange. */
function understand(plans, tune) {
  // One or two symbols are not maths yet, so there is little sense to go by.
  const weight = tune.sense * Math.min(1, Math.max(0, (plans[0].symbols.length - 1) / 3));
  const doubt = c => -Math.log(Math.max(c, 1e-4)); let best = null;
  const judge = (symbols, ink) => { const lines = arrange(symbols); return { symbols, lines, cost: ink + weight * oddness(lines) }; };
  for (const { symbols, cost } of plans) {
    if (best && cost > best.ink + 4) continue;
    let now = { ...judge(symbols, cost), ink: cost };
    if (now.lines.length) for (let round = 0; round < 3; round++) {
      let moved = false;
      const order = symbols.map((_, i) => i).filter(i => now.symbols[i].alternatives.some(a => a.confidence > tune.floor)).sort((a, b) => now.symbols[a].confidence - now.symbols[b].confidence).slice(0, 14);
      for (const i of order) {
        const s = now.symbols[i]; let pick = null;
        for (const a of s.alternatives) { if (a.confidence <= tune.floor) continue;
          const other = { ...s, label: a.label, confidence: a.confidence, alternatives: [{ label: s.label, confidence: s.confidence }, ...s.alternatives.filter(b => b !== a)], lookalikes: LOOKALIKES[a.label] ?? [] };
          const ink = now.ink + doubt(a.confidence) - doubt(s.confidence); if (ink > now.cost) continue;
          const t = judge(now.symbols.map((z, k) => k === i ? other : z), ink); if (t.cost < (pick ?? now).cost - 1e-9) pick = { ...t, ink };
        }
        if (pick) { now = pick; moved = true; }
      }
      if (!moved) break;
    }
    if (!best || now.cost < best.cost) best = now;
  }
  return { symbols: best.symbols, lines: best.lines, cost: best.cost };
}

/** Shapes that look the same on paper. The next stage (the arranger) picks using context. */
export const LOOKALIKES = { '0': ['o'], '1': ['l', '|'], 'x': ['×'], '.': ['·', ','], '-': ['fraction bar'] };

const DOTTED = new Set(['i', 'j', '÷']);

const decode = (b64, scale) => {
  const s = atob(b64), a = new Float32Array(s.length);
  for (let i = 0; i < s.length; i++) a[i] = (s.charCodeAt(i) << 24 >> 24) * scale;
  return a;
};

function loadModel(m) {
  if (m.features !== FEATURES) throw new Error(`Model expects ${m.features} features, this version makes ${FEATURES}`);
  const layers = m.layers.map(l => ({ rows: l.rows, cols: l.cols, w: decode(l.w, l.scale), b: Float32Array.from(l.b) }));
  return f => {
    let x = f;
    layers.forEach((l, k) => {
      const y = new Float32Array(l.cols);
      for (let i = 0; i < l.rows; i++) if (x[i]) for (let j = 0, o = i * l.cols; j < l.cols; j++) y[j] += x[i] * l.w[o + j];
      for (let j = 0; j < l.cols; j++) { y[j] += l.b[j]; if (k < layers.length - 1 && y[j] < 0) y[j] = 0; }
      x = y;
    });
    const top = Math.max(...x); let sum = 0;
    const p = x.map(v => { const e = Math.exp(v - top); sum += e; return e; });
    return p.map(v => v / sum);
  };
}

const unit = f => { let n = 0; for (const v of f) n += v * v; n = Math.sqrt(n) || 1; return f.map(v => v / n); };
const toPoints = s => (s.points ?? s).map(p => Array.isArray(p) ? p : [p.x, p.y]).filter(p => Number.isFinite(p[0]) && Number.isFinite(p[1]));

/** A tall straight line that turns the same way at both ends is a square bracket, however small the hooks are. */
function hooked(s, usual) {
  const b = bounds([s]); if (b.h < 1.5 * usual || b.w > .35 * b.h || s.length < 4) return null;
  const a = s[0], z = s.at(-1), mid = s.filter(p => p[1] > b.y + .2 * b.h && p[1] < b.y + .8 * b.h).map(p => p[0]).sort((p, q) => p - q);
  if (Math.min(a[1], z[1]) > b.y + .15 * b.h || Math.max(a[1], z[1]) < b.y + .85 * b.h) return null;
  // The straight part may lean: compare each end with the line through the middle.
  const near = t => { const l = s.filter(p => Math.abs(p[1] - b.y - t * b.h) < .15 * b.h); return l.length ? l.reduce((n, p) => n + p[0], 0) / l.length : (mid[0] ?? b.x) ; }, p = near(.3), q = near(.7), line = y => p + (q - p) * ((y - b.y) / b.h - .3) / .4;
  const u = (a[0] - line(a[1])) / b.h, v = (z[0] - line(z[1])) / b.h, bow = Math.abs(near(.5) - (p + q) / 2) / b.h; if (u * v <= 0 || Math.min(Math.abs(u), Math.abs(v)) < .035 || bow > .02) return null;
  // A round bracket bends all the way. A square one is straight until the tip.
  const w = Math.min(Math.abs(u), Math.abs(v)), off = t => { const l = s.filter(p => Math.abs(p[1] - b.y - t * b.h) < .05 * b.h); return l.length ? Math.abs(l.reduce((n, p) => n + p[0] - line(p[1]), 0) / l.length) / b.h : 0; }; if ((off(.17) + off(.83)) / 2 > .2 * w + .004) return null;
  return u > 0 ? '[' : ']';
}

/** Two straight strokes that cross are a plus sign, even when the bar sits a little high. A t bends at its foot. Returns how likely a t is, or null if this is no plain cross. */
function plainCross(strokes) {
  if (strokes.length !== 2 || strokes.some(s => s.length < 2)) return null;
  const steep = s => Math.abs(s.at(-1)[1] - s[0][1]) / (Math.abs(s.at(-1)[0] - s[0][0]) + 1e-6), [stem, bar] = steep(strokes[0]) > steep(strokes[1]) ? strokes : [strokes[1], strokes[0]]; if (steep(stem) < 1.4 || steep(bar) > .7) return null;
  const bend = s => { const a = s[0], b = s.at(-1), c = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return Math.max(...s.map(p => Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / c)) / c; };
  const [a, b] = stem[0][1] < stem.at(-1)[1] ? [stem[0], stem.at(-1)] : [stem.at(-1), stem[0]], m = bounds([bar]), at = (m.y + m.h / 2 - a[1]) / (b[1] - a[1]), x = a[0] + (b[0] - a[0]) * at, side = (x - m.x) / (m.w || 1), bent = bend(stem);
  if (at < .14 || at > .85 || side < .12 || side > .88 || bend(bar) > .16 || bent > (at > .42 ? .11 : .07)) return null;
  return at < .22 ? .8 : at < .28 ? .5 : at < .34 ? .3 : .19;
}

export function createReader({ model = defaultModel, samples = {}, minDot = 6, tune: tuned, gaps = GAPS } = {}) {
  const tune = { symbol: .7, crossing: 1.5, dot: .8, loose: 10, step: 1, plans: 10, sense: 1.4, floor: .01, contact: 1, tilt: .5, ...tuned };
  const predict = loadModel(model), JUNK = model.labels.indexOf('junk');
  const saved = new Map();           // label -> [{ strokes, f }]  this person's own examples
  const known = f => {               // how closely does it match what this person taught us?
    const u = unit(f), hits = [];
    let best = 0;
    for (const [label, list] of saved) {
      let s = 0;
      for (const e of list) { let d = 0; for (let i = 0; i < u.length; i++) d += u[i] * e.f[i]; if (d > s) s = d; }
      hits.push([label, s]); if (s > best) best = s;
    }
    return { hits, best };
  };

  // While someone writes, the same strokes are looked at again and again. Each group is judged once.
  const prints = new WeakMap(), print = s => { let p = prints.get(s); if (!p) { let a = 5381, b = 52711; for (const [x, y] of s) { a = Math.imul(a, 33) ^ Math.round(x * 64); b = Math.imul(b, 31) ^ Math.round(y * 64); a = Math.imul(a, 33) ^ b; } prints.set(s, p = (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36) + '.' + s.length); } return p; };
  let judged = new Map(), older = new Map();
  function classify(strokes) {
    const k = strokes.map(print).join(); let r = judged.get(k); if (r) return r;
    r = older.get(k) ?? judge(strokes); judged.set(k, r); if (judged.size > 6000) { older = judged; judged = new Map(); } return r;
  }
  const unsure = () => { judged = new Map(); older = new Map(); };
  function judge(strokes) {
    const f = features(strokes), p = predict(f), score = new Map();
    let trust = 0;
    if (saved.size) {
      const { hits, best } = known(f);
      trust = Math.max(0, Math.min(.97, (best - .8) / .12));
      if (trust) {
        const e = hits.map(([l, s]) => [l, Math.exp((s - best) / .02)]), t = e.reduce((a, b) => a + b[1], 0);
        for (const [l, v] of e) score.set(l, trust * v / t);
      }
    }
    model.labels.forEach((l, i) => { if (i !== JUNK) score.set(l, (score.get(l) ?? 0) + (1 - trust) * p[i]); });
    const list = [...score].map(([label, confidence]) => ({ label, confidence })).sort((a, b) => b.confidence - a.confidence);
    return { list, cost: -Math.log(Math.max(1e-9, list[0].confidence)) };
  }

  /** pins: what a person said some ink is, as ids joined by commas -> label. */
  const nameOf = ids => ids.map(String).sort().join();
  function prepare(input, want, pins) {
    const idx = [], pts = [], raw = [], pinned = new Set([...pins?.keys() ?? []].flatMap(k => k.split(','))), idsOf = g => g.flatMap(i => idx[i]).map(i => input[i].id ?? i); input.forEach((s, i) => { const p = toPoints(s); if (p.length) raw.push([i, p]); });
    for (const m of mend(raw.map(r => r[1]))) { idx.push(m.from.map(k => raw[k][0])); pts.push(m.points); }
    const dims = pts.map(s => { const b = bounds([s]); return Math.max(b.w, b.h); }), sorted = [...dims].sort((a, b) => b - a);
    const typical = sorted[sorted.length >> 2] ?? 0, memo = new Map();
    const isDot = i => dims[i] <= Math.max(minDot, .13 * typical), holders = findHolders(pts, isDot);
    const heights = pts.map(s => bounds([s])).filter(b => b.h > .3 * typical && b.h > .4 * b.w).map(b => b.h).sort((a, b) => a - b), usual = heights[heights.length >> 1] ?? Infinity;
    const ask = g => {
      const k = g.join();
      if (!memo.has(k)) memo.set(k, look(g));
      return memo.get(k);
    };
    const look = g => {
      if (pinned.size) { const ids = idsOf(g), l = pins.get(nameOf(ids)); if (l) return { list: [{ label: l, confidence: 1 }], cost: 0 }; if (ids.length > 1 && ids.some(i => pinned.has(String(i)))) { const r = plainLook(g); return { ...r, cost: r.cost + 12 }; } }
      return plainLook(g);
    };
    const plainLook = g => {
      if (g.length === 1 && holders.has(g[0])) return { list: [{ label: holders.get(g[0]), confidence: .95 }], cost: .05 };
      if (g.length === 1 && isDot(g[0])) return { list: [{ label: '.', confidence: .8 }], cost: tune.dot };
      let c = classify(g.map(i => pts[i]));
      // Read as a t, but it is a plain cross: the shape cannot settle it, so the maths around it does.
      if (g.length === 2 && c.list[0].label === 't' && !saved.has('t') && !saved.has('+')) { const t = plainCross(g.map(i => pts[i])); if (t !== null) { const of = l => c.list.find(a => a.label === l)?.confidence ?? 0, both = of('+') + of('t'), list = [...c.list.filter(a => a.label !== '+' && a.label !== 't'), { label: '+', confidence: both * (1 - t) }, { label: 't', confidence: both * t }].sort((a, b) => b.confidence - a.confidence); c = { list, cost: -Math.log(Math.max(1e-9, both)) }; } }
      const side = g.length === 1 && hooked(pts[g[0]], usual); if (side && !saved.has(c.list[0].label) && !'()'.includes(c.list[0].label)) return { list: [{ label: side, confidence: .9 }, ...c.list.filter(a => a.label !== side)], cost: .1 };
      // "][" between two matrices has the outline of a π. No symbol is made of a ] with a [ after it.
      if (g.length > 1) { const side = l => g.filter(i => { const a = !isDot(i) && !holders.has(i) && ask([i]).list[0]; return a && a.label === l && a.confidence > .7; }), a = side(']'), b = side('['); if (a.some(i => b.some(j => bounds([pts[i]]).x < bounds([pts[j]]).x))) return { ...c, cost: c.cost + 8 }; }
      // Is there more empty space inside this group than people leave when they write this symbol?
      if (g.length > 1 && !saved.has(c.list[0].label)) { const solid = g.filter(i => !isDot(i)); if (solid.length > 1) { const extra = loose(solid.map(i => pts[i])) - Math.max(gaps[c.list[0].label] ?? .15, /[A-Z]/.test(c.list[0].label) ? .12 : 0); if (extra > 0) c = { ...c, cost: c.cost + tune.step + tune.loose * extra }; } }
      // A dot low down and clearly beside a symbol is a decimal point. A speck on top of the ink is just a slip.
      const b = bounds(g.filter(i => !isDot(i)).map(i => pts[i])), point = i => { const d = bounds([pts[i]]), x = d.x + d.w / 2, y = d.y + d.h / 2; return isDot(i) && y > b.y + .7 * b.h && (x > b.x + b.w + .06 * b.h || x < b.x - .06 * b.h); };
      return g.some(point) && !DOTTED.has(c.list[0].label) && !saved.has(c.list[0].label) ? { ...c, cost: c.cost + 2.5 } : c;
    };
    const found = segment(pts, ask, tune.symbol, holders, want, tune.crossing, tune.contact);
    if (!pts.length) return [{ symbols: [], cost: 0 }];
    return (want > 1 ? found : [{ groups: found, cost: 0 }]).map(plan => ({ symbols: finish(plan.groups), cost: plan.cost }));
    function finish(groups) {
    // ")(" and a curly "x" look the same. If one bracket is open before it and one closes after it, it is ")(".
    const name = g => ask(g).list[0].label, mid = g => { const b = bounds(g.map(i => pts[i])); return b.x + b.w / 2; };
    groups = groups.flatMap(g => {
      if (name(g) !== 'x' || g.length !== 2 || meet(pts[g[0]], pts[g[1]])) return [g];
      const m = mid(g), count = (l, side) => groups.filter(o => name(o) === l && (mid(o) - m) * side > 0).length;
      if (count('(', -1) <= count(')', -1) || count(')', 1) <= count('(', 1)) return [g];
      const [a, b] = mid([g[0]]) < mid([g[1]]) ? g : [g[1], g[0]]; memo.set(String(a), { list: [{ label: ')', confidence: .8 }], cost: 0 }); memo.set(String(b), { list: [{ label: '(', confidence: .8 }], cost: 0 });
      return [[a], [b]];
    });
    // An arrow drawn as a line and a separate head.
    for (const line of groups.filter(g => name(g) === '-' && !holders.has(g[0]))) {
      const b = bounds(line.map(i => pts[i])), head = groups.find(g => g !== line && [name(g), ...ask(g).list.slice(1, 3).map(a => a.label)].includes('>') && (h => Math.abs(h.x + h.w - b.x - b.w) < .3 * b.w && h.x > b.x + .3 * b.w && h.y < b.y + b.h && h.y + h.h > b.y && h.h < 1.3 * b.w)(bounds(g.map(i => pts[i]))));
      if (head) { const both = [...line, ...head].sort((p, q) => p - q); groups = [...groups.filter(g => g !== line && g !== head), both]; memo.set(both.join(), { list: [{ label: '→', confidence: .8 }], cost: 0 }); }
    }
    // A stem with a "3" stuck to it is a B, and with a ")" stuck to it a D.
    for (const stem of groups.filter(g => g.length === 1 && ['1', '[', '/'].includes(name(g)))) {
      const a = bounds([pts[stem[0]]]); if (a.w > .25 * a.h) continue;
      const belly = groups.find(g => { if (g === stem || g.length !== 1 || !['3', ')', '>', 'Δ'].includes(name(g))) return false; const s = pts[g[0]], b = bounds([s]); if (Math.abs(b.h - a.h) > .5 * a.h || (name(g) === ')' && groups.filter(o => name(o) === '(' && bounds(o.map(i => pts[i])).x < a.x).length > groups.filter(o => name(o) === ')' && bounds(o.map(i => pts[i])).x < a.x).length) || b.x + b.w < a.x + a.w + .2 * a.h) return false; return [s[0], s.at(-1)].every(p => Math.abs(p[0] - a.x - a.w / 2) < .17 * a.h) && Math.min(s[0][1], s.at(-1)[1]) < a.y + .25 * a.h && Math.max(s[0][1], s.at(-1)[1]) > a.y + .75 * a.h; });
      if (belly) { const label = name(belly) === '3' ? 'B' : 'D', all = [...stem, ...belly].sort((p, q) => p - q); groups = [...groups.filter(g => g !== stem && g !== belly), all]; memo.set(all.join(), { list: [{ label, confidence: .85 }], cost: 0 }); }
    }
    // A "T" with one more leg under its roof is a π.
    for (const t of groups.filter(g => name(g) === 'T' && g.length === 2)) {
      const a = bounds(t.map(i => pts[i])), leg = groups.find(g => g !== t && g.length === 1 && ['1', '/', ')', 'L'].includes(name(g)) && (b => b.w < .5 * b.h && b.x + b.w / 2 > a.x && b.x + b.w / 2 < a.x + 1.1 * a.w && b.y > a.y - .1 * a.h && b.y < a.y + .45 * a.h && b.h < 1.2 * a.h && b.h > .5 * a.h)(bounds([pts[g[0]]])));
      if (leg) { const all = [...t, ...leg].sort((p, q) => p - q); groups = [...groups.filter(g => g !== t && g !== leg), all]; memo.set(all.join(), { list: [{ label: 'π', confidence: .85 }], cost: 0 }); }
    }
    // A dot straight above an upright stroke is an "i", and dots above and below a line are a "÷", even when they sit far off.
    const at = g => bounds(g.map(i => pts[i])), dots = () => groups.filter(g => name(g) === '.');
    const join = (list, label) => { const all = list.flat().sort((p, q) => p - q); groups = [...groups.filter(g => !list.includes(g)), all]; memo.set(all.join(), { list: [{ label, confidence: .8 }], cost: 0 }); };
    for (const line of groups.filter(g => name(g) === '-' && !holders.has(g[0]))) {
      const b = at(line), over = dots().filter(d => { const e = at(d), x = e.x + e.w / 2; return x > b.x && x < b.x + b.w; }), up = over.find(d => at(d).y < b.y && b.y - at(d).y < b.w), down = over.find(d => at(d).y > b.y + b.h && at(d).y - b.y < b.w);
      if (up && down) join([line, up, down], '÷');
    }
      const stems = groups.filter(g => ['1', '/', ']', '[', 'L'].includes(name(g)));
      for (const dot of groups.filter(g => g.length === 1)) {
        const e = at(dot), x = e.x + e.w / 2, away = g => { const b = at(g); return Math.max(0, b.x - x, x - b.x - b.w); };
        const fits = stems.filter(g => { const b = at(g); return g !== dot && groups.includes(g) && Math.max(e.w, e.h) < .4 * Math.min(b.h, 1.4 * usual) && !hooked(pts[g[0]], usual) && x > b.x - .3 * b.h && x < b.x + b.w + .45 * b.h && e.y + e.h < b.y + .1 * b.h && b.y - e.y - e.h < 1.1 * b.h; }).sort((p, q) => away(p) - away(q));
        // The dot belongs to the nearest stroke, and never to one whose neighbour is a better fit.
        if (fits.length && groups.includes(dot) && !groups.some(g => g !== dot && g !== fits[0] && g.length === 1 && at(g).h > 2 * e.h && away(g) < away(fits[0]) && at(g).y > e.y)) join([fits[0], dot], 'i');
      }
    // The same stroke with the dot straight below it is a "!", whether or not the two were already put together.
    const bang = (i, j) => { const b = bounds([pts[i]]), e = bounds([pts[j]]), foot = pts[i].reduce((p, q) => q[1] > p[1] ? q : p)[0]; return b.h > .4 * usual && b.w < .45 * b.h && Math.max(e.w, e.h) < .26 * b.h && Math.abs(e.x + e.w / 2 - foot) < .2 * b.h && e.y > b.y + b.h - .04 * b.h && e.y - b.y - b.h < .5 * b.h && !(e.w > 1.6 * e.h && e.w > .07 * b.h && pts.some((q, n) => n !== i && n !== j && (o => o.y > e.y - .02 * b.h && o.y < e.y + .8 * b.h && o.h > .3 * b.h && o.x < e.x + e.w + .1 * b.h && o.x + o.w > e.x - .1 * b.h)(bounds([q])))); };      // a short bar with something under it belongs to a fraction like ½
    for (const g of groups.filter(g => g.length === 2)) { const [i, j] = dims[g[0]] > dims[g[1]] ? g : [g[1], g[0]]; if (bang(i, j) && !saved.has(name(g))) memo.set(g.join(), { list: [{ label: '!', confidence: .8 }], cost: 0 }); }
    for (const stem of groups.filter(g => g.length === 1 && ['1', '/', 'L', '|', 'l', ')', '('].includes(name(g)))) { const dot = groups.includes(stem) && groups.find(g => g !== stem && g.length === 1 && bang(stem[0], g[0])); if (dot) join([stem, dot], '!'); }
    // Three or more dots in a row mean "and so on".
    { const row = dots().filter(g => g.length === 1).sort((a, b) => at(a).x - at(b).x); for (let i = 0; i + 2 < row.length; i++) { const run = [row[i]]; for (let j = i + 1; j < row.length; j++) { const p = at(run.at(-1)), q = at(row[j]); if (q.x - p.x < 1.1 * usual && Math.abs(q.y - p.y) < .35 * usual && !groups.some(g => !dots().includes(g) && at(g).x > p.x && at(g).x + at(g).w < q.x + q.w && Math.abs(at(g).y + at(g).h / 2 - p.y) < usual)) run.push(row[j]); else break; } if (run.length > 2) { join(run, '…'); i += run.length; } } }
    // ")(" squeezed together with no bracket open before it is a curly "x".
    for (const a of groups.filter(g => name(g) === ')')) {
      const p = at(a), c = groups.find(g => ['(', 'c', '<'].includes(name(g)) && (q => q.x > p.x && q.x - p.x - p.w < .12 * p.h && Math.abs(q.y - p.y) < .3 * p.h && Math.abs(q.h - p.h) < .35 * p.h)(at(g)));
      const before = l => groups.filter(g => name(g) === l && at(g).x < p.x).length;
      if (c && before('(') <= before(')')) join([a, c], 'x');
    }
    return groups.map(g => {
      const own = pins?.get(nameOf(idsOf(g))), list = own ? [{ label: own, confidence: 1 }] : ask(g).list;
      return { ...(own && { fixed: own }), label: list[0].label, confidence: list[0].confidence, alternatives: list.slice(1, 5), lookalikes: LOOKALIKES[list[0].label] ?? [],
        box: bounds(g.map(i => pts[i])), strokes: g.flatMap(i => idx[i]).sort((a, b) => a - b), ids: g.flatMap(i => idx[i]).sort((a, b) => a - b).map(i => input[i].id ?? i) };
    }).sort((a, b) => a.box.x + a.box.w / 2 - b.box.x - b.box.w / 2);
    }
  }

  return {
    /** Every symbol the built-in model was trained on. Taught symbols can be anything, and a dot is told by its size. */
    labels: model.labels.filter(l => l !== 'junk'),

    /** Which single symbol is this? */
    classify: strokes => classify(strokes.map(toPoints).filter(s => s.length)).list.slice(0, 5),

    /** Finds every symbol in a set of strokes, in left-to-right order. */
    read: input => prepare(input, 1)[0].symbols,

    /** Reads whole maths: tries the doubtful symbols both ways and keeps the reading that makes sense. Returns { symbols, lines, tilt, strokes, level, back }.
     *  Tilted writing is turned level first: boxes and `strokes` are then level, and `back(point)` gives the place on the page. */
    understand(input, { pins } = {}) {
      const plain = input.map(toPoints), all = bounds(plain.flat().length ? plain : [[[0, 0]]]), mid = [all.x + all.w / 2, all.y + all.h / 2], same = p => p;
      let best = { ...understand(prepare(input, tune.plans, pins), tune), tilt: 0, strokes: plain }, limit = best.cost;
      // Written at an angle? Turn it level and see whether it makes more sense. Level writing wins unless the other is clearly better.
      if (tune.tilt && input.length > 2) for (const { angle: d, votes } of slopes(mend(plain.filter(p => p.length)).map(m => m.points))) {
        const turn = turner(-d, mid), strokes = plain.map(p => p.map(turn)), got = understand(prepare(strokes.map((points, i) => ({ id: input[i].id ?? i, points })), tune.plans, pins), tune), cost = got.cost + tune.tilt * [1, .5, .15][Math.min(2, votes)] * (1 + Math.abs(d) / 20);
        if (cost < limit) { limit = cost; best = { ...got, tilt: d, strokes }; }
      }
      const d = best.tilt; return { ...best, cost: limit, level: d ? turner(-d, mid) : same, back: d ? turner(d, mid) : same };
    },

    /** "This is how I write a 3." Works at once, stays on this device. */
    teach(label, strokes) {
      const s = strokes.map(toPoints).filter(p => p.length);
      if (!label || !s.length) throw new Error('teach() needs a label and at least one stroke');
      const list = saved.get(label) ?? [];
      list.push({ strokes: s, f: unit(features(s)) });
      saved.set(label, list.slice(-12)); unsure();
    },
    forget(label) { unsure(); label === undefined ? saved.clear() : saved.delete(label); },

    /** Plain JSON for you to store wherever you like. Pass it back as { samples }. */
    exportSamples: () => Object.fromEntries([...saved].map(([l, e]) => [l, e.map(x => x.strokes)])),
    importSamples(all) { for (const [l, e] of Object.entries(all)) for (const s of e) this.teach(l, s); return this; },
  }.importSamples(samples);
}

/** Excalidraw: pass the scene's elements, get strokes ready for read(). */
export function fromExcalidraw(elements) {
  return elements.filter(e => e.type === 'freedraw' && !e.isDeleted).map(e => {
    const xs = e.points.map(p => p[0]), ys = e.points.map(p => p[1]), a = e.angle ?? 0, c = Math.cos(a), s = Math.sin(a);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    return { id: e.id, points: e.points.map(([x, y]) => [e.x + cx + (x - cx) * c - (y - cy) * s, e.y + cy + (x - cx) * s + (y - cy) * c]) };
  });
}
