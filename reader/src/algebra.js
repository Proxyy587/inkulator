// Exact maths on small expression trees. 1/3 stays 1/3 and √8 becomes 2√2. Nothing is rounded until the very end.
import { NAMED } from './special.js';
// Kinds: num (a fraction of whole numbers), sym, add, mul, pow, fn. Always build them with the functions below, which tidy as they go.

export class Unsolved extends Error {}
export const fail = m => { throw new Unsolved(m); };
const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
export const num = (n, d = 1) => {
  n = BigInt(n); d = BigInt(d); if (!d) fail('This divides by zero.');
  if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d) || 1n; n /= g; d /= g; return { t: 'num', n, d, k: `${n}/${d}` };
};
export const ZERO = num(0), ONE = num(1), TWO = num(2), HALF = num(1, 2), MINUS = num(-1);
export const sym = v => ({ t: 'sym', v, k: v });
export const PI = sym('π'), E = sym('e'), INF = sym('∞'), I = sym('ⅈ'), DEG = sym('°');      // ⅈ is the imaginary unit; the letter i is something else
const CONST = new Set(['π', 'e', '∞', 'ⅈ', '°']);
export const isNum = e => e.t === 'num', isInt = e => e.t === 'num' && e.d === 1n, isZero = e => e.t === 'num' && !e.n, isOne = e => e.k === '1/1';
export const same = (a, b) => a.k === b.k;
export const vars = (e, s = new Set()) => { if (e.t === 'sym') { if (!CONST.has(e.v)) s.add(e.v); } else kids(e).forEach(c => vars(c, s)); return s; };
export const kids = e => e.a ?? (e.t === 'pow' ? [e.b, e.e] : e.t === 'fn' ? [e.x] : []);
export const has = (e, v) => e.t === 'sym' ? e.v === v : kids(e).some(c => has(c, v));
export const isConst = e => !vars(e).size;
const nadd = (a, b) => num(a.n * b.d + b.n * a.d, a.d * b.d), nmul = (a, b) => num(a.n * b.n, a.d * b.d);
const ncmp = (a, b) => { const d = a.n * b.d - b.n * a.d; return d < 0n ? -1 : d > 0n ? 1 : 0; };
const size = n => n.toString(2).length;
function npow(a, e) {                         // e is a whole number
  const neg = e < 0n, m = neg ? -e : e; if (neg && !a.n) fail('This divides by zero.');
  if (m > 1n && BigInt(Math.max(size(a.n), size(a.d))) * m > 20000n && a.n !== 1n && a.n !== -1n) fail('This number is too big to write out.');
  return neg ? num(a.d ** m, a.n ** m) : num(a.n ** m, a.d ** m);
}
/** Exact whole q-th root, or null. */
function wholeRoot(n, q) { if (n < 2n) return n; let lo = 1n, hi = 1n << BigInt(Math.ceil(size(n) / q) + 1); while (lo < hi) { const m = (lo + hi + 1n) >> 1n; if (m ** BigInt(q) <= n) lo = m; else hi = m - 1n; } return lo ** BigInt(q) === n ? lo : null; }

const splitCoef = e => isNum(e) ? [e, ONE] : e.t === 'mul' && isNum(e.a[0]) ? [e.a[0], e.a.length === 2 ? e.a[1] : { t: 'mul', a: e.a.slice(1), k: '*' + e.a.slice(1).map(x => x.k).join(' ') + '*' }] : [ONE, e];
export { splitCoef };

export function add(...xs) {
  const m = new Map(); let c = ZERO;
  const eat = x => { if (x.t === 'add') return x.a.forEach(eat); if (isNum(x)) { c = nadd(c, x); return; } const [k, r] = splitCoef(x), o = m.get(r.k); m.set(r.k, { r, k: o ? nadd(o.k, k) : k }); };
  xs.forEach(eat);
  // sin² + cos² = 1
  for (const [key, { r, k }] of m) {
    if (!k.n || r.t !== 'pow' || r.b.t !== 'fn' || r.b.f !== 'sin' || r.e.k !== '2/1') continue;
    const twin = pow({ t: 'fn', f: 'cos', x: r.b.x, k: `cos[${r.b.x.k}]` }, TWO), o = m.get(twin.k);
    if (o && o.k.k === k.k) { c = nadd(c, k); m.delete(key); m.delete(twin.k); }
  }
  const out = [...m.values()].filter(o => o.k.n).map(o => mul(o.k, o.r)).sort((a, b) => a.k < b.k ? -1 : 1);
  if (out.some(o => o.t === 'add')) return add(c, ...out);
  if (c.n) out.unshift(c);
  return !out.length ? ZERO : out.length === 1 ? out[0] : { t: 'add', a: out, k: '(' + out.map(o => o.k).join('+') + ')' };
}
export const neg = e => mul(MINUS, e), sub = (a, b) => add(a, neg(b)), div = (a, b) => mul(a, pow(b, MINUS)), sqrt = e => pow(e, HALF);

export function mul(...xs) {
  let c = ONE; const m = new Map();
  const put = (b, e) => { const o = m.get(b.k); if (o) o.e = add(o.e, e); else m.set(b.k, { b, e }); };
  const eat = x => { if (isNum(x)) c = nmul(c, x); else if (x.t === 'mul') x.a.forEach(eat); else if (x.t === 'pow') put(x.b, x.e); else put(x, ONE); };
  xs.forEach(eat);
  if (!c.n) return ZERO;
  const out = [], roots = new Map();          // √2 · √6 = √12
  for (const { b, e } of m.values()) {
    if (isNum(b) && isNum(e) && !isInt(e)) { const o = roots.get(e.k); roots.set(e.k, { b: o ? nmul(o.b, b) : b, e }); } else out.push(pow(b, e));
  }
  for (const { b, e } of roots.values()) out.push(pow(b, e));
  if (out.some(o => o.t === 'mul')) return mul(c, ...out);
  const rest = []; for (const o of out) if (isNum(o)) c = nmul(c, o); else rest.push(o);
  if (!c.n) return ZERO;
  if (!rest.length) return c;
  if (rest.length === 1) { if (isOne(c)) return rest[0]; if (rest[0].t === 'add') return add(...rest[0].a.map(t => mul(c, t))); }
  rest.sort((a, b) => a.k < b.k ? -1 : 1); if (!isOne(c)) rest.unshift(c);
  return { t: 'mul', a: rest, k: '*' + rest.map(o => o.k).join(' ') + '*' };
}

const positive = e => isNum(e) ? e.n > 0n : isConst(e) ? ev(e) > 0 : e.t === 'pow' && (e.b.v === 'e' || (isNum(e.b) && e.b.n > 0n));
const evenInt = e => isInt(e) && e.n % 2n === 0n;

export function pow(b, e) {
  if (isZero(e)) return ONE; if (isOne(e)) return b; if (isOne(b)) return ONE;
  if (isZero(b)) { if (isNum(e) ? e.n > 0n : false) return ZERO; if (isNum(e)) fail('This divides by zero.'); }
  if (b.v === 'ⅈ' && isInt(e)) return [ONE, I, MINUS, neg(I)][Number((e.n % 4n + 4n) % 4n)];
  if (isNum(b) && isNum(e)) {
    if (isInt(e)) return npow(b, e.n);
    const q = Number(e.d); if (q > 60) return node(b, e);
    if (b.n < 0n) { if (q % 2 === 0) fail('This is the root of a negative number, so it has no real value.'); const r = pow(num(-b.n, b.d), e); return e.n % 2n ? neg(r) : r; }
    if (b.d !== 1n) return b.n === 1n ? pow(num(b.d), num(-e.n, e.d)) : mul(pow(num(b.n), e), pow(num(b.d), num(-e.n, e.d)));
    let w = e.n / e.d; if (e.n < 0n) w -= 1n;                 // whole part, then a power between 0 and 1
    const f = nadd(e, num(-w)); let out = npow(b, w), rest = b.n;
    for (let p = 2n; p < 2000n && p ** e.d <= rest; p++) while (rest % p ** e.d === 0n) { rest /= p ** e.d; out = nmul(out, npow(num(p), f.n)); }
    const r = wholeRoot(rest, q); if (r !== null) return nmul(out, npow(num(r), f.n));
    for (const g of [2, 3, 5]) if (q % g === 0 && q > g) { const s = wholeRoot(rest, g); if (s !== null) return mul(out, pow(num(s), nmul(f, num(g)))); }
    return isOne(out) ? node(num(rest), f) : { t: 'mul', a: [out, node(num(rest), f)], k: `*${out.k} ${node(num(rest), f).k}*` };
  }
  if (b.t === 'pow') {
    if (isInt(e)) return pow(b.b, mul(b.e, e));
    if (evenInt(b.e) && isNum(e)) return pow(fn('abs', b.b), mul(b.e, e));
    if (isNum(b.e) || positive(b.b)) return pow(b.b, mul(b.e, e));
  }
  if (b.t === 'fn' && b.f === 'abs' && evenInt(e)) return pow(b.x, e);
  if (b.t === 'mul') {
    if (isInt(e)) return mul(...b.a.map(x => pow(x, e)));
    const out = [], left = [];
    for (const x of b.a) if (isNum(x) && x.n < 0n) { if (x.k !== '-1/1') out.push(pow(num(-x.n, x.d), e)); left.push(MINUS); } else if (positive(x) || (x.t === 'pow' && evenInt(x.e) && isNum(e))) out.push(pow(x, e)); else left.push(x);
    if (out.length) return mul(...out, pow(mul(...left), e));
  }
  if (b.t === 'add' && isNum(e) && !isInt(e)) {  // √(4x² + 4) = 2√(x² + 1)
    const c = b.a.map(x => splitCoef(x)[0]), g = c.reduce((s, x) => gcd(s, x.n), 0n), d = c.reduce((s, x) => s * x.d / gcd(s, x.d), 1n), w = num(g, d);
    if (!isOne(w)) { const r = pow(w, e); if (isNum(r)) return mul(r, pow(add(...b.a.map(x => div(x, w))), e)); }
  }
  if (b.v === 'e') {                          // e^(2 ln x) = x²
    const [c, r] = splitCoef(e); if (r.t === 'fn' && r.f === 'ln') return pow(r.x, c);
    if (e.t === 'add') { const i = e.a.findIndex(t => { const r = splitCoef(t)[1]; return r.t === 'fn' && r.f === 'ln'; }); if (i >= 0) return mul(pow(E, e.a[i]), pow(E, add(...e.a.filter((_, j) => j !== i)))); }
  }
  return node(b, e);
}
const node = (b, e) => ({ t: 'pow', b, e, k: `[${b.k}^${e.k}]` });

const piPart = x => isZero(x) ? ZERO : x.k === 'π' ? ONE : x.t === 'mul' && x.a.length === 2 && isNum(x.a[0]) && x.a[1].k === 'π' ? x.a[0] : null;
function sinPi(r) {                           // sin(r·π) when it is a nice number
  r = nadd(r, num(-2n * ((r.n / (2n * r.d)) - (r.n < 0n ? 1n : 0n)))); if (ncmp(r, TWO) >= 0) r = nadd(r, num(-2));
  if (ncmp(r, ONE) >= 0) { const s = sinPi(nadd(r, MINUS)); return s && neg(s); }
  if (ncmp(r, HALF) > 0) r = nadd(ONE, nmul(MINUS, r));
  return { '0/1': () => ZERO, '1/6': () => HALF, '1/4': () => mul(HALF, sqrt(TWO)), '1/3': () => mul(HALF, sqrt(num(3))), '1/2': () => ONE, '1/12': () => mul(num(1, 4), sub(sqrt(num(6)), sqrt(TWO))), '5/12': () => mul(num(1, 4), add(sqrt(num(6)), sqrt(TWO))) }[r.k]?.() ?? null;
}
let ANGLES;
const angles = () => ANGLES ??= { asin: ['0/1', '1/6', '1/4', '1/3', '1/2'].map(k => { const r = num(...k.split('/')); return [sinPi(r).k, mul(r, PI)]; }), atan: [['0/1', ZERO], ['1/1', mul(num(1, 4), PI)], [sqrt(num(3)).k, mul(num(1, 3), PI)], [pow(num(3), num(-1, 2)).k, mul(num(1, 6), PI)]] };
/** b = m^j with j as big as possible. */
function asPower(n) { for (let j = size(n); j > 1; j--) { const r = wholeRoot(n, j); if (r !== null && r > 1n) return [r, j]; } return [n, 1]; }

export function fn(f, x) {
  const raw = () => ({ t: 'fn', f, x, k: `${f}[${x.k}]` }), [c] = splitCoef(x), minus = c.n < 0n;
  if (f === 'abs') { if (isConst(x)) return ev(x) < 0 ? neg(x) : x; if (x.t === 'fn' && x.f === 'abs') return x; if (x.t === 'pow' && (evenInt(x.e) || positive(x))) return x; if (c.k !== '1/1' && x.t === 'mul') return mul(num(c.n < 0n ? -c.n : c.n, c.d), fn('abs', splitCoef(x)[1])); return raw(); }
  if (f === 'fact') { if (isInt(x)) { if (x.n < 0n) fail('Factorials start at 0.'); if (x.n > 3000n) fail('This number is too big to write out.'); let r = 1n; for (let i = 2n; i <= x.n; i++) r *= i; return num(r); } return raw(); }
  if (f === 'ln') {
    if (x.k === 'e') return ONE; if (x.t === 'pow' && x.b.v === 'e') return x.e;
    if (isConst(x) && !(ev(x) > 0)) fail('A logarithm needs a number bigger than zero.');
    if (isNum(x)) { if (isOne(x)) return ZERO; if (x.n === 1n) return neg(fn('ln', num(x.d))); if (x.d === 1n) { const [m, j] = asPower(x.n); if (j > 1) return mul(num(j), fn('ln', num(m))); } }
    if (x.t === 'pow' && isNum(x.e) && isConst(x.b) && ev(x.b) > 0) return mul(x.e, fn('ln', x.b));
    return raw();
  }
  if (f === 'cos') { if (minus) return fn('cos', neg(x)); const r = piPart(x), s = r && sinPi(nadd(r, HALF)); if (s) return s; if (x.t === 'fn' && x.f === 'acos') return x.x; return raw(); }
  if (f === 'acos') { if (isConst(x) && Math.abs(ev(x)) > 1 + 1e-12) fail('No angle has this cosine: it must be between −1 and 1.'); const a = fn('asin', x); return a.t === 'fn' || (a.t === 'mul' && a.a.some(y => y.t === 'fn')) ? raw() : sub(mul(HALF, PI), a); }
  if (isZero(x) && ['erf', 'erfi', 'Si'].includes(f)) return ZERO;
  if (minus && ['sin', 'tan', 'asin', 'atan', 'erf', 'erfi', 'Si'].includes(f)) return neg(fn(f, neg(x)));
  if (f === 'sin') { const r = piPart(x), s = r && sinPi(r); if (s) return s; if (x.t === 'fn' && x.f === 'asin') return x.x; }
  if (f === 'tan') { const r = piPart(x), s = r && sinPi(r), k = r && sinPi(nadd(r, HALF)); if (s && k) { if (isZero(k)) fail('The tangent has no value at this angle.'); return expand(div(s, k)); } if (x.t === 'fn' && x.f === 'atan') return x.x; }
  if (f === 'asin' || f === 'atan') { if (f === 'asin' && isConst(x) && Math.abs(ev(x)) > 1 + 1e-12) fail('No angle has this sine: it must be between −1 and 1.'); const hit = angles()[f].find(a => a[0] === x.k); if (hit) return hit[1]; }
  return raw();
}
/** log to a base, exact when it can be: log₂8 = 3. */
export function log(base, x) {
  if (isInt(base) && isNum(x) && base.n > 1n && x.n > 0n && (x.d === 1n || x.n === 1n)) { const [m, i] = asPower(base.n), v = x.d === 1n ? x.n : x.d; if (v === 1n) return ZERO; const [k, j] = asPower(v); if (m === k) return num(x.d === 1n ? j : -j, i); }
  return div(fn('ln', x), fn('ln', base));
}

function gamma(z) { if (z < .5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z)); if (Number.isInteger(z) && z < 23) { let r = 1; for (let i = 2; i < z; i++) r *= i; return r; } z -= 1; const g = [.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]; let x = g[0]; for (let i = 1; i < 9; i++) x += g[i] / (z + i); const t = z + 7.5; return t > 170 ? Infinity : Math.sqrt(2 * Math.PI) * Math.pow(t, z + .5) * Math.exp(-t) * x; }
/** Plain decimal value. NaN when there is no real value. */
export function ev(e, env = {}) {
  switch (e.t) {
    case 'num': { const a = Number(e.n), b = Number(e.d); return Number.isFinite(a) && Number.isFinite(b) ? a / b : Number((e.n * 10n ** 18n) / e.d) / 1e18; }
    case 'sym': return e.v === 'π' ? Math.PI : e.v === 'e' ? Math.E : e.v === '∞' ? Infinity : e.v === '°' ? Math.PI / 180 : env[e.v] ?? NaN;
    case 'add': return e.a.reduce((s, x) => s + ev(x, env), 0);
    case 'mul': return e.a.reduce((s, x) => s * ev(x, env), 1);
    case 'pow': { const b = ev(e.b, env), x = ev(e.e, env); if (e.b.v === 'e') return Math.exp(x); if (b < 0 && isNum(e.e) && e.e.d % 2n === 1n && e.e.d > 1n) return (e.e.n % 2n ? -1 : 1) * Math.pow(-b, x); return Math.pow(b, x); }
    case 'fn': { const x = ev(e.x, env); return e.f === 'fact' ? gamma(x + 1) : e.f === 'ln' ? (x > 0 ? Math.log(x) : x === 0 ? -Infinity : NaN) : (NAMED[e.f] ?? Math[e.f])(x); }
  }
}
export function subst(e, v, r) {
  if (!has(e, v)) return e;
  switch (e.t) { case 'sym': return r; case 'add': return add(...e.a.map(x => subst(x, v, r))); case 'mul': return mul(...e.a.map(x => subst(x, v, r))); case 'pow': return pow(subst(e.b, v, r), subst(e.e, v, r)); case 'fn': return fn(e.f, subst(e.x, v, r)); }
}
export function swap(e, key, r) {             // replace every copy of one sub-expression
  if (e.k === key) return r;
  switch (e.t) { case 'add': return add(...e.a.map(x => swap(x, key, r))); case 'mul': return mul(...e.a.map(x => swap(x, key, r))); case 'pow': return pow(swap(e.b, key, r), swap(e.e, key, r)); case 'fn': return fn(e.f, swap(e.x, key, r)); default: return e; }
}

export function expand(e) {
  if (e.t === 'add') return add(...e.a.map(expand));
  if (e.t === 'pow') { const b = expand(e.b); if (b.t === 'add' && isInt(e.e) && e.e.n > 1n && b.a.length ** Number(e.e.n) < 3000) { let r = b; for (let i = 1n; i < e.e.n; i++) r = times(r, b); return r; } return pow(b, expand(e.e)); }
  if (e.t === 'mul') return e.a.map(expand).reduce(times);
  if (e.t === 'fn') return fn(e.f, expand(e.x));
  return e;
}
const parts = e => e.t === 'add' ? e.a : [e];
const times = (a, b) => a.t === 'add' || b.t === 'add' ? add(...parts(a).flatMap(x => parts(b).map(y => mul(x, y)))) : mul(a, b);

// ---- Polynomials: a list of coefficients, smallest power first ----
const trim = p => { p = [...p]; while (p.length && isZero(p.at(-1))) p.pop(); return p; };
export const padd = (a, b) => trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => expand(add(a[i] ?? ZERO, b[i] ?? ZERO))));
export const pmul = (a, b) => { if (!a.length || !b.length) return []; const r = Array.from({ length: a.length + b.length - 1 }, () => []); a.forEach((x, i) => b.forEach((y, j) => r[i + j].push(mul(x, y)))); return trim(r.map(l => expand(add(...l)))); };
export function pdiv(a, b) { let r = trim(a); const q = []; while (r.length >= b.length) { const k = r.length - b.length, c = div(r.at(-1), b.at(-1)); q[k] = c; r = trim(padd(r, pmul([...Array(k).fill(ZERO), neg(c)], b)).slice(0, r.length - 1)); } return [Array.from(q, c => c ?? ZERO), r]; }
export const allNum = p => p.every(isNum);
export function pgcd(a, b) { a = trim(a); b = trim(b); while (b.length) [a, b] = [b, pdiv(a, b)[1]]; return a.map(c => div(c, a.at(-1))); }
export const unpoly = (p, x) => add(...p.map((c, i) => mul(c, pow(x, num(i)))));
/** e as one polynomial over another in v, or null. */
export function ratio(e, v) {
  if (!has(e, v)) return [isZero(e) ? [] : [e], [ONE]];
  if (e.t === 'sym') return [[ZERO, ONE], [ONE]];
  if (e.t === 'add') { let r = [[], [ONE]]; for (const x of e.a) { const q = ratio(x, v); if (!q) return null; r = r[1].length === q[1].length && r[1].every((c, i) => same(c, q[1][i])) ? [padd(r[0], q[0]), r[1]] : [padd(pmul(r[0], q[1]), pmul(q[0], r[1])), pmul(r[1], q[1])]; if (r[0].length + r[1].length > 60) return null; } return r; }
  if (e.t === 'mul') { let r = [[ONE], [ONE]]; for (const x of e.a) { const q = ratio(x, v); if (!q) return null; r = [pmul(r[0], q[0]), pmul(r[1], q[1])]; } return r; }
  if (e.t === 'pow' && isInt(e.e) && e.e.n < 40n && e.e.n > -40n) { const q = ratio(e.b, v); if (!q) return null; let r = [[ONE], [ONE]]; const m = Number(e.e.n < 0n ? -e.e.n : e.e.n); for (let i = 0; i < m; i++) r = [pmul(r[0], q[0]), pmul(r[1], q[1])]; return e.e.n < 0n ? [r[1], r[0]] : r; }
  return null;
}
/** Same, with everything common cancelled. */
/** The same polynomial with every root once: (x + 7)³ becomes x + 7. Number searches cannot be trusted near a root that comes twice. */
export function once(p) { if (!allNum(p) || p.length < 3) return p; const g = pgcd(p, p.slice(1).map((c, i) => mul(c, num(i + 1)))); return g.length > 1 ? pdiv(p, g)[0] : p; }
export function lowest(e, v) { const r = ratio(e, v); if (!r || !r[1].length) return null; let [p, q] = r; if (allNum(p) && allNum(q) && p.length && q.length > 1) { const g = pgcd(p, q); if (g.length > 1) { p = pdiv(p, g)[0]; q = pdiv(q, g)[0]; } } if (q.length === 1) { p = p.map(c => expand(div(c, q[0]))); q = [ONE]; } return [p, q]; }

const weight = e => e.t === 'num' ? (e.n < 0n ? .5 : 0) + 1 + (e.d > 1n ? 1 : 0) + size(e.n) / 40 : e.t === 'sym' ? 1 : (e.t === 'add' ? .5 : 1) + kids(e).reduce((s, x) => s + weight(x), 0);
/** The shortest way we know to write e. */
export function tidy(e) {
  const list = [e]; const tryAdd = f => { try { const r = f(); if (r) list.push(r); } catch (x) { if (!(x instanceof Unsolved)) throw x; } };
  tryAdd(() => expand(e));
  const v = [...vars(e)]; if (v.length === 1) tryAdd(() => { const r = lowest(e, v[0]); return r && div(unpoly(r[0], sym(v[0])), unpoly(r[1], sym(v[0]))); });
  // 1 − sin² = cos², and sin/cos = tan
  if (/sin|cos/.test(e.k)) for (const [f, g] of [['sin', 'cos'], ['cos', 'sin']]) { const inside = new Map(); (function walk(z) { if (z.t === 'pow' && z.b.t === 'fn' && z.b.f === f && z.e.k === '2/1') inside.set(z.k, z.b.x); kids(z).forEach(walk); })(e); for (const [k, x] of inside) tryAdd(() => expand(swap(e, k, sub(ONE, pow(fn(g, x), TWO))))); }
  // n! / (n−1)! = n
  if (e.t === 'mul' && /fact/.test(e.k)) for (const p of e.a) if (p.t === 'fn' && p.f === 'fact') for (const q of e.a) if (q.t === 'pow' && q.e.k === '-1/1' && q.b.t === 'fn' && q.b.f === 'fact') { const d = expand(sub(p.x, q.b.x)); if (isInt(d) && d.n > -9n && d.n < 9n) tryAdd(() => { let r = ONE; for (let i = 1n; i <= d.n; i++) r = mul(r, add(q.b.x, num(i))); for (let i = 1n; i <= -d.n; i++) r = div(r, add(p.x, num(i))); return expand(mul(r, ...e.a.filter(z => z !== p && z !== q))); }); }
  if (e.t === 'mul') for (const s of e.a) if (s.t === 'fn' && s.f === 'sin') { const c = e.a.find(z => z.t === 'pow' && z.b.t === 'fn' && z.b.f === 'cos' && z.b.x.k === s.x.k && z.e.k === '-1/1'); if (c) tryAdd(() => mul(fn('tan', s.x), ...e.a.filter(z => z !== s && z !== c))); }
  return list.reduce((a, b) => weight(b) < weight(a) - 1e-9 ? b : a);
}
