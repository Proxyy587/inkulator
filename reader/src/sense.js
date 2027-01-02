// How strange does this maths look? 0 is perfectly normal. Used to choose between doubtful readings.
// It only looks at grammar and habits. It never looks at whether an answer is right or wrong, so your own mistakes stay as you wrote them.
const COMMON = new Set([...'xyntkabcdefhimπθ']), LETTER = /^\p{L}$/u;
const RARE = { '∇': 2.2, '∀': 2.5, '∃': 2.5, '∈': 2, '⇒': 1.8, '≈': 1.2, '∂': 1.4, '[': .8, ']': .8, '{': 1.5, '}': 1.5, '/': 1, '÷': .5, '±': .8, '·': .6, '.': 2, '√': 3, '∫': 3, '∑': 3, '∏': 3, '>': .4, '<': .4, '|': 1, '∞': 0 };
const OPS = new Set([...'+-=×÷·<>≤≥≠≈±→⇒/∈']), REL = new Set([...'=<>≤≥≠≈→⇒∈']);
const label = t => t?.type === 'symbol' ? t.label : null, op = t => OPS.has(label(t)), letterOf = t => t?.type === 'power' || t?.type === 'prime' ? letterOf(t.base) : LETTER.test(label(t) ?? '') ? t.label : null;
const uses = (items, v) => JSON.stringify(items, (k, x) => k === 'box' || k === 'ids' ? undefined : x).includes(`"label":"${v}"`);

export function oddness(lines) {
  let odd = 0; const letters = new Map();
  const seen = l => letters.set(l, (letters.get(l) ?? 0) + 1);
  const isDx = (items, i) => label(items[i]) === 'd' && !!letterOf(items[i + 1]);
  function row(items, place) {
    if (!items.length) { odd += 3; return; }
    let integral = 0;
    // "y = ax²" names y. A line that names a letter with the same letter, like "x = ax²", is rare.
    if (place === 'line' && items.length > 2 && '=<>≤≥'.includes(label(items[1]) ?? '#') && LETTER.test(label(items[0]) ?? '') && uses(items.slice(2), items[0].label)) odd += .7;
    // "8 = 2x + 1" is fine but rare. If the 8 could be a B, a name is likelier there.
    if (place === 'line' && items.length > 2 && items[0].type === 'number' && /^(8|13|6|0)$/.test(items[0].value) && label(items[1]) === '=' && items.slice(2).some(t => t.type === 'matrix' || letterOf(t))) odd += .4;
    items.forEach((t, i) => {
      const prev = items[i - 1], next = items[i + 1], l = label(t);
      if (op(t)) {
        const sign = l === '-' || l === '+' || l === '±';
        if (!prev && !(sign && l !== '+') && !(place === 'line' && REL.has(l))) odd += 1.5;
        if (l === '+' && prev?.type === 'big') odd += 1.5;
        if (!next && !(place === 'line' && l === '=') && !(place === 'to' && sign && prev)) odd += 1.8;
        if (prev && op(prev) && !(l === '-' && label(prev) !== '-' && label(prev) !== '+')) odd += 1.8;
        if (place !== 'line' && place !== 'under' && REL.has(l)) odd += 1.8;
        odd += RARE[l] ?? 0; return;
      }
      if (t.type === 'number') { if (/^0\d/.test(t.value)) odd += 1.2; if (prev && !op(prev) && !(prev.type === 'function') && prev.type !== 'big' && !isSlope(prev)) odd += 1.5; if (t.value === '1' && next && !op(next)) odd += 1.1; return; }
      if (t.type === 'symbol') {
        if (t.unclosed || ')]}'.includes(l) || '([{'.includes(l)) odd += 2.5;
        if (LETTER.test(l)) {
          if (l === 'd') { if (!isDx(items, i) && !(items.length === 1 && place === 'top') && !(i === 0 && place === 'top')) odd += .9; else if (integral && isDx(items, i)) integral = 0; else if (isDx(items, i) && place !== 'top' && i) odd += .9; }
          else if (l !== 'π' && l !== 'e') seen(l);
          odd += COMMON.has(l) ? 0 : /[a-z]/.test(l) ? .6 : l === 'L' ? 1.8 : /[A-Z]/.test(l) ? 0 : RARE[l] ?? 1;
          if (label(prev) === l) odd += .8;
        } else odd += RARE[l] ?? 0;
        if (l === '!' && (!prev || op(prev))) odd += 2;
        return;
      }
      if (t.type === 'power') {
        const b = label(t.base); if (b && !LETTER.test(b)) odd += 3; else if (b) { if (b !== 'e' && b !== 'π') seen(b); odd += COMMON.has(b) ? 0 : /[a-z]/.test(b) ? .6 : RARE[b] ?? 1; }
        if (t.base.type === 'number' && t.sub) odd += 2.5; if (t.base.type === 'number' && prev && !op(prev) && prev.type !== 'function' && prev.type !== 'big' && !isSlope(prev)) odd += 1.5;
        if (t.base.type === 'function' && !next) odd += 2; else if (t.base.type !== 'symbol' && t.base.type !== 'number' && t.base.type !== 'function') one(t.base);
        if (t.sup) row(t.sup.items, place === 'under' ? 'to' : 'sup'); if (t.sub) { odd += .3; row(t.sub.items, 'sub'); if (t.sub.items.length > 2) odd += 1; } return;
      }
      if (t.type === 'function') { if (!next || op(next)) odd += 2; return; }
      if (t.type === 'prime') { const b = label(t.base); if (b) { seen(b); odd += 'fghy'.includes(b) ? 0 : 'FG'.includes(b) ? .5 : 1; } return; }
      if (t.type === 'big') {
        if (t.name === '∫') { integral++; if (!!t.above !== !!t.below) odd += 2; if (t.below) row(t.below.items, 'bound'); if (t.above) row(t.above.items, 'bound'); const rest = items.slice(i + 1), k = rest.findIndex((_, j) => isDx(rest, j)); if (k > 0 && !uses(rest.slice(0, k), letterOf(rest[k + 1]))) odd += .8; }
        else {
          const u = t.below?.items, mark = t.name === 'lim' ? '→' : '=', v = u && letterOf(u[0]);
          if (!u || label(u[1]) !== mark || !v || u.length < 3) odd += 2.2; if (u) row(u, 'under'); if (t.name !== 'lim') { if (!t.above) odd += 1.8; else row(t.above.items, 'bound'); }
          if (!next) odd += 1; else if (v && !uses(items.slice(i + 1), v)) odd += 1.2;
        }
        return;
      }
      one(t);
      if (integral && t.type === 'frac' && t.top.items.some((_, j) => isDx(t.top.items, j))) integral = 0;
    });
    odd += 2 * integral;
  }
  const isSlope = t => t?.type === 'frac' && ['d', '∂'].includes(letterOf(t.top.items[0])) && ['d', '∂'].includes(letterOf(t.bottom.items[0])) && t.bottom.items.length === 2 && !!letterOf(t.bottom.items[1]);
  function one(t) {
    if (t.type === 'matrix') { const cells = t.rows.flat().filter(c => c.items.length), letters_ = cells.filter(c => c.items.length === 1 && letterOf(c.items[0])).length, digits = cells.filter(c => c.items.at(-1).type === 'number').length; if (letters_ && digits > letters_) odd += .8 * letters_;      // one letter among numbers is likelier a 1
      t.rows.flat().forEach(c => row(c.items, 'cell')); if ({ '(': ')', '[': ']', '|': '|' }[t.open] !== t.close) odd += 1; return; }
    if (t.type === 'frac') { if (isSlope(t)) { if (letterOf(t.top.items[0]) !== letterOf(t.bottom.items[0])) odd += 2; if (letterOf(t.top.items[0]) === '∂') odd += .4; seen(letterOf(t.bottom.items[1]) ?? '?'); if (t.top.items.length > 1) row(t.top.items.slice(1), 'top'); return; } row(t.top.items, 'top'); row(t.bottom.items, 'bottom'); }
    else if (t.type === 'root') { row(t.inside.items, 'root'); if (t.index) { odd += .4; row(t.index.items, 'index'); } }
    else if (t.type === 'group') { row(t.inside.items, 'group'); if (!'(|'.includes(t.open)) odd += .6; if ({ '(': ')', '[': ']', '{': '}', '|': '|' }[t.open] !== t.close) odd += 2; }
  }
  for (const { tree } of lines) { row(tree.items, 'line'); if (tree.items.length === 1 && lines.length > 1) odd += .8; if (tree.items.length === 1 && op(tree.items[0])) odd += 1.5; }
  // People use few different letters on one page.
  letters.delete('d'); odd += .45 * Math.max(0, [...letters.keys()].filter(l => !/[A-Z]/.test(l)).length - 1);      // many different small letters are strange, capitals are chosen on purpose
  return odd;
}
