// Matrices: grids of exact numbers (or letters). Used by solve.js for any line that has one.
import { fail, num, add, mul, pow, neg, sub, div, vars, tidy, expand, isZero, isInt, isConst, ZERO, ONE, MINUS, same } from './algebra.js';

const label = t => t?.type === 'symbol' ? t.label : null, simple = e => tidy(expand(e));
export const size = m => `${m.length} × ${m[0].length}`;
const each = (m, f) => m.map((r, i) => r.map((e, j) => f(e, i, j)));
export const unit = n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? ONE : ZERO));
const square = (m, what) => { if (m.length !== m[0].length) fail(`Only a square matrix has ${what}. This one is ${size(m)}.`); };
export const flip = m => m[0].map((_, j) => m.map(r => r[j]));
export function plus(a, b, sign = 1) { if (size(a) !== size(b)) fail(`These matrices have different sizes (${size(a)} and ${size(b)}), so they can’t be ${sign > 0 ? 'added' : 'subtracted'}.`); return each(a, (e, i, j) => simple(sign > 0 ? add(e, b[i][j]) : sub(e, b[i][j]))); }
export function times(a, b) { if (a[0].length !== b.length) fail(`A ${size(a)} matrix can’t be multiplied by a ${size(b)} one: ${a[0].length} columns need ${a[0].length} rows.`); return a.map(r => b[0].map((_, j) => simple(add(...r.map((e, k) => mul(e, b[k][j])))))); }
export const scale = (k, m) => each(m, e => simple(mul(k, e)));
export function det(m) {
  square(m, 'a determinant'); if (m.length > 7) fail('This matrix is too big for me.'); if (m.length === 1) return m[0][0];
  // Open up along the row with the most zeros.
  const zeros = m.map(r => r.filter(isZero).length), i = zeros.indexOf(Math.max(...zeros));
  return simple(add(...m[i].map((e, j) => isZero(e) ? ZERO : mul((i + j) % 2 ? MINUS : ONE, e, det(m.filter((_, r) => r !== i).map(r => r.filter((_, c) => c !== j)))))));
}
export function inverse(m) {
  square(m, 'an inverse'); const d = det(m); if (isZero(d)) fail('This matrix has no inverse, because its determinant is 0.'); const n = m.length; if (n === 1) return [[div(ONE, d)]];
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => simple(div(mul((i + j) % 2 ? MINUS : ONE, det(m.filter((_, r) => r !== j).map(r => r.filter((_, c) => c !== i)))), d))));
}
export function raise(m, n) { square(m, 'powers'); if (n < 0) return raise(inverse(m), -n); if (n > 60) fail('This power is too big for me.'); let out = unit(m.length), b = m; while (n) { if (n & 1) out = times(out, b); n >>= 1; if (n) b = times(b, b); } return out; }
export const equal = (a, b) => size(a) === size(b) && a.every((r, i) => r.every((e, j) => isZero(simple(sub(e, b[i][j])))));
export const letters = m => new Set(m.flat().flatMap(e => [...vars(e)]));

const nameOf = t => label(t) ?? (t?.type === 'power' && t.sub && !t.sup && label(t.base) ? null : null);
/** Does this piece hold a matrix, or a letter that stands for one? */
export function holds(t, mats) {
  if (!t || typeof t !== 'object') return false; if (Array.isArray(t)) return t.some(x => holds(x, mats));
  if (t.type === 'matrix' || (t.type === 'function' && t.name === 'det') || (nameOf(t) && nameOf(t) in mats)) return true;
  return ['items', 'top', 'bottom', 'inside', 'base'].some(k => holds(t[k], mats));
}

/** Works out a row of pieces. Gives { m } for a matrix or { e } for a number. parse handles everything without a matrix. */
export function work(items, mats, parse) {
  let i = 0; const op = (t, s) => s.includes(label(t) ?? ' ');
  const join = (a, b) => a.m && b.m ? { m: times(a.m, b.m) } : a.m ? { m: scale(b.e, a.m) } : b.m ? { m: scale(a.e, b.m) } : { e: simple(mul(a.e, b.e)) };
  const inside = t => work(t.inside.items, mats, parse);
  function piece() {
    const t = items[i];
    if (t.type === 'function' && t.name === 'det') { i++; if (i >= items.length) fail('Something is missing after det.'); if (items[i].type === 'matrix' && items[i].open === '|') return piece(); const v = piece(); if (!v.m) fail('det needs a matrix.'); return { e: det(v.m) }; }
    if (!holds(t, mats)) { const from = i; while (i < items.length && !op(items[i], '+-×·÷/') && !holds(items[i], mats)) i++; return { e: parse(items.slice(from, i)) }; }
    i++; return one(t);
  }
  function one(t) {
    if (t.type === 'matrix') { const n = t.rows[0].length; if (t.rows.some(r => r.length !== n)) fail('Every row of a matrix needs the same number of entries.'); const m = t.rows.map(r => r.map(c => tidy(parse(c.items)))); return t.open === '|' ? { e: det(m) } : { m }; }
    if (t.type === 'symbol') return { m: mats[t.label] };
    if (t.type === 'group') { const v = inside(t); if (t.open !== '|') return v; return v.m ? { e: det(v.m) } : { e: parse([{ ...t, inside: { type: 'row', items: [{ type: 'exact', e: v.e }] } }]) }; }
    if (t.type === 'power' && !t.sub) {
      const b = one(t.base), up = t.sup.items; if (!b.m) return { e: pow(b.e, parse(up)) };
      if (up.length === 1 && ['T', 't', '⊤'].includes(label(up[0]))) return { m: flip(b.m) };
      const n = parse(up); if (!isInt(n)) fail('A matrix can only be raised to a whole number.'); return { m: raise(b.m, Number(n.n)) };
    }
    if (t.type === 'frac') { const a = work(t.top.items, mats, parse), b = work(t.bottom.items, mats, parse); if (b.m) fail('You can’t divide by a matrix. Multiply by its inverse instead, like A⁻¹.'); return a.m ? { m: scale(div(ONE, b.e), a.m) } : { e: simple(div(a.e, b.e)) }; }
    fail('I can’t use a matrix in this place.');
  }
  let sum = null;
  while (i < items.length) {
    let minus = false, any = false; while (op(items[i], '+-')) { if (label(items[i]) === '-') minus = !minus; any = true; i++; } if (sum && !any) fail('I can’t read this line as maths.'); if (i >= items.length) fail('Something is missing at the end.');
    let term = null, divide = false;
    while (i < items.length && !op(items[i], '+-')) {
      if (op(items[i], '×·÷/')) { if (!term) fail('A number is missing before this sign.'); divide = op(items[i], '÷/'); i++; if (i >= items.length || op(items[i], '+×·÷/')) fail('Something is missing after this sign.'); if (op(items[i], '-')) { i++; term = join(term, { e: MINUS }); } continue; }
      const p = piece(); if (divide && p.m) fail('You can’t divide by a matrix. Multiply by its inverse instead, like A⁻¹.'); term = term ? join(term, divide ? { e: div(ONE, p.e) } : p) : p; divide = false;
    }
    if (minus) term = term.m ? { m: scale(MINUS, term.m) } : { e: neg(term.e) };
    if (sum && !!sum.m !== !!term.m) fail('A matrix and a plain number can’t be added together.');
    sum = !sum ? term : sum.m ? { m: plus(sum.m, term.m) } : { e: simple(add(sum.e, term.e)) };
  }
  if (!sum) fail('Something is missing here.'); return sum;
}
export const settled = v => v.m ? v.m.flat().every(isConst) : isConst(v.e);
