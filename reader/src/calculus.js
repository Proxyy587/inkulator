// Derivatives, integrals, limits and sums. Exact answers are always compared with plain number-crunching before they are trusted.
import { Unsolved, fail, num, sym, add, mul, pow, fn, neg, sub, div, sqrt, ev, has, kids, vars, subst, swap, expand, tidy, ratio, lowest, unpoly, pdiv, pmul, pgcd, allNum, isNum, isInt, isZero, isOne, isConst, splitCoef, same, ZERO, ONE, TWO, HALF, MINUS, PI, E, INF } from './algebra.js';
import { endless, endlessProduct, recognise } from './series.js';

const attempt = f => { try { return f(); } catch (e) { if (e instanceof Unsolved) return null; throw e; } };
const close = (a, b, tol = 1e-6) => a === b || (Number.isFinite(a) && Number.isFinite(b)) && Math.abs(a - b) <= tol * (1 + Math.abs(a) + Math.abs(b));
export const infinite = e => e.v === '∞' ? 1 : e.t === 'mul' && e.a.some(x => x.v === '∞') ? Math.sign(ev(e)) : 0;

export function diff(e, v) {
  if (!has(e, v)) return ZERO;
  switch (e.t) {
    case 'sym': return ONE;
    case 'add': return add(...e.a.map(x => diff(x, v)));
    case 'mul': return add(...e.a.map((x, i) => mul(diff(x, v), ...e.a.filter((_, j) => j !== i))));
    case 'pow':
      if (!has(e.e, v)) return mul(e.e, pow(e.b, add(e.e, MINUS)), diff(e.b, v));
      if (!has(e.b, v)) return mul(e, fn('ln', e.b), diff(e.e, v));
      return mul(e, add(mul(diff(e.e, v), fn('ln', e.b)), mul(e.e, diff(e.b, v), pow(e.b, MINUS))));
    case 'fn': {
      const x = e.x, d = { sin: () => fn('cos', x), cos: () => neg(fn('sin', x)), tan: () => pow(fn('cos', x), num(-2)), ln: () => pow(x, MINUS), abs: () => div(x, e), asin: () => pow(sub(ONE, pow(x, TWO)), num(-1, 2)), acos: () => neg(pow(sub(ONE, pow(x, TWO)), num(-1, 2))), atan: () => pow(add(ONE, pow(x, TWO)), MINUS), erf: () => mul(TWO, pow(PI, num(-1, 2)), pow(E, neg(pow(x, TWO)))), erfi: () => mul(TWO, pow(PI, num(-1, 2)), pow(E, pow(x, TWO))), Si: () => div(fn('sin', x), x), Ci: () => div(fn('cos', x), x), Ei: () => div(pow(E, x), x) }[e.f]();
      return mul(d, diff(x, v));
    }
  }
}

// ---- Integrals ----
const linear = (e, v) => { const d = diff(e, v); return has(e, v) && !has(d, v) ? d : attempt(() => { const t = expand(d); return has(e, v) && !has(t, v) ? t : null; }); };
/** Does F really have slope f? Tested at several places. */
function slopeIs(F, f, v) {
  const others = [...new Set([...vars(F), ...vars(f)])].filter(x => x !== v), env = Object.fromEntries(others.map((o, i) => [o, 1.3 + .37 * i])), h = 1e-5; let good = 0;
  for (const x of [.23, .61, 1.37, 2.29, 3.41, -.47, -1.63, 7.7]) { const want = ev(f, { ...env, [v]: x }), got = (ev(F, { ...env, [v]: x + h }) - ev(F, { ...env, [v]: x - h })) / (2 * h); if (!Number.isFinite(want) || !Number.isFinite(got)) continue; if (!close(want, got, 1e-4)) return false; good++; }
  return good >= 2;
}
export function integrate(f, v) { const F = attempt(() => anti(f, v, 0)); return F && slopeIs(F, f, v) ? F : null; }

const subs = (e, out = new Map()) => { kids(e).forEach(k => { if (kids(k).length) out.set(k.k, k); subs(k, out); }); return out; };
function anti(f, v, deep) {
  const x = sym(v);
  if (deep > 7) return null;
  if (!has(f, v)) return mul(f, x);
  if (f.t === 'add') { const r = f.a.map(t => anti(t, v, deep + 1)); if (r.every(Boolean)) return add(...r); }
  if (f.t === 'mul') { const c = f.a.filter(t => !has(t, v)), r = f.a.filter(t => has(t, v)); if (c.length) { const F = anti(mul(...r), v, deep); return F && mul(...c, F); } }
  if (f.t === 'sym') return mul(HALF, pow(x, TWO));
  if (f.t === 'pow') {
    const a = linear(f.b, v), k = linear(f.e, v);
    if (a && !has(f.e, v)) return same(f.e, MINUS) ? div(fn('ln', fn('abs', f.b)), a) : div(pow(f.b, add(f.e, ONE)), mul(a, add(f.e, ONE)));
    if (k && !has(f.b, v)) return div(f, mul(k, fn('ln', f.b)));
    if (f.b.t === 'fn' && linear(f.b.x, v)) {
      if (same(f.e, MINUS) && f.b.f === 'cos') return div(fn('ln', fn('abs', add(f, fn('tan', f.b.x)))), linear(f.b.x, v)); if (same(f.e, MINUS) && f.b.f === 'sin') return div(fn('ln', fn('abs', fn('tan', mul(HALF, f.b.x)))), linear(f.b.x, v));
      const u = f.b.x, a = linear(u, v), two = mul(TWO, u);
      if (same(f.e, TWO)) { if (f.b.f === 'sin') return add(mul(HALF, x), div(neg(fn('sin', two)), mul(num(4), a))); if (f.b.f === 'cos') return add(mul(HALF, x), div(fn('sin', two), mul(num(4), a))); if (f.b.f === 'tan') return sub(div(fn('tan', u), a), x); }
      if (same(f.e, num(-2))) { if (f.b.f === 'cos') return div(fn('tan', u), a); if (f.b.f === 'sin') return neg(div(pow(fn('tan', u), MINUS), a)); }
      if (isInt(f.e) && f.e.n > 2n && f.e.n < 20n && f.e.n % 2n === 0n && ['sin', 'cos'].includes(f.b.f)) return anti(expand(pow(mul(HALF, add(ONE, mul(f.b.f === 'sin' ? MINUS : ONE, fn('cos', two)))), num(f.e.n / 2n))), v, deep + 1);
      if (isInt(f.e) && f.e.n > 2n && f.e.n % 2n && ['sin', 'cos'].includes(f.b.f)) { const other = fn(f.b.f === 'sin' ? 'cos' : 'sin', u); return (() => { const F = anti(expand(pow(sub(ONE, pow(sym('§u'), TWO)), num((f.e.n - 1n) / 2n))), '§u', deep + 1); return F && mul(f.b.f === 'sin' ? MINUS : ONE, div(subst(F, '§u', other), a)); })(); }
    }
    // √(A − B x²) and friends
    const r = ratio(f.b, v);
    if (r && r[1].length === 1 && r[0].length === 3 && isZero(r[0][1]) && allNum(r[0])) {
      const [A, , B] = r[0].map(c => div(c, r[1][0]));
      if (A.n > 0n && B.n < 0n) { const s = fn('asin', mul(x, sqrt(div(neg(B), A)))), base = div(s, sqrt(neg(B))); if (same(f.e, num(-1, 2))) return base; if (same(f.e, HALF)) return add(mul(HALF, x, f), mul(HALF, A, base)); }
      if (B.n > 0n && same(f.e, num(-1, 2))) return div(fn('ln', fn('abs', add(mul(x, sqrt(B)), sqrt(f.b)))), sqrt(B));
      if (B.n > 0n && same(f.e, HALF)) return add(mul(HALF, x, f), mul(HALF, A, div(fn('ln', fn('abs', add(mul(x, sqrt(B)), sqrt(f.b)))), sqrt(B))));
    }
  }
  if (f.t === 'fn') {
    const a = linear(f.x, v), u = f.x;
    if (a) { const g = { sin: () => neg(fn('cos', u)), cos: () => fn('sin', u), tan: () => neg(fn('ln', fn('abs', fn('cos', u)))), ln: () => sub(mul(u, f), u), asin: () => add(mul(u, f), sqrt(sub(ONE, pow(u, TWO)))), acos: () => sub(mul(u, f), sqrt(sub(ONE, pow(u, TWO)))), atan: () => sub(mul(u, f), mul(HALF, fn('ln', add(ONE, pow(u, TWO))))), abs: () => mul(HALF, u, f) }[f.f]; if (g) return div(g(), a); }
  }
  const N = attempt(() => named(f, v)); if (N) return N;
  const R = attempt(() => rational(f, v)); if (R) return R;
  const S = attempt(() => bySwap(f, v, deep)); if (S) return S;
  const P = attempt(() => byParts(f, v, deep)); if (P) return P;
  const open = expand(f); if (!same(open, f)) return anti(open, v, deep + 1);
  return attempt(() => byNewLetter(f, v, deep));
}
/** Areas with names of their own: e^(−x²), sin(x)/x, cos(x)/x, eˣ/x and 1/ln(x). */
function named(f, v) {
  const x = sym(v);
  if (f.t === 'pow' && !has(f.b, v)) {
    const r = ratio(f.e, v); if (!r || r[1].length !== 1 || r[0].length !== 3) return null;
    const L = fn('ln', f.b), [C, B, A] = r[0].map(c => mul(div(c, r[1][0]), L)); if (!isConst(A) || !isConst(B)) return null; const down = ev(A) < 0, s = sqrt(down ? neg(A) : A), k = div(mul(HALF, sqrt(PI)), s), u = add(mul(s, x), div(down ? neg(B) : B, mul(TWO, s)));
    return mul(k, pow(E, sub(C, div(pow(B, TWO), mul(num(4), A)))), fn(down ? 'erf' : 'erfi', u));
  }
  if (f.t === 'pow' && same(f.e, MINUS) && f.b.t === 'fn' && f.b.f === 'ln') { const a = linear(f.b.x, v); return a && div(fn('Ei', f.b), a); }
  if (f.t === 'mul' && f.a.length === 2) {
    const i = f.a.findIndex(t => t.t === 'pow' && same(t.e, MINUS) && t.b.v === v), g = f.a[1 - i]; if (i < 0) return null;
    if (g.t === 'fn' && (g.f === 'sin' || g.f === 'cos') && ratio(g.x, v) && linear(g.x, v) && isZero(subst(g.x, v, ZERO))) return fn(g.f === 'sin' ? 'Si' : 'Ci', g.x);
    if (g.t === 'pow' && !has(g.b, v) && linear(g.e, v) && isZero(subst(g.e, v, ZERO))) return fn('Ei', mul(g.e, fn('ln', g.b)));
  }
  return null;
}
/** Classic swaps that turn roots, sines and cosines into plain fractions of a new letter. */
function byNewLetter(f, v, deep) {
  if (deep > 3) return null; const x = sym(v), T = '§t' + deep, t = sym(T), all = [f, ...subs(f).values()], back = (g, dx, u) => { const G = has(g, v) ? null : anti(tidy(mul(g, dx)), T, deep + 1); return G && subst(G, T, u); };
  const roots = all.filter(e => e.t === 'pow' && has(e.b, v) && isNum(e.e) && !isInt(e.e)), base = roots[0]?.b, q = roots.reduce((m, r) => Math.max(m, Number(r.e.d)), 1);
  if (base && roots.every(r => same(r.b, base) && Number(r.e.d) === q)) {
    const a = linear(base, v); if (a) { const c = subst(base, v, ZERO), X = div(sub(pow(t, num(q)), c), a); let g = f; for (const r of roots) g = swap(g, r.k, pow(t, num(r.e.n))); return back(subst(g, v, X), div(mul(num(q), pow(t, num(q - 1))), a), pow(base, num(1, q))); }
    const p = ratio(base, v)[0], [A, , B] = p; if (q === 2 && p.length === 3 && isZero(p[1]) && isOne(B)) { const w = div(add(pow(t, TWO), A), mul(TWO, t)); let g = f; for (const r of roots) g = swap(g, r.k, pow(w, num(r.e.n))); return back(subst(g, v, div(sub(pow(t, TWO), A), mul(TWO, t))), div(add(pow(t, TWO), A), mul(TWO, pow(t, TWO))), add(x, sqrt(base))); }
  }
  const waves = all.filter(e => e.t === 'fn' && ['sin', 'cos', 'tan'].includes(e.f) && has(e, v)), u = waves[0]?.x, a = u && linear(u, v);
  if (a && waves.every(e => same(e.x, u))) { const d = add(ONE, pow(t, TWO)); let g = f; for (const e of waves) g = swap(g, e.k, e.f === 'sin' ? div(mul(TWO, t), d) : e.f === 'cos' ? div(sub(ONE, pow(t, TWO)), d) : div(mul(TWO, t), sub(ONE, pow(t, TWO)))); return back(g, div(TWO, mul(a, d)), fn('tan', mul(HALF, u))); }
  return null;
}
/** Swap an inner piece for one letter: x·cos(x²) becomes ½cos(u). */
function bySwap(f, v, deep) {
  const all = [...subs(f).values()].filter(u => has(u, v) && !linear(u, v)).sort((a, b) => b.k.length - a.k.length);
  for (const u of all) {
    const F = attempt(() => { const du = diff(u, v); if (isZero(du)) return null; for (const q of [div(f, du), tidy(div(f, du)), div(f, tidy(du))]) { const g = swap(q, u.k, sym('§' + deep)); if (!has(g, v)) { const G = anti(g, '§' + deep, deep + 1); if (G) return subst(G, '§' + deep, u); } } return null; });
    if (F) return F;
  }
  return null;
}
function byParts(f, v, deep) {
  const list = f.t === 'mul' ? f.a : [f], x = sym(v);
  const log = list.find(t => t.t === 'fn' && ['ln', 'atan', 'asin'].includes(t.f)) ?? list.find(t => t.t === 'pow' && t.b.t === 'fn' && t.b.f === 'ln' && isInt(t.e) && t.e.n > 0n);
  if (log) { const rest = mul(...list.filter(t => t !== log)), G = rest === f ? null : anti(rest, v, deep + 1); if (!G) return null; const H = anti(tidy(mul(G, diff(log, v))), v, deep + 1); return H && sub(mul(G, log), H); }
  const wave = list.filter(t => (t.t === 'fn' && ['sin', 'cos'].includes(t.f) && linear(t.x, v)) || (t.t === 'pow' && !has(t.b, v) && linear(t.e, v))), poly = mul(...list.filter(t => !wave.includes(t)));
  // xⁿ·e^(−x²): take one x with the exponential, and the power drops by two.
  const bell = list.find(t => t.t === 'pow' && !has(t.b, v) && !linear(t.e, v)), q = bell && ratio(bell.e, v), rest = bell && mul(...list.filter(t => t !== bell)), n = rest?.v === v ? 1 : rest?.t === 'pow' && rest.b.v === v && isInt(rest.e) ? Number(rest.e.n) : 0;
  if (n > 1 && n < 12 && q && q[1].length === 1 && q[0].length === 3 && isZero(q[0][1])) { const k = div(bell, mul(TWO, div(q[0][2], q[1][0]), fn('ln', bell.b))), low = pow(x, num(n - 1)), H = anti(tidy(mul(diff(low, v), k)), v, deep + 1); return H && sub(mul(low, k), H); }
  if (wave.length === 1 && has(poly, v)) { const r = ratio(poly, v); if (!r || r[1].length > 1) return null; const G = anti(wave[0], v, deep + 1), H = anti(expand(mul(diff(poly, v), G)), v, deep + 1); return H && sub(mul(poly, G), H); }
  if (wave.length === 2 && !has(poly, v)) {
    const ex = wave.find(t => t.t === 'pow'), tr = wave.find(t => t.t === 'fn');
    if (ex && tr) { const a = mul(linear(ex.e, v), fn('ln', ex.b)), b = linear(tr.x, v), s = fn('sin', tr.x), c = fn('cos', tr.x), top = tr.f === 'sin' ? sub(mul(a, s), mul(b, c)) : add(mul(a, c), mul(b, s)); return div(mul(ex, top), add(pow(a, TWO), pow(b, TWO))); }
    if (!ex) { const [p, q] = wave, A = add(p.x, q.x), D = sub(p.x, q.x), F = p.f === q.f ? mul(HALF, p.f === 'sin' ? sub(fn('cos', D), fn('cos', A)) : add(fn('cos', D), fn('cos', A))) : mul(HALF, add(fn('sin', A), p.f === 'sin' ? fn('sin', D) : neg(fn('sin', D)))); return anti(F, v, deep + 1); }
  }
  return null;
}

/** Whole-number roots and simple fraction roots of a polynomial with number coefficients. */
export function rationalRoots(p) {
  const out = []; let m = 1n; for (const c of p) m = m * c.d / ((a, b) => { while (b) [a, b] = [b, a % b]; return a; })(m, c.d);
  let q = p.map(c => num(c.n * m, c.d));
  while (q.length > 1 && isZero(q[0])) { out.push(ZERO); q = q.slice(1); }
  const list = n => { n = n < 0n ? -n : n; const r = []; for (let i = 1n; i * i <= n && i < 20000n; i++) if (n % i === 0n) r.push(i, n / i); return r; };
  for (let again = true; again && q.length > 1;) {
    again = false; if (!q.every(isInt)) { let m = 1n; for (const c of q) m *= c.d; q = q.map(c => num(c.n * m, c.d)); }
    search: for (const a of list(q[0].n)) for (const b of list(q.at(-1).n)) for (const s of [1n, -1n]) { const r = num(a * s, b), [Q, rem] = pdiv(q, [neg(r), ONE]); if (!rem.length) { out.push(r); q = Q; again = true; break search; } }
  }
  return [out, q];
}
/** A fraction of polynomials, split into simple pieces. */
function rational(f, v) {
  const r = lowest(f, v); if (!r) return null; const x = sym(v); let [p, q] = r; if (!allNum(p) || !allNum(q) || q.length < 2) return null;
  const [whole, rest] = pdiv(p, q); let out = add(...whole.map((c, i) => mul(c, num(1, i + 1), pow(x, num(i + 1))))); if (!rest.length) return out;
  const [roots, left] = rationalRoots(q); if (left.length !== 1 && left.length !== 3) return null;
  const lead = left.at(-1), pieces = [], count = new Map(); for (const a of roots) count.set(a.k, { a, n: (count.get(a.k)?.n ?? 0) + 1 });
  const over = (a, n) => { let t = q; for (let i = 0; i < n; i++) t = pdiv(t, [neg(a), ONE])[0]; return t; };
  for (const { a, n } of count.values()) for (let i = 1; i <= n; i++) pieces.push({ poly: over(a, i), make: c => i === 1 ? mul(c, fn('ln', fn('abs', sub(x, a)))) : mul(c, num(1, 1 - i), pow(sub(x, a), num(1 - i))) });
  if (left.length === 3) {
    const base = pdiv(q, left)[0], [c0, b0, a0] = left, D = sub(mul(num(4), a0, c0), pow(b0, TWO)); if (isZero(D)) return null;
    const L = fn('ln', fn('abs', unpoly(left, x))), s = sqrt(D.n < 0n ? neg(D) : D), z = add(mul(TWO, a0, x), b0), T = D.n < 0n ? mul(pow(s, MINUS), sub(fn('ln', fn('abs', sub(z, s))), fn('ln', fn('abs', add(z, s))))) : mul(TWO, pow(s, MINUS), fn('atan', expand(div(add(mul(TWO, a0, x), b0), s))));
    pieces.push({ poly: base, make: c => mul(c, T) }, { poly: pmul([ZERO, ONE], base), make: c => add(mul(c, HALF, pow(a0, MINUS), L), mul(num(-1, 2), c, b0, pow(a0, MINUS), T)) });
  }
  const sol = linearSystem(Array.from({ length: q.length - 1 }, (_, i) => [...pieces.map(z => z.poly[i] ?? ZERO), rest[i] ?? ZERO])); if (!sol) return null;
  return add(out, ...pieces.map((z, i) => z.make(sol[i])));
}
/** Rows of numbers: coefficients, then the right side. Returns the one solution, 'none', or null when there are many. */
export function linearSystem(rows, full = false) {
  const m = rows.map(r => [...r]), n = m[0].length - 1; let row = 0;
  for (let c = 0; c < n; c++) { const p = m.findIndex((r, i) => i >= row && !isZero(r[c])); if (p < 0) continue; [m[row], m[p]] = [m[p], m[row]]; m[row] = m[row].map(z => div(z, m[row][c])); m.forEach((r, i) => { if (i !== row && !isZero(r[c])) m[i] = r.map((z, j) => tidy(sub(z, mul(r[c], m[row][j])))); }); row++; }
  if (m.some(r => r.slice(0, n).every(isZero) && !isZero(r[n]))) return full ? 'none' : null;
  return row < n ? null : m.slice(0, n).map(r => r[n]);
}

/** Area by adding up thin slices (tanh-sinh), used to double-check. */
export function area(f, a, b) {
  if (a === b) return 0; if (a > b) return -area(f, b, a);
  if (a === -Infinity && b === Infinity) return area(f, -Infinity, 0) + area(f, 0, Infinity);
  if (a === -Infinity) return area(x => f(-x), -b, Infinity);
  if (b === Infinity) return area(f, a, a + 1) + area(t => f(a + 1 / t) / (t * t), 0, 1);
  const run = h => { let s = 0; const m = (a + b) / 2, r = (b - a) / 2; for (let k = -Math.round(3.6 / h); k <= 3.6 / h; k++) { const t = k * h, u = Math.PI / 2 * Math.sinh(t), w = Math.PI / 2 * Math.cosh(t) / Math.cosh(u) ** 2, d = r / (Math.exp(Math.abs(u)) * Math.cosh(u)), x = u < 0 ? a + d : u > 0 ? b - d : m; if (x <= a || x >= b) continue; const y = f(x); if (Number.isFinite(y)) s += w * y; else if (Math.abs(t) < 2.5) return NaN; } return s * h * r; };
  // Split into parts so waves are not missed.
  const N = 8, one = (a0, b0) => { [a, b] = [a0, b0]; const p = run(1 / 16), q = run(1 / 32); return close(p, q, 1e-7) ? q : NaN; }, A = a, B = b; let s = 0;
  for (let i = 0; i < N; i++) s += one(A + (B - A) * i / N, A + (B - A) * (i + 1) / N);
  return s;
}
/** Places strictly inside or at the ends of a..b where the curve shoots up so fast that the area has no value. */
function blowsUp(f, a, b) {
  const lo = Math.max(a, -60), hi = Math.min(b, 60), n = 4000, at = [];
  const bad = x => [1, -1].some(s => { const g = h => (x + s * h < a || x + s * h > b) ? 0 : Math.abs(f(x + s * h)) * h, p = g(1e-4), q = g(1e-7); return q > 1e-9 && q > .5 * p; });
  const cand = new Set([lo, hi]); let prev = null;
  for (let i = 0; i <= n; i++) { const x = lo + (hi - lo) * i / n, y = 1 / f(x); if (!Number.isFinite(1 / y) || y === 0) cand.add(x); if (prev && (Math.sign(prev[1]) !== Math.sign(y) || (prev[2] !== undefined && Math.abs(prev[1]) < Math.abs(prev[2]) && Math.abs(prev[1]) < Math.abs(y)))) { let l = prev[1] !== undefined && prev[3] !== undefined ? prev[3] : prev[0], r = x; for (let k = 0; k < 100; k++) { const p = l + (r - l) / 3, q = r - (r - l) / 3; Math.abs(1 / f(p)) < Math.abs(1 / f(q)) ? r = q : l = p; } const m = (l + r) / 2; if (Math.abs(1 / f(m)) < 1e-6 || !Number.isFinite(f(m))) cand.add(Math.round(m * 1e9) / 1e9); } prev = [x, y, prev?.[1], prev?.[0]]; }
  for (const x of cand) if (Number.isFinite(x) && bad(x)) at.push(x);
  return at;
}
/** Waves that die away slowly, like sin(x)/x: add half-waves and average what is left. */
function ripples(f, v, A, g) {
  const w = [...subs(f).values()].find(e => e.t === 'fn' && ['sin', 'cos'].includes(e.f) && linear(e.x, v)); if (!w) return null; const h = Math.PI / Math.abs(ev(linear(w.x, v))), sums = []; let s = 0;
  for (let i = 0; i < 70; i++) { const y = area(g, A + i * h, A + (i + 1) * h); if (!Number.isFinite(y)) return null; s += y; sums.push(s); }
  const settle = n => { let l = sums.slice(n); while (l.length > 1) l = l.slice(1).map((y, i) => (y + l[i]) / 2); return l[0]; }, p = settle(30), q = settle(34); return close(p, q, 1e-11) ? p : null;
}
export function definite(f, v, a, b) {
  const F = integrate(f, v), extra = [...vars(f), ...vars(a), ...vars(b)].filter(x => x !== v || has(a, v) || has(b, v));
  const ends = () => { const at = (z, side) => infinite(z) ? limit(F, v, z) : attempt(() => { const r = subst(F, v, z); return isConst(r) && !Number.isFinite(ev(r)) ? null : r; }) ?? limit(F, v, z, side); return sub(at(b, -1), at(a, 1)); };
  if (extra.length) { if (!F) fail('I can’t find this integral.'); return { value: tidy(ends()) }; }
  const A = infinite(a) * Infinity || ev(a), B = infinite(b) * Infinity || ev(b), g = x => ev(f, { [v]: x });
  if (A !== B && blowsUp(g, Math.min(A, B), Math.max(A, B)).length) fail('This integral has no finite value: the curve shoots off to infinity in between.');
  const check = area(g, A, B), exact = F && attempt(() => tidy(ends()));
  if (exact) { if (infinite(exact)) return { value: exact }; if (/\b(erfi?|Si|Ci|Ei)\[/.test(exact.k) && close(ev(exact), check, 1e-5)) return { near: ev(exact) }; if (close(ev(exact), check, 1e-5)) return { value: exact }; if (Number.isNaN(check) && F && Number.isFinite(ev(exact)) && !Number.isFinite(A + B)) { const far = x => area(g, Number.isFinite(A) ? A : -x, Number.isFinite(B) ? B : x); if (close(far(200), ev(exact), 2e-2)) return { value: exact }; } }
  // The bell curve: no ordinary formula, but its whole area is known.
  const [c, r] = splitCoef(f), q = r.t === 'pow' && r.b.v === 'e' ? ratio(r.e, v) : null;
  if (q && q[1].length === 1 && q[0].length === 3 && isZero(q[0][0]) && isZero(q[0][1]) && isNum(q[0][2]) && q[0][2].n < 0n) { const whole = mul(c, sqrt(div(PI, neg(q[0][2])))), sides = (B === Infinity ? 1 : 0) + (A === -Infinity ? 1 : 0); if (sides === 2) return { value: whole }; if (sides === 1 && (A === 0 || B === 0)) return { value: mul(HALF, whole) }; }
  const say = y => { const e = recognise(y); return e ? { value: e, note: isNum(e) ? undefined : 'Recognised from its first 12 digits.' } : { near: y }; };
  if (Number.isFinite(check) && Number.isFinite(A + B)) return say(check);
  if (Number.isFinite(check)) { const mid = Number.isFinite(A) ? A + 1.7 : Number.isFinite(B) ? B - 1.7 : .6, again = area(g, A, mid) + area(g, mid, B); if (close(again, check, 1e-10)) return say(check); }
  const wave = Number.isFinite(A) && B === Infinity ? ripples(f, v, A, g) : null; if (wave !== null) return say(wave);
  fail('I can’t find this integral.');
}

// ---- Limits ----
/** What the numbers do as we walk closer. Returns a number, ±Infinity, or null when they never settle. */
function walk(f, v, a, side) {
  const inf = infinite(a), at = ev(a), y = [], hs = inf ? [1e2, 1e3, 1e4, 1e5, 1e6] : [1e-2, 1e-3, 1e-4, 1e-5]; let jump = false;
  for (const h of hs) { const g = s => ev(f, { [v]: inf ? inf * h * s : at + side * h * s }), p = g(1), q = g(1.37); if (Number.isNaN(p) || Number.isNaN(q)) return null; y.push(p); if (Number.isFinite(p) && !close(p, q, .08) && Math.abs(p) < 1e3) jump = true; else jump = false; }
  const [p, q, r] = y.slice(-3); if (Math.abs(r) === Infinity) return r;
  if (Math.sign(q) === Math.sign(r) && Math.abs(r) > 1.05 * Math.abs(q) && Math.abs(q) > 1.05 * Math.abs(p) && Math.abs(r) > 5 && Math.abs(r - q) > .7 * Math.abs(q - p)) return Math.sign(r) * Infinity;
  if (jump) return null;
  return Math.abs(r - q) <= .5 * Math.abs(q - p) + 1e-6 * (1 + Math.abs(r)) && Math.abs(r - q) < .05 * (1 + Math.abs(r)) ? r : null;
}
const topBottom = e => { const up = [], down = []; for (const t of e.t === 'mul' ? e.a : [e]) { if (t.t === 'pow' && (isNum(t.e) ? t.e.n < 0n : t.b.v === 'e' && splitCoef(t.e)[0].n < 0n)) down.push(pow(t.b, neg(t.e))); else if (isNum(t)) { up.push(num(t.n)); down.push(num(t.d)); } else up.push(t); } return [mul(...up), mul(...down)]; };
/** Everything over one common bottom. */
function together(e) {
  if (e.t === 'add') { let n = ZERO, d = ONE; for (const t of e.a) { const [p, q] = topBottom(together(t)); if (same(q, d)) n = add(n, p); else { n = add(mul(n, q), mul(p, d)); d = mul(d, q); } } return div(n, d); }
  if (e.t === 'mul') return mul(...e.a.map(together));
  if (e.t === 'pow' && isInt(e.e)) { const [p, q] = topBottom(together(e.b)); return div(pow(p, e.e), pow(q, e.e)); }
  return e;
}
const SIGNED = s => s > 0 ? INF : neg(INF);
export function limit(f, v, a, side = 0) {
  // Factorials grow so fast that a few big numbers settle it.
  if (/fact\[/.test(f.k)) f = tidy(f);
  if (/fact\[/.test(f.k)) {
    if (infinite(a) !== 1 || vars(f).size !== 1) fail('I can’t do this limit with factorials.');
    const at = n => ev(f, { [v]: n }), g = [40, 80, 120, 140].map(at), m = g.map(Math.abs); if (!g.every(Number.isFinite)) fail('I can’t do this limit with factorials.');
    if (m[3] < 1e-20 && m[0] > m[1] && m[1] > m[2]) return ZERO; if (m[3] > 1e20 && m[3] > m[2] && m[2] > m[1]) return SIGNED(g[3]);
    const whole = Math.round(g[3]); if ([1, 2, 3].every(i => Math.abs(g[i] - whole) * [40, 80, 120, 140][i] < 60 && Math.abs(g[i] - whole) <= Math.abs(g[i - 1] - whole) + 1e-9)) return num(whole); fail('I can’t do this limit with factorials.');
  }
  if (!has(f, v)) return f;
  const free = [...vars(f), ...vars(a)].filter(x => x !== v);
  if (free.length) {                          // like the definition of a derivative: other letters stay letters
    const env = Object.fromEntries([...new Set(free)].map((o, i) => [o, 1.27 + .41 * i])), num1 = Object.entries(env), F = num1.reduce((e, [o, x]) => subst(e, o, num(Math.round(x * 100), 100)), f), A = num1.reduce((e, [o, x]) => subst(e, o, num(Math.round(x * 100), 100)), a);
    const want = walk(F, v, A, side || 1), got = attempt(() => exact(f, v, a, want, 0)); if (want === null) fail('I can’t find this limit.');
    if (got && close(ev(num1.reduce((e, [o, x]) => subst(e, o, num(Math.round(x * 100), 100)), got)), want, 1e-3)) return tidy(got);
    fail('I can’t find this limit.');
  }
  const inf = infinite(a), R = inf || side < 0 ? null : walk(f, v, a, 1), L = inf || side > 0 ? null : walk(f, v, a, -1), want = inf ? walk(f, v, a, 0) : side > 0 ? R : side < 0 ? L : R;
  if (!inf && !side) { if (R === null && L === null) fail('This limit does not exist: the values never settle.'); if (R === null || L === null) { const w = R ?? L; const r = attempt(() => exact(f, v, a, w, 0)); if (r && close(ev(r), w, 1e-2)) return tidy(r); fail('This limit does not exist from both sides.'); } if (R !== L && !close(R, L, 2e-2)) fail('This limit does not exist: the left side and the right side go to different places.'); }
  if (want === null) fail('This limit does not exist: the values never settle.');
  if (Math.abs(want) === Infinity) return SIGNED(want);
  const r = attempt(() => exact(f, v, a, want, 0));
  if (r && isConst(r) && close(ev(r), want, 2e-2)) return tidy(r);
  fail('I can’t find this limit exactly.');
}
function exact(f, v, a, want, deep) {
  if (deep > 8) return null; if (!has(f, v)) return f;
  const inf = infinite(a);
  if (!inf) { const r = attempt(() => subst(f, v, a)); if (r && (vars(r).size || (Number.isFinite(ev(r)) && (want === undefined || close(ev(r), want, 2e-2))))) return r; }
  const low = attempt(() => lowest(f, v));
  if (low) { const [p, q] = low; if (inf) { if (p.length < q.length) return ZERO; if (p.length === q.length) return div(p.at(-1), q.at(-1)); return null; } const g = div(unpoly(p, sym(v)), unpoly(q, sym(v))); const r = attempt(() => subst(g, v, a)); if (r) return r; }
  if (f.t === 'pow' && has(f.e, v)) { const z = mul(f.e, fn('ln', f.b)), w = f.b.v === 'e' ? f.e : z, l = attempt(() => part(w, v, a, deep + 1)); if (l) return infinite(l) < 0 ? ZERO : infinite(l) ? null : pow(E, l); }
  if (f.t === 'fn' && f.f === 'atan') { const l = attempt(() => part(f.x, v, a, deep + 1)); if (l) return infinite(l) ? mul(num(infinite(l), 2), PI) : fn('atan', l); }
  if (f.t === 'fn' && ['erf', 'Si', 'Ci'].includes(f.f)) { const l = attempt(() => part(f.x, v, a, deep + 1)); if (l && infinite(l)) return f.f === 'erf' ? num(infinite(l)) : f.f === 'Si' ? mul(num(infinite(l), 2), PI) : ZERO; }
  if (f.t === 'fn' || (f.t === 'pow' && !has(f.e, v))) { const l = attempt(() => part(f.t === 'fn' ? f.x : f.b, v, a, deep + 1)); if (l && !infinite(l)) return f.t === 'fn' ? fn(f.f, l) : pow(l, f.e); }
  if (f.t === 'add' || f.t === 'mul') { const l = f.a.map(t => attempt(() => part(t, v, a, deep + 1))); if (l.every(t => t && !infinite(t))) return f.t === 'add' ? add(...l) : mul(...l); }
  // √A − √B: multiply by the partner
  if (f.t === 'add' && f.a.length === 2 && f.a.some(t => JSON_has_root(t))) { const [p, q] = f.a, g = div(expand(sub(pow(p, TWO), pow(q, TWO))), sub(p, q)); if (inf) { const x = sym(v), top = expand(sub(pow(p, TWO), pow(q, TWO))), r = ratio(top, v); if (r && r[1].length === 1) { const k = num(Math.max(0, r[0].length - 1)), s = expand(div(sub(p, q), x)), t = sym('§t'), l = (e, z) => attempt(() => lim0(e, z, inf)); const A = l(expand(div(top, pow(x, ONE))), v), B = l(div(sub(p, q), x), v); if (A && B && !isZero(B)) return div(A, B); } } }
  let [n, d] = topBottom(together(f)); if (same(d, ONE)) { if (f.t !== 'mul') return null; const i = f.a.findIndex(t => t.t === 'fn' && t.f === 'ln'); if (i < 0) return null; n = f.a[i]; d = pow(mul(...f.a.filter((_, j) => j !== i)), MINUS); }
  // Top and bottom both vanish or both explode: compare their slopes instead (L'Hôpital).
  const N = size(n, v, a), D = size(d, v, a);
  if ((N === 0 && D === 0) || (Math.abs(N) === Infinity && Math.abs(D) === Infinity)) { const g = tidy(div(tidy(diff(n, v)), tidy(diff(d, v)))); return exact(g, v, a, want, deep + 1); }
  if (Math.abs(D) === Infinity && Number.isFinite(N)) return ZERO;
  return null;
}
/** √(4x²+x)/x style limits at infinity, by x = 1/t. */
function lim0(e, v, inf) { const t = sym('§t'), x = mul(num(inf), pow(t, MINUS)), push = z => { if (z.t === 'pow' && !has(z.e, '§t') && isNum(z.e) && !isInt(z.e)) { const b = lowest(z.b, '§t'); if (b) { const m = b[1].length - 1; if (b[1].slice(0, m).every(isZero)) return mul(pow(t, neg(mul(num(m), z.e))), pow(unpoly(b[0].map(c => div(c, b[1][m])), t), z.e)); } } if (z.t === 'add') return add(...z.a.map(push)); if (z.t === 'mul') return mul(...z.a.map(push)); return z; }; const g = expand(push(subst(e, v, x))); return subst(g, '§t', ZERO); }
const JSON_has_root = e => (e.t === 'pow' && isNum(e.e) && !isInt(e.e)) || kids(e).some(JSON_has_root);
function size(e, v, a) { const o = [...vars(e)].filter(x => x !== v), f = o.reduce((z, x, i) => subst(z, x, num(127 + 41 * i, 100)), e), b = [...vars(a)].reduce((z, x, i) => subst(z, x, num(127 + 41 * Math.max(0, o.indexOf(x)), 100)), a); const w = walk(f, v, b, 1) ?? walk(f, v, b, -1); return w !== null && Math.abs(w) < 2e-3 ? 0 : w; }
function part(e, v, a, deep) { const w = walk(e, v, a, 1) ?? walk(e, v, a, -1); if (w === null) return null; if (Math.abs(w) === Infinity) return SIGNED(w); const r = exact(e, v, a, w, deep); return r && isConst(r) && close(ev(r), w, 2e-2) ? r : null; }

// ---- Sums and products ----
export function total(f, v, a, b, times = false) {
  if (infinite(b) > 0) { if (!isInt(a)) fail('I need a whole number to start from.'); return times ? endlessProduct(f, v, a) : endless(f, v, a, () => attempt(() => telescope(f, v, a))); }
  const r = sums(f, v, a, b, times); if (!r.value || (isInt(a) && isInt(b))) return r;
  // Add up real terms and compare, so a wrong formula can never get out.
  const env = Object.fromEntries([...vars(f), ...vars(r.value)].filter(x => x !== v).map(x => [x, infinite(b) ? .3 : 6])), start = Number(a.n), g = i => ev(f, { ...env, [v]: i });
  if (infinite(b)) { let s = 0; const n = 20000; for (let i = start; i < start + n; i++) s += g(i) || 0; if (!close(s, ev(r.value, env), 1e-3)) fail('I can’t find this endless sum.'); return r; }
  const top = [...vars(b)]; if (top.length !== 1) fail('I can’t find this sum.');
  for (const n of [6, 9]) { env[top[0]] = n; let s = times ? 1 : 0; for (let i = start; i <= ev(b, env) + 1e-9; i++) times ? s *= g(i) : s += g(i); if (!close(s, ev(r.value, env))) fail('I can’t find this sum.'); }
  return r;
}
function sums(f, v, a, b, times) {
  const join = times ? mul : add;
  if (isInt(a) && isInt(b)) { if (b.n - a.n > 5000n) fail('This is too long to add up.'); const list = []; for (let i = a.n; i <= b.n; i++) list.push(subst(f, v, num(i))); if (list.length > 60 && !list.every(isNum)) return { near: ev(add(...list)) }; return { value: tidy(join(...list)) }; }
  if (!isInt(a)) fail('I need a whole number to start from.');
  if (times) {
    if (!has(f, v)) return { value: tidy(pow(f, sub(add(b, ONE), a))) }; const [c, r] = splitCoef(f), l = ratio(r, v); if (l && l[1].length === 1 && l[0].length === 2 && isOne(l[0][1]) && isInt(l[0][0]) && a.n + l[0][0].n > 0n) return { value: tidy(mul(pow(c, sub(add(b, ONE), a)), fn('fact', add(b, l[0][0])), pow(fn('fact', num(a.n + l[0][0].n - 1n)), MINUS))) };
    fail('I can’t do this product with letters.');
  }
  // Up to a letter n: powers of i always give a polynomial, so fit one and check it on extra values.
  const r = ratio(f, v); if (r && r[1].length === 1) {
    const d = r[0].length + 1, pts = []; let s = ZERO; for (let i = 0; i < d + 3; i++) { s = expand(add(s, subst(f, v, num(a.n + BigInt(i))))); pts.push([num(a.n + BigInt(i)), s]); }
    const N = sym('§n'); let P = ZERO; for (let i = 0; i < d; i++) { let t = pts[i][1]; for (let j = 0; j < d; j++) if (j !== i) t = mul(t, div(sub(N, pts[j][0]), sub(pts[i][0], pts[j][0]))); P = add(P, expand(t)); }
    P = expand(P); if (pts.every(([n, y]) => same(expand(subst(P, '§n', n)), y))) return { value: factorOut(P, '§n', b) };
  }
  const q = attempt(() => tidy(expand(div(subst(f, v, add(sym(v), ONE)), f)))); if (q && !has(q, v) && !same(q, ONE)) return { value: tidy(div(mul(subst(f, v, a), sub(pow(q, add(b, ONE, neg(a))), ONE)), sub(q, ONE))) };
  // Terms that cancel in pairs: everything from the start, less everything after the end.
  const T = attempt(() => { const all = telescope(f, v, a), after = all && telescope(f, v, add(b, ONE), a); return all && after && tidy(sub(all, tidy(after))); }); if (T) return { value: T };
  fail('I can’t find this sum.');
}
function telescope(f, v, a, first = a) {
  const r = lowest(f, v); if (!r || !allNum(r[0]) || !allNum(r[1]) || r[0].length > r[1].length - 2 + 0) return null;
  const [roots, left] = rationalRoots(r[1]); if (left.length !== 1 || new Set(roots.map(x => x.k)).size !== roots.length || !roots.every(z => isInt(z) && z.n < first.n)) return null;
  let s = ZERO; const parts = roots.map(z => { const others = roots.filter(o => o !== z).reduce((p, o) => mul(p, sub(z, o)), r[1].at(-1)); return { z, c: div(subst(unpoly(r[0], sym('§')), '§', z), others) }; });
  // Σ c/(n−z): all the tails cancel, leaving only the first few terms.
  const top = parts.reduce((m, p) => p.z.n > m ? p.z.n : m, parts[0].z.n); if (!isZero(add(...parts.map(p => p.c)))) return null;
  const low = parts.reduce((m, p) => p.z.n < m ? p.z.n : m, top);
  for (const { z, c } of parts) for (let i = 0n; i < z.n - low; i++) s = add(s, mul(c, pow(add(a, num(i - z.n)), MINUS)));
  return s;
}
/** n(n+1)/2 reads better than n²/2 + n/2. */
function factorOut(P, v, b) {
  const p = ratio(P, v)[0], one = q => subst(q, v, b); if (!allNum(p) || p.length < 3) return tidy(one(P));
  const [roots, left] = rationalRoots(p); let lead = div(p.at(-1), left.at(-1)); const rest = left.length === 1 ? [] : [unpoly(left, sym(v))]; if (left.length === 1) lead = p.at(-1);
  const fac = roots.map(r => { if (r.d > 1n) lead = div(lead, num(r.d)); return add(mul(num(r.d), sym(v)), num(-r.n)); }); return one(mul(lead, ...fac, ...rest));
}
