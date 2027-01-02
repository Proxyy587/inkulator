// The solver: takes what the arranger understood and answers it.
//   solve(arrange(reader.read(strokes)))  ->  one answer (or null) per line
import { MEANING } from './special.js';
import { Unsolved, fail, num, sym, add, mul, pow, fn, neg, sub, div, sqrt, log, ev, has, kids, vars, subst, swap, expand, tidy, ratio, lowest, once, allNum, isNum, isInt, isZero, isOne, isConst, splitCoef, same, ZERO, ONE, TWO, HALF, MINUS, PI, E, INF, I, DEG } from './algebra.js';
import { imaginary, plain as flat, parts, root2, pairs, allRoots, angle, size as sizeC } from './complex.js';
import { rule } from './series.js';
import { slopes, fit } from './ode.js';
import { diff, integrate, definite, limit, total, linearSystem, rationalRoots, infinite } from './calculus.js';
import { toLatex, toText, toMathML, isDegrees } from './arrange.js';
import { holds, work as matrix, equal, inverse, times as product, letters as inMatrix, settled, size as sizeOf } from './matrix.js';

const attempt = f => { try { return f(); } catch (e) { if (e instanceof Unsolved) return null; throw e; } };
const RELATIONS = new Set(['=', '<', '>', '≤', '≥', '≠', '≈', '→', '⇒', '∈']);
const is = (it, chars) => it?.type === 'symbol' && chars.includes(it.label);

// ---- From the arranger's tree to exact maths ----
const matrixTree = m => ({ type: 'matrix', open: '[', close: ']', rows: m.map(r => r.map(toTree)), ids: [] });
const letters = (t, out = new Set()) => { if (!t || typeof t !== 'object') return out; if (Array.isArray(t)) { t.forEach(x => letters(x, out)); return out; } if (t.type === 'symbol') out.add(t.label); for (const k of ['items', 'top', 'bottom', 'inside', 'index', 'base', 'sup', 'sub', 'above', 'below', 'rows']) letters(t[k], out); return out; };
const isD = it => is(it, ['d', '∂']);
/** d/dx, d²/dx² or d(...)/dx. Returns { v, n, rest } or null. */
function slopeSign(it) {
  if (it?.type !== 'frac') return null; const [a, ...rest] = it.top.items, b = it.bottom.items; if (b.length !== 2 || !isD(b[0])) return null;
  const count = p => p?.type === 'power' && p.sup && !p.sub ? Number(toText(p.sup)) : 1, plain = p => p?.type === 'power' ? p.base : p, n = count(a), v = plain(b[1]);
  return isD(plain(a)) && v?.type === 'symbol' && n === count(b[1]) && n > 0 && n < 9 ? { v: v.label, n, rest } : null;
}
const starts = it => it?.type === 'big' || !!slopeSign(it);

/** Integrals that are proven to have no ordinary formula: e^(x²), sin(x)/x, 1/ln x and their like. */
const noFormula = (f, v) => { const c = splitCoef(f)[1], q = c.t === 'pow' && isConst(c.b) ? ratio(c.e, v) : null, over = c.t === 'mul' && c.a.length === 2 ? c.a.find(t => t.k === `[${v}^-1/1]`) : null, top = over && c.a.find(t => t !== over); return (c.t === 'fn' && ['sin', 'cos', 'tan'].includes(c.f) && (ratio(c.x, v)?.[0].length ?? 0) > 2) || (c.t === 'pow' && has(c.b, v) && has(c.e, v)) || (q && q[1].length === 1 && q[0].length >= 3) || (top && ((top.t === 'fn' && ['sin', 'cos'].includes(top.f) && top.x.v === v) || (top.t === 'pow' && isConst(top.b) && top.e.v === v))) || c.k === `[ln[${v}]^-1/1]`; };
const SHORT = { sec: 'cos', csc: 'sin', cot: 'tan' }, ARC = { arcsin: 'asin', arccos: 'acos', arctan: 'atan' };
const below0 = e => isConst(e) && !imaginary(e) && ev(e) < 0;
/** A root that may be of a negative or imaginary number. */
const rootOf = (x, n) => { if (n.k === '2/1' && (below0(x) || (imaginary(x) && isConst(x)))) { const [a, b] = root2(parts(x)); return add(a, mul(b, I)); } return pow(x, pow(n, MINUS)); };
/** "1 + 2 + 3 + …": finds the rule from the first terms. */
function pattern(items, at, cx) {
  const cut = [[]]; for (const it of items.slice(0, at)) { if (is(it, ['+', '-']) && cut.at(-1).some(z => !is(z, ['+', '-']))) cut.push([]); cut.at(-1).push(it); } if (!cut.at(-1).some(z => !is(z, ['+', '-']))) cut.pop();
  const strip = l => is(l[0], ['+']) ? l.slice(1) : l, list = cut.map(l => parse(strip(l), cx)), f = rule(list, '§n'); if (!f) fail(list.length < 4 ? 'I can’t see the pattern yet. Write one more term.' : 'I can’t see the pattern in this sum.');
  const after = strip(items.slice(at + 1)); cx.worked = true; if (!after.length) return give(total(f, '§n', ONE, INF), cx);
  const end = parse(after, cx), r = attempt(() => rootsOf(sub(f, end), '§n', cx)), N = r?.list?.filter(z => !isConst(z) || (isInt(z) && z.n >= BigInt(list.length))).at(-1); if (!N) fail('The last number does not fit the pattern.'); return give(total(f, '§n', ONE, N), cx);
}
const give = (r, cx) => { if (r.note) cx.note = r.note; if (r.special) cx.special = r.special; if (r.value) return r.value; if (r.special) return sym('§none'); cx.near = true; return sym(cx.approx(r.near)); };

function parse(items, cx) {
  const dots = items.findIndex(t => is(t, ['…'])); if (dots > 0) return pattern(items, dots, cx);
  let i = 0;
  const slice = () => { const r = parse(items.slice(i), cx); i = items.length; return r; };
  function total_() {
    const out = []; let first = true;
    while (i < items.length) { let s = 1, any = false; while (is(items[i], ['+', '-'])) { if (items[i].label === '-') s = -s; any = true; i++; } if (!first && !any) fail('I can’t read this line as maths.'); if (i >= items.length) fail('Something is missing at the end.'); const p = product(); out.push(s < 0 ? neg(p) : p); first = false; }
    if (!out.length) fail('Something is missing here.');
    return add(...out);
  }
  function product() {
    let r = null, op = '*', sign = 1;
    while (i < items.length && !is(items[i], ['+', '-'])) {
      const it = items[i];
      if (is(it, ['×', '·', '÷', '/'])) { if (!r) fail('A number is missing before this sign.'); op = is(it, ['÷', '/']) ? '/' : '*'; i++; while (is(items[i], ['+', '-'])) { if (items[i].label === '-') sign = -sign; i++; } if (i >= items.length) fail('Something is missing at the end.'); continue; }
      const f = factor(); r = r === null ? f : op === '/' ? div(r, f) : mul(r, f); op = '*';
    }
    if (r === null) fail('Something is missing here.');
    return sign < 0 ? neg(r) : r;
  }
  /** What a lim, ∑ or d/dx acts on: its own term, and later terms too when they use its letter. */
  function reach(v) {
    let end = i, j = i; const step = k => { let any = false; while (k < items.length && !(any && is(items[k], ['+', '-']))) { if (!is(items[k], ['+', '-', '×', '·', '÷', '/'])) any = true; else any = false; k++; } return k; };
    end = j = step(j);
    while (j < items.length) { const k = step(j), t = items.slice(j, k); if (t.some(starts)) break; if (letters(t).has(v)) end = k; j = k; }
    const body = items.slice(i, end); i = end; if (!body.length) fail('Something is missing after this sign.'); return parse(body, cx);
  }
  const empty = r => !r || !r.items.length;
  const single = row => row?.items.length === 1 && row.items[0].type === 'symbol' ? row.items[0].label : null;
  function big(t) {
    cx.worked = true;
    if (t.name === '∫') {
      // ∫∫ xy dx dy: the inner integral takes the first dx.
      let end = -1, open = 0; for (let k = i; k < items.length - 1; k++) { if (items[k].type === 'big' && items[k].name === '∫') open++; else if (is(items[k], ['d']) && items[k + 1].type === 'symbol' && /^\p{L}$/u.test(items[k + 1].label) && !open--) { end = k; break; } }
      let f, v;
      if (end >= 0) { v = items[end + 1].label; f = end > i ? parse(items.slice(i, end), { ...cx, inside: true, ...(v === 'i' && { known: { ...cx.known, i: undefined } }) }) : ONE; i = end + 2; }
      else { const q = items[i], d = q?.type === 'frac' ? q.top.items : []; if (d.length < 2 || !is(d.at(-2), ['d']) || d.at(-1).type !== 'symbol') fail('This integral needs a “dx” at the end.'); v = d.at(-1).label; f = div(d.length > 2 ? parse(d.slice(0, -2), cx) : ONE, parse(q.bottom.items, cx)); i++; }
      if (empty(t.below) && empty(t.above)) { const F = integrate(f, v); if (!F) fail(noFormula(f, v) ? 'This integral has no formula made of ordinary functions.' : 'I can’t find this integral.'); cx.plusC = true; const name = Object.keys(MEANING).find(n => F.k.includes(n + '[')); if (name) cx.note ??= MEANING[name]; return tidy(F); }
      if (empty(t.below) || empty(t.above)) fail('This integral needs a number at the bottom and at the top.');
      const from = parse(t.below.items, cx), to = parse(t.above.items, cx); return pieces(f, v, from, to, cx) ?? give(definite(f, v, from, to), cx);
    }
    if (!t.below) fail(t.name === 'lim' ? 'Write what the letter goes to under the lim, like x → 0.' : 'Write where to start under the sign, like i = 1.');
    const at = t.below.items.findIndex(z => is(z, [t.name === 'lim' ? '→' : '='])); const v = at === 1 && t.below.items[0].type === 'symbol' ? t.below.items[0].label : null;
    if (!v || at === t.below.items.length - 1) fail('I can’t read what is written under this sign.');
    let to = t.below.items.slice(at + 1), side = 0; const l = to.at(-1);
    if (t.name === 'lim' && l.type === 'power' && ['+', '-'].includes(single(l.sup))) { side = single(l.sup) === '+' ? 1 : -1; to = [...to.slice(0, -1), l.base]; }
    const inner = { ...cx, known: { ...cx.known, [v]: undefined } }, from = parse(to, inner), save = cx; cx = inner; const f = reach(v); cx = save;
    if (t.name === 'lim') return limit(f, v, from, side);
    if (!t.above) fail('Write where to stop above this sign.');
    return give(total(f, v, from, parse(t.above.items, cx), t.name === '∏'), cx);
  }
  // 30° means the same whether plain numbers are degrees or radians.
  const angleIn = x => cx.degrees && !has(x, 'π') ? mul(subst(x, '°', ONE), PI, num(1, 180)) : subst(x, '°', div(PI, num(180))), angleOut = x => cx.degrees ? mul(x, num(180), pow(PI, MINUS)) : x;
  function call(name, sup, subRow) {
    let x; const next = items[i]; let after = null;
    if (name === 'det') fail('det needs a matrix.');
    if (next?.type === 'group' && next.open !== '|') { x = parse(next.inside.items, cx); i++; }
    else if (next?.type === 'power' && next.base.type === 'group' && next.base.open !== '|' && !next.sub) { x = parse(next.base.inside.items, cx); after = parse(next.sup.items, cx); i++; }
    else { let k = i; while (k < items.length && !is(items[k], ['+', '-', '×', '·', '÷', '/']) && !(k > i && (items[k].type === 'function' || starts(items[k]) || (items[k].type === 'power' && items[k].base.type === 'function')))) k++; if (k === i && is(items[i], ['-'])) { k++; while (k < items.length && !is(items[k], ['+', '-', '×', '·', '÷', '/'])) k++; } if (k === i) fail(`Something is missing after ${name}.`); x = parse(items.slice(i, k), cx); i = k; }
    if (has(x, '°')) cx.turned = true;
    if (imaginary(x) && isConst(x) && ['sin', 'cos', 'tan', 'ln'].includes(name)) x = flat(x);
    const inverse = sup && sup.k === '-1/1' && ['sin', 'cos', 'tan'].includes(name), trig = ['sin', 'cos', 'tan'].includes(name);
    if (trig && !inverse && isConst(x) && !cx.degrees && isNum(x) && !isZero(x)) cx.note ??= 'Angles are in radians.';
    let r = inverse ? angleOut(fn('a' + name, x)) : trig ? fn(name, angleIn(x)) : SHORT[name] ? pow(fn(SHORT[name], angleIn(x)), MINUS) : ARC[name] ? angleOut(fn(ARC[name], x)) : name === 'sinh' ? mul(HALF, sub(pow(E, x), pow(E, neg(x)))) : name === 'cosh' ? mul(HALF, add(pow(E, x), pow(E, neg(x)))) : name === 'tanh' ? div(sub(pow(E, mul(TWO, x)), ONE), add(pow(E, mul(TWO, x)), ONE)) : name === 'ln' ? (below0(x) ? add(fn('ln', neg(x)), mul(PI, I)) : imaginary(x) && isConst(x) ? add(fn('ln', sizeC(parts(x))), mul(angle(parts(x)), I)) : fn('ln', x)) : log(subRow ? parse(subRow.items, cx) : num(10), x);
    if (sup && !inverse) r = pow(r, sup); return after ? pow(r, after) : r;
  }
  const value = label => { if (label === 'i' && !cx.iIsLetter && !('i' in cx.known)) return I; if (label === 'π') return PI; if (label === 'e' && !cx.eIsLetter) return E; if (label === '∞') return INF; if (!/^\p{L}(_.+)?$/u.test(label)) fail(`I don’t know how to use “${label}” here.`); let e = cx.known[label]; if (!e) return sym(label); for (let k = 0; k < 6; k++) for (const n of vars(e)) if (cx.known[n] && !has(cx.known[n], n)) e = subst(e, n, cx.known[n]); return e; };
  function base(t) {
    switch (t.type) {
      case 'number': { if (!t.value.includes('.')) return num(t.value); cx.decimal = true; const [a, b] = t.value.split('.'); return num(a + b, 10n ** BigInt(b.length)); }
      case 'symbol': if (t.unclosed || '()[]{}'.includes(t.label)) fail('A bracket is not closed.'); return value(t.label);
      case 'exact': return t.e;
      case 'group': { const e = parse(t.inside.items, cx); return t.open !== '|' ? e : imaginary(e) && isConst(e) ? sizeC(parts(e)) : fn('abs', e); }
      case 'frac': return div(parse(t.top.items, cx), parse(t.bottom.items, cx));
      case 'root': { const n = t.index ? parse(t.index.items, cx) : TWO; return rootOf(parse(t.inside.items, cx), n); }
      default: fail('I can’t read this part.');
    }
  }
  function factor() { let r = factor_(); while (is(items[i], ['!'])) { i++; r = fn('fact', r); } return r; }
  function factor_() {
    const t = items[i], next = items[i + 1];
    if (t.type === 'big') { i++; return big(t); }
    const s = slopeSign(t);
    if (s) {
      if (cx.ode && s.rest.length === 1 && is(s.rest[0], [cx.ode.y])) { i++; return sym('§' + s.n); }
      cx.worked = true; i++; let f; const inner = { ...cx, known: { ...cx.known, [s.v]: undefined } };
      if (s.rest.length) f = parse(s.rest, inner); else { const save = cx; cx = inner; f = reach(s.v); cx = save; }
      if (!has(f, s.v) && s.rest.length === 1 && vars(f).size) fail('This is an equation about a slope. I can’t solve those yet.');
      for (let k = 0; k < s.n; k++) f = tidy(diff(f, s.v)); return cx.known[s.v] ? subst(f, s.v, cx.known[s.v]) : f;
    }
    if (t.type === 'function') { i++; return call(t.name); }
    if (t.type === 'power' && t.base.type === 'function') { i++; return call(t.base.name, t.sup && parse(t.sup.items, cx), t.sub); }
    // f(x) and f'(x), once f has been written on a line above
    const name = t.type === 'symbol' ? t.label : t.type === 'prime' ? t.base.label : null;
    if (cx.ode && t.type === 'prime' && name === cx.ode.y) { i++; return sym('§' + t.count); }
    if (name && (t.type === 'prime' || (next?.type === 'group' && next.open !== '|'))) {
      const def = cx.fns[name];
      if (def) { let f = def.f; for (let k = 0; k < (t.count ?? 0); k++) f = tidy(diff(f, def.v)); if (t.count) cx.worked = true; if (next?.type === 'group') { i += 2; return subst(f, def.v, parse(next.inside.items, cx)); } i++; return f; }
      if (t.type === 'prime' && cx.known[name]) { let f = cx.known[name]; const v = [...vars(f)]; if (v.length === 1) { cx.worked = true; for (let k = 0; k < t.count; k++) f = tidy(diff(f, v[0])); i++; return f; } }
      if (t.type === 'prime' || (['f', 'g', 'h'].includes(name) && next.inside.items.length === 1)) fail(`Write what ${name}(x) is on a line above first, like ${name}(x) = x².`);
    }
    i++;
    if (isDegrees(t)) return mul(base(t.base), DEG);
    if (t.type === 'power') {
      if (t.sub) { const l = t.base.type === 'symbol' ? `${t.base.label}_${toText(t.sub)}` : fail('I can’t read this small number.'); const b = cx.known[l] ?? sym(l); return t.sup ? pow(b, parse(t.sup.items, cx)) : b; }
      const b = base(t.base), n = parse(t.sup.items, cx); if (isZero(b) && isZero(n)) fail('0⁰ has no agreed value.'); return n.k === '1/2' ? rootOf(b, TWO) : pow(b, n);
    }
    // 3½ means three and a half
    if (t.type === 'number' && !t.value.includes('.') && next?.type === 'frac' && [next.top, next.bottom].every(r => r.items.length === 1 && r.items[0].type === 'number' && !r.items[0].value.includes('.')) && +next.top.items[0].value < +next.bottom.items[0].value) { i++; cx.note ??= 'Read as a mixed number.'; return add(num(t.value), base(next)); }
    return base(t);
  }
  return total_();
}

// ---- From exact maths back to a tree the arranger, the screen and (later) the writer all understand ----
const S = label => ({ type: 'symbol', label, ids: [] }), N = v => ({ type: 'number', value: String(v), ids: [] }), rowOf = items => ({ type: 'row', items });
const group = items => ({ type: 'group', open: '(', close: ')', inside: rowOf(items), ids: [] });
const FN = { asin: 'arcsin', acos: 'arccos', atan: 'arctan' };
const letterItem = v => { if (v === 'ⅈ') return [S('i')]; const [a, b] = v.split('_'); return /^[-\d.]/.test(v) ? decimal(v) : b ? [{ type: 'power', base: S(a), sup: null, sub: rowOf([/^\d+$/.test(b) ? N(b) : S(b)]) }] : [S(v)]; };
const decimal = s => { const neg = s.startsWith('-'), [m, x] = s.replace('-', '').split('e'); return [...(neg ? [S('-')] : []), N(m), ...(x ? [S('×'), { type: 'power', base: N(10), sup: rowOf(+x < 0 ? [S('-'), N(-x)] : [N(+x)]), sub: null }] : [])]; };
const degree = e => e.t === 'num' ? 0 : e.t === 'sym' ? (vars(e).size ? 1 : .01) : e.t === 'pow' ? (isNum(e.e) ? degree(e.b) * ev(e.e) : degree(e.b) + .5) : e.t === 'mul' ? e.a.reduce((s, x) => s + degree(x), 0) : e.t === 'add' ? Math.max(...e.a.map(degree)) : isConst(e) ? .02 : .4;
const inLetter = (e, v) => e.t === 'sym' ? +(e.v === v) : e.t === 'pow' && e.b.v === v && isNum(e.e) ? ev(e.e) : e.t === 'mul' ? e.a.reduce((s, x) => s + inLetter(x, v), 0) : 0;
const firstLetter = e => [...vars(e)].sort()[0] ?? '~';
const inDegrees = list => { const minus = is(list[0], ['-']), body = minus ? list.slice(1) : list, one = body.length === 1 && ['number', 'symbol'].includes(body[0].type) ? body[0] : group(body); return [...(minus ? [list[0]] : []), { type: 'power', base: one, sup: rowOf([S('°')]), sub: null }]; };
export function items(e) {
  if (isNum(e)) { const a = e.n < 0n ? -e.n : e.n, body = e.d === 1n ? [N(a)] : [{ type: 'frac', top: rowOf([N(a)]), bottom: rowOf([N(e.d)]), ids: [] }]; return e.n < 0n ? [S('-'), ...body] : body; }
  if (e.t === 'mul' && e.a.some(x => x.k === '°') && !e.a.some(x => x.t === 'pow' && has(x, '°'))) return inDegrees(items(mul(...e.a.filter(x => x.k !== '°'))));
  if (e.k === '°') return inDegrees([N(1)]);
  if (e.t === 'sym') return letterItem(e.v);
  if (e.t === 'add') {
    if (isConst(e)) { const d = e.a.reduce((s, x) => { const m = splitCoef(x)[0].d; let [a, b] = [s, m]; while (b) [a, b] = [b, a % b]; return s * m / a; }, 1n); if (d > 1n && !isNum(e)) return [{ type: 'frac', top: rowOf(items(mul(num(d), e))), bottom: rowOf([N(d)]), ids: [] }]; }
    const lead = firstLetter(e); let t = [...e.a].sort((a, b) => degree(b) - degree(a) || inLetter(b, lead) - inLetter(a, lead) || (firstLetter(a) < firstLetter(b) ? -1 : firstLetter(a) > firstLetter(b) ? 1 : 0)); const minus = x => splitCoef(x)[0].n < 0n;
    if (imaginary(e) && isConst(e)) t = [...t.filter(x => !imaginary(x)), ...t.filter(imaginary)]; else if (minus(t[0]) && isConst(e) || (minus(t[0]) && t.length === 2 && !minus(t[1]))) t = [...t.filter(x => !minus(x)), ...t.filter(minus)];
    return t.flatMap((x, i) => { const p = items(x); return i && !is(p[0], ['-']) ? [S('+'), ...p] : p; });
  }
  if (e.t === 'fn' && e.f === 'fact') { const x = items(e.x); return [x.length === 1 && ['symbol', 'number'].includes(x[0].type) ? x[0] : group(x), S('!')]; }
  if (e.t === 'fn') return e.f === 'abs' ? [{ type: 'group', open: '|', close: '|', inside: rowOf(items(e.x)), ids: [] }] : [{ type: 'function', name: FN[e.f] ?? e.f, ids: [] }, group(items(e.x))];
  if (e.t === 'pow' && !(isNum(e.e) && e.e.n < 0n)) {
    if (isNum(e.e) && e.e.d !== 1n) { if (e.e.n === 1n) return [{ type: 'root', index: e.e.d === 2n ? null : rowOf([N(e.e.d)]), inside: rowOf(items(e.b)), ids: [] }]; if (isNum(e.b)) return [{ type: 'root', index: e.e.d === 2n ? null : rowOf([N(e.e.d)]), inside: rowOf(items(pow(e.b, num(e.e.n)))), ids: [] }]; }
    if (e.b.t === 'fn' && e.b.f !== 'abs' && isInt(e.e) && ['sin', 'cos', 'tan', 'ln'].includes(e.b.f)) return [{ type: 'power', base: { type: 'function', name: e.b.f, ids: [] }, sup: rowOf(items(e.e)), sub: null }, group(items(e.b.x))];
    const b = items(e.b), simple = b.length === 1 && ['number', 'symbol'].includes(b[0].type) ; return [{ type: 'power', base: simple || (b.length === 1 && b[0].type === 'group') ? b[0] : group(b), sup: rowOf(items(e.e)), sub: null }];
  }
  // products and fractions
  const f = e.t === 'mul' ? e.a : [e], [c] = splitCoef(e), up = [], down = [];
  for (const x of f) if (isNum(x)) continue; else if (x.t === 'pow' && isNum(x.e) && x.e.n < 0n) down.push(pow(x.b, neg(x.e))); else up.push(x);
  const kind = x => x.t === 'pow' && isNum(x.b) && isNum(x.e) ? 0 : x.t === 'pow' && isNum(x.b) ? 1 : isConst(x) && x.t === 'sym' ? 2 : x.t === 'sym' ? 3 : x.t === 'pow' && x.b.t === 'sym' ? (isNum(x.e) ? 3 : 4) : x.t === 'add' ? 5 : 6;
  const lay = (n, list) => {
    list = [...list].sort((a, b) => kind(a) - kind(b) || (a.t === 'add' && b.t === 'add' ? a.k.length - b.k.length : 0) || (firstLetter(a) < firstLetter(b) ? -1 : 1)); const out = n > 1n || !list.length ? [N(n)] : [], alone = list.length === 1 && !out.length;
    for (const x of list) { const p = x.t === 'add' && !alone ? [group(items(x))] : items(x), l = out.at(-1), q = p[0]; if (l && (q.type === 'number' || (q.type === 'power' && q.base.type === 'number') || q.type === 'frac')) out.push(S('·')); out.push(...p); } return out;
  };
  const a = c.n < 0n ? -c.n : c.n, sign = c.n < 0n ? [S('-')] : [];
  if (!down.length && c.d === 1n) return [...sign, ...lay(a, up)];
  // ⅓ sin(x) and ½(...) read better than one tall fraction
  if (!down.length && (up.some(x => x.t === 'fn' || (x.t === 'pow' && x.b.t === 'fn')) || (up.length === 1 && up[0].t === 'add'))) return [...sign, { type: 'frac', top: rowOf([N(a)]), bottom: rowOf([N(c.d)]), ids: [] }, ...(up[0].t === 'add' && up.length === 1 ? [group(items(up[0]))] : lay(1n, up))];
  return [...sign, { type: 'frac', top: rowOf(lay(a, up)), bottom: rowOf(lay(c.d, down)), ids: [] }];
}
export const toTree = e => rowOf(items(e));

export function approx(x) {
  if (Math.abs(x) < 1e-12) return '0'; const a = Math.abs(x);
  if (a >= 1e12 || a < 1e-5) return x.toExponential(5).replace(/\.?0+e/, 'e').replace('e+', 'e');
  return String(+x.toPrecision(a >= 1e6 ? 12 : 7));
}
const shown = (tree, near) => ({ tree, latex: toLatex(tree), text: toText(tree).trim(), mathml: toMathML(tree), approx: near });
const nearly = e => { if (isInt(e) || !isConst(e) || infinite(e) || imaginary(e) || has(e, '°')) return undefined; const v = ev(e); return Number.isFinite(v) ? approx(v) : undefined; };
const terminates = e => { let d = e.d; for (const p of [2n, 5n]) while (d % p === 0n) d /= p; return d === 1n && e.d < 10n ** 12n; };
const waveOfPi = e => (e.t === 'fn' && ['sin', 'cos', 'tan'].includes(e.f) && has(e.x, 'π')) || kids(e).some(waveOfPi);
/** x° with a letter: the person is looking for a number of degrees. */
const seeksDegrees = t => Array.isArray(t) ? t.some(seeksDegrees) : !!t && typeof t === 'object' && ((isDegrees(t) && letters([t.base]).size > 0) || ['items', 'inside', 'top', 'bottom', 'base'].some(k => seeksDegrees(t[k])));
/** Calculus and endless sums always mean radians, whatever the setting says. */
const slopesOrAreas = t => Array.isArray(t) ? t.some(slopesOrAreas) : !!t && typeof t === 'object' && (t.type === 'big' || t.type === 'prime' || (t.type === 'frac' && slopeSign(t) !== null && slopeSign(t) !== undefined) || ['items', 'inside', 'top', 'bottom', 'base', 'sup'].some(k => slopesOrAreas(t[k])));
function answer(e, cx, before = []) {
  let list = items(e), near = nearly(e);
  // sin 37° has no neat exact form, so the decimal is the answer.
  if (near && (cx.turned || cx.degrees) && waveOfPi(e)) { list = decimal(near); cx = { ...cx, near: true }; if (!before.length) near = undefined; }
  if (cx.decimal && isNum(e) && !isInt(e) && terminates(e)) { list = decimal(approx(ev(e))); near = undefined; }
  if (cx.decimal && has(e, '°')) { const n = div(e, DEG); if (isNum(n) && !isInt(n) && terminates(n)) list = inDegrees(decimal(approx(ev(n)))); }
  if (cx.near) near = undefined;
  if (cx.plusC && !has(e, 'C')) list = [...list, S('+'), S('C')];
  const sign = cx.near && before.length ? [...before.slice(0, -1), S('≈')] : before;
  return shown(rowOf([...sign, ...list]), near);
}

// ---- Bars: |x| ----
const barsIn = (e, v, out = new Map()) => { if (e.t === 'fn' && e.f === 'abs' && has(e, v)) out.set(e.k, e); kids(e).forEach(k => barsIn(k, v, out)); return out; };
/** The places where something between bars changes sign. Null when we can't find them exactly. */
function corners(f, v, cx) { const out = []; for (const u of barsIn(f, v).values()) { if (barsIn(u.x, v).size) return null; const r = rootsOf(u.x, v, cx, 1); if (!r?.list || r.near?.length || r.repeats || r.list.some(z => !isConst(z))) return null; out.push(...r.list); } return out; }
/** Area under something with bars: cut it where the bars turn, so each piece is ordinary. */
function pieces(f, v, a, b, cx) {
  if (!barsIn(f, v).size || !isConst(a) || !isConst(b) || ![ev(a), ev(b)].every(Number.isFinite)) return null; const c = corners(f, v, cx); if (!c) return null; if (ev(a) > ev(b)) { const r = pieces(f, v, b, a, cx); return r && neg(r); }
  const at = [a, ...c.filter(z => ev(z) > ev(a) + 1e-12 && ev(z) < ev(b) - 1e-12).sort((p, q) => ev(p) - ev(q)).filter((z, i, l) => !i || ev(z) - ev(l[i - 1]) > 1e-12), b], parts = [];
  for (let i = 1; i < at.length; i++) { const mid = (ev(at[i - 1]) + ev(at[i])) / 2; let g = f; for (const u of barsIn(f, v).values()) g = swap(g, u.k, ev(u.x, { [v]: mid }) < 0 ? neg(u.x) : u.x); const r = definite(g, v, at[i - 1], at[i]); if (!r.value) return null; parts.push(r.value); } return tidy(add(...parts));
}

// ---- Equations ----
const checks = (f, v, x) => { const s = ev(x), g = t => ev(f, { [v]: t }); const y = g(s); if (Math.abs(y) < 1e-7) return true; if (!Number.isFinite(y)) return false; const h = 1e-6 * (1 + Math.abs(s)), d = Math.abs(g(s + h) - g(s - h)) / (2 * h); return Math.abs(y) < 1e-9 * (1 + d * (1 + Math.abs(s))); };
/** All x that make f zero. Returns { list, near, every } */
function rootsOf(f, v, cx, deep = 0) {
  if (deep > 6) return null;
  const q = lowest(f, v);
  if (q) {
    let p = q[0]; if (!p.length) return { all: true }; if (p.length === 1) return { list: [] };
    if (!allNum(p)) p = p.map(c => tidy(c));
    let out = [];
    if (allNum(p)) { const [r, left] = rationalRoots(once(p)); out = r; p = left; if (p.length === 1) return { list: out }; }
    while (p.length && isZero(p[0])) { out.push(ZERO); p = p.slice(1); }
    if (p.length === 2) return { list: [...out, tidy(neg(div(p[0], p[1])))] };
    if (p.length === 3) { const [c, b, a] = p, D = tidy(expand(sub(pow(b, TWO), mul(num(4), a, c)))); if (isConst(D) && ev(D) < 0) return { list: out, complex: true }; const s = sqrt(D), half = pow(mul(TWO, a), MINUS); return { list: [...out, ...(isZero(D) ? [tidy(mul(neg(b), half))] : [sub(neg(b), s), add(neg(b), s)].map(t => { const w = expand(mul(t, half)); return isConst(w) ? w : mul(t, half); }))] }; }
    const gap = p.map((c, i) => i && !isZero(c) ? i : 0).reduce((a, b) => { while (b) [a, b] = [b, a % b]; return a; }, 0);
    if (gap > 1) { const u = rootsOf(add(...p.filter((_, i) => i % gap === 0).map((c, i) => mul(c, pow(sym('§u'), num(i))))), '§u', cx, deep + 1); if (u?.list && !u.near) return { list: [...out, ...u.list.flatMap(z => { if (gap % 2) return [attempt(() => pow(z, num(1, gap)))].filter(Boolean); if (isConst(z) && ev(z) < 0) return []; const r = attempt(() => pow(z, num(1, gap))); return r ? isZero(r) ? [r] : [neg(r), r] : []; })], complex: true }; }
    if (allNum(p)) return { list: out, near: polyRoots(p.map(c => ev(c))) };
    return null;
  }
  // |x − 1| + |x + 2| = 5: try every way the bars can open. Wrong ones are removed by the check later.
  const bars = new Map(); (function walk(e) { if (e.t === 'fn' && e.f === 'abs' && has(e, v)) bars.set(e.k, e); kids(e).forEach(walk); })(f);
  if (bars.size && bars.size < 5 && (bars.size > 1 || has(swap(f, [...bars.keys()][0], ZERO), v))) {
    const b = [...bars.values()], list = [], near = []; let every = false; for (let m = 0; m < 1 << b.length; m++) { let g = f; b.forEach((u, i) => { g = swap(g, u.k, m >> i & 1 ? neg(u.x) : u.x); }); if (!has(expand(g), v)) { if (isZero(expand(g))) every = true; continue; } const r = rootsOf(g, v, cx, deep + 1); if (!r) return null; if (r.all) every = true; list.push(...(r.list ?? [])); near.push(...(r.near ?? [])); }
    return { list, near: near.length ? near : undefined, stretch: every };
  }
  // The letter sits inside one thing only, like sin²x − sin x: solve for that thing first.
  const inner = new Map(); (function walk(e) { if (!has(e, v)) return; if (e.t === 'fn' || (e.t === 'pow' && !isInt(e.e))) { inner.set(e.k, e); return; } kids(e).forEach(walk); })(f);
  for (const u of inner.values()) {
    const g = swap(f, u.k, sym('§' + deep)); if (has(g, v)) continue;
    const r = rootsOf(g, '§' + deep, cx, deep + 1); if (!r?.list) return null;
    const vals = [...r.list, ...(r.near ?? []).map(x => sym(approx(x)))]; if (r.near?.length) return null;
    const res = { list: [], repeats: false }; for (const c of vals) { const z = undo(u, c, v, cx, deep); if (!z) return null; if (z.near?.length) return null; res.list.push(...z.list); res.repeats ||= z.repeats; } return res;
  }
  // e^(2x) − 3e^x + 2 = 0 is really u² − 3u + 2 = 0
  const powers = [...inner.values()];
  if (powers.length > 1 && powers.every(u => u.t === 'pow' && !has(u.b, v) && u.b.k === powers[0].b.k)) {
    const unit = splitCoef(powers[0].e)[1], cs = powers.map(u => splitCoef(u.e)); if (cs.every(([c, r]) => same(r, unit) && isInt(c))) { let g = 0n; for (const [c] of cs) { let [a, b] = [g, c.n < 0n ? -c.n : c.n]; while (b) [a, b] = [b, a % b]; g = a; } const U = pow(powers[0].b, mul(num(g), unit)); let h = f; powers.forEach((u, i) => { h = swap(h, u.k, pow(sym('§w'), num(cs[i][0].n / g))); }); const r = rootsOf(h, '§w', cx, deep + 1); if (r?.list && !r.near) { const out = []; for (const c of r.list) { const z = undo(U, c, v, cx, deep); if (!z?.list) return null; out.push(...z.list); } return { list: out }; } }
  }
  // √(x+1) = x − 1: put the root alone and square both sides (false answers are removed by the check later)
  const root = [...inner.values()].find(u => u.t === 'pow' && u.e.k === '1/2');
  if (root) { const g = swap(f, root.k, sym('§r')), l = ratio(g, '§r'); if (l && l[1].length === 1 && l[0].length === 2) return rootsOf(expand(sub(pow(l[0][0], TWO), mul(pow(l[0][1], TWO), root.b))), v, cx, deep + 1); }
  // ln a + ln b = ln(ab), for equations such as ln x + ln(x+1) = 2
  if (f.t === 'add') { const logs = f.a.filter(t => { const [c, r] = splitCoef(t); return r.t === 'fn' && r.f === 'ln' && has(r, v) && isInt(c); }); if (logs.length > 1) { const rest = add(...f.a.filter(t => !logs.includes(t))); if (!has(rest, v)) return rootsOf(sub(mul(...logs.map(t => { const [c, r] = splitCoef(t); return pow(r.x, c); })), pow(E, neg(rest))), v, cx, deep + 1); } }
  // 2ˣ = 3ˣ⁻¹: take logarithms of both sides
  if (f.t === 'add' && f.a.length === 2) { const logOf = t => { const l = (t.t === 'mul' ? t.a : [t]).map(z => z.t === 'pow' && isConst(z.b) && ev(z.b) > 0 ? mul(z.e, fn('ln', z.b)) : isConst(z) && ev(z) > 0 ? fn('ln', z) : null); return l.every(Boolean) ? add(...l) : null; }, [a, b] = f.a, p = logOf(a) ?? logOf(b), q = logOf(a) ? logOf(neg(b)) : logOf(neg(a)); if (p && q) return rootsOf(expand(sub(p, q)), v, cx, deep + 1); }
  // One product equal to zero: any part may be zero
  if (f.t === 'mul') { const out = { list: [] }; for (const t of f.a.filter(t => has(t, v))) { if (t.t === 'pow' && isNum(t.e) && t.e.n < 0n) continue; const r = rootsOf(t.t === 'pow' && isNum(t.e) ? t.b : t, v, cx, deep + 1); if (!r?.list || r.near) return null; out.list.push(...r.list); out.repeats ||= r.repeats; } return out; }
  return null;
}
/** u(x) = c, solved for x. */
function undo(u, c, v, cx, deep) {
  const go = (inside, value) => rootsOf(sub(inside, value), v, cx, deep + 1), none = { list: [] };
  if (isConst(c) && !Number.isFinite(ev(c))) return none;
  if (u.t === 'pow') {
    if (!has(u.e, v)) { if (isNum(u.e) && u.e.d % 2n === 0n && isConst(c) && ev(c) < 0) return none; if (!isNum(u.e)) return null; const r = attempt(() => pow(c, pow(u.e, MINUS))); return r ? go(u.b, r) : none; }
    if (!has(u.b, v)) { if (isConst(c) && ev(c) <= 0) return none; return go(u.e, u.b.v === 'e' ? fn('ln', c) : isNum(u.b) ? log(u.b, c) : div(fn('ln', c), fn('ln', u.b))); }
    return null;
  }
  if (u.f === 'ln') return go(u.x, pow(E, c));
  if (u.f === 'abs') { if (isConst(c) && ev(c) < 0) return none; const a = go(u.x, c), b = go(u.x, neg(c)); return a?.list && b?.list ? { list: [...a.list, ...b.list] } : null; }
  if (['asin', 'acos', 'atan'].includes(u.f)) return go(u.x, fn(u.f.slice(1), c));
  if (!isConst(c)) return null; if (u.f !== 'tan' && Math.abs(ev(c)) > 1 + 1e-12) return none;
  // Waves repeat forever: list the answers in one full turn.
  const a = fn('a' + u.f, c), first = u.f === 'sin' ? [a, sub(PI, a)] : u.f === 'cos' ? [a, neg(a)] : [a], step = u.f === 'tan' ? PI : mul(TWO, PI), turn = cx.degrees ? num(360) : mul(TWO, PI), out = [];
  const r = ratio(u.x, v); if (!r || r[1].length > 1 || r[0].length !== 2) return null; const [b0, a0] = r[0], span = ev(turn), slope = ev(a0), lo = Math.min(ev(b0), slope * span + ev(b0)), hi = Math.max(ev(b0), slope * span + ev(b0));
  for (const z of first) for (let k = Math.floor((lo - ev(z)) / ev(step)) - 1; k <= (hi - ev(z)) / ev(step) + 1; k++) { if (out.length > 40) break; const x = tidy(expand(div(sub(add(z, mul(num(k), step)), b0), a0))), y = ev(x); if (y > -1e-9 && y < span - 1e-9) out.push(x); }
  return { list: out, repeats: true };
}
/** Decimal roots of a polynomial: between the turning points there is at most one. */
function polyRoots(c) {
  const f = x => c.reduceRight((s, a) => s * x + a, 0); if (c.length <= 1) return []; if (c.length === 2) return [-c[0] / c[1]];
  const turns = polyRoots(c.slice(1).map((a, i) => a * (i + 1))), far = 1 + Math.max(...c.slice(0, -1).map(a => Math.abs(a / c.at(-1)))), p = [-far, ...turns, far], out = [];
  for (let i = 0; i + 1 < p.length; i++) { let [a, b] = [p[i], p[i + 1]]; if (Math.abs(f(b)) < 1e-10) { out.push(b); continue; } if (Math.sign(f(a)) === Math.sign(f(b)) || Math.abs(f(a)) < 1e-10) continue; for (let k = 0; k < 200; k++) { const m = (a + b) / 2; Math.sign(f(m)) === Math.sign(f(a)) ? a = m : b = m; } out.push((a + b) / 2); }
  return [...new Set(out)];
}
/** Last resort: walk along and look for places where the sign flips. */
function scan(f, v, lo, hi) {
  const g = x => ev(f, { [v]: x }), out = [], n = 8000; let a = lo, ya = g(a);
  for (let i = 1; i <= n; i++) { const b = lo + (hi - lo) * i / n + 1e-7, yb = g(b); if (Number.isFinite(ya) && Number.isFinite(yb) && Math.sign(ya) !== Math.sign(yb)) { let [l, r] = [a, b]; for (let k = 0; k < 80; k++) { const m = (l + r) / 2; Math.sign(g(m)) === Math.sign(ya) ? l = m : r = m; } if (Math.abs(g(l)) < 1e-6 * (1 + Math.abs(ya) + Math.abs(yb))) out.push((l + r) / 2); } a = b; ya = yb; }
  return out;
}
const pick = (names, prefer) => prefer && names.includes(prefer) ? prefer : names.length === 2 && names.includes('x') && names.includes('y') ? 'y' : ['x', 'y', 'z', 't', 'θ', 'n'].find(n => names.includes(n)) ?? [...names].sort().at(-1);

function equation(L, R, cx) {
  const f = sub(L, R), names = [...new Set([...vars(L), ...vars(R)])];
  const gone = tidy(f); if (!vars(gone).size) { if (isZero(gone)) return { kind: 'always', answers: [], note: 'True for every value.' }; if (!isConst(f) || isConst(gone)) return { kind: 'none', answers: [], note: 'No solution: the two sides can never be equal.' }; }
  for (const n of [...names]) if (!has(gone, n) && names.length > 1) names.splice(names.indexOf(n), 1);
  const v = pick(names), lead = [...letterItem(v), S('=')], r = attempt(() => rootsOf(f, v, cx)), others = names.length > 1;
  if (r?.stretch && !others && r.list) { const c = corners(f, v, cx), g = x => Math.abs(ev(f, { [v]: x })) < 1e-9, t = c && [...c, ...r.list].filter(isConst).map(z => ev(z)).sort((a, b) => a - b); if (t?.length && [t[0] - 1, ...t.slice(1).map((z, i) => (z + t[i]) / 2), t.at(-1) + 1].some((z, i, l) => g(z) && g(z + 1e-4))) return inequality(fn('abs', f), ZERO, '≤', cx, [...c, ...r.list].filter(isConst)); }
  if (r?.all) return { kind: 'always', answers: [], note: 'True for every value.' };
  if (!others && imaginary(f)) return offLine(f, v, lead);
  let list = r?.list ?? [], near = r?.near ?? [];
  if (!others) { list = list.filter(x => isConst(x) && Number.isFinite(ev(x)) && checks(f, v, x)); near = near.filter(x => Math.abs(ev(f, { [v]: x })) < 1e-5 * (1 + Math.abs(x)) ** 3); }
  else list = list.filter(x => [1.9, .31, -.43, -2.3].slice(0, barsIn(f, v).size ? 4 : 1).some(z => { const env = Object.fromEntries(names.filter(n => n !== v).map((n, i) => [n, z + i * .7])), y = ev(x, env); return !Number.isFinite(y) || Math.abs(ev(f, { ...env, [v]: y })) < 1e-6; }));
  const seen = []; list = list.filter(x => { const y = others ? x.k : ev(x); if (seen.some(s => others ? s === y : Math.abs(s - y) < 1e-9 * (1 + Math.abs(y)))) return false; seen.push(y); return true; });
  if (!others) list.sort((a, b) => ev(a) - ev(b));
  const about = x => shown(rowOf([...letterItem(v), S('≈'), ...decimal(approx(x))]));
  if (!r && !others) { const waves = /(sin|cos|tan)\[/.test(f.k), full = cx.degrees ? 360 : 2 * Math.PI, found = waves ? scan(f, v, -1e-6, (cx.degrees ? 360 : 2 * Math.PI)) : scan(f, v, -50, 50); const all = []; for (const x of found) { const e = snap(x, f, v, cx), y = e ? ev(e) : x; if (waves && (y < -1e-9 || y > full - 1e-6) || all.some(z => Math.abs(z.y - y) < 1e-6)) continue; all.push({ e, y }); }
    if (!all.length) fail('I can’t solve this equation.'); return { kind: 'solutions', name: v, answers: all.slice(0, 8).map(z => z.e ? answer(z.e, cx, lead) : about(z.y)), note: `Found by searching ${waves ? 'one full turn' : 'between −50 and 50'}, so there may be more.` }; }
  if (!r) fail('I can’t solve this equation.');
  // Roots off the number line come in pairs: 3 ± 2i.
  const p = others || r.stretch ? null : attempt(() => lowest(f, v))?.[0], off = p && p.length > 2 && p.length < 14 && p.every(isConst) ? pairs(p, allNum(p) ? rationalRoots(once(p))[1] : p).map(z => couple(z, v)) : [];
  if (!list.length && !near.length && !off.length) return { kind: 'none', answers: [], note: 'No real solution.' };
  if (off.length) return { kind: 'solutions', name: v, values: near.length ? undefined : list, answers: [...list.map(x => answer(x, cx, lead)), ...near.sort((a, b) => a - b).map(about), ...off], note: list.length || near.length ? undefined : 'No real solution. These use i, where i² = −1.' };
  return { kind: 'solutions', name: v, values: near.length ? undefined : list, answers: [...list.map(x => answer(x, cx, lead)), ...near.sort((a, b) => a - b).map(about)], note: r.repeats ? `These are the answers in one full turn (0 to ${cx.degrees ? '360' : '2π'}). They repeat after that.` : cx.note };
}
/** A decimal answer that is really 2, ½ or π/4. */
function snap(x, f, v, cx) {
  for (const [unit, most] of [[ONE, 12], [PI, 24]]) { if (unit === PI && cx.degrees) continue; const u = ev(unit); for (let d = 1; d <= most; d++) { const n = Math.round(x / u * d); if (Math.abs(n * u / d - x) > 1e-6) continue; const e = mul(num(n, d), unit), y = ev(f, { [v]: ev(e) }); if (Math.abs(y) < 2e-14 * (1 + Math.abs(ev(e))) ** 2 && Math.abs(ev(f, { [v]: ev(e) + .01 })) > 1e-9) return e; } }
  return null;
}
/** x = 3 ± 2i */
function couple({ re, im, near }, v) {
  const lead = [...letterItem(v)]; if (near) { const [a, b] = near.map(z => decimal(approx(Math.abs(z) < 1e-10 ? 0 : z))); return shown(rowOf([...lead, S('≈'), ...(Math.abs(near[0]) < 1e-10 ? [] : a), S('±'), ...b, S('i')])); }
  let d = 1n; for (const t of [re, im].flatMap(e => e.t === 'add' ? e.a : [e])) { const m = splitCoef(t)[0].d; let [a, b] = [d, m]; while (b) [a, b] = [b, a % b]; d = d * m / a; }
  const top = [...(isZero(re) ? [] : items(mul(num(d), re))), S('±'), ...items(mul(num(d), im, I))]; return shown(rowOf([...lead, S('='), ...(d > 1n ? [{ type: 'frac', top: rowOf(top), bottom: rowOf([N(d)]), ids: [] }] : top)]));
}
/** Equations with i in them. */
function offLine(f, v, lead) {
  const q = ratio(expand(f), v); if (!q || q[0].length < 2 || q[0].length > 12) fail('I can’t solve this equation with imaginary numbers yet.'); const p = q[0].map(c => flat(c)); let list;
  if (p.length === 2) list = [flat(neg(div(p[0], p[1])))];
  else if (p.length === 3) { const [c, b, a] = p, [x, y] = root2(parts(sub(mul(b, b), mul(num(4), a, c)))), s = add(x, mul(y, I)); list = [sub(neg(b), s), add(neg(b), s)].map(t => flat(div(t, mul(TWO, a)))); if (list[0].k === list[1].k) list.pop(); }
  else return { kind: 'solutions', name: v, answers: (allRoots(p.map(c => parts(c).map(z => ev(z)))) ?? fail('I can’t solve this equation.')).map(([a, b]) => shown(rowOf([...letterItem(v), S('≈'), ...decimal(approx(a)), S(b < 0 ? '-' : '+'), ...decimal(approx(Math.abs(b))), S('i')]))) };
  return { kind: 'solutions', name: v, answers: list.map(z => answer(z, {}, lead)) };
}
/** Where are all these true at once? conds is a list of { f, sign }. */
function region(conds, v, cx) {
  const pts = [], wave = conds.some(c => /(sin|cos)\[/.test(c.f.k) && has(c.f, v)), end = cx.degrees ? num(360) : mul(TWO, PI), put = f => { const r = attempt(() => rootsOf(f, v, cx)); if (!r || r.all || !r.list || r.near?.length) fail('I can’t solve this kind of inequality yet.'); pts.push(...r.list.filter(z => isConst(z) && Number.isFinite(ev(z)))); };
  for (const { f } of conds) { if (/tan\[|fact\[/.test(f.k)) fail('I can’t solve this kind of inequality yet.'); put(f); (function walk(e) { if (!has(e, v)) return; if (e.t === 'fn' && e.f === 'ln') put(e.x); if (e.t === 'pow' && has(e.b, v) && (!isInt(e.e) || e.e.n < 0n)) put(e.b); kids(e).forEach(walk); })(f); }
  if (wave) pts.push(ZERO, end); const E0 = pts.map(z => [z, ev(z)]).filter(([, y]) => !wave || (y > -1e-9 && y < ev(end) + 1e-9)).sort((a, b) => a[1] - b[1]).filter(([, y], i, a) => !i || y - a[i - 1][1] > 1e-9);
  const ok = x => conds.every(({ f, sign }) => { const y = ev(f, { [v]: x }), zero = Math.abs(y) < 1e-9; return Number.isFinite(y) && (zero ? '≤≥'.includes(sign) : '<≤'.includes(sign) ? y < 0 : y > 0); }), n = E0.length, cells = [];
  for (let i = 0; i <= n; i++) { const a = E0[i - 1]?.[1], b = E0[i]?.[1]; cells.push({ gap: i, ok: !(wave && (a === undefined || b === undefined)) && ok(a === undefined ? (b ?? 1) - 1 : b === undefined ? a + 1 : (a + b) / 2) }); if (i < n) cells.push({ at: i, ok: ok(b) }); }
  const X = letterItem(v), out = []; for (let i = 0; i < cells.length; i++) { if (!cells[i].ok) continue; let j = i; while (cells[j + 1]?.ok) j++; const A = cells[i], B = cells[j], lo = 'at' in A ? E0[A.at] : E0[A.gap - 1], hi = 'at' in B ? E0[B.at] : E0[B.gap], c0 = 'at' in A ? '≤' : '<', c1 = 'at' in B ? '≤' : '<';
    if (!lo && !hi) return { kind: 'always', answers: [], note: 'True for every value.' }; out.push(i === j && 'at' in A ? [...X, S('='), ...items(lo[0])] : !lo ? [...X, S(c1), ...items(hi[0])] : !hi ? [...X, S(c0 === '≤' ? '≥' : '>'), ...items(lo[0])] : [...items(lo[0]), S(c0), ...X, S(c1), ...items(hi[0])]); i = j; }
  if (!out.length) return { kind: 'none', answers: [], note: 'Never true.' };
  return { kind: 'range', answers: out.map(o => shown(rowOf(o))), note: wave ? `This is one full turn (0 to ${cx.degrees ? '360' : '2π'}). It repeats after that.` : out.length > 1 ? 'Any one of these.' : undefined };
}
function inequality(L, R, sign, cx, given) {
  const f = sub(L, R), names = [...vars(f)]; if (names.length !== 1) fail('I can only solve this kind when there is one letter.');
  const v = names[0]; let q = ratio(f, v);
  if (!q && !given && barsIn(f, v).size) { let g = f; for (const u of barsIn(f, v).values()) g = swap(g, u.k, ONE); const p = ratio(g, v), c = corners(f, v, cx), r = attempt(() => rootsOf(f, v, cx)); if (p && p[1].length === 1 && c && r?.list && !r.near?.length) given = [...c, ...r.list.filter(z => isConst(z) && checks(f, v, z))]; }
  if (given) q = [[], []]; if (!q) return region([{ f, sign }], v, cx);
  const real = p => { if (p.length < 2) return []; const r = rootsOf(add(...p.map((c, i) => mul(c, pow(sym(v), num(i))))), v, cx); return [...(r?.list ?? fail('I can’t solve this inequality.')), ...(r.near?.length ? fail('I can’t solve this inequality exactly.') : [])]; };
  const holes = real(q[1]), pts = [...(given ?? real(q[0])), ...holes].filter((x, i, a) => a.findIndex(y => Math.abs(ev(x) - ev(y)) < 1e-12) === i).sort((a, b) => ev(a) - ev(b)), ok = x => { const y = ev(f, { [v]: x }); return given && Math.abs(y) < 1e-10 ? ['≤', '≥'].includes(sign) : ['<', '≤'].includes(sign) ? y < 0 : y > 0; };
  const e = pts.map(p => ev(p)), test = i => ok(!e.length ? 0 : i === 0 ? e[0] - 1 : i === e.length ? e.at(-1) + 1 : (e[i - 1] + e[i]) / 2), eq = ['≤', '≥'].includes(sign), closed = p => (given ? ok(ev(p)) || (eq && Math.abs(ev(f, { [v]: ev(p) })) < 1e-10) : eq) && !holes.some(h => Math.abs(ev(h) - ev(p)) < 1e-12);
  const X = letterItem(v), out = []; let i = 0;
  while (i <= pts.length) { if (!test(i)) { if (i < pts.length && closed(pts[i]) && !test(i + 1)) out.push([...X, S('='), ...items(pts[i])]); i++; continue; } let j = i; while (j < pts.length && closed(pts[j]) && test(j + 1)) j++; const lo = pts[i - 1], hi = pts[j]; if (!lo && !hi) return { kind: 'always', answers: [], note: 'True for every value.' }; out.push(!lo ? [...X, S(closed(hi) ? '≤' : '<'), ...items(hi)] : !hi ? [...X, S(closed(lo) ? '≥' : '>'), ...items(lo)] : [...items(lo), S(closed(lo) ? '≤' : '<'), ...X, S(closed(hi) ? '≤' : '<'), ...items(hi)]); i = j + 1; }
  return out.length ? { kind: 'range', name: v, answers: out.map(o => shown(rowOf(o))), note: out.length > 1 ? 'Any one of these.' : undefined } : { kind: 'none', answers: [], note: 'No solution.' };
}

// ---- Whole pages ----
/**
 * lines: what arrange() returned. Gives back one entry per line: null when there is nothing to answer, otherwise
 * { kind, answers: [{ tree, latex, text, mathml, approx }], note }. Lines can use what lines above them say (a = 3, f(x) = x²).
 */
export const solve = (lines, options) => work(lines, options).out;
/**
 * What each line looks like as a curve, or null. { f, v } is a curve y = f(v). { F } is every point where F(x, y) = 0.
 * side is given for shaded lines such as y < x². loose marks y = 3 and x = 3, which are only worth drawing beside another curve.
 */
export const curves = (lines, options) => { const all = work(lines, options).shapes; return all.some(c => c && !c.loose) ? all : all.map(() => null); };

function work(lines, { degrees = false } = {}) {
  let bend = null; const known = {}, fns = {}, waiting = [], formulas = [], out = [], shapes = [], mats = {}, values = {}, before = [];
  lines.forEach((line, k) => {
    const row = (line.tree ?? line).items; before.push({ ...known }); const cx = { known: { ...known }, fns, degrees: (degrees && !slopesOrAreas(row)) || seeksDegrees(row), approx };
    let r; try { r = one(row, cx); const z = r?.kind === 'value' && r.answers.length === 1 && r.answers[0].text; if (z && z.includes('°') && toText({ type: 'row', items: row }).trim().split('=').at(-1) === z.replace(/^=/, '')) r = null; } catch (e) { r = { kind: 'unsolved', answers: [], note: e instanceof Unsolved ? e.message : 'I can’t solve this one.' }; if (!(e instanceof Unsolved)) r.error = e; }
    out.push(r);
  });
  // Graphs may use values written above or below them.
  lines.forEach((line, k) => {
    const below = {}; for (let j = out.length - 1; j > k; j--) if (values[j]) below[values[j].name] = values[j].e; let r = out[k];
    let c = null; try { c = shape((line.tree ?? line).items, { known: { ...below, ...before[k] }, fns, degrees, approx }); } catch (e) { if (!(e instanceof Unsolved)) throw e; }
    if (c?.needs) { if (!r || r.kind === 'function') r = { ...(r ?? { kind: 'function', answers: [] }), note: `To see the graph, first write what ${c.needs.join(' and ')} ${c.needs.length > 1 ? 'are' : 'is'}, like ${c.needs[0]} = 2.` }; c = null; }
    if (c?.free && (!r || r.kind === 'function')) r = { ...(r ?? { kind: 'function', answers: [] }), note: `Slide ${c.free.join(', ').replace(/, (?=[^,]*$)/, ' and ')} under the graph.` };
    if (c?.side && r?.kind === 'unsolved') r = { kind: 'function', answers: [] };
    out[k] = r; shapes.push(c);
  });
  // "y = 2x" with "x = 1" written below it: use the nearest value below.
  out.forEach((r, k) => {
    if (r?.kind !== 'function' || !r.value) return; let e = r.value;
    for (let j = k + 1; j < out.length; j++) for (const v of vars(e)) if (values[j]?.name === v && v !== r.name) { const t = e; e = attempt(() => subst(t, v, values[j].e)); if (!e) { out[k] = { ...r, note: `This has no value at ${v} = ${toText(toTree(values[j].e))}.` }; return; } }
    if (!vars(e).size) { const t = attempt(() => { const z = tidy(e); return Number.isFinite(ev(z)) ? answer(z, { approx }, [S('=')]) : null; }); if (t) out[k] = { ...r, kind: 'value', value: tidy(e), answers: [t], note: undefined }; }
  });
  return { out, shapes };

  /** Letters without a value get a slider: y = ax² + b. */
  function slide(needs) { return !needs.length ? null : needs.length < 5 && !needs.some(n => n.length > 1) ? { free: needs } : { needs }; }
  function shape(row, cx) {
    const at = row.findIndex(it => it.type === 'symbol' && RELATIONS.has(it.label)); if (at < 1 || at === row.length - 1 || !'=<>≤≥'.includes(row[at].label) || row.slice(at + 1).some(it => it.type === 'symbol' && RELATIONS.has(it.label))) return null;
    const l = row.slice(0, at), r = row.slice(at + 1), sign = row[at].label, side = sign === '=' ? null : sign, wave = /"(sin|cos|tan)"/.test(JSON.stringify(row, (k, z) => k === 'box' ? undefined : z));
    const free = { ...cx, known: { ...cx.known, x: undefined, y: undefined } }, rest = (e, ok) => [...vars(e)].filter(z => !ok.includes(z)).sort();
    const fine = (e, v) => { const needs = rest(e, [v]); return { f: tidy(e), v, wave, side, ...slide(needs) }; };
    if (sign === '=' && l.length === 2 && l[0].type === 'symbol' && l[1].type === 'group' && fns[l[0].label] && !'xy'.includes(l[0].label)) { const g = fns[l[0].label], u = l[1].inside.items; return u.length === 1 && is(u[0], [g.v]) ? fine(g.f, g.v) : null; }
    const name = l.length === 1 && l[0].type === 'symbol' ? l[0].label : null;
    if (name && name !== 'x' && name !== 'y') { if (side) return null; const e = parse(r, { ...free, known: { ...free.known, [name]: undefined, t: undefined, θ: undefined } }), v = ['x', 't', 'θ'].find(z => has(e, z)); return v && !has(e, name) && !rest(e, [v]).length ? fine(e, v) : null; }
    const F = sub(parse(l, free), parse(r, free)), both = has(F, 'x') && has(F, 'y'), needs = rest(F, ['x', 'y']); if (free.plusC || imaginary(F)) return null;
    if (!both) { if (name === 'y' && sign === '=' && needs.length === 1 && needs[0].length === 1 && !has(F, 'x')) { const e = parse(r, free); return e.t === 'sym' || has(e, 'y') ? null : fine(e, needs[0]); } if (needs.length || !name) return null; const e = parse(r, free); return !isConst(e) ? null : name === 'y' ? { f: e, v: 'x', side, loose: !side } : { F, side, loose: !side }; }
    if (needs.length && (needs.length > 3 || (name !== 'y' && needs.some(n => !'abcrkmphR'.includes(n))))) return name === 'y' ? { needs } : null;
    // y alone on one side, or only plain y inside: an ordinary curve.
    const q = attempt(() => ratio(F, 'y')); if (q && q[1].length === 1 && q[0].length === 2 && isConst(q[0][1]) && !needs.length) { const k = ev(q[0][1]), flip = side && k * (ev(q[1][0], { x: .37 }) || 1) < 0; return { ...fine(div(neg(q[0][0]), q[0][1]), 'x'), side: flip ? { '<': '>', '>': '<', '≤': '≥', '≥': '≤' }[side] : side }; }
    return name === 'y' ? fine(parse(r, free), 'x') : { F, wave, side, ...slide(needs) };
  }

  /** A line with a matrix in it. */
  function matrixLine(cut, at, cx) {
    if (at.some(s => s !== '=') || cut.length > 2) fail('I can only use = with matrices.'); const run = r => matrix(r, mats, l => { const e = parse(l, cx); if (cx.plusC) fail('I can’t put an integral with a “+ C” in a matrix.'); return e; });
    const tell = (v, lead) => v.m ? { kind: 'value', answers: [shown(rowOf([...lead, matrixTree(v.m)]))] } : { kind: 'value', value: v.e, answers: [answer(tidy(v.e), cx, lead)] };
    const [l, r] = cut;
    if (!r?.length) { if (!l.length) return null; if (!at.length && l.length === 1 && (l[0].type === 'matrix' && l[0].open !== '|' || l[0].type === 'symbol')) return null; return tell(run(l), [S('=')]); }
    if (!l.length) return null;
    const name = l.length === 1 && l[0].type === 'symbol' && !letters(r).has(l[0].label) ? l[0].label : null;
    if (name) { const v = run(r), plain = r.length === 1 && r[0].type === 'matrix' && r[0].open !== '|'; if (v.m) { mats[name] = v.m; delete known[name]; } else { delete mats[name]; known[name] = v.e; if (isConst(v.e)) values[out.length] = { name, e: v.e }; } return plain || (r.length === 1 && r[0].type === 'number') ? null : tell(v, [S('=')]); }
    // A X = B, with X unknown
    const x = l.at(-1), free = t => t?.type === 'symbol' && /^\p{L}$/u.test(t.label) && !(t.label in mats) && !cx.known[t.label];
    if (l.length > 1 && free(x) && holds(l.slice(0, -1), mats) && holds(r, mats)) { const A = run(l.slice(0, -1)), B = run(r); if (A.m && B.m) { const X = product(inverse(A.m), B.m); mats[x.label] = X; return { kind: 'solutions', name: x.label, answers: [shown(rowOf([S(x.label), S('='), matrixTree(X)]))] }; } }
    const L = run(l), R = run(r); if (!!L.m !== !!R.m) fail('One side is a matrix and the other is a plain number.');
    if (!L.m) return settled(L) && settled(R) ? verdict([L.e, R.e]) : equation(L.e, R.e, cx);
    if (sizeOf(L.m) !== sizeOf(R.m)) return { kind: 'none', answers: [], note: `The two sides have different sizes (${sizeOf(L.m)} and ${sizeOf(R.m)}).` };
    const names = [...new Set([...inMatrix(L.m), ...inMatrix(R.m)])].sort();
    if (!names.length) { const ok = equal(L.m, R.m); return { kind: 'check', right: ok, answers: ok ? [] : [shown(rowOf([matrixTree(L.m)]))], note: ok ? 'Correct.' : `Not equal. The left side is ${toText(matrixTree(L.m))}.` }; }
    const eqs = L.m.flatMap((q, i) => q.map((e, j) => tidy(expand(sub(e, R.m[i][j]))))).filter(e => !isZero(e)); if (!eqs.length) return { kind: 'always', answers: [], note: 'True for every value.' };
    const rows = eqs.map(e => { const c = names.map(v => tidy(expand(diff(e, v)))), rest = names.reduce((z, v) => subst(z, v, ZERO), e); return c.every(isNum) && isConst(rest) ? [...c, neg(rest)] : null; });
    if (rows.some(q => !q)) { if (names.length === 1) { const all = eqs.map(e => equation(e, ZERO, cx)); const first = all[0]; if (first.values) { const keep = first.values.filter(v => eqs.every(e => Math.abs(ev(subst(e, names[0], v))) < 1e-9)); return keep.length ? { ...first, values: keep, answers: keep.map(v => answer(v, cx, [...letterItem(names[0]), S('=')])) } : { kind: 'none', answers: [], note: 'No solution fits every entry.' }; } } fail('I can only solve matrix equations where the letters are not squared or multiplied together.'); }
    const s = linearSystem(rows, true); if (s === 'none') return { kind: 'none', answers: [], note: 'No values make every entry equal.' }; if (!s) return { kind: 'always', answers: [], note: 'There are endless answers.' };
    return { kind: 'solutions', names, answers: names.map((v, i) => answer(s[i], {}, [...letterItem(v), S('=')])) };
  }
  /** 3 ± 2: both ways. */
  function flip(t, to) { return Array.isArray(t) ? t.map(x => flip(x, to)) : t && typeof t === 'object' ? t.type === 'symbol' && t.label === '±' ? { ...t, label: to } : Object.fromEntries(Object.entries(t).map(([k, x]) => [k, k === 'box' || k === 'ids' ? x : flip(x, to)])) : t; }
  function letterRow(row) { const l = letters(row); return [...l].filter(z => /^\p{L}$/u.test(z) && !['π', 'e', 'd'].includes(z)); };
  /** Is there a slope of a letter we know nothing about? */
  function slopeOf(row) { for (const t of row) { const s = slopeSign(t), y = s?.rest.length === 1 && s.rest[0].type === 'symbol' ? s.rest[0].label : t.type === 'prime' && t.base.type === 'symbol' ? t.base.label : null; if (y && !fns[y] && !known[y] && !(t.type === 'prime' && 'fgh'.includes(y))) return { y, x: s?.v ?? (letters(row).has('x') || y !== 'x' && !letters(row).has('t') ? 'x' : 't') }; const deep = ['top', 'bottom', 'inside', 'base'].map(k => t[k]?.items && !s ? slopeOf(t[k].items) : null).find(Boolean); if (deep) return deep; } return null; }
  function slopeLine(l, r, o, cx) {
    const c = { ...cx, ode: o, known: { ...cx.known, [o.x]: undefined, [o.y]: undefined } }, F = sub(parse(l, c), parse(r, c)), s = slopes(F, o.y, o.x, (f, v) => rootsOf(f, v, cx)), lead = [...letterItem(o.y), S('=')];
    if (s.left) return { kind: 'solutions', name: o.y, answers: [shown(rowOf([...items(s.left), S('='), ...items(s.right)]))], note: 'C can be any number.' };
    bend = { ...o, sol: s.list, conds: [] }; const names = s.list.some(e => has(e, 'C_1')); return { kind: 'solutions', name: o.y, answers: s.list.map(e => answer(e, {}, lead)), note: names ? 'C₁ and C₂ can be any numbers.' : 'C can be any number.' };
  }
  /** y(0) = 1 under a slope equation. */
  function start(l, r, cx) {
    const n = l[0]?.type === 'prime' ? l[0].count : 0, b = n ? l[0].base : l[0]; if (!bend || l.length !== 2 || b?.type !== 'symbol' || b.label !== bend.y || l[1].type !== 'group') return undefined;
    const at = parse(l[1].inside.items, cx), val = parse(r, cx); if (!isConst(at) || !isConst(val)) return undefined; bend.conds.push([n, at, val]);
    const got = bend.sol.map(e => attempt(() => fit(e, bend.x, bend.conds, (f, v) => rootsOf(f, v, cx), linearSystem))).filter(e => e && Math.abs(ev(e, { [bend.x]: ev(at) }) - ev(val)) < 1e-9 * (1 + Math.abs(ev(val))) || (e && n)); if (!got.length) return null; return { kind: 'solutions', name: bend.y, answers: got.map(e => answer(e, {}, [...letterItem(bend.y), S('=')])) };
  }
  function one(row, cx) {
    if (!row.length) return null;
    if (letters(row).has('±')) {
      const was = { ...known }, all = ['+', '-'].map(s => { const c = { ...cx, known: { ...cx.known } }; return one(flip(row, s), c); }); if (all.some(z => !z)) return null; for (const k of Object.keys(known)) if (known[k] !== was[k]) delete known[k]; delete values[out.length];
      const answers = all.flatMap(z => z.answers).filter((a, i, l) => l.findIndex(b => b.text === a.text) === i); return answers.length ? { ...all[0], value: undefined, values: undefined, answers } : null;
    }
    if (row.some(z => is(z, ['…'])) && row.filter(z => z.type === 'symbol' && RELATIONS.has(z.label)).length < 2) cx.worked = true;
    const cut = [], at = []; let from = 0; row.forEach((it, i) => { if (it.type === 'symbol' && RELATIONS.has(it.label)) { cut.push(row.slice(from, i)); at.push(it.label); from = i + 1; } }); cut.push(row.slice(from));
    if (at.some(s => ['→', '⇒', '∈', '≈', '≠'].includes(s))) return null;
    if (holds(row, mats) || (Object.keys(mats).length && row.some(t => t.type === 'function' && t.name === 'det'))) return matrixLine(cut.at(-1).length ? cut : cut.slice(0, -1).concat([[]]), at, cx);
    if (!cut[0].length) return null;                                     // "= 5" carries on from the line above
    if (!at.length || (at.every(s => s === '=') && !cut.at(-1).length)) {
      const it = cut.filter(c => c.length).at(-1); if (!at.length && it.length === 1 && ['number', 'symbol'].includes(it[0].type) && !cx.known[it[0].label]) return null;
      // "a =" with a formula above it that has a in it, like a² = b² + c².
      const ask = at.length && it.length === 1 && it[0].type === 'symbol' && !cx.known[it[0].label] ? it[0].label : null;
      if (ask) for (const w of [...waiting, ...formulas].reverse()) { let z = w; if (!has(z, ask)) continue; for (const n of vars(w)) if (n !== ask && cx.known[n]) z = subst(z, n, cx.known[n]); if (vars(z).size !== 1) continue; const got = attempt(() => equation(z, ZERO, cx)); if (got?.values?.length) return { ...got, kind: 'solutions', name: ask, answers: got.values.map(v => answer(v, cx, [])) }; }
      let e = parse(it, cx); const lead = at.length ? [] : [S('=')];
      if (cx.special) { if (e.t === 'add' && e.a.filter(infinite).length === 1 && e.a.every(z => infinite(z) || Number.isFinite(ev(z)))) return { kind: 'value', answers: [answer(e.a.find(infinite), {}, lead)], note: 'It grows without end.' }; if (!infinite(e) && e.v !== '§none') fail('This sum has no ordinary value.'); const { value, mark } = cx.special, other = [...items(value), group([S(mark)])]; return { kind: 'value', answers: e.v === '§none' ? [shown(rowOf([...lead, ...other]))] : [answer(e, {}, lead), shown(rowOf(other))], note: cx.note }; }
      if (has(e, '∞') && !infinite(e)) fail('I can’t work with infinity here.');
      if (imaginary(e) && isConst(e)) { const w = flat(e); if (toText(toTree(w)) === toText(rowOf(it))) return null; return { kind: 'value', value: w, answers: [answer(w, cx, lead)], note: cx.note }; } let best = tidy(e); const asked = toText(rowOf(it)).replace(/\s/g, ''), copy = z => toText(toTree(z)).replace(/\s/g, '') === asked;
      if (!cx.worked && !isConst(best)) { const open = expand(e); if (copy(best) || it.length > 1 && it.every(z => z.type === 'group')) best = open; if (copy(best) || same(best, e) && !at.length && copy(e)) return null; }
      const a = answer(best, cx, lead); if (cx.near && at.length) a.about = true;
      // "sin(30) = sin(30)" helps nobody: show the decimal instead.
      if (isConst(best) && copy(best) && a.approx) return { kind: 'value', value: best, answers: [at.length ? { ...shown(rowOf(decimal(a.approx))), about: true } : shown(rowOf([S('≈'), ...decimal(a.approx)]))], note: cx.note };
      return { kind: 'value', value: best, answers: [a], note: infinite(e) ? (infinite(e) > 0 ? 'It grows without end.' : 'It falls without end.') : cx.note };
    }
    if (at.length > 1 || cut.some(c => !c.length)) { if (at.every(s => s === '=')) { const v = cut.map(c => parse(c, cx)); if (v.every(isConst)) return verdict(v, cx); } if (at.length === 2 && cut.every(c => c.length) && (at.every(s => '<≤'.includes(s)) || at.every(s => '>≥'.includes(s)))) { const [a, b, c] = cut.map(z => parse(z, cx)), names = [...vars(add(a, mul(sym('§'), b), mul(sym('§§'), c)))].filter(z => z[0] !== '§'); if (names.length === 1) return region([{ f: sub(a, b), sign: at[0] }, { f: sub(b, c), sign: at[1] }], names[0], cx); } fail('I can’t read this line as one question.'); }
    const [l, r] = cut, sign = at[0];
    if (sign === '=') { const s = start(l, r, cx); if (s !== undefined) return s; const o = slopeOf(row); if (o) return slopeLine(l, r, o, cx); }
    // Naming things: f(x) = ..., a = ...
    if (sign === '=') {
      if (l.length === 2 && l[0].type === 'symbol' && !'xy'.includes(l[0].label) && l[1].type === 'group' && l[1].inside.items.length === 1 && l[1].inside.items[0].type === 'symbol' && /^\p{L}$/u.test(l[1].inside.items[0].label)) {
        const v = l[1].inside.items[0].label, c = { ...cx, known: { ...cx.known, [v]: undefined } }, f = parse(r, c); fns[l[0].label] = { v, f }; return c.worked ? { kind: 'value', answers: [answer(f, c, [S('=')])], note: c.note } : null;
      }
      const name = l.length === 1 ? (l[0].type === 'symbol' ? l[0].label : l[0].type === 'power' && l[0].sub && !l[0].sup && l[0].base.type === 'symbol' ? `${l[0].base.label}_${toText(l[0].sub)}` : null) : null;
      if (name && !['π', 'e'].includes(name)) {
        const c = { ...cx, known: { ...cx.known, [name]: undefined } }, e = flat(parse(r, c)); if (c.special) return one(r, cx);
        if (waiting.length && !c.worked) { const t = attempt(() => curved([...waiting, sub(sym(name), e)], cx)); if (t) { waiting.length = 0; return t; } }
        if (!has(e, name)) { delete mats[name]; known[name] = e; { const w = attempt(() => sub(sym(name), parse(r, { ...c, known: {} }))); if (w && vars(w).size > 1) formulas.push(w); } if (isConst(e)) values[out.length] = { name, e }; const best = c.worked ? e : tidy(e); if (c.plusC || c.worked || (isConst(e) && !(r.length === 1 && r[0].type === 'number') && !(r.length === 2 && is(r[0], ['-']) && r[1].type === 'number')) || (vars(e).size && letters(r).size && [...letters(r)].some(z => cx.known[z]))) return { kind: 'value', value: best, answers: [answer(best, c, [S('=')])].filter(a => a.text !== '= ' + toText(rowOf(r)).trim() || a.approx), note: c.note }; return vars(e).size ? { kind: 'function', name, value: e, answers: [] } : null; }
      }
    }
    // An i with nothing else to find is a letter: 2i = 10.
    if (sign === '=' && !cx.iIsLetter && letterRow(row).join() === 'i') { const a = attempt(() => parse(l, cx)), b = attempt(() => parse(r, cx)); if (a && b && isConst(a) && isConst(b) && imaginary(sub(a, b)) && !isZero(flat(sub(a, b)))) return one(row, { ...cx, iIsLetter: true }); }
    const bare = { ...cx, known: {} }, L0 = parse(l, bare), R0 = parse(r, bare), names = [...vars(sub(L0, R0))];
    // A letter given above is filled in, unless it is the only one: then the line is a new question about it.
    const c = names.some(n => !known[n]) ? cx : bare, L = c === bare ? L0 : parse(l, c), R = c === bare ? R0 : parse(r, c);
    if (c.plusC) fail('I can’t compare an integral that has a “+ C”.');
    if (sign !== '=') { if (isConst(L) && isConst(R)) { const d = ev(L) - ev(R), t = { '<': d < 0, '>': d > 0, '≤': d <= 0, '≥': d >= 0 }[sign]; return { kind: 'check', right: t, answers: [], note: t ? 'True.' : 'Not true.' }; } return inequality(L, R, sign, c); }
    if (isConst(L) && isConst(R)) return [...letters(row)].some(z => /^\p{L}$/u.test(z) && !['π', 'e', 'd'].includes(z) && !c.known[z] && (z !== 'i' || c.iIsLetter)) && !c.worked ? equation(L, R, c) : verdict([L, R], c);
    // Two lines about x and y together
    const free = [...vars(sub(L, R))]; if (free.length > 1) { waiting.push(sub(L, R)); const t = together(waiting) ?? attempt(() => curved(waiting, c)); if (t) { waiting.length = 0; return t; } }
    return equation(L, R, c);
  }
  function verdict(v, cx) {
    if (cx?.special) { const s = v.find(z => !infinite(z) && z.v !== '§none'); return s && isZero(tidy(sub(s, cx.special.value))) ? { kind: 'check', right: true, answers: [], note: `Right in ${cx.special.mark === 'R' ? 'Ramanujan’s' : 'Abel’s'} sense. The ordinary sum has no such value.` } : { kind: 'check', right: false, answers: [], note: 'Not equal.' }; }
    if (v.some(imaginary)) { const w = v.map(flat), ok = w.every(x => isZero(tidy(expand(sub(x, w[0])))) || parts(sub(x, w[0])).every(z => Math.abs(ev(z)) < 1e-10)); if (ok) return { kind: 'check', right: true, answers: [], note: 'Correct.' }; const a = answer(w[0], {}); return { kind: 'check', right: false, answers: [a], note: `Not equal. The left side is ${a.text}.` }; }
    const ok = v.every(x => isZero(tidy(sub(x, v[0]))) || Math.abs(ev(x) - ev(v[0])) < 1e-10 * (1 + Math.abs(ev(v[0])))); if (ok) return { kind: 'check', right: true, answers: [], note: 'Correct.' }; const a = answer(tidy(v[0]), {}); return { kind: 'check', right: false, answers: [a], note: `Not equal. The left side is ${a.text.replace(/sqrt\((\w+)\)/g, '√$1')}.` }; }
  /** x² + y² = 25 with y = x + 1: put one into the other. */
  function curved(eqs, cx) {
    const use = eqs.slice(-2), names = [...new Set(use.flatMap(e => [...vars(e)]))].sort(); if (use.length !== 2 || names.length !== 2 || use.some(e => imaginary(e) || has(e, '∞')) || !use.every(e => vars(e).size === 2)) return null;
    for (const [a, b] of [[use[1], use[0]], use]) for (const [p, q] of [[names[1], names[0]], names]) {
      const s = attempt(() => rootsOf(a, p, cx)); if (!s?.list?.length || s.near) continue; const got = []; let sure = true;
      for (const e of s.list) { const r = attempt(() => rootsOf(tidy(expand(subst(b, p, e))), q, cx)); if (!r || r.all || !r.list) { sure = false; break; } for (const z of [...r.list.map(z => ({ z, y: isConst(z) ? ev(z) : NaN })), ...(r.near ?? []).map(y => ({ y }))]) { const w = z.z && attempt(() => tidy(subst(e, q, z.z))), y = w ? ev(w) : ev(e, { [q]: z.y }), env = { [q]: z.y, [p]: y }; if (!Number.isFinite(z.y) || !Number.isFinite(y) || use.some(u => Math.abs(ev(u, env)) > 1e-6 * (1 + z.y * z.y + y * y)) || got.some(g => Math.abs(g.env[q] - z.y) + Math.abs(g.env[p] - y) < 1e-7)) continue; got.push({ env, [q]: z.z, [p]: w }); } }
      if (!sure) continue; if (!got.length) return { kind: 'none', answers: [], note: 'These lines never meet, so there is no real answer.' };
      got.sort((m, n) => m.env[names[0]] - n.env[names[0]] || m.env[names[1]] - n.env[names[1]]); const say = (g, n) => g[n] ? [...letterItem(n), S('='), ...items(g[n])] : [...letterItem(n), S('≈'), ...decimal(approx(g.env[n]))];
      return { kind: 'solutions', names, answers: got.map(g => shown(rowOf([...say(g, names[0]), S(','), ...say(g, names[1])]))), note: got.length > 1 ? `These lines are true together in ${got.length} ways.` : 'This makes both lines true.' };
    }
    return null;
  }
  function together(eqs) {
    for (let n = Math.min(eqs.length, 6); n > 1; n--) {
      const use = eqs.slice(-n), names = [...new Set(use.flatMap(e => [...vars(e)]))].sort(); if (names.length !== n) continue;
      const rows = use.map(e => { const c = names.map(v => tidy(expand(diff(e, v)))), rest = names.reduce((z, v) => subst(z, v, ZERO), e); return c.every(isNum) && isNum(rest) ? [...c, neg(rest)] : null; }); if (rows.some(r => !r)) continue;
      const s = linearSystem(rows, true); if (s === 'none') return { kind: 'none', answers: [], note: 'These lines can never be true together.' }; if (!s) return { kind: 'always', answers: [], note: 'These lines say the same thing, so there are endless answers.' };
      return { kind: 'solutions', names, answers: names.map((v, i) => answer(s[i], {}, [...letterItem(v), S('=')])), note: `These make all ${n} lines true.` };
    }
    return null;
  }
}
