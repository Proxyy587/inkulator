// Sums and products that never end.
import { num, sym, add, mul, pow, fn, neg, sub, div, sqrt, ev, has, vars, subst, expand, tidy, ratio, isNum, isInt, isZero, isConst, splitCoef, allNum, fail, unpoly, ZERO, ONE, TWO, HALF, MINUS, PI, E, INF } from './algebra.js';
import { area, diff } from './calculus.js';

// ---- "That is π²/8": recognising a number from its digits ----
const CONSTANTS = () => [ONE, PI, pow(PI, TWO), pow(PI, num(3)), pow(PI, num(4)), pow(PI, num(6)), fn('ln', TWO), fn('ln', num(3)), sqrt(PI), sqrt(mul(TWO, PI)), sqrt(TWO), sqrt(num(3)), mul(PI, sqrt(TWO)), mul(PI, sqrt(num(3))), mul(PI, fn('ln', TWO)), pow(fn('ln', TWO), TWO), E, pow(E, MINUS), pow(PI, MINUS)];
let known; const constants = () => known ??= CONSTANTS().map(e => ({ e, v: ev(e) }));
function fraction(x, most, tol) { const s = Math.sign(x); let y = Math.abs(x), [a, b, c, d] = [0, 1, 1, 0]; for (let i = 0; i < 20; i++) { const w = Math.floor(y); [a, c] = [c, w * c + a]; [b, d] = [d, w * d + b]; if (c * d > most) return null; if (Math.abs(c / d - Math.abs(x)) < tol) return num(BigInt(s * c), BigInt(d)); if (y === w) return null; y = 1 / (y - w); if (!Number.isFinite(y)) return null; } return null; }
/** A neat exact form that agrees with x to about 12 digits, or null. */
export function recognise(x) {
  if (!Number.isFinite(x)) return null; if (Math.abs(x) < 1e-13) return ZERO; const tol = 2e-12 * Math.max(Math.abs(x), .1);
  for (const { e, v } of constants()) { const r = fraction(x / v, 1e5, tol / v); if (r && !isZero(r)) return mul(r, e); }
  for (const { e, v } of constants().slice(1)) for (let q = 1; q <= 8; q++) for (let p = -12; p <= 12; p++) if (p) { const r = fraction(x - p / q * v, 160, tol); if (r) return add(r, mul(num(p, q), e)); }
  return null;
}

// ---- Known values ----
let B; function bernoulli(n) { B ??= [ONE]; for (let m = B.length; m <= n; m++) { let s = ZERO, c = 1n; for (let k = 0; k < m; k++) { s = add(s, mul(num(c), B[k])); c = c * BigInt(m + 1 - k) / BigInt(k + 1); } B[m] = mul(num(-1, m + 1), s); } return B[n]; }
/** 1 + 2ᵖ + 3ᵖ + … in the sense of Ramanujan and the zeta function: −1/2, −1/12, 0, 1/120, … */
const zetaMinus = p => p ? mul(num(-1, p + 1), bernoulli(p + 1)) : num(-1, 2);
const factorial = n => { let r = 1n; for (let i = 2n; i <= n; i++) r *= i; return r; };
const zetaEven = p => mul(num((p / 2) % 2 ? 1 : -1), bernoulli(p), num(2n ** BigInt(p - 1), factorial(BigInt(p))), pow(PI, num(p)));

/** f as c · z^n · R(n) / (pn + q)!  */
function split(f, v) {
  let z = ONE, c = ONE, R = ONE; const facts = [];
  for (const t of f.t === 'mul' ? f.a : [f]) {
    if (!has(t, v)) { c = mul(c, t); continue; }
    if (t.t === 'pow' && !has(t.b, v)) { const l = ratio(t.e, v); if (l && l[1].length === 1 && l[0].length === 2) { z = mul(z, pow(t.b, l[0][1])); c = mul(c, pow(t.b, l[0][0])); continue; } }
    if (t.t === 'pow' && t.e.k === '-1/1' && t.b.t === 'fn' && t.b.f === 'fact') { const l = ratio(t.b.x, v); if (l && l[1].length === 1 && l[0].length === 2 && allNum(l[0])) { facts.push([Number(l[0][1].n), Number(l[0][0].n), l[0].every(isInt)]); continue; } }
    R = mul(R, t);
  }
  return { z, c, R, facts };
}
const wOf = z => { if (isNum(z)) return z.n >= 0n ? sqrt(z) : null; if (z.t === 'pow' && isInt(z.e) && z.e.n % 2n === 0n) return pow(z.b, mul(HALF, z.e)); if (z.t === 'mul') { const w = z.a.map(wOf); return w.every(Boolean) ? mul(...w) : null; } return null; };
const early = (f, v, from, to) => { const l = []; for (let i = from; i < to; i++) l.push(subst(f, v, num(i))); return l.length ? add(...l) : ZERO; };
const whole = p => p.map((c, i) => [i, c]).filter(([, c]) => !isZero(c));

/** Decimal value of a sum whose terms die away. Returns { x }, { grows: ±1 }, { swings } or null. */
function addUp(g, a) {
  const t = Array.from({ length: 40 }, (_, i) => g(a + i)); if (t.some(x => Number.isNaN(x)) ) return null; if (t.some(x => !Number.isFinite(x))) return null;
  const tail = t.slice(6).filter(x => x), live = tail.length; if (!live) return { x: t.reduce((s, x) => s + x, 0) };
  const flips = tail.slice(1).filter((x, i) => Math.sign(x) !== Math.sign(tail[i])).length;
  const size = n => Math.abs(g(n)), near2 = n => Math.max(size(n), size(n + 1)), quick = near2(a + 400) <= 1e-4 * near2(a + 200) || near2(a + 38) < 1e-25, small = Math.max(...t.slice(30).map(Math.abs));
  if (quick) { let s = 0, e = 0, n = a, still = 0; for (; n < a + 20000 && still < 12; n++) { const y = g(n); if (!Number.isFinite(y)) break; const k = y - e, u = s + k; e = u - s - k; s = u; still = Math.abs(y) < 1e-19 * Math.max(1, Math.abs(s)) ? still + 1 : 0; } return still < 12 && n >= a + 20000 ? null : { x: s }; }
  if (flips === tail.length - 1) {                               // + − + −
    if (size(a + 4000) > .5 * size(a + 40) && size(a + 40) > 1e-9) return { swings: true };
    const s0 = 20, n = 36; let s = 0; for (let i = 0; i < s0; i++) s += g(a + i); let d = (3 + Math.sqrt(8)) ** n; d = (d + 1 / d) / 2; let b = -1, c = -d, u = 0; const sign = Math.sign(g(a + s0)) || 1;
    for (let k = 0; k < n; k++) { c = b - c; u += c * Math.abs(g(a + s0 + k)); b = (k + n) * (k - n) * b / ((k + .5) * (k + 1)); } return { x: s + sign * u / d };
  }
  if (flips) return null;
  const N = 1e5, p = Math.log2(size(N) / size(2 * N)), p2 = Math.log2(size(1e7) / size(2e7)); if (!Number.isFinite(p)) return small < 1e-12 ? { x: t.reduce((s, x) => s + x, 0) } : null;
  if (Number.isNaN(p2)) return null; if (p2 < 1.0002) return { grows: Math.sign(g(N)) }; if (p2 < 1.03) return null;
  const M = a + 1000; let s = 0; for (let n = M - 1; n >= a; n--) s += g(n);
  const rest = M * area(x => g(M * x), 1, Infinity), h = 1; return Number.isFinite(rest) ? { x: s + rest + g(M) / 2 - (g(M + h) - g(M - h)) / 24 } : null;      // Euler–Maclaurin
}
const found = x => { const e = recognise(x); return e ? { value: e, note: isNum(e) ? undefined : 'Recognised from its first 12 digits.' } : { near: x }; };
const GROWS = 'It grows without end.', FALLS = 'It falls without end.';

/** f(a) + f(a+1) + f(a+2) + … Returns { value }, { near }, and sometimes { special } for sums with no ordinary value. */
export function endless(f, v, a, exactFirst) {
  const start = Number(a.n), others = [...vars(f)].filter(x => x !== v), { z, c, R, facts } = split(f, v), poly = ratio(R, v), flat = poly && poly[1].length === 1 && allNum(poly[0]), r = isConst(z) ? ev(z) : null, one = z.k === '1/1';
  if (isZero(f)) return { value: ZERO };
  // n, n², 5, …: no ordinary value, but a famous other one.
  if (one && !facts.length && flat && start >= 0) {
    const p = poly[0].map(k => div(k, poly[1][0])), up = isConst(c) ? Math.sign(ev(c) * ev(p.at(-1))) : 1, z0 = add(...whole(p).map(([i, k]) => mul(k, sub(zetaMinus(i), early(pow(sym(v), num(i)), v, 1, start))))), at0 = start === 0 ? p[0] ?? ZERO : ZERO;
    return { value: up < 0 ? neg(INF) : INF, special: { value: tidy(mul(c, add(z0, at0))), mark: 'R' }, note: `The ordinary sum ${up < 0 ? 'falls' : 'grows'} without end. (R) marks Ramanujan’s value.` };
  }
  if (!facts.length && flat && !one) {
    // Σ nᵏ zⁿ comes from 1/(1 − z), one slope at a time.
    if (r !== null && r > 1) return { value: ev(c) * ev(poly[0].at(-1)) < 0 ? neg(INF) : INF, note: GROWS };
    if (r !== null && r < -1) fail('This sum swings further and further, so it has no value.');
    const Z = sym('§z'); let G = div(ONE, sub(ONE, Z)), sum = ZERO; const p = poly[0].map(k => div(k, poly[1][0]));
    p.forEach((k, i) => { if (i) G = tidy(mul(Z, diff(G, '§z'))); sum = add(sum, mul(k, G)); });
    const term = mul(unpoly(p, sym(v)), pow(Z, sym(v))), value = tidy(mul(c, subst(sub(sum, early(term, v, Math.min(0, start), Math.max(0, start))), '§z', z)));
    if (r === -1) return { special: { value, mark: 'A' }, note: 'This sum keeps jumping, so it has no ordinary value. (A) marks Abel’s value, a kind of average.' };
    if (start < 0) fail('Start this sum from 0 or more.'); return { value, note: r === null ? 'True only while each term gets smaller.' : undefined };
  }
  // zⁿ/n is a logarithm, zⁿ/n! an exponential, and every second one a sine or cosine.
  if (!facts.length && R.k === `[${v}^-1/1]` && !one && start >= 1 && (r === null || (r < 1 && r >= -1))) return { value: tidy(mul(c, sub(neg(fn('ln', tidy(sub(ONE, z)))), early(div(pow(z, sym(v)), sym(v)), v, 1, start)))), note: r === null ? 'True only while each term gets smaller.' : undefined };
  if (facts.length === 1 && facts[0][2] && flat && start >= 0) {
    const [p, q] = facts[0], Z = sym('§z'); let base = null;
    if (p === 1 && q === 0) base = pow(E, Z);
    if (base) { let G = base, sum = ZERO; poly[0].forEach((k, i) => { if (i) G = expand(mul(Z, diff(G, '§z'))); sum = add(sum, mul(div(k, poly[1][0]), G)); }); return { value: tidy(mul(c, sub(subst(sum, '§z', z), early(mul(R, pow(z, sym(v)), pow(fn('fact', sym(v)), MINUS)), v, 0, start)))) }; }
    const w = wOf(neg(z)), u = wOf(z), first = mul(pow(z, sym(v)), pow(fn('fact', add(mul(TWO, sym(v)), num(q))), MINUS));
    if (p === 2 && (q === 0 || q === 1) && poly[0].length === 1 && (w || u)) { const s = w ? (q ? div(fn('sin', w), w) : fn('cos', w)) : q ? div(sub(pow(E, u), pow(E, neg(u))), mul(TWO, u)) : mul(HALF, add(pow(E, u), pow(E, neg(u)))); return { value: tidy(mul(c, div(poly[0][0], poly[1][0]), sub(s, early(first, v, 0, start)))) }; }
  }
  const plain = R.t === 'pow' && R.b.v === v && isInt(R.e) && one && !facts.length ? -Number(R.e.n) : 0;
  if (plain > 0 && plain % 2 === 0 && plain <= 30 && start >= 1) return { value: tidy(mul(c, sub(zetaEven(plain), early(pow(sym(v), num(-plain)), v, 1, start)))) };
  const exact = exactFirst?.(); if (exact) return { value: exact };
  if (others.length) { if (f.t === 'add') { const each = f.a.map(t => endless(t, v, a)); if (each.every(q => q.value && !q.special && isFinite(q.value))) return { value: tidy(add(...each.map(q => q.value))), note: each.find(q => q.note)?.note }; } fail('I can’t find this endless sum.'); }
  const got = addUp(n => ev(f, { [v]: n }), start); if (!got) fail('I can’t find this endless sum.');
  if (got.swings) fail('This sum keeps swinging, so it has no value.'); if (got.grows) return { value: got.grows < 0 ? neg(INF) : INF, note: got.grows < 0 ? FALLS : GROWS };
  const out = found(got.x); if (plain > 2 && out.near) out.note = `This is ζ(${plain}). It has no known shorter form.`; return out;
}
const isFinite = e => !has(e, '∞');

/** f(a) · f(a+1) · f(a+2) · … */
export function endlessProduct(f, v, a) {
  if (vars(f).size > 1 || (vars(f).size && !has(f, v))) fail('I can’t do this product with letters.');
  const start = Number(a.n), g = n => ev(f, { [v]: n }); let sign = 1, s = 0, n = start; for (; n < start + 30; n++) { const y = g(n); if (!Number.isFinite(y)) fail('I can’t find this endless product.'); if (y === 0) return { value: ZERO }; if (y < 0) sign = -sign; s += Math.log(Math.abs(y)); }
  if (g(1e6) < 0) fail('This product keeps swinging, so it has no value.');
  const got = addUp(k => { const y = g(k); return Math.abs(y - 1) < .3 ? Math.log1p(minusOne(f, v, k, y)) : Math.log(Math.abs(y)); }, n); if (!got || got.swings) fail('I can’t find this endless product.');
  if (got.grows > 0) return { value: sign < 0 ? neg(INF) : INF, note: GROWS }; if (got.grows < 0) return { value: ZERO }; return found(sign * Math.exp(s + got.x));
}
/** f − 1 without losing digits when f is close to 1. */
let last = null; function minusOne(f, v, k, y) { if (last?.k !== f.k) last = { k: f.k, e: tidy(sub(f, ONE)) }; const d = ev(last.e, { [v]: k }); return Number.isFinite(d) ? d : y - 1; }

/** 1, 4, 9, … → n². Returns the rule for n = 1, 2, 3, … or null. */
export function rule(list, v) {
  const n = sym(v), k = list.length; if (k < 3 || !list.every(isNum) || list.some(isZero)) return null;
  const signs = list.map(x => x.n < 0n ? -1 : 1), flip = signs.every((s, i) => s === signs[0] * (i % 2 ? -1 : 1)); if (!flip && new Set(signs).size > 1) return arithmetic(list, n);
  const sign = flip && signs[1] !== signs[0] ? mul(num(signs[0]), pow(MINUS, add(n, MINUS))) : num(signs[0]), a = list.map(x => num(x.n < 0n ? -x.n : x.n, x.d));
  const top = pattern(a.map(x => num(x.n)), n), low = pattern(a.map(x => num(x.d)), n), direct = pattern(a, n); const e = direct ?? (top && low ? div(top, low) : null); return e && mul(sign, e);
}
function arithmetic(a, n) { const d = sub(a[1], a[0]); return a.every((x, i) => !i || sub(x, a[i - 1]).k === d.k) ? add(a[0], mul(d, add(n, MINUS))) : null; }
function pattern(a, n) {
  const line = arithmetic(a, n); if (line) return line; const q = div(a[1], a[0]); if (a.every((x, i) => !i || div(x, a[i - 1]).k === q.k)) return mul(a[0], pow(q, add(n, MINUS)));
  for (const p of [2, 3, 4]) if (a.every((x, i) => x.k === num(BigInt(i + 1) ** BigInt(p)).k)) return pow(n, num(p));
  if (a.every((x, i) => x.k === num(factorial(BigInt(i + 1))).k)) return fn('fact', n); if (a.every((x, i) => x.k === num(factorial(BigInt(i))).k)) return fn('fact', add(n, MINUS));
  return null;
}
