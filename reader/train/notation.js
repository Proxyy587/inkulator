// Turns the short notation used in tests ("{x+1/2}", "√{x}", "I{0/1}x^2dx") straight into an arranger tree, without any ink.
const S = label => ({ type: 'symbol', label, ids: [] }), row = items => ({ type: 'row', items });
const WORDS = ['arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'log', 'ln', 'det'], PAIR = { '(': ')', '[': ']', '|': '|' };
export function tree(t) {
  let i = 0;
  const cells = () => { i++; const out = [[]]; while (t[i] !== '}') { if (i >= t.length) throw new Error('bad test: ' + t); if (t[i] === '/') { out.push([]); i++; } else item(out.at(-1)); } i++; return out.map(row); };
  const arg = () => { if (t[i] === '{') return cells()[0]; if (t[i] === "'") { let n = 0; while (t[i] === "'") { n++; i++; } return n; } return row([/\d/.test(t[i]) ? { type: 'number', value: t[i++] } : S(t[i++])]); };
  function item(out) {
    let n; const w = WORDS.find(w => t.startsWith(w, i));
    if (t[i] === ' ') { i++; return; }
    if (w) { i += w.length; n = { type: 'function', name: w }; }
    else if (/\d/.test(t[i])) { const m = t.slice(i).match(/^\d+(\.\d+)?/)[0]; i += m.length; n = { type: 'number', value: m }; }
    else if (t[i] === '{') { const [top, bottom] = cells(); n = bottom ? { type: 'frac', top, bottom } : { type: 'group', open: '(', close: ')', inside: top }; }
    else if (t[i] === '√') { i++; n = { type: 'root', index: null, inside: cells()[0] }; }
    else if (/^\[\d\]√/.test(t.slice(i))) { const k = t[i + 1]; i += 4; n = { type: 'root', index: row([{ type: 'number', value: k }]), inside: cells()[0] }; }
    else if (t[i] === '⟦') { const open = t[i + 1]; i += 2; const rows = [[[]]]; while (t[i] !== '⟧') { if (t[i] === ',') { rows.at(-1).push([]); i++; } else if (t[i] === ';') { rows.push([[]]); i++; } else item(rows.at(-1).at(-1)); } i++; n = { type: 'matrix', open, close: PAIR[open], rows: rows.map(r => r.map(row)) }; }
    else if (t[i] === '`') { n = S(t[i + 1]); i += 2; }
    else if ('LSPI'.includes(t[i])) { const name = { L: 'lim', S: '∑', P: '∏', I: '∫' }[t[i++]], c = t[i] === '{' ? cells() : []; n = { type: 'big', name, below: c[0] ?? null, above: c[1] ?? null }; }
    else if (t[i] in PAIR) { const open = t[i], close = PAIR[open], inside = []; i++; while (t[i] !== close) { if (i >= t.length) throw new Error('bad test: ' + t); item(inside); } i++; n = { type: 'group', open, close, inside: row(inside) }; }
    else n = S(t[i++]);
    let sup = null, sub = null; while ((t[i] === '^' && !(sup)) || (t[i] === '_' && !sub)) { if (t[i++] === '^') sup = arg(); else sub = arg(); }
    if (typeof sup === 'number') n = { type: 'prime', base: n, count: sup }; else if (sup || sub) n = { type: 'power', base: n, sup, sub };
    out.push(n);
  }
  const items = []; while (i < t.length) item(items); return row(items);
}
