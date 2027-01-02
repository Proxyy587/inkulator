// Areas that have names of their own, because no formula of ordinary functions gives them.
const EULER = .5772156649015329, ROOT = 2 / Math.sqrt(Math.PI);
const series = (x, sign) => { let t = x, s = x; for (let n = 1; n < 200; n++) { t *= sign * x * x / n; const a = t / (2 * n + 1); s += a; if (Math.abs(a) < 1e-17 * Math.abs(s)) break; } return ROOT * s; };
/** Simpson's rule, for the smooth tails below. */
const area = (f, a, b, n) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3; };

export function erf(x) {
  if (Number.isNaN(x)) return NaN; const a = Math.abs(x); if (a > 6) return Math.sign(x); if (a < 2.5) return series(x, -1);
  let f = 0; for (let k = 60; k > 0; k--) f = k / 2 / (a + f); return Math.sign(x) * (1 - Math.exp(-a * a) / Math.sqrt(Math.PI) / (a + f));
}
export const erfi = x => Math.abs(x) > 26 ? Math.sign(x) * Infinity : series(x, 1);
/** Si and Ci for large x come from two tails that fade quickly. */
const tails = x => { const g = k => area(s => { const t = s / (1 - s); return s >= 1 ? 0 : k(t) * Math.exp(-x * t) / (1 - s) ** 2; }, 0, 1, 2000); return [g(t => 1 / (1 + t * t)), g(t => t / (1 + t * t))]; };
export function Si(x) {
  if (!Number.isFinite(x)) return Number.isNaN(x) ? NaN : Math.sign(x) * Math.PI / 2; const a = Math.abs(x);
  if (a < 12) { let t = x, s = x; for (let n = 1; n < 80; n++) { t *= -x * x / ((2 * n) * (2 * n + 1)); s += t / (2 * n + 1); } return s; }
  const [f, g] = tails(a); return Math.sign(x) * (Math.PI / 2 - f * Math.cos(a) - g * Math.sin(a));
}
export function Ci(x) {
  const a = Math.abs(x); if (!a) return -Infinity; if (a === Infinity) return 0;
  if (a < 12) { let t = 1, s = 0; for (let n = 1; n < 80; n++) { t *= -a * a / ((2 * n - 1) * (2 * n)); s += t / (2 * n); } return EULER + Math.log(a) + s; }
  const [f, g] = tails(a); return f * Math.sin(a) - g * Math.cos(a);
}
export function Ei(x) {
  if (!x) return -Infinity; if (x === -Infinity) return 0; if (x > 700) return Infinity;
  if (x < -5) { let f = 0; const a = -x; for (let k = 80; k > 0; k--) f = k / (1 + k / (a + f)); return -Math.exp(x) / (a + f); }
  if (x > 40) { let t = 1, s = 1; for (let n = 1; n < x; n++) { t *= n / x; if (t < 1e-17) break; s += t; } return Math.exp(x) / x * s; }
  let t = 1, s = 0; for (let n = 1; n < 300; n++) { t *= x / n; s += t / n; if (Math.abs(t / n) < 1e-17 * Math.abs(s)) break; } return EULER + Math.log(Math.abs(x)) + s;
}
export const NAMED = { erf, erfi, Si, Ci, Ei };
/** What each name means, in one line. */
export const MEANING = { erf: 'erf is the error function: no ordinary formula gives this area.', erfi: 'erfi is the imaginary error function: no ordinary formula gives this area.', Si: 'Si is the sine integral: no ordinary formula gives this area.', Ci: 'Ci is the cosine integral: no ordinary formula gives this area.', Ei: 'Ei is the exponential integral: no ordinary formula gives this area.' };
