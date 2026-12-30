// Makes many believable versions of one drawn shape: tilted, stretched, wobbly, a bit careless.
import { GLYPHS } from './glyphs.js'; import { EXTRA } from '../src/font.js'; import { curve } from '../src/font.js';
export function rng(seed) { let a = seed >>> 0; const u = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  return { u, n: () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()), r: (lo, hi) => lo + (hi - lo) * u(), pick: a => a[Math.floor(u() * a.length)] }; }

export function draw(label, R, wild = 1, variant, from = GLYPHS) {
  const spec = variant === undefined ? R.pick(from[label] ?? EXTRA[label]) : from[label][variant];
  const thin = '-/1()[]'.includes(label);
  const rot = R.n() * (thin ? .05 : .09) * wild, sh = R.n() * (thin ? .05 : .14) * wild, sx = Math.exp(R.n() * .2 * wild), jit = 3.6 * wild;
  const wx = R.n() * 4 * wild, wy = R.n() * 4 * wild, ph = R.r(0, 6), fr = R.r(.02, .05);
  return spec.split('|').map(s => {
    const ox = R.n() * 3 * wild, oy = R.n() * 3 * wild;
    let p = s.split(' ').map(t => { const [x, y] = t.replace('!', '').split(',').map(Number); return [x + ox + R.n() * jit, y + oy + R.n() * jit, t.endsWith('!') && R.u() < .8]; });
    const small = p.length === 2 && Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) > 40;
    if (small) { const b = R.n() * 4 * wild, [a, c] = p; p = [a, [(a[0] + c[0]) / 2 + b, (a[1] + c[1]) / 2 + b], c]; }
    let q = curve(p);
    if (q.length > 14 && R.u() < .3) q = q.slice(R.u() < .5 ? 1 : 0, R.u() < .5 ? -1 : undefined);
    return q.map(([x, y]) => { const X = (x + wx * Math.sin(y * fr + ph)) * sx, Y = y + wy * Math.sin(x * fr + ph), Z = X - sh * Y;
      return [Z * Math.cos(rot) - Y * Math.sin(rot) + R.n() * .5, Z * Math.sin(rot) + Y * Math.cos(rot) + R.n() * .5]; });
  });
}

/** Small tilts and stretches of a real person's symbol, so rare symbols can be practised many times. */
export function vary(strokes, R, wild = 1) {
  const p = strokes.flat(), xs = p.map(a => a[0]), ys = p.map(a => a[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), size = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0, 1), k = 100 / size;
  const rot = R.n() * .07 * wild, sh = R.n() * .1 * wild, sx = Math.exp(R.n() * .14 * wild), wx = R.n() * 2.5 * wild, wy = R.n() * 2.5 * wild, ph = R.r(0, 6), fr = R.r(.02, .06);
  return strokes.map(s => { const ox = R.n() * 1.5 * wild, oy = R.n() * 1.5 * wild; return s.map(([a, b]) => { const x = (a - x0) * k + ox, y = (b - y0) * k + oy, X = (x + wx * Math.sin(y * fr + ph)) * sx, Y = y + wy * Math.sin(x * fr + ph), Z = X - sh * Y;
    return [Z * Math.cos(rot) - Y * Math.sin(rot), Z * Math.sin(rot) + Y * Math.cos(rot)]; }); });
}

/** People sometimes lift the pen inside a symbol: an m with a separate last leg, a 5 with a separate hat. */
export function lift(strokes, R) {
  const k = strokes.reduce((m, s, i) => s.length > strokes[m].length ? i : m, 0), s = strokes[k]; if (s.length < 9 || strokes.length > 2) return strokes;
  const sharp = i => { const a = s[i - 2], b = s[i], c = s[i + 2], u = Math.atan2(b[1] - a[1], b[0] - a[0]), v = Math.atan2(c[1] - b[1], c[0] - b[0]); return Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u))); };
  const spots = []; for (let i = 3; i < s.length - 3; i++) if (sharp(i) > 1) spots.push(i);
  if (!spots.length) return strokes;
  const at = R.pick(spots), dx = R.n() * 3, dy = R.n() * 3, rest = s.slice(at).map(p => [p[0] + dx, p[1] + dy]);
  return [...strokes.slice(0, k), s.slice(0, at + 1), rest, ...strokes.slice(k + 1)];
}

const box = g => { const p = g.flat(), xs = p.map(a => a[0]), ys = p.map(a => a[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
export const place = (g, x, y, k = 1) => { const b = box(g); return g.map(s => s.map(p => [(p[0] - b[0]) * k + x, (p[1] - b[1]) * k + y])); };

/** Two neighbours wrongly grouped as one symbol. The model must learn to say "that is not a symbol". */
export function junk(R, L = Object.keys(GLYPHS), make = draw) {
  for (;;) {
    // Thin shapes next to anything are the easiest to merge by mistake, so practise those more.
    let a = make(R.u() < .2 ? R.pick(['1', '/', '(', '1']) : R.pick(L), R), b = make(R.pick(L), R);
    if (R.u() < .35 && b.length > 1) b = [R.pick(b)];
    if (R.u() < .2 && a.length > 1) a = [R.pick(a)];
    if (a.length + b.length > 4) continue;
    const A = box(a), up = R.u();
    const k = up < .3 ? R.r(.4, .7) : R.r(.8, 1.2);
    b = up < .65 ? place(b, A[2] + R.r(4, 45), A[1] + (up < .3 ? R.r(-45, 0) : R.r(-12, 25)), k) : place(b, A[0] + R.r(-40, 30), A[3] + R.r(8, 45), k);
    // A flat line next to a line can be a real "=", so leave those out.
    const flat = g => { const c = box(g); return c[3] - c[1] < 25; };
    if (flat(a) || flat(b)) { if (up >= .65 || (flat(a) && flat(b))) continue; }
    return [...a, ...b];
  }
}

/** A whole line of symbols, spaced like handwriting. Returns strokes and the true grouping. */
export function line(labels, R, wild = 1, make = draw, gap = [14, 32]) {
  let x = 0; const strokes = [], truth = [];
  for (const l of labels) {
    const g = make(l, R, wild), b = box(g), h = '-=÷'.includes(l) ? 50 : l === '+' ? 62 : 'xacemnrsuvwz'.includes(l) ? 68 : 100;
    const k = h / Math.max(b[3] - b[1], b[2] - b[0], 1) * R.r(.88, 1.12);
    const y = '-=÷+'.includes(l) ? 55 - (b[3] - b[1]) * k / 2 : 100 - (b[3] - b[1]) * k + (l === 'y' || l === 'p' ? 25 : 0) + R.n() * 4;
    const placed = place(g, x, y, k), c = box(placed);
    truth.push({ label: l, strokes: placed.map((_, i) => strokes.length + i) }); strokes.push(...placed); x = c[2] + R.r(...gap);
  }
  return { strokes, truth };
}

/** Neighbours cut out of a real-looking line: "3)", "-3)", or half an x stuck to a 2. Never a true symbol. */
export function lineJunk(R, labels, make) {
  for (;;) {
    const n = R.u() < .6 ? 2 : 3, { strokes, truth } = line(Array.from({ length: n }, () => R.pick(labels)), R, 1, make, [3, 34]);
    let use = strokes; const last = truth.at(R.u() < .5 ? -1 : 0).strokes;
    if (last.length > 1 && R.u() < .4) { const drop = R.pick(last); use = strokes.filter((_, i) => i !== drop); }
    if (use.length <= 4) return use;
  }
}
