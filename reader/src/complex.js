// Imaginary numbers. Every value is kept as two exact real parts: re + im·i.
import { num, sym, add, mul, pow, fn, neg, sub, div, sqrt, ev, has, kids, expand, tidy, isNum, isInt, isZero, isConst, fail, ZERO, ONE, HALF, MINUS, PI, E, I } from './algebra.js';

const neat = e => tidy(expand(e));
export const imaginary = e => has(e, 'ⅈ');
const times = ([a, b], [c, d]) => [neat(sub(mul(a, c), mul(b, d))), neat(add(mul(a, d), mul(b, c)))];
const over = (p, [c, d]) => { const n = neat(add(mul(c, c), mul(d, d))); if (isZero(n)) fail('This divides by zero.'); return times(p, [neat(div(c, n)), neat(div(neg(d), n))]); };
export const size = ([a, b]) => neat(sqrt(neat(add(mul(a, a), mul(b, b)))));
/** The angle of a + bi, from −π to π. */
export function angle([a, b]) {
  const x = ev(a), y = ev(b); if (Math.abs(y) < 1e-13) return x < 0 ? PI : ZERO; if (Math.abs(x) < 1e-13) return mul(num(y > 0 ? 1 : -1, 2), PI);
  const t = fn('atan', neat(div(b, a))); return x > 0 ? t : y > 0 ? add(t, PI) : sub(t, PI);
}
const spin = (r, t) => [neat(mul(r, fn('cos', t))), neat(mul(r, fn('sin', t)))];
/** The main square root, exact. */
export function root2([a, b]) {
  if (isZero(b)) return ev(a) < 0 ? [ZERO, sqrt(neg(a))] : [sqrt(a), ZERO]; const r = size([a, b]);
  return [neat(sqrt(neat(mul(HALF, add(r, a))))), neat(mul(num(ev(b) < 0 ? -1 : 1), sqrt(neat(mul(HALF, sub(r, a))))))];
}
/** [re, im] of an expression without unknown letters. */
export function parts(e) {
  if (!imaginary(e)) return [e, ZERO]; if (e.v === 'ⅈ') return [ZERO, ONE];
  if (e.t === 'add') return e.a.map(parts).reduce((p, q) => [neat(add(p[0], q[0])), neat(add(p[1], q[1]))]);
  if (e.t === 'mul') return e.a.map(parts).reduce(times);
  if (e.t === 'pow') {
    const b = parts(e.b), w = parts(e.e);
    if (isZero(w[1]) && isInt(w[0]) && (w[0].n < 0n ? -w[0].n : w[0].n) <= 200n) { let r = [ONE, ZERO], q = b, n = w[0].n < 0n ? -w[0].n : w[0].n; while (n) { if (n & 1n) r = times(r, q); q = n > 1n ? times(q, q) : q; n >>= 1n; } return w[0].n < 0n ? over([ONE, ZERO], r) : r; }
    if (isZero(w[1]) && w[0].k === '1/2') return root2(b);
    if (isZero(b[0]) && isZero(b[1])) fail('This has no value.');
    const r = size(b), t = angle(b), L = b[0].v === 'e' && isZero(b[1]) ? ONE : fn('ln', r);        // b^w = e^(w ln b)
    return isZero(w[1]) ? spin(pow(r, w[0]), neat(mul(w[0], t))) : spin(neat(mul(pow(r, w[0]), pow(E, neg(mul(w[1], t))))), neat(add(mul(w[0], t), mul(w[1], L))));
  }
  if (e.t === 'fn') {
    const [a, b] = parts(e.x), p = pow(E, b), m = pow(E, neg(b)), ch = mul(HALF, add(p, m)), sh = mul(HALF, sub(p, m));
    if (isZero(b)) return [fn(e.f, a), ZERO];
    if (e.f === 'abs') return [size([a, b]), ZERO]; if (e.f === 'ln') return [fn('ln', size([a, b])), angle([a, b])];
    if (e.f === 'sin') return [neat(mul(fn('sin', a), ch)), neat(mul(fn('cos', a), sh))]; if (e.f === 'cos') return [neat(mul(fn('cos', a), ch)), neat(neg(mul(fn('sin', a), sh)))];
    if (e.f === 'tan') return over(parts(fn('sin', e.x)), parts(fn('cos', e.x)));
  }
  fail('I can’t do this with imaginary numbers yet.');
}
/** Written as a + bi. */
export const plain = e => { if (!imaginary(e) || !isConst(e)) return e; const [a, b] = parts(e); return add(a, mul(b, I)); };

// ---- All roots of a polynomial, as pairs of decimals ----
const cm = (p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]], cd = (p, q) => { const n = q[0] ** 2 + q[1] ** 2; return [(p[0] * q[0] + p[1] * q[1]) / n, (p[1] * q[0] - p[0] * q[1]) / n]; };
/** c holds [re, im] pairs, smallest power first. */
export function allRoots(c) {
  const n = c.length - 1, top = c[n], a = c.map(z => cd(z, top)), R = 1 + Math.max(...a.slice(0, n).map(z => Math.hypot(...z))), at = z => a.reduceRight((s, k) => { const t = cm(s, z); return [t[0] + k[0], t[1] + k[1]]; }, [0, 0]);
  const z = Array.from({ length: n }, (_, i) => [R * .7 * Math.cos(2 * Math.PI * i / n + .4), R * .7 * Math.sin(2 * Math.PI * i / n + .4)]);
  for (let k = 0; k < 600; k++) { let far = 0; for (let i = 0; i < n; i++) { let d = [1, 0]; for (let j = 0; j < n; j++) if (j !== i) d = cm(d, [z[i][0] - z[j][0], z[i][1] - z[j][1]]); const s = cd(at(z[i]), d); if (!Number.isFinite(s[0] + s[1])) return null; z[i] = [z[i][0] - s[0], z[i][1] - s[1]]; far = Math.max(far, Math.hypot(...s)); } if (far < 1e-15 * R) break; }
  return z;
}
/** The roots off the number line, for a polynomial with real coefficients: a list of [re, im] with im > 0, exact where there is a neat way to write them. */
export function pairs(p, left = p) {
  if (left.length < 3) return []; const all = allRoots(left.map(c => [ev(c), 0])); if (!all) return [];
  const up = all.filter(z => z[1] > 1e-6 * (1 + Math.hypot(...z))).sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (!up.length) return [];
  const exact = []; const tryAdd = f => { try { exact.push(...f()); } catch { /* no neat form */ } }, D = (a, b, c) => neat(sub(mul(b, b), mul(num(4), a, c)));
  const quad = q => { const [c, b, a] = q, d = D(a, b, c), h = pow(mul(num(2), a), MINUS); return isConst(d) && ev(d) < 0 ? [[neat(mul(neg(b), h)), neat(fn('abs', mul(sqrt(neg(d)), h)))]] : []; };
  if (left.length === 3) tryAdd(() => quad(left));
  for (const p_ of p === left ? [p] : [left, p]) neatOnes(p_);
  function neatOnes(p) {
  const gap = p.map((c, i) => i && !isZero(c) ? i : 0).reduce((a, b) => { while (b) [a, b] = [b, a % b]; return a; }, 0), n = p.length - 1;
  if (p.length > 3 && gap === n) tryAdd(() => { const c = neat(neg(div(p[0], p[n]))), r = pow(fn('abs', c), num(1, n)); return Array.from({ length: n }, (_, k) => mul(num(ev(c) < 0 ? 2 * k + 1 : 2 * k, n), PI)).map(t => spin(r, t)); });      // xⁿ = c: evenly spaced round a circle
  else if (gap > 1 && n === 2 * gap && gap === 2) tryAdd(() => { const [c, , b, , a] = p, d = D(a, b, c), h = pow(mul(num(2), a), MINUS), u = ev(d) < 0 ? [[neat(mul(neg(b), h)), neat(mul(sqrt(neg(d)), h))]] : [neg(sqrt(d)), sqrt(d)].map(s => [neat(mul(add(neg(b), s), h)), ZERO]); return u.flatMap(z => { const [x, y] = root2(z); return [[x, y], [neg(x), neg(y)], [x, neg(y)], [neg(x), y]]; }); });
  }
  const long = e => e.k.length > 60;
  return up.map(z => { const w = exact.find(x => Math.hypot(ev(x[0]) - z[0], ev(x[1]) - z[1]) < 1e-7 * (1 + Math.hypot(...z))); return w && !long(w[0]) && !long(w[1]) && !/cos|sin/.test(w[0].k + w[1].k) ? { re: w[0], im: w[1] } : { near: z }; });
}
