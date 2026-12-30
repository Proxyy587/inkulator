// Equations about slopes: dy/dx = 2y, y″ + y = 0. Finds y, then puts it back in to check.
import { Unsolved, num, sym, add, mul, pow, fn, neg, sub, div, sqrt, ev, has, vars, subst, expand, tidy, ratio, isNum, isZero, isConst, splitCoef, fail, ZERO, ONE, TWO, HALF, MINUS, E } from './algebra.js';
import { diff, integrate } from './calculus.js';

const attempt = f => { try { return f(); } catch (e) { if (e instanceof Unsolved) return null; throw e; } };
const neat = e => tidy(expand(e)), C = sym('C'), C1 = sym('C_1'), C2 = sym('C_2');
const noBars = e => e.t === 'fn' && e.f === 'abs' ? e.x : e.t === 'add' ? add(...e.a.map(noBars)) : e.t === 'mul' ? mul(...e.a.map(noBars)) : e.t === 'fn' ? fn(e.f, noBars(e.x)) : e.t === 'pow' ? pow(noBars(e.b), noBars(e.e)) : e;
const sum = (f, x) => { const F = integrate(f, x); return F && noBars(F); };

/** F(x, y, §1, §2) = 0, where §1 and §2 are the first and second slope of y. roots(f, v) solves f = 0. Returns { list } of formulas for y, or { left, right }. */
export function slopes(F, y, x, roots) {
  const S1 = '§1', S2 = '§2', order = has(F, S2) ? 2 : 1, good = e => holds(F, y, x, e, order);
  if (order === 2) {
    const a = neat(diff(F, S2)), b = neat(diff(F, S1)), c = neat(diff(F, y)), r = neat(neg([S2, S1, y].reduce((e, v) => subst(e, v, ZERO), F)));
    if (![a, b, c].every(isConst) || isZero(a)) { fail('I can only solve this kind when y and its slopes have plain numbers in front.'); }
    const D = neat(sub(mul(b, b), mul(num(4), a, c))), h = pow(mul(TWO, a), MINUS), X = sym(x), wave = k => pow(E, neat(mul(k, X))); let u, w;
    if (isZero(D)) { u = wave(neat(mul(neg(b), h))); w = mul(X, u); }
    else if (ev(D) > 0) { const s = sqrt(D); u = wave(neat(mul(add(neg(b), s), h))); w = wave(neat(mul(sub(neg(b), s), h))); }
    else { const m = wave(neat(mul(neg(b), h))), k = neat(mul(fn('abs', mul(sqrt(neg(D)), h)), X)); u = mul(m, fn('cos', k)); w = mul(m, fn('sin', k)); }
    let own = ZERO;
    if (!isZero(r)) { own = guess(r, a, b, c, x); if (!own) { const W = tidy(sub(mul(u, diff(w, x)), mul(diff(u, x), w))), p = sum(tidy(div(mul(w, r), mul(a, W))), x), q = sum(tidy(div(mul(u, r), mul(a, W))), x); if (!p || !q) fail('I can’t solve this slope equation.'); own = tidy(expand(sub(mul(w, q), mul(u, p)))); } }
    const out = add(mul(C1, u), mul(C2, w), own); if (!good(out)) fail('I can’t solve this slope equation.'); return { list: [out] };
  }
  const k = neat(diff(F, S1)); if (has(k, S1) || isZero(k)) fail('I can only solve this when the slope is not squared.');
  const g = tidy(div(neg(subst(F, S1, ZERO)), k)), p = neat(diff(g, y));
  if (!has(p, y)) {                                               // y′ = p(x)·y + q(x)
    const q = neat(subst(g, y, ZERO)); if (isZero(p)) { const G = sum(q, x); if (!G) fail('I can’t find this integral.'); return { list: [add(tidy(G), C)] }; }
    const P = sum(p, x); if (!P) fail('I can’t solve this slope equation.'); const up = pow(E, tidy(P)); let own = ZERO;
    if (!isZero(q)) { own = isConst(p) ? guess(q, ONE, neg(p), null, x) : null; if (!own) { const Q = sum(tidy(expand(mul(q, pow(E, neg(tidy(P)))))), x); if (!Q) fail('I can’t solve this slope equation.'); own = neat(mul(Q, up)); } }
    const out = add(mul(C, up), own); if (good(out)) return { list: [out] };
  }
  // y′ = a(x)·b(y): put each letter on its own side.
  for (const at of [num(1), num(2), num(1, 2)]) {
    const b = attempt(() => tidy(subst(g, x, at))); if (!b || isZero(b)) continue; const a = tidy(div(g, b)); if (has(a, y)) continue;
    const H = sum(tidy(pow(b, MINUS)), y), A = sum(a, x); if (!H || !A) continue;
    const logs = (H.t === 'add' ? H.a : [H]).map(t => splitCoef(t)), c = logs[0][0];
    if (logs.every(([q, t]) => t.t === 'fn' && t.f === 'ln' && isNum(div(q, c)) && div(q, c).d === 1n)) { const l = mul(...logs.map(([q, t]) => pow(t.x, div(q, c)))), r = attempt(() => roots(sub(l, mul(C, pow(E, tidy(div(A, c))))), y)), list = (r?.list ?? []).map(z => tidy(z)).filter(good); if (list.length) return { list }; }
    const q = H.t === 'add' ? ONE : splitCoef(H)[0], l = div(H, q), r = add(tidy(expand(div(A, q))), C), s = attempt(() => roots(sub(l, r), y)), list = (s?.list ?? []).map(z => tidy(z)).filter(good); if (list.length) return { list }; return { left: l, right: r };
  }
  fail('I can’t solve this slope equation.');
}
/** One answer of a·y″ + b·y′ + c·y = r when r is made of powers of x, e^(kx), sines and cosines. With c null it is a·y′ + b·y = r. */
function guess(r, a, b, c, x) {
  const X = sym(x), run = u => c === null ? add(mul(a, diff(u, x)), mul(b, u)) : add(mul(a, diff(diff(u, x), x)), mul(b, diff(u, x)), mul(c, u)); let out = ZERO;
  for (const t of (z => z.t === 'add' ? z.a : [z])(expand(r))) {
    let d = 0, m = ONE, w = null, bad = false; for (const f of t.t === 'mul' ? t.a : [t]) { if (!has(f, x)) continue; if (f.v === x) d += 1; else if (f.t === 'pow' && f.b.v === x && isNum(f.e) && f.e.d === 1n && f.e.n > 0n && f.e.n < 9n) d += Number(f.e.n); else if (f.t === 'pow' && f.b.v === 'e' && isConst(diff(f.e, x))) m = f; else if (f.t === 'fn' && ['sin', 'cos'].includes(f.f) && isConst(diff(f.x, x)) && !w) w = f.x; else bad = true; }
    if (bad) return null; let hit = null;
    for (const lift of [0, 1, 2]) {
      const shapes = Array.from({ length: d + 1 }, (_, i) => mul(m, pow(X, num(i + lift)))).flatMap(s => w ? [mul(s, fn('cos', w)), mul(s, fn('sin', w))] : [s]), q = shapes.map((_, i) => sym('§q' + i)), left = expand(sub(run(add(...shapes.map((s, i) => mul(q[i], s)))), t));
      const names = shapes.map((_, i) => '§q' + i), eqs = new Map(); for (const z of left.t === 'add' ? left.a : [left]) { const n = names.find(n => has(z, n)), body = n ? subst(z, n, ONE) : z, [k, rest] = coef(body, x); const e = eqs.get(rest.k) ?? Object.fromEntries([...names, '1'].map(n => [n, ZERO])); e[n ?? '1'] = add(e[n ?? '1'], k); eqs.set(rest.k, e); }
      const s = solveRows([...eqs.values()].map(e => [...names.map(n => e[n]), neg(e['1'])]), names.length); if (s) { hit = add(...shapes.map((z, i) => mul(s[i], z))); break; }
    }
    if (!hit) return null; out = add(out, hit);
  }
  return tidy(out);
}
const coef = (e, x) => { const f = e.t === 'mul' ? e.a : [e]; return [mul(...f.filter(z => !has(z, x))), mul(...f.filter(z => has(z, x)))]; };
/** Rows may outnumber the unknowns. Unknowns nobody needs become 0. */
function solveRows(m, n) { let row = 0; const at = []; for (let c = 0; c < n; c++) { const p = m.findIndex((r, i) => i >= row && !isZero(neat(r[c]))); if (p < 0) continue; [m[row], m[p]] = [m[p], m[row]]; const d = m[row][c]; m[row] = m[row].map(z => neat(div(z, d))); m = m.map((r, i) => i === row ? r : r.map((z, j) => neat(sub(z, mul(r[c], m[row][j]))))); at[c] = row++; } if (m.slice(row).some(r => !isZero(neat(r[n])))) return null; return Array.from({ length: n }, (_, c) => at[c] === undefined ? ZERO : m[at[c]][n]); }
/** Puts the formula back into the equation at a few places. */
function holds(F, y, x, e, order) {
  const d1 = diff(e, x), d2 = order > 1 ? diff(d1, x) : ZERO, rest = [...vars(F), ...vars(e)].filter(v => ![x, y, '§1', '§2'].includes(v)); let seen = 0;
  for (const at of [.37, .81, 1.43, 2.2]) for (const k of [.7, 3.1]) { const env = Object.fromEntries(rest.map((v, i) => [v, k + i * .23])); env[x] = at; const v = [e, d1, d2].map(z => ev(z, env)); if (!v.every(Number.isFinite)) continue; const r = ev(F, { ...env, [y]: v[0], '§1': v[1], '§2': v[2] }); if (!Number.isFinite(r)) continue; if (Math.abs(r) > 1e-6 * (1 + v.reduce((s, z) => s + Math.abs(z), 0) ** 2)) return false; seen++; }
  return seen > 0;
}
/** y(0) = 1 and y′(0) = 2: finds the constants. conds is a list of [order, place, value]. */
export function fit(sol, x, conds, roots, system) {
  const names = [...vars(sol)].filter(v => /^C(_[12])?$/.test(v)).sort(); if (conds.length < names.length) return null;
  const eqs = conds.slice(-names.length).map(([n, at, val]) => { let e = sol; for (let i = 0; i < n; i++) e = diff(e, x); return neat(sub(subst(e, x, at), val)); });
  if (names.length === 1) { const r = roots(eqs[0], names[0]); return r?.list?.length ? tidy(subst(sol, names[0], r.list[0])) : null; }
  const s = system(eqs.map(e => [...names.map(v => neat(diff(e, v))), neg(names.reduce((z, v) => subst(z, v, ZERO), e))]), true); return Array.isArray(s) ? tidy(names.reduce((e, v, i) => subst(e, v, s[i]), sol)) : null;
}
