// The arranger: from "which symbols, and where" to "what the maths means".
// Input: the list from reader.read(). Output: one entry per written line.

const FLAT = new Set([...'+-=÷±≈≠→⇒<>≤≥.∈']);          // their height says nothing about the size of the writing
const LOW = new Set([...'acemnrsuvwxzαγεσωπμ∞']);         // short letters: about 2/3 of a digit
const TAIL = new Set([...'ypgqjβμφψ']);                   // letters that hang below the line
const WORDS = ['arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'log', 'erf', 'ln', 'det'];
const LATEX = { '°': '\\circ ', '÷': '\\div ', '≤': '\\le ', '≥': '\\ge ', '≠': '\\ne ', '≈': '\\approx ', '±': '\\pm ', '→': '\\to ', '⇒': '\\Rightarrow ', '∈': '\\in ', '×': '\\times ', '·': '\\cdot ', '∞': '\\infty ', '∫': '\\int ', '∑': '\\sum ', '∏': '\\prod ', '∂': '\\partial ', '∇': '\\nabla ', '∀': '\\forall ', '∃': '\\exists ',
  'Δ': '\\Delta ', 'Ω': '\\Omega ', 'π': '\\pi ', 'θ': '\\theta ', 'α': '\\alpha ', 'β': '\\beta ', 'γ': '\\gamma ', 'δ': '\\delta ', 'ε': '\\varepsilon ', 'λ': '\\lambda ', 'μ': '\\mu ', 'σ': '\\sigma ', 'φ': '\\varphi ', 'ψ': '\\psi ', 'ω': '\\omega ', '{': '\\{', '}': '\\}' };
const SAME = { '0': ['o'], '1': ['l'], '9': ['g'], '5': ['s'] };
const OPEN = { '(': ')', '[': ']', '{': '}' }, CLOSE = new Set(')]}');
const isDigit = l => /^[0-9]$/.test(l);

const right = b => b.x + b.w, low = b => b.y + b.h, cx = b => b.x + b.w / 2, cy = b => b.y + b.h / 2;
const union = l => { const x = Math.min(...l.map(b => b.x)), y = Math.min(...l.map(b => b.y)); return { x, y, w: Math.max(...l.map(right)) - x, h: Math.max(...l.map(low)) - y }; };
const median = a => [...a].sort((p, q) => p - q)[a.length >> 1];

/** Writing size (height of a digit) and the line it stands on. Null when the shape cannot tell. */
function metrics(n) {
  const b = n.box;
  if (n.type === 'frac') return { em: n.em, base: n.bar + .35 * n.em };
  if (n.type === 'matrix') return { em: n.em, base: cy(b) + .35 * n.em };
  if (n.label === '|') return { em: b.h * .82, base: low(b) - b.h * .1 };
  if (n.type === 'big') return { em: n.em, base: n.base };
  if (n.type === 'root') return n.ref ?? { em: n.em, base: low(b) };
  if (FLAT.has(n.label)) return null;
  if (n.label === '∫' || n.label === '∑' || n.label === '∏') return { em: b.h * .75, base: low(b) - b.h * .12 };
  if (n.label === '(' || n.label === ')' || n.label === '[' || n.label === ']' || n.label === '{' || n.label === '}') return { em: b.h * .9, base: low(b) - b.h * .07 };
  if (TAIL.has(n.label)) return { em: b.h, base: low(b) - b.h * .33 };
  if (LOW.has(n.label)) return { em: Math.max(b.h, b.w * .6) / .66, base: low(b) };
  return { em: b.h, base: low(b) };
}
const typical = nodes => { const m = nodes.map(metrics).filter(Boolean).map(m => m.em); return m.length ? median(m) : Math.max(...nodes.map(n => Math.max(n.box.w, n.box.h))); };

/** Symbols stacked on one side of a bar, growing outwards while there is no big empty space. */
function stack(bar, nodes, up) {
  const b = bar.box, pad = n => Math.min(.12 * b.w, .3 * n.box.w);
  const cand = nodes.filter(n => n !== bar && cx(n.box) > b.x - pad(n) && cx(n.box) < right(b) + pad(n) && (up ? cy(n.box) < cy(b) && low(n.box) < cy(b) + .25 * n.box.h : cy(n.box) > cy(b) && n.box.y > cy(b) - .25 * n.box.h));
  const got = new Set(); let edge = cy(b), grew = true;
  while (grew) {
    grew = false;
    for (const n of cand) if (!got.has(n)) {
      const gap = up ? edge - low(n.box) : n.box.y - edge, size = metrics(n)?.em ?? median(cand.map(c => Math.max(c.box.h, c.box.w)));
      if (gap < (got.size ? .3 : .75) * size) { got.add(n); edge = up ? Math.min(edge, n.box.y) : Math.max(edge, low(n.box)); grew = true; }
    }
  }
  return [...got];
}

/** In d/dx, one clear d settles the other. */
function derivative(top, bottom) {
  const first = l => l.reduce((a, b) => a.box.x < b.box.x ? a : b), a = first(top), b = first(bottom);
  if (bottom.length < 2 || bottom.length > 3) return;
  for (const l of ['d', '∂']) for (const [p, q, lq] of [[a, b, bottom], [b, a, top]]) if (p.label === l && q.label !== l && lq.length < 4 && looks(q, l, .003)) q.label = l;
}

function fractions(nodes) {
  const bars = nodes.filter(n => n.label === '-').sort((a, b) => b.box.w - a.box.w);
  for (const bar of bars) {
    if (!nodes.includes(bar)) continue;
    const top = stack(bar, nodes, true), bottom = stack(bar, nodes, false);
    if (!top.length || !bottom.length) continue;
    // A bar must reach across what it divides. A plain minus between two lines of writing does not.
    const inner = union([...top, ...bottom].map(n => n.box));
    if (bar.box.w < .6 * inner.w) continue;
    derivative(top, bottom);
    const em = typical([...top, ...bottom]);
    const f = { type: 'frac', bar: cy(bar.box), em, box: union([bar, ...top, ...bottom].map(n => n.box)), top: line(big(fractions(top))), bottom: line(big(fractions(bottom))), ids: [bar, ...top, ...bottom].flatMap(n => n.ids) };
    nodes = [...nodes.filter(n => n !== bar && !top.includes(n) && !bottom.includes(n)), f];
  }
  return nodes;
}

/** Is n under this root? A wide line must fit inside, or it is the fraction bar the root stands on. */
const under = (n, b) => cx(n.box) > b.x + .1 * b.w && cx(n.box) < right(b) + .06 * b.w && cy(n.box) > b.y && n.box.y > b.y - .3 * n.box.h && cy(n.box) < low(b) + (FLAT.has(n.label) ? 0 : .15) * b.h
  && n.box.x > b.x && right(n.box) < right(b) + .25 * Math.max(n.box.w, n.box.h);

function roots(nodes) {
  // Smallest first, so a root inside a root is finished before the outer one.
  for (const r of nodes.filter(n => n.label === '√').sort((a, b) => a.box.w * a.box.h - b.box.w * b.box.h)) {
    const b = r.box, others = nodes.filter(n => n !== r);
    const index = others.filter(n => !FLAT.has(n.label) && n.box.h < .55 * b.h && low(n.box) < b.y + .6 * b.h && cx(n.box) < b.x + Math.min(.35 * b.w, .5 * b.h) && right(n.box) < b.x + Math.min(.45 * b.w, .6 * b.h) && cx(n.box) > b.x - .35 * b.h && cy(n.box) < b.y + .5 * b.h && low(n.box) > b.y - .35 * b.h);
    const inside = others.filter(n => !index.includes(n) && under(n, b));
    if (!inside.length) continue;
    const parts = [r, ...index, ...inside];
    const known = [...inside].sort((p, q) => p.box.x - q.box.x).map(metrics).find(Boolean);
    nodes = [...nodes.filter(n => !parts.includes(n)), { type: 'root', ref: known, em: typical(inside), box: union(parts.map(n => n.box)), index: index.length ? line(index) : null, inside: line(big(inside)), ids: parts.flatMap(n => n.ids) }];
  }
  return nodes;
}

// ---- Signs with small writing around them: lim, ∑, ∏, ∫ ----
const looks = (n, l, min = .01) => n.type === 'symbol' && (n.label === l || (SAME[n.label] ?? []).includes(l) || !!n.lookalikes?.includes(l) || !!n.alternatives?.some(a => a.confidence > min && (a.label === l || (SAME[a.label] ?? []).includes(l))));
const isArrow = n => looks(n, '→', .1);
const sizeOf = n => Math.max(n.box.h, n.box.w * .6);

/** One row of small writing, starting from the symbols that touch the zone and growing sideways. */
function row(cand, seed, reach) {
  const got = new Set(seed);
  for (let grew = true; grew;) {
    grew = false;
    const u = union([...got].map(n => n.box));
    for (const n of cand) if (!got.has(n)) {
      const dx = Math.max(n.box.x - right(u), u.x - right(n.box)), dy = Math.max(n.box.y - low(u), u.y - low(n.box));
      if (dx < reach && dy < .15 * reach) { got.add(n); grew = true; break; }
    }
  }
  return [...got];
}

function limits(nodes) {
  const byX = [...nodes].sort((a, b) => cx(a.box) - cx(b.box));
  for (const m of byX.filter(n => looks(n, 'm', .02) || (n.type === 'symbol' && 'nuwμωa'.includes(n.label)))) {
    // Walk left from the m: an i, then an l, all standing on about the same line.
    const level = n => n !== m && n.type === 'symbol' && Math.abs(low(n.box) - low(m.box)) < .5 * Math.max(m.box.h, n.box.h) && n.box.h > .5 * m.box.h && n.box.w < Math.max(1.2 * m.box.h, .95 * n.box.h);
    const before = byX.filter(n => level(n) && cx(n.box) < m.box.x + .1 * m.box.w && m.box.x - right(n.box) < 3.2 * m.box.h).slice(-2);
    if (!before.length) continue;
    // "li" written close together may have been read as one shape, such as π. An arrow below still gives it away.
    const thin = n => n.box.w < .45 * n.box.h, near = before.at(-1), merged = 'πnuh∏k'.includes(near.label) && near.box.h > 1.1 * m.box.h;
    if (!merged && before.length < 2) continue;
    const [l, i] = merged ? [near, near] : before;
    if (!merged && (!(looks(l, 'l') || thin(l)) || !(looks(i, 'i') || looks(i, 'j') || thin(i)))) continue;
    const word = union([l.box, i.box, m.box]), tall = Math.max(l.box.h, m.box.h * 1.4), cand = nodes.filter(n => n !== l && n !== i && n !== m && cy(n.box) > low(word) && n.box.y > low(word) - .2 * tall && n.box.y < low(word) + 1.1 * tall);
    const arrow = cand.filter(n => isArrow(n) && cx(n.box) > word.x - .3 * word.w && cx(n.box) < right(word) + .5 * word.w).sort((a, b) => a.box.y - b.box.y)[0];
    const sure = !merged && l.label !== 'x' && m.label === 'm' && looks(i, 'i', .3) && (looks(l, 'l', .3));
    if (!arrow && !sure) continue;
    const under = arrow ? row(cand.filter(n => cy(n.box) > arrow.box.y - .8 * tall && cy(n.box) < low(arrow.box) + .6 * tall), [arrow], .55 * tall) : [];
    const parts = [...new Set([l, i, m, ...under])];
    nodes = [...nodes.filter(n => !parts.includes(n)), { type: 'big', name: 'lim', em: Math.max(l.box.h, m.box.h / .7), base: low(m.box), word, below: under.length ? line(big(variable(under))) : null, above: null, box: union(parts.map(n => n.box)), ids: parts.flatMap(n => n.ids) }];
    return limits(nodes);
  }
  return nodes;
}

function stacked(nodes) {                 // ∑ and ∏: small writing directly above and below
  for (const s of nodes.filter(n => n.label === '∑' || n.label === '∏')) {
    const b = s.box, others = nodes.filter(n => n !== s), over = n => right(n.box) > b.x - .1 * b.w && n.box.x < right(b) + .1 * b.w && cx(n.box) > b.x - .4 * b.w && cx(n.box) < right(b) + .4 * b.w, small = n => n.box.h < .75 * b.h;
    const take = up => {
      const cand = others.filter(n => small(n) && (up ? low(n.box) < b.y + .15 * b.h && low(n.box) > b.y - .6 * b.h : n.box.y > low(b) - .15 * b.h && n.box.y < low(b) + .6 * b.h));
      const seed = cand.filter(over); if (!seed.length) return [];
      const first = seed.reduce((p, q) => (up ? low(p.box) > low(q.box) : p.box.y < q.box.y) ? p : q);
      return row(cand.filter(n => n.box.y < low(first.box) + .3 * b.h && low(n.box) > first.box.y - .3 * b.h), [first], .36 * b.h);
    };
    const above = take(true), below = take(false).filter(n => !above.includes(n)), parts = [s, ...above, ...below];
    nodes = [...nodes.filter(n => !parts.includes(n)), { type: 'big', name: s.label, em: b.h * .8, base: low(b) - b.h * .05, word: b, above: above.length ? line(big(above)) : null, below: below.length ? line(big(variable(below))) : null, box: union(parts.map(n => n.box)), ids: parts.flatMap(n => n.ids) }];
  }
  return nodes;
}

function integrals(nodes) {               // ∫: bounds at the tips, beside them or above and below
  for (const s of nodes.filter(n => n.label === '∫').sort((a, b) => b.box.x - a.box.x)) {
    const b = s.box, others = nodes.filter(n => n !== s), small = n => n.box.h < .55 * b.h && n.type !== 'big';
    // A bound often tucks into the curve of the sign. What is integrated never does.
    const tucked = n => small(n) && n.box.x < right(b) - .04 * b.w && cy(n.box) > b.y + .62 * b.h && low(n.box) > low(b) - .07 * b.h;
    // What is being integrated starts at the first thing standing beside the middle of the sign.
    const wall = Math.min(Infinity, ...others.filter(n => cx(n.box) > cx(b) && n.box.y < b.y + .62 * b.h && low(n.box) > b.y + .4 * b.h && !tucked(n) && !(small(n) && (low(n.box) < b.y + .5 * b.h || n.box.y > b.y + .6 * b.h))).map(n => cx(n.box)));
    const take = up => {
      const cand = others.filter(n => small(n) && cx(n.box) < wall && cx(n.box) > b.x - .3 * b.h && (up ? cy(n.box) < b.y + .27 * b.h && low(n.box) > b.y - .45 * b.h : (tucked(n) || cy(n.box) > b.y + .73 * b.h) && n.box.y < low(b) + .45 * b.h));
      const seed = cand.filter(n => n.box.x < right(b) + .28 * b.h).sort((p, q) => Math.abs(cx(p.box) - cx(b)) - Math.abs(cx(q.box) - cx(b)))[0];
      return seed ? row(cand, [seed], .2 * b.h) : [];
    };
    const above = take(true), below = take(false), parts = [s, ...above, ...below];
    nodes = [...nodes.filter(n => !parts.includes(n)), { type: 'big', name: '∫', em: b.h * .7, base: low(b) - b.h * .12, word: b, above: above.length ? line(big(above)) : null, below: below.length ? line(big(below)) : null, box: union(parts.map(n => n.box)), ids: parts.flatMap(n => n.ids) }];
  }
  return nodes;
}
/** A cross where a letter must stand is an x, unless it looked like a t. */
const crossed = n => (n.alternatives?.find(a => a.label === 't')?.confidence ?? 0) > .15 ? 't' : 'x';
/** "i = 1" under a sum and "x → 0" under a lim must start with a letter, so a digit there was misread. */
function variable(nodes) {
  const l = [...nodes].sort((a, b) => a.box.x - b.box.x), [n, next] = l;
  if (!next || n.type !== 'symbol' || !(next.label === '=' || isArrow(next)) || /^\p{L}$/u.test(n.label)) return nodes;
  const letter = n.label === '+' ? crossed(n) : n.alternatives?.find(a => /^[a-z]$/.test(a.label) && a.confidence > .003)?.label ?? { '1': 'i', '+': 'x', '×': 'x', '2': 'x', '≈': 'x' }[n.label];
  return letter ? nodes.map(m => m === n ? { ...n, label: letter } : m) : nodes;
}
const big = nodes => limits(stacked(integrals(nodes)));

const OPERATOR = new Set([...'+-=÷±≈≠→⇒<>≤≥×·/∈']);
/** An upright line can be a 1 or half of |x|. Bars come in pairs, stand taller than the digits, and hold something that makes sense. */
function bars(nodes) {
  const thin = nodes.filter(n => n.type === 'symbol' && '1|/'.includes(n.label) && n.box.w < .3 * n.box.h); if (thin.length < 2) return nodes;
  const rest = nodes.filter(n => !thin.includes(n)), sizes = rest.map(metrics).filter(Boolean).map(m => m.em); if (!sizes.length) return nodes;
  const em = median(sizes), label = n => n?.type === 'symbol' ? n.label : '', op = n => OPERATOR.has(label(n)), letter = n => n && (n.type !== 'symbol' || /^\p{L}$/u.test(n.label)), out = [...nodes]; let from = 0;
  for (let i = 0; i < out.length; i++) {
    if (i < from || !thin.includes(out[i])) continue; const a = out[i];
    for (let j = i + 2; j < out.length; j++) {
      const b = out[j]; if (!thin.includes(b)) continue; const inside = out.slice(i + 1, j), h = [a.box.h, b.box.h];
      if (Math.min(...h) < .72 * Math.max(...h) || Math.abs(cy(a.box) - cy(b.box)) > .3 * Math.max(...h)) continue;
      if (op(inside.at(-1)) || (op(inside[0]) && label(inside[0]) !== '-')) continue;
      let deep = 0; if (inside.some(n => (label(n) in OPEN ? deep++ : CLOSE.has(label(n)) && deep--, deep < 0)) || deep) continue;
      const before = out[i - 1], after = out[j + 1], floor = inside.map(metrics).filter(Boolean), hang = floor.length ? Math.max(-.2, Math.min(.4, (Math.min(low(a.box), low(b.box)) - median(floor.map(m => m.base))) / em)) : 0;
      const tall = Math.min(...h) / em, fits = (!before || !/^\d$/.test(label(before))) && (!after || !/^\d$/.test(label(after)) || cy(after.box) < b.box.y + .4 * b.box.h);
      // "1y" and "y1" are things nobody writes, so there equal height is enough. "1x1" can be 1 × 1.
      const strange = letter(inside[0]) && letter(inside.at(-1)) && !(inside.length === 1 && label(inside[0]) === 'x' && tall < 1.06);
      const odd = letter(inside[0]) || letter(inside.at(-1)) ? .08 : 0, sure = tall + 1.5 * hang + odd;
      if (!(sure > (fits ? 1.24 : 1.36) || (strange && fits && tall + hang > .93))) continue;
      out[i] = { ...a, label: '|', bar: 'open' }; out[j] = { ...b, label: '|', bar: 'close' }; from = j + 1; break;
    }
  }
  return out;
}

/** One level of writing: finds what stands on the line, and what floats above it or hangs below it. */
function line(nodes) {
  nodes = bars([...nodes].sort((a, b) => a.box.x - b.box.x));
  const out = []; let ref = null;
  const first = nodes.find(metrics);
  if (first) ref = metrics(first);
  const rise = (n, m) => m ? (ref.base - m.base) / ref.em : (ref.base - .35 * ref.em - cy(n.box)) / ref.em;
  const raised = n => { const m = metrics(n); return m && rise(n, m) > (m.em / ref.em < .8 ? .33 : .42); };
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i], m = metrics(n), last = out.at(-1);
    let where = 'main';
    // Prime marks: tiny, upright, beside the top of a letter.
    const mark = last && n.type === 'symbol' && ['1', '/', ')', "'"].includes(n.label) && /^[a-zA-Zφψ]$/.test(last.node.label ?? '') && ref && n.box.h < .55 * ref.em && n.box.h < .75 * last.node.box.h && n.box.w < .7 * n.box.h && cy(n.box) < last.node.box.y + .4 * last.node.box.h && last.sup.every(p => p.mark);
    // y″: the second small mark stands right beside the first and is about as tall.
    const one = last?.sup.at(-1), twin = one?.mark && last.sup.length < 3 && n.type === 'symbol' && ['1', '/', ')', "'"].includes(n.label) && n.box.w < .7 * n.box.h && n.box.h < 1.7 * one.box.h && n.box.h < .75 * last.node.box.h && n.box.h > .5 * one.box.h && n.box.x - one.box.x < 1.2 * Math.max(one.box.h, n.box.h) && Math.abs(cy(n.box) - cy(one.box)) < .95 * one.box.h && cy(n.box) < last.node.box.y + .6 * last.node.box.h;
    if (mark || twin) { last.sup.push({ ...n, mark: true }); continue; }
    if (last && ref && n.label !== '…' && last.node.label !== '…' && !(EQUALS.has(n.label) && nodes[i + 1]) && (!FLAT.has(last.node.label) || last.sup.length) && !(last.node.label in OPEN) && last.node.bar !== 'open' && last.node.type !== 'big') {
      const up = rise(n, m), small = m ? m.em / ref.em : 1, next = nodes.slice(i + 1).find(metrics);
      if (m ? raised(n) : up > .45 || (up > .12 && next && raised(next))) where = 'sup';
      else if (m && small < .85 && up < (small < .7 ? -.12 : -.2)) where = 'sub';
    }
    if (where === 'main') { out.push({ node: n, sup: [], sub: [] }); if (m) ref = m; }
    else last[where].push(n);
  }
  return build(out);
}

const names = n => new Set([n.label, ...(SAME[n.label] ?? []), ...(n.lookalikes ?? []), ...(n.alternatives ?? []).filter(a => a.confidence > .01).flatMap(a => [a.label, ...SAME[a.label] ?? []])]);

/** 30°: a small round ring, far smaller than a power of zero, high up after a number. */
const DEGREE = '°', ANGLED = new Set(['sin', 'cos', 'tan', 'sec', 'csc', 'cot']);
const ringed = n => n.type === 'symbol' && (n.label === DEGREE || ['0', 'o', 'O'].includes(n.label) || looks(n, '0', .05) || looks(n, 'O', .05));
const ring = (n, em) => ringed(n) && n.box.h < .38 * em && n.box.w < .45 * em && n.box.w > .55 * n.box.h && n.box.w < 1.8 * n.box.h;
const rings = new WeakSet(), isPower = t => t.type === 'power' && t.sup && !t.sub, circled = (t, box, ids) => ({ ...t, sup: { type: 'row', items: [{ type: 'symbol', label: DEGREE, box, ids }] } });
/** sin 30⁰ means thirty degrees, however big the ring was drawn. Nobody takes the sine of a power of zero. */
function angles(items) {
  const turn = t => {
    if (t.type === 'group') return { ...t, inside: { ...t.inside, items: t.inside.items.map(turn) } };
    if (t.type === 'frac') return { ...t, top: { ...t.top, items: t.top.items.map(turn) }, bottom: { ...t.bottom, items: t.bottom.items.map(turn) } };
    if (!isPower(t) || t.sup.items.length !== 1) return t; const z = t.sup.items[0];
    return (t.base.type === 'number' && (z.value === '0' || 'oO'.includes(z.label ?? '-'))) || rings.has(t) ? circled(t, z.box, z.ids) : t;
  };
  if (items.some(isDegrees)) return items.map(t => t.base?.type === 'function' ? t : turn(t));      // one clear ring, and the others on the line are rings too
  let on = false; return items.map((t, i) => { const f = t.type === 'function' ? t : t.type === 'power' && t.base.type === 'function' ? t.base : null; if (f) { on = ANGLED.has(f.name) && !(t.sup && toText(t.sup) === '-1'); return t; } if (t.type === 'symbol' && '+-×·÷/=<>≤≥≠≈,'.includes(t.label)) { if (t.label !== '-' || items[i - 1]?.type !== 'function') on = false; return t; } return on ? turn(t) : t; });
}

const RELATION = new Set(['=', '→', '≤', '≥', '<', '>', '+', '÷', '≈', '≠', ')', ']']);
function build(items) {
  // A leaning x looks like "+". But "+ → 0", "+ = 4" and a plus with a power make no sense, so it is an x.
  items = items.map((it, i) => {
    const n = it.node, next = items[i + 1]?.node;
    if (n.label === '+' && (it.sup.length || (next && RELATION.has(next.label)))) return { ...it, node: { ...n, label: crossed(n) } };
    return it;
  });
  // "L2" and "j00" are numbers that start with a careless 1: nobody writes a letter straight before a digit.
  items = items.map((it, i) => { const n = it.node, next = items[i + 1]; return n.type === 'symbol' && !n.fixed && ['L', 'j', 'l', 'I'].includes(n.label) && !it.sup.length && !it.sub.length && next?.node.type === 'symbol' && isDigit(next.node.label) ? { ...it, node: { ...n, label: '1' } } : it; });
  // sin, cos, log ... even when the reader said "5in" or "c0s".
  for (let i = 0; i < items.length; i++) for (const w of WORDS) {
    const part = items.slice(i, i + w.length);
    if (part.length < w.length || part.some((p, k) => p.node.type !== 'symbol' || !names(p.node).has(w[k]) || (k < w.length - 1 && (p.sup.length || p.sub.length)))) continue;
    if (part.every(p => isDigit(p.node.label))) continue;
    items = [...items.slice(0, i), { ...part.at(-1), node: { type: 'function', name: w, box: union(part.map(p => p.node.box)), ids: part.flatMap(p => p.node.ids) } }, ...items.slice(i + w.length)];
    break;
  }
  // One letter of the word was unclear: "nin(x)" and "sim(x)" can only be sin(x).
  for (let i = 0; i + 3 < items.length; i++) for (const w of ['sin', 'cos', 'tan', 'log']) {
    const part = items.slice(i, i + 3), good = part.filter((p, k) => p.node.type === 'symbol' && names(p.node).has(w[k])).length, clear = part.filter((p, k) => p.node.label === w[k]).length;
    if (items[i + 3].node.label !== '(' || good < 2 || !clear || part.some((p, k) => p.node.type !== 'symbol' || !/^[\p{L}\d]$/u.test(p.node.label) || (k < 2 && (p.sup.length || p.sub.length))) || part.filter(p => isDigit(p.node.label)).length > 1) continue;
    items = [...items.slice(0, i), { ...part[2], node: { type: 'function', name: w, box: union(part.map(p => p.node.box)), ids: part.flatMap(p => p.node.ids) } }, ...items.slice(i + 3)]; break;
  }
  // The "dx" that ends an integral, even when the d looked like a 4.
  const isLetter = it => it && it.node.type === 'symbol' && /^[a-zθφ]$/.test(it.node.label);
  const starts = items.map((it, i) => it.node.name === '∫' ? i : -1).filter(i => i >= 0);
  if (starts.length) {
    const from = starts.at(-1) + 1;
    if (!items.some((it, i) => i >= from && it.node.label === 'd' && isLetter(items[i + 1]))) for (let i = items.length - 2; i >= from; i--) if (isLetter(items[i + 1]) && looks(items[i].node, 'd', .003) && !items[i].sup.length) { items = items.map((it, k) => k === i ? { ...it, node: { ...it.node, label: 'd' } } : it); break; }
  }
  if (starts.length && items.length > 2 && items.at(-1).node.label === '+' && items.at(-2).node.label === 'd') items = items.map((it, k) => k === items.length - 1 ? { ...it, node: { ...it.node, label: 't' } } : it);
  // A speck with nothing to multiply on its left is not a sign.
  items = items.filter((it, i) => !(it.node.label === '.' && items.length > 1 && !it.sup.length && !it.sub.length && (!i || items[i - 1].node.type === 'big' || RELATION.has(items[i - 1].node.label) && !CLOSE.has(items[i - 1].node.label)) && !(items[i + 1] && isDigit(items[i + 1].node.label ?? ''))));
  const digit = it => it && it.node.type === 'symbol' && isDigit(it.node.label), plain = it => !it.sup.length && !it.sub.length;
  const row = [], open = [];
  // Small upright marks beside a letter: f'(x), y''.
  const marks = it => it.sup.length > 0 && it.sup.length < 4 && !it.sub.length && /^[a-zA-Zφψ]$/.test(it.node.label ?? '') && it.sup.every(p => p.type === 'symbol' && p.box.w < .7 * p.box.h && ['1', '/', "'", ')', '.'].includes(p.label)) ? it.sup.length : 0;
  const attach = (base, it) => {
    const t = attach_(base, it); if (it.sup.length !== 1 || it.sub.length || t.type !== 'power') return t; const m = metrics(it.node), z = it.sup[0]; if (!m || !ring(z, m.em)) return t;
    if (base.type === 'number') return circled(t, z.box, z.ids); rings.add(t); return t;
  };
  const attach_ = (base, it) => marks(it) ? { type: 'prime', base, count: marks(it), ids: [...(base.ids ?? []), ...it.sup.flatMap(p => p.ids)] } : plain(it) ? base : { type: 'power', base, sup: it.sup.length ? line(it.sup) : null, sub: it.sub.length ? line(it.sub) : null };
  for (let i = 0; i < items.length; i++) {
    const it = items[i], n = it.node, here = open.length ? open.at(-1).items : row;
    if (n.type !== 'symbol') { here.push(attach(n, it)); continue; }
    if (digit(it)) {                                     // 1 2 . 5  ->  the number 12.5
      let v = n.label, j = i; const ids = [...n.ids], b = [n.box];
      while (plain(items[j]) && j + 1 < items.length) {
        const next = items[j + 1], after = items[j + 2], m = metrics(n);
        const point = next.node.label === '.' && plain(next) && digit(after) && !v.includes('.') && cy(next.node.box) > m.base - .3 * m.em;
        if (digit(next)) { v += next.node.label; j++; }
        else if (point) { v += '.' + after.node.label; ids.push(...next.node.ids); j += 2; }
        else break;
        ids.push(...items[j].node.ids); b.push(items[j].node.box);
      }
      i = j; here.push(attach({ type: 'number', value: v, box: union(b), ids }, items[j])); continue;
    }
    if (n.label in OPEN || n.bar === 'open') { open.push({ start: n, items: [] }); continue; }
    if ((CLOSE.has(n.label) || n.bar === 'close') && open.length) {
      const g = open.pop(), parent = open.length ? open.at(-1).items : row;
      parent.push(attach({ type: 'group', open: g.start.label, close: n.label, inside: { type: 'row', items: g.items }, ids: [...g.start.ids, ...n.ids] }, it)); continue;
    }
    // "3 x 4" is a times sign. "3x" is a letter.
    let label = n.label;
    if (label === 'x' && plain(it) && digit(items[i - 1]) && digit(items[i + 1])) label = '×';
    if (label === '.' && i && i + 1 < items.length) label = '·';
    here.push(attach({ type: 'symbol', label, box: n.box, ids: n.ids }, it));
  }
  while (open.length) { const g = open.pop(), parent = open.length ? open.at(-1).items : row; parent.push({ type: 'symbol', label: g.start.label, unclosed: true, box: g.start.box, ids: g.start.ids }, ...g.items); }
  return { type: 'row', items: angles(row) };
}

const BIG = { lim: '\\lim', '∫': '\\int', '∑': '\\sum', '∏': '\\prod' }, PLAIN = { lim: 'lim', '∫': 'integral', '∑': 'sum', '∏': 'product' };

/** Is this a number of degrees, like 30°? */
export const isDegrees = t => t?.type === 'power' && !t.sub && t.sup?.items.length === 1 && t.sup.items[0].label === DEGREE;

export function toLatex(t) {
  if (!t) return '';
  switch (t.type) {
    case 'row': return t.items.map(toLatex).join('').trim();
    case 'number': return t.value;
    case 'symbol': return LATEX[t.label] ?? t.label;
    case 'function': return /^(erfi?|[SCE]i)$/.test(t.name) ? `\\operatorname{${t.name}} ` : `\\${t.name} `;
    case 'prime': return toLatex(t.base).trim() + "'".repeat(t.count);
    case 'big': return `${BIG[t.name]}${t.below ? `_{${toLatex(t.below)}}` : ''}${t.above ? `^{${toLatex(t.above)}}` : ''} `;
    case 'matrix': { const k = { '[': 'bmatrix', '(': 'pmatrix', '|': 'vmatrix' }[t.open]; return `\\begin{${k}}${t.rows.map(r => r.map(toLatex).join(' & ')).join(' \\\\ ')}\\end{${k}}`; }
    case 'frac': return `\\frac{${toLatex(t.top)}}{${toLatex(t.bottom)}}`;
    case 'root': return `\\sqrt${t.index ? `[${toLatex(t.index)}]` : ''}{${toLatex(t.inside)}}`;
    case 'group': return `${LATEX[t.open] ?? t.open}${toLatex(t.inside)}${LATEX[t.close] ?? t.close}`;
    case 'power': return `${toLatex(t.base).trim()}${t.sub ? `_{${toLatex(t.sub)}}` : ''}${t.sup ? `^{${toLatex(t.sup)}}` : ''}`;
  }
}

export function toText(t) {
  if (!t) return '';
  const wrap = r => { const s = toText(r); return /^([0-9.]+|[^\s])$/u.test(s) ? s : `(${s})`; };
  switch (t.type) {
    case 'row': return t.items.map(toText).join('');
    case 'number': return t.value;
    case 'symbol': return t.label;
    case 'function': return t.name + ' ';
    case 'prime': return toText(t.base).trim() + "'".repeat(t.count);
    case 'big': return PLAIN[t.name] + (t.below || t.above ? `[${[t.below, t.above].map(b => b ? toText(b) : '').join(t.above ? ' to ' : '')}]` : '') + ' ';
    case 'matrix': return t.open + t.rows.map(r => r.map(toText).join(', ')).join('; ') + t.close;
    case 'frac': return `${wrap(t.top)}/${wrap(t.bottom)}`;
    case 'root': return t.index ? `root(${toText(t.index)}, ${toText(t.inside)})` : `sqrt(${toText(t.inside)})`;
    case 'group': return t.open + toText(t.inside) + t.close;
    case 'power': return isDegrees(t) ? toText(t.base).trim() + DEGREE : toText(t.base).trim() + (t.sub ? `_${wrap(t.sub)}` : '') + (t.sup ? `^${wrap(t.sup)}` : '');
  }
}

const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
/** MathML: browsers draw this as real maths, with no library. Given the symbols that were read, each one on screen says which it is: data-i is its place in that list. */
export function toMathML(t, symbols) {
  const all = symbols?.map((s, i) => ({ ...s, i })) ?? [], idOf = l => [...l].map(String).sort().join(), within = ids => { const s = new Set(ids?.map(String)); return all.filter(a => a.ids.every(i => s.has(String(i)))).sort((a, b) => a.box.x - b.box.x); };
  const tag = s => s ? ` data-i="${s.i}"` : '', same = ids => ids?.length ? all.find(a => idOf(a.ids) === idOf(ids)) : null;
  const spelled = (word, ids, el) => { const p = all.length ? within(ids) : []; return p.length === word.length ? [...word].map((c, k) => el(c, tag(p[k]))).join('') : el(word, ''); };
  const row = r => `<mrow>${r ? inner(r) : ''}</mrow>`;
  const inner = t => {
    switch (t.type) {
      case 'row': return t.items.map(inner).join('');
      case 'number': return spelled(t.value, t.ids, (c, d) => `<mn${d}>${c}</mn>`);
      case 'symbol': return /[\p{L}∞]/u.test(t.label) ? `<mi${tag(same(t.ids))}>${esc(t.label)}</mi>` : `<mo${tag(same(t.ids))}>${esc(t.label === '-' ? '−' : t.label)}</mo>`;
      case 'function': return spelled(t.name, t.ids, (c, d) => `<mi${d && ' mathvariant="normal"' + d}>${c}</mi>`) + '<mo>&#x2061;</mo>';
      case 'prime': return `<msup><mrow>${inner(t.base)}</mrow><mo>${'′'.repeat(t.count)}</mo></msup>`;
      case 'big': {
        const o = t.name === 'lim' ? '<mo movablelimits="false">lim</mo>' : `<mo largeop="true" movablelimits="false"${tag(within(t.ids).filter(s => s.label === t.name).sort((a, b) => b.box.h - a.box.h)[0])}>${t.name}</mo>`, k = t.name === '∫' ? ['msubsup', 'msub', 'msup'] : ['munderover', 'munder', 'mover'];
        return t.below && t.above ? `<${k[0]}>${o}${row(t.below)}${row(t.above)}</${k[0]}>` : t.below ? `<${k[1]}>${o}${row(t.below)}</${k[1]}>` : t.above ? `<${k[2]}>${o}${row(t.above)}</${k[2]}>` : o;
      }
      case 'matrix': return `<mrow><mo stretchy="true">${t.open}</mo><mtable>${t.rows.map(r => `<mtr>${r.map(c => `<mtd>${row(c)}</mtd>`).join('')}</mtr>`).join('')}</mtable><mo stretchy="true">${t.close}</mo></mrow>`;
      case 'frac': return `<mfrac>${row(t.top)}${row(t.bottom)}</mfrac>`;
      case 'root': return t.index ? `<mroot>${row(t.inside)}${row(t.index)}</mroot>` : `<msqrt>${row(t.inside)}</msqrt>`;
      case 'group': { const e = within(t.ids); return `<mrow><mo${tag(e.find(s => s.label === t.open))}>${t.open}</mo>${row(t.inside)}<mo${tag(e.findLast(s => s.label === t.close))}>${t.close}</mo></mrow>`; }
      case 'power': if (isDegrees(t)) return `<mrow>${inner(t.base)}<mo${tag(same(t.sup?.items?.[0]?.ids))}>°</mo></mrow>`; { const b = `<mrow>${inner(t.base)}</mrow>`; return t.sup && t.sub ? `<msubsup>${b}${row(t.sub)}${row(t.sup)}</msubsup>` : t.sup ? `<msup>${b}${row(t.sup)}</msup>` : `<msub>${b}${row(t.sub)}</msub>`; }
    }
  };
  return `<math display="block">${row(t)}</math>`;
}

/** A bracket with no partner was probably something else, like a "c" read as "[". */
function fixBrackets(symbols) {
  const s = [...symbols].sort((a, b) => a.box.x - b.box.x), open = [], alone = new Set();
  for (const x of s) if (x.label in OPEN) open.push(x); else if (CLOSE.has(x.label)) { let k = open.length - 1; while (k >= 0 && OPEN[open[k].label] !== x.label) k--; k < 0 ? alone.add(x) : open.splice(k, 1); }
  open.forEach(x => alone.add(x));
  const heights = s.filter(x => !(x.label in OPEN) && !CLOSE.has(x.label) && !FLAT.has(x.label)).map(x => x.box.h), h = heights.length ? median(heights) : 0;
  return symbols.map(x => { if (alone.has(x) && '[]'.includes(x.label) && x.box.h < 1.4 * h && x.box.w < .3 * x.box.h) return { ...x, label: '1' }; const alt = alone.has(x) && x.alternatives?.find(a => !(a.label in OPEN) && !CLOSE.has(a.label) && a.confidence > .01); return alt ? { ...x, label: alt.label, confidence: alt.confidence } : x; });
}

const swap = (x, l) => ({ ...x, label: l, confidence: x.alternatives?.find(a => a.label === l)?.confidence ?? x.confidence });
/** Lookalikes that only the rest of the page can settle. */
function sense(symbols) {
  const alt = (n, l, min = .01) => n.label === l || !!n.alternatives?.some(a => a.label === l && a.confidence > min);
  const small = (a, b) => a.box.h < .75 * b.box.h, near = (a, b) => cx(a.box) > b.box.x - .4 * b.box.w && cx(a.box) < right(b.box) + .4 * b.box.w;
  const held = n => { const u = symbols.filter(o => o !== n && small(o, n) && near(o, n)); return u.some(o => low(o.box) < n.box.y + .1 * n.box.h && low(o.box) > n.box.y - .6 * n.box.h) && u.some(o => o.box.y > low(n.box) - .1 * n.box.h && o.box.y < low(n.box) + .6 * n.box.h); };
  // A line that ends in "dx" started with an integral, even if that looked like a 5 or a root.
  const row = [...symbols].sort((a, b) => cx(a.box) - cx(b.box)), first = row[0], heights = symbols.map(s => s.box.h).sort((a, b) => a - b), usual = heights[heights.length >> 1], tail = row.filter(s => '=-.'.includes(s.label) ? false : true).slice(-2);
  const start = symbols.length > 3 && !symbols.some(s => s.label === '∫') && tail[0]?.label === 'd' && /^[a-zθ]$/.test(tail[1]?.label ?? '') && first.box.h > 1.4 * usual && first.box.h > 1.5 * first.box.w && '5SsfJj√({[/lI1'.includes(first.label) ? first : null;
  return symbols.map(n => {
    if (n === start) return { ...n, label: '∫' };
    if ('εΣ<E'.includes(n.label) && alt(n, '∑', .001) && held(n)) return swap(n, '∑');
    if (n.label === '∏' && !held(n)) return swap(n, 'π');
    if (n.label === 'π' && alt(n, '∏') && held(n)) return swap(n, '∏');
    // A root with nothing under it, followed by a "dx", was an integral.
    if (n.label === '√' && n.box.h > 1.2 * n.box.w && !symbols.some(o => o !== n && cx(o.box) > n.box.x + .3 * n.box.w && cx(o.box) < right(n.box) && cy(o.box) > n.box.y && cy(o.box) < low(n.box))) return alt(n, '∫', .001) ? swap(n, '∫') : n;
    return n;
  });
}

/** What each symbol turned out to be once the maths was understood: [{ ids, label }]. */
export function finalLabels(tree) {
  const out = [], walk = t => { if (!t || typeof t !== 'object') return; if (Array.isArray(t)) return t.forEach(walk); if (t.type === 'symbol') out.push({ ids: t.ids, label: t.label }); for (const k of ['items', 'top', 'bottom', 'inside', 'index', 'base', 'sup', 'sub', 'above', 'below', 'rows']) if (typeof t[k] === 'object') walk(t[k]); };
  walk(tree); return out;
}

const EQUALS = new Set([...'=<>≤≥≠≈']);
/** Splits the board into separate written lines. */
function lines(nodes) {
  const em = typical(nodes), span = n => { const m = metrics(n), b = n.word ?? n.box; return m ? [b.y, low(b)] : [cy(n.box) - .3 * em, cy(n.box) + .3 * em]; };
  const left = [...nodes].sort((a, b) => a.box.x - b.box.x), group = new Map(nodes.map(n => [n, n]));
  const find = n => { while (group.get(n) !== n) n = group.get(n); return n; };
  // Two "=" at clearly different heights belong to two different lines, whatever stands between them.
  const signs = new Map(nodes.filter(n => EQUALS.has(n.label)).map(n => [n, [n]])), links = [];
  const apart = (a, b) => (signs.get(a) ?? []).some(p => (signs.get(b) ?? []).some(q => { const dx = Math.max(p.box.x - right(q.box), q.box.x - right(p.box), 0), dy = Math.abs(cy(p.box) - cy(q.box)); return dy > .75 * em && dy > .35 * dx; }));
  for (let i = 0; i < left.length; i++) for (let j = i + 1; j < left.length; j++) {
    const a = left[i], b = left[j], p = span(a), q = span(b), over = Math.min(p[1], q[1]) - Math.max(p[0], q[0]);
    const near = b.box.x - right(a.box) < 1.2 * em;
    // A power may float a little above its base, and a degree ring a little more.
    if (over > (near ? (isDigit(a.label ?? '') && ring(b, a.box.h) ? -.9 : -.3) : .45) * Math.min(p[1] - p[0], q[1] - q[0]) && (near || b.box.x - right(a.box) < 2 * em)) links.push([over / Math.min(p[1] - p[0], q[1] - q[0]) - .15 * Math.max(0, b.box.x - right(a.box)) / em, a, b]);
  }
  // Strongest links first.
  for (const [, a, b] of links.sort((p, q) => q[0] - p[0])) { const p = find(a), q = find(b); if (p === q || apart(p, q)) continue; group.set(p, q); signs.set(q, [...(signs.get(p) ?? []), ...(signs.get(q) ?? [])]); }
  const out = new Map(); for (const n of left) out.set(find(n), [...(out.get(find(n)) ?? []), n]);
  // Top to bottom, and left to right when two are written side by side.
  const all = [...out.values()].map(l => ({ l, b: union(l.map(n => n.box)) })).sort((p, q) => cy(p.b) - cy(q.b)), rows = [];
  for (const o of all) { const r = rows.at(-1); if (r && o.b.y < cy(r[0].b) && cy(o.b) < low(r[0].b)) r.push(o); else rows.push([o]); }
  return rows.flatMap(r => r.sort((p, q) => p.b.x - q.b.x).map(o => o.l));
}

export function arrange(symbols) {
  if (!symbols.length) return [];
  let nodes = capitals(sense(fixBrackets(eights(symbols)))).map((s, i) => ({ type: 'symbol', label: s.fixed ?? s.label, fixed: s.fixed, box: s.box, alternatives: s.alternatives, lookalikes: s.lookalikes, ids: s.ids ?? [i] }));
  // A root can sit in a fraction, and a fraction in a root. Do whichever is inside first.
  nodes = big(nest(matrices(nodes)));
  return lines(nodes).flatMap(besides).map(l => { const tree = line(l); return { tree, latex: toLatex(tree), text: toText(tree).trim(), box: union(l.map(n => n.box)) }; });
}

/** An 8 drawn as two circles, one touching the other from above. */
function eights(symbols) {
  const round = s => !s.fixed && '0oO'.includes(s.label) && s.label.length === 1, ids = (s, i) => s.ids ?? [i];
  for (let i = 0; i < symbols.length; i++) for (let j = 0; j < symbols.length; j++) {
    const a = symbols[i], b = symbols[j]; if (i === j || !round(a) || !round(b) || a.box.y >= b.box.y) continue;
    const gap = b.box.y - low(a.box), size = Math.min(a.box.h, b.box.h), share = Math.min(right(a.box), right(b.box)) - Math.max(a.box.x, b.box.x);
    if (Math.abs(gap) < .3 * size && share > .75 * Math.min(a.box.w, b.box.w) && Math.max(a.box.h, b.box.h) < 1.8 * size) return eights(symbols.map((s, k) => k === j ? { ...b, label: '8', box: union([a.box, b.box]), ids: [...ids(a, i), ...ids(b, j)] } : { ...s, ids: ids(s, k) }).filter((_, k) => k !== i));
  }
  return symbols;
}

/** Is this the last letter of "lim"? Two upright strokes stand just before it, and there is something small below. */
const endsLim = (m, all) => { const h = m.box.h, near = all.filter(o => o !== m && right(o.box) < m.box.x + .3 * h && right(o.box) > m.box.x - 2.2 * h && Math.abs(low(o.box) - low(m.box)) < .5 * h).sort((a, b) => b.box.x - a.box.x); return near.length > 1 && near.slice(0, 2).every(o => 'il1|/tL'.includes(o.label)) && all.some(o => o.box.y > low(m.box) && o.box.y < low(m.box) + 1.5 * h && Math.abs(cx(o.box) - m.box.x) < 2.5 * h); };
/** C, S, V, W ... look like big small letters. Next to a real capital, a full-size one is taken as a capital too. */
function capitals(symbols) {
  // "∈" needs something on both sides. Without that, it is a round E.
  if (symbols.some(s => s.label === '∈')) symbols = symbols.map(s => {
    if (s.label !== '∈') return s; const h = s.box.h, row = symbols.filter(o => o !== s && cy(o.box) > s.box.y && cy(o.box) < low(s.box)), left = row.filter(o => cx(o.box) < s.box.x).sort((a, b) => right(b.box) - right(a.box))[0], next = row.filter(o => o.box.x > cx(s.box)).sort((a, b) => a.box.x - b.box.x)[0];
    return !left || !next || s.box.x - right(left.box) > 3 * h || OPERATOR.has(left.label) || OPERATOR.has(next.label) || /^\d$/.test(left.label) ? { ...s, label: 'E' } : s;
  });
  // m and M differ mostly in size.
  const sizes = symbols.filter(s => !'mM'.includes(s.label)).map(metrics).filter(Boolean).map(m => m.em), em = sizes.length ? median(sizes) : 0;
  if (em) symbols = symbols.map(s => s.label === 'M' && (s.box.h < .8 * em || endsLim(s, symbols)) ? { ...s, label: 'm' } : s);
  const caps = symbols.filter(s => /^[A-Z]$/.test(s.label)); if (!caps.length) return symbols;
  return symbols.map(s => {
    if (!'cksuvwzpym'.includes(s.label)) return s; const c = caps.reduce((a, b) => Math.hypot(cx(b.box) - cx(s.box), cy(b.box) - cy(s.box)) < Math.hypot(cx(a.box) - cx(s.box), cy(a.box) - cy(s.box)) ? b : a), h = s.box.h / c.box.h;
    return h > .85 && h < 1.3 && (!'py'.includes(s.label) || Math.abs(low(s.box) - low(c.box)) < .14 * c.box.h) ? { ...s, label: s.label.toUpperCase() } : s;
  });
}

/** "A = [ ]   B = [ ]" side by side are two statements, not one. */
function besides(nodes) {
  const n = [...nodes].sort((a, b) => a.box.x - b.box.x), out = [[]]; let named = false;
  n.forEach((t, i) => { const p = n[i - 1]; if (named && p.type === 'matrix' && /^\p{L}$/u.test(t.label ?? '') && n[i + 1]?.label === '=' && t.box.x - right(p.box) > .5 * p.em) { out.push([]); named = false; } if (t.label === '=') named = true; out.at(-1).push(t); });
  return out;
}

const upright = n => n.type === 'symbol' && '1|/'.includes(n.label) && n.box.w < .2 * n.box.h;
/** Tall brackets around rows of numbers. */
function matrices(nodes) {
  const all = (l => l.length ? typical(l) : Infinity)(nodes.filter(n => !'[]()'.includes(n.label) && !upright(n))), looksSquare = n => '[]'.includes(n.label) || n.alternatives?.some(a => '[]'.includes(a.label) && a.confidence > .04);
  const left = nodes.filter(n => n.label === '[' || n.label === '(' || upright(n)).sort((a, b) => a.box.x - b.box.x);
  for (const o of left) {
    if (!nodes.includes(o)) continue; const bar = upright(o);
    const match = nodes.filter(n => n !== o && (bar ? upright(n) || n.label === ']' && o.box.h > 1.7 * all : n.label === ']' || n.label === ')' || upright(n) && o.box.h > 1.7 * all) && n.box.x > right(o.box) && n.box.h > .7 * o.box.h && n.box.h < 1.4 * o.box.h && Math.abs(cy(n.box) - cy(o.box)) < .25 * o.box.h).sort((a, b) => a.box.x - b.box.x)[0]; if (!match) continue;
    const y0 = Math.min(o.box.y, match.box.y), y1 = Math.max(low(o.box), low(match.box)), inner = nodes.filter(n => n !== o && n !== match && cx(n.box) > cx(o.box) && cx(n.box) < cx(match.box) && cy(n.box) > y0 && cy(n.box) < y1); if (!inner.length) continue;
    const em = typical(inner); if (o.box.h < (bar ? 1.7 : 1.5) * em && (bar || o.label !== '[')) continue;
    const rows = grid(inner, em); if (!rows || (rows.length < 2 && (bar || o.label !== '[' || rows[0].length < 2))) continue;
    const parts = [o, match, ...inner], square = looksSquare(o) && looksSquare(match) && ([o, match].some(n => '[]'.includes(n.label)));
    nodes = [...nodes.filter(n => !parts.includes(n)), { type: 'matrix', open: square ? '[' : bar || upright(match) ? '|' : o.label === '[' && match.label === ')' ? '[' : o.label, close: square ? ']' : bar || upright(match) ? '|' : o.label === '[' ? ']' : ')', em, box: union(parts.map(n => n.box)), rows: rows.map(r => r.map(line)), ids: parts.flatMap(n => n.ids) }];
  }
  return nodes;
}
/** Rows and columns of whatever stands between two tall brackets, or null. */
function grid(inner, em) {
  // A minus belongs to the number on its right. It is not a fraction bar, even with numbers above and below.
  const under = n => inner.some(o => o !== n && o.label === '-' && o.box.w > 1.3 * n.box.w && cx(n.box) > o.box.x && cx(n.box) < right(o.box) && Math.abs(cy(o.box) - cy(n.box)) < 1.3 * em);      // part of a fraction
  const sign = n => n.label === '-' && !under(n) && inner.some(o => o !== n && !FLAT.has(o.label) && o.box.x > cx(n.box) && o.box.x - right(n.box) < .6 * em && o.box.y < cy(n.box) && low(o.box) > cy(n.box)) && n.box.w < 1.1 * em;
  const held = inner.filter(sign), nodes = [...big(nest(inner.filter(n => !held.includes(n)))), ...held], span = n => { const m = metrics(n); return m ? [n.box.y, low(n.box)] : [cy(n.box) - .22 * em, cy(n.box) + .22 * em]; };
  const rows = []; for (const n of [...nodes].sort((a, b) => b.box.h - a.box.h)) {      // tall things first, small ones join the row they overlap most
    const s = span(n), fit = rows.map(r => ({ r, o: (Math.min(s[1], r.y1) - Math.max(s[0], r.y0)) / Math.min(s[1] - s[0], r.y1 - r.y0) })).sort((a, b) => b.o - a.o)[0];
    if (fit && fit.o > .4) fit.r.nodes.push(n); else rows.push({ nodes: [n], y0: s[0], y1: s[1] });
  }
  // A power floats above its row: join a lone small thing to the row just below it.
  for (const r of [...rows]) { const n = r.nodes[0]; if (r.nodes.some(m => m.box.h > .72 * em)) continue; const host = rows.find(q => q !== r && r.nodes.every(m => q.nodes.some(b => Math.abs(m.box.x - right(b.box)) < .4 * em && low(m.box) > b.box.y - .1 * em && m.box.y < low(b.box)))); if (host && !FLAT.has(n.label)) { host.nodes.push(...r.nodes); rows.splice(rows.indexOf(r), 1); } }
  rows.sort((a, b) => a.y0 + a.y1 - b.y0 - b.y1);
  // Columns: empty stripes that run down through every row.
  const spans = nodes.map(n => [n.box.x, right(n.box)]).sort((a, b) => a[0] - b[0]), cuts = []; let end = spans[0][1];
  for (const [a, b] of spans) { if (a - end > (rows.length > 1 ? .42 : .7) * em) cuts.push([(a + end) / 2, a - end]); end = Math.max(end, b); }
  const split = (r, at) => at.concat(Infinity).map((x, k) => r.nodes.filter(n => cx(n.box) < x && cx(n.box) > (k ? at[k - 1] : -Infinity)).sort((a, b) => a.box.x - b.box.x));
  const bad = c => !c.length || OPERATOR.has(c.at(-1).label) || (OPERATOR.has(c[0].label) && c[0].label !== '-') || (c.length === 1 && c[0].label === '-');
  let at = cuts.map(c => c[0]); const width = new Map(cuts);
  while (at.length && rows.some(r => split(r, at).some(bad))) { const worst = [...at].sort((a, b) => { const fix = x => rows.flatMap(r => split(r, at.filter(z => z !== x))).filter(bad).length; return fix(a) - fix(b) || width.get(a) - width.get(b); })[0]; at = at.filter(x => x !== worst); }
  const cells = rows.map(r => split(r, at)); return cells.length < 9 && cells[0].length < 9 && !(cells.length > 1 && cells.flat().some(bad)) ? cells : null;
}

function nest(nodes) {
  const bars = nodes.filter(n => n.label === '-'), rts = nodes.filter(n => n.label === '√').sort((a, b) => a.box.w * a.box.h - b.box.w * b.box.h);
  for (const r of rts) {
    const inBox = n => n !== r && under(n, r.box);
    if (!bars.some(inBox)) continue;
    const inner = nodes.filter(inBox), done = fractions(inner);
    if (done.length !== inner.length) nodes = [...nodes.filter(n => !inner.includes(n)), ...done];
  }
  return fractions(roots(nodes));
}
