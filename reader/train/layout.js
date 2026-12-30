// Writes maths in two dimensions, the way a person would, from a short notation:
//   "x^2+1"   "x_1"   "{1/2}" fraction   "√{x+1}" root   "3√{8}" with index: "[3]√{8}"   "x^{n+1}"
import { GLYPHS } from './glyphs.js';
import { EXTRA } from '../src/font.js';
import { draw } from './augment.js';
const H = l => 'acemnrsuvwxzαγεσωπμ∞'.includes(l) ? 64 : l === '÷' || l === '=' || l === '-' || l === '±' || l === '→' ? 52 : l === '+' ? 58 : '()[]'.includes(l) ? 118 : l === '∫' ? 160 : l === '∑' || l === '∏' ? 115 : l === "'" ? 45 : l === '.' || l === '…' ? 3 : 100;
const box = g => { const p = g.flat(), a = p.map(q => q[0]), b = p.map(q => q[1]); return [Math.min(...a), Math.min(...b), Math.max(...a), Math.max(...b)]; };
const move = (s, dx, dy) => s.map(g => ({ ...g, strokes: g.strokes.map(q => q.map(p => [p[0] + dx, p[1] + dy])) }));
const all = s => box(s.flatMap(g => g.strokes));

function parse(t) {                    // notation -> little tree
  let i = 0;
  const group = () => { i++; const items = [[]]; while (t[i] !== '}') { if (t[i] === '/' ) { items.push([]); i++; } else items.at(-1).push(item()); } i++; return items; };
  const item = () => {
    let n;
    if (t[i] === '{') { const g = group(); n = g.length > 1 ? { frac: g } : { row: g[0] }; }
    else if (t[i] === '[' && t.indexOf(']√', i) === i + 2) { const k = t[i + 1]; i += 4; n = { root: group()[0], index: k }; }
    else if (t[i] === '⟦') { const open = t[i + 1]; i += 2; const rows = [[[]]]; while (t[i] !== '⟧') { if (t[i] === ',') { rows.at(-1).push([]); i++; } else if (t[i] === ';') { rows.push([[]]); i++; } else rows.at(-1).at(-1).push(item()); } i++; n = { matrix: rows, open }; }   // ⟦[1,2;3,4⟧
    else if (t[i] === '`') { n = { s: t[i + 1] }; i += 2; }     // `L is the letter L, not a limit
    else if ('LSPI'.includes(t[i])) { const k = t[i++], g = t[i] === '{' ? group() : [[]]; n = { big: k, below: g[0], above: g[1] ?? [] }; }
    else if (t[i] === '√') { i++; n = { root: group()[0] }; }
    else n = { s: t[i++] };
    while (t[i] === '^' || t[i] === '_') { const k = t[i++] === '^' ? 'sup' : 'sub'; const v = t[i] === '{' ? group()[0] : [{ s: t[i++] }]; n = { base: n, ...(n.base ? n : {}), [k]: v }; }
    return n;
  };
  const row = []; while (i < t.length) row.push(item()); return row;
}

/** Returns [{label, strokes}] with the writing line at y = 0. size 1 = a digit 100 tall. */
function put(row, R, size, make, tight = 1) {
  let out = [], x = 0;
  for (const n of row) {
    let g;
    if (n.s === '|') { const h = 100 * size * R.r(1.18, 1.5), lean = R.n() * 4 * size, y = R.r(8, 20) * size; g = [{ label: '1', strokes: [[0, .25, .5, .75, 1].map(t => [-lean * t + R.n() * size, y - h + h * t])] }]; }
    else if (n.matrix) {
      const s = size * R.r(.78, .95), cells = n.matrix.map(r => r.map(c => put(c, R, s, make))), B = cells.map(r => r.map(all)), cols = cells[0].map((_, j) => Math.max(...B.map(r => r[j][2] - r[j][0]))), colGap = R.r(50, 95) * size, rowGap = R.r(28, 55) * size; let y = 0; g = [];
      cells.forEach((r, i) => { const top = Math.min(...B[i].map(b => b[1])), bot = Math.max(...B[i].map(b => b[3])); let cx = 0; if (i) y += rowGap - top; r.forEach((c, j) => { g.push(...move(c, cx + (cols[j] - B[i][j][2] + B[i][j][0]) / 2 - B[i][j][0] + R.n() * 3 * size, y)); cx += cols[j] + colGap; }); y += bot; });
      const A = all(g), h = A[3] - A[1] + R.r(16, 40) * size, mid = (A[1] + A[3]) / 2, side = (l, left) => { const w = (l === '1' ? 3 : R.r(16, 32)) * size, st = l === '1' ? [[0, .3, .6, 1].map(t => [50 + R.n(), 100 * t])] : make(l, R, .6), b = box(st), kx = w / Math.max(b[2] - b[0], 1), ky = h / Math.max(b[3] - b[1], 1), gap = R.r(12, 30) * size, x0 = left ? A[0] - gap - w : A[2] + gap; return { label: l, strokes: st.map(q => q.map(p => [(p[0] - b[0]) * kx + x0, (p[1] - b[1]) * ky + mid - h / 2])) }; };
      const [o, c] = { '[': '[]', '(': '()', '|': '11' }[n.open]; g = move([side(o, true), ...g, side(c, false)], 0, -mid - 36 * size);
    } else if (n.s) {
      const l = n.s; let st = l === "'" ? [[[4, 0], [2, 10], [0, 20]]] : l === '.' ? [[[0, 0], [1, 1]]] : make(l, R, .8); if (l === '…') st = [0, 1, 2].map(n => [[n * R.r(20, 30), R.n() * 3], [n * 25 + 1, 2]].map(p => [n * 25 + p[0] % 2, p[1]])); const b = box(st), k = l === '…' ? size : H(l) * size * R.r(.88, 1.12) / Math.max(b[3] - b[1], (b[2] - b[0]) * ('-=+÷→±∞'.includes(l) ? 1 : .75), 1);
      const h = (b[3] - b[1]) * k, y = '-=÷+±→'.includes(l) ? -36 * size - h / 2 : 'ypgqjβ'.includes(l) ? -h * .66 : '()[]∫'.includes(l) ? -h * .9 : -h;
      g = [{ label: l, strokes: st.map(s => s.map(p => [(p[0] - b[0]) * k, (p[1] - b[1]) * k + y + R.n() * 0])) }]; g = move(g, 0, R.n() * 3 * size);
    } else if (n.frac) {
      const a = put(n.frac[0], R, size * R.r(.72, .95), make), b = put(n.frac[1], R, size * R.r(.72, .95), make), A = all(a), B = all(b), w = Math.max(A[2] - A[0], B[2] - B[0], 35 * size) * R.r(1.05, 1.3), y = -36 * size;
      const bar = [[0, y + R.n() * 2 * size], [w / 2, y + R.n() * 2 * size], [w, y + R.n() * 2 * size]];
      g = [...move(a, (w - A[2] + A[0]) / 2 - A[0] + R.n() * 3, y - R.r(10, 26) * size - A[3]), { label: '-', strokes: [bar] }, ...move(b, (w - B[2] + B[0]) / 2 - B[0] + R.n() * 3, y + R.r(10, 26) * size - B[1])];
    } else if (n.root) {
      const a = put(n.root, R, size * .95, make), A = all(a), top = A[1] - R.r(8, 20) * size, bot = A[3] + R.r(-6, 8) * size, h = bot - top, hook = R.r(32, 48) * size, j = () => R.n() * 2 * size;
      const p = [[0, top + h * .55], [hook * .25, top + h * .48], [hook * .55, bot + j()], [hook, top + j()], [hook + (A[2] - A[0]) * .5, top + j()], [hook + (A[2] - A[0]) + R.r(12, 28) * size, top + j()]], s = [];
      p.slice(1).forEach((q, i) => { for (let t = 0; t < 1; t += .1) s.push([p[i][0] + (q[0] - p[i][0]) * t, p[i][1] + (q[1] - p[i][1]) * t]); }); s.push(p.at(-1));
      g = [{ label: '√', strokes: [s] }, ...move(a, hook + 8 * size - A[0], 0)];
      if (n.index) { const k = put([{ s: n.index }], R, size * .4, make), K = all(k); g.unshift(...move(k, hook * .5 - K[2], top + h * .36 - K[3])); }
    } else if (n.big) {
      // lim: small text below. ∑ ∏: below and above. ∫: at the tips, sometimes above and below.
      if (n.big === 'L') g = put([{ s: '1' }, { s: 'i' }, { s: 'm' }], R, size, make, .55);
      else { const l = { S: '∑', P: '∏', I: '∫' }[n.big]; g = put([{ s: l }], R, size, make); }
      const B = all(g), W = B[2] - B[0], small = size * R.r(.42, .62), beside = n.big === 'I' && R.u() < .75, add = [];
      if (n.below.length) { const a = put(n.below, R, small, make, .7), A = all(a); add.push(...(beside ? move(a, (B[0] + B[2]) / 2 + R.r(6, 22) * size - A[0], B[3] + R.r(-4, 18) * size - A[3]) : move(a, B[0] + W / 2 - (A[0] + A[2]) / 2 + R.n() * 8 * size, B[3] + R.r(8, 28) * size - A[1]))); }
      if (n.above.length) { const a = put(n.above, R, small, make, .7), A = all(a); add.push(...(beside ? move(a, B[2] + R.r(3, 14) * size - A[0], B[1] + R.r(-18, 4) * size - A[1]) : move(a, B[0] + W / 2 - (A[0] + A[2]) / 2 + R.n() * 6 * size, B[1] - R.r(8, 24) * size - A[3]))); }
      g = [...g, ...add];
    } else if (n.row) g = put(n.row, R, size, make);
    else {
      const b = put([n.base], R, size, make), B = all(b); g = [...b];
      const small = size * R.r(.5, .68), up = n.base.s && H(n.base.s) < 80 ? 46 : 58;
      if (n.sup?.[0].s === "'") { const s = put(n.sup, R, size * R.r(.7, 1), make), S = all(s); g.push(...move(s, B[2] + R.r(2, 9) * size - S[0], B[1] + R.r(-12, 6) * size - S[1])); }
      else if (n.sup) { const s = put(n.sup, R, small, make), S = all(s); g.push(...move(s, B[2] + R.r(3, 11) * size - S[0], n.base.s ? -up * size * R.r(.9, 1.2) : B[1] + 25 * size)); }
      if (n.sub) { const s = put(n.sub, R, small, make), S = all(s); g.push(...move(s, B[2] + R.r(3, 11) * size - S[0], R.r(22, 34) * size)); }
    }
    const b = all(g); out.push(...move(g, x - b[0], 0)); x += b[2] - b[0] + R.r(15, 30) * size * tight;
  }
  return out;
}

export function write(text, R, make = (l, R, w) => draw(l in GLYPHS || /[A-Z]/.test(l) || '!…±'.includes(l) ? l : '0', R, w, undefined, '!…±'.includes(l) ? EXTRA : undefined)) {
  const placed = put(parse(text), R, 1, make), strokes = [], truth = [];
  for (const g of placed) { truth.push({ label: g.label, strokes: g.strokes.map((_, i) => strokes.length + i) }); strokes.push(...g.strokes); }
  return { strokes, truth };
}
/** Random calculus-like writing, only for practice. The test expressions are never used here. */
export function randomMaths(R) {
  const v = () => R.pick([...'xyntkabcuvrsihzfm']), d = () => R.pick([...'0123456789']), e = () => R.pick([d(), d(), v(), '∞', 'π', '-' + d()]), a = () => R.pick([v(), d(), v() + '^' + d(), d() + v(), `(${v()}+${d()})`, `{${v()}/${d()}}`, `√{${v()}}`, 'θ', `${v()}_${d()}`]), o = () => R.pick(['+', '-', '=', '']);
  const N = () => R.pick([d(), d(), '-' + d(), d() + d(), v()]), A = () => R.pick(['A', 'B', 'D', 'M', 'N', 'E', 'F', 'Q', 'R', 'T', 'H', 'G', '`L', '`I']), grid = () => { const r = R.pick([2, 2, 2, 3]), c = R.pick([1, 2, 2, 3]); return `⟦${R.pick(['[', '[', '(', '|'])}${Array.from({ length: r }, () => Array.from({ length: c }, N).join(',')).join(';')}⟧`; };
  if (R.u() < .2) return R.pick([() => `|${a()}${o()}${a()}|`, () => `|${v()}${R.pick(['+', '-'])}${d()}|=${d()}`, () => `${v()}=|${v()}|`, () => `${A()}=${grid()}`, () => `${grid()}${R.pick(['', '+', '-'])}${grid()}`, () => `${d()}${A()}${R.pick(['+', '-', '='])}${A()}`, () => `${A()}${A()}^${R.pick(['T', '2', '{-1}'])}`, () => `|${A()}|=${d()}`, () => `${A()}=${a()}${o()}${a()}`])();
  return R.pick([() => `L{${v()}→${e()}}${a()}${o()}${a()}`, () => `L{${v()}→${e()}}${a()}`, () => `S{${v()}=${d()}/${e()}}${a()}`, () => `S{${v()}=${d()}/${e()}}${a()}`, () => `P{${v()}=${d()}/${e()}}${a()}`, () => `I{${e()}/${e()}}${a()}d${v()}`, () => `I{${e()}/${e()}}${a()}${o()}${a()}`,
    () => `{d/d${v()}}${a()}`, () => `{d${v()}/d${v()}}=${a()}`, () => `${v()}^${R.pick(["'", "{''}"])}(${v()})=${a()}`, () => `${v()}^${R.pick(["'", "{''}"])}+${a()}`, () => `{${a()}/${a()}}${o()}${a()}`, () => `√{${a()}${o() || '+'}${a()}}`, () => `${v()}^{${v()}${R.pick(['+', '-'])}${d()}}${o()}${a()}`])();
}
/** Strokes that sit close together in such writing but are not one symbol. */
export function layoutJunk(R, make) {
  const out = [], { strokes, truth } = write(randomMaths(R), R, make), own = strokes.map((_, i) => truth.findIndex(t => t.strokes.includes(i))), B = strokes.map(s => box([s]));
  const apart = (i, j) => Math.hypot(Math.max(0, B[i][0] - B[j][2], B[j][0] - B[i][2]), Math.max(0, B[i][1] - B[j][3], B[j][1] - B[i][3])), flat = i => B[i][3] - B[i][1] < .25 * (B[i][2] - B[i][0]);
  for (let k = 0; k < 6; k++) {
    const g = [Math.floor(R.u() * strokes.length)], want = R.pick([2, 2, 2, 3, 3, 4]);
    while (g.length < want) { const near = strokes.map((_, i) => i).filter(i => !g.includes(i)).map(i => [Math.min(...g.map(j => apart(i, j))), i]).sort((a, b) => a[0] - b[0]).slice(0, 3); if (!near.length) break; const [far, i] = R.pick(near); if (far > 60) break; g.push(i); }
    const parts = new Set(g.map(i => own[i])); if (g.length < 2 || parts.size < 2 || g.every(flat)) continue;
    out.push(g.map(i => strokes[i]));
  }
  return out;
}
/** What the arranger should answer, as LaTeX. */
export const CASES = {
  powers: { 'x^2': 'x^{2}', 'x^2+3x+1': 'x^{2}+3x+1', '2x^3-5=7': '2x^{3}-5=7', 'x^{n+1}': 'x^{n+1}', '(a+b)^2': '(a+b)^{2}', 'x^{-1}': 'x^{-1}', '12^2+5': '12^{2}+5', 'a^2+b^2=c^2': 'a^{2}+b^{2}=c^{2}', 'y^3x^2': 'y^{3}x^{2}' },
  subscripts: { 'x_1+x_2': 'x_{1}+x_{2}', 'a_n=3': 'a_{n}=3', 'x_1^2': 'x_{1}^{2}' },
  fractions: { '{1/2}': '\\frac{1}{2}', '{1/2}+{3/4}': '\\frac{1}{2}+\\frac{3}{4}', '{x+1/x-1}': '\\frac{x+1}{x-1}', 'y={2x+3/5}': 'y=\\frac{2x+3}{5}', '{x^2+1/2x}': '\\frac{x^{2}+1}{2x}', '3{a/b}-2': '3\\frac{a}{b}-2', '{1/1+{1/x}}': '\\frac{1}{1+\\frac{1}{x}}' },
  roots: { '√{x}': '\\sqrt{x}', '√{x+1}': '\\sqrt{x+1}', '√{81}=9': '\\sqrt{81}=9', '2√{3}+5': '2\\sqrt{3}+5', '√{x^2+4}': '\\sqrt{x^{2}+4}', '[3]√{8}=2': '\\sqrt[3]{8}=2' },
  mixed: { '√{{1/2}}': '\\sqrt{\\frac{1}{2}}', '{1/√{x}}': '\\frac{1}{\\sqrt{x}}', 'x={-b+√{b^2-4ac}/2a}': 'x=\\frac{-b+\\sqrt{b^{2}-4ac}}{2a}', '({x/3})^2': '(\\frac{x}{3})^{2}' },
  limits: { 'L{x→0}x^2': '\\lim_{x\\to 0} x^{2}', 'L{x→2}(3x+1)=7': '\\lim_{x\\to 2} (3x+1)=7', 'L{n→∞}{1/n}=0': '\\lim_{n\\to \\infty} \\frac{1}{n}=0', 'L{h→0}{a+h/h}': '\\lim_{h\\to 0} \\frac{a+h}{h}' },
  integrals: { 'Ix^2dx': '\\int x^{2}dx', 'I{0/1}x^2dx': '\\int_{0}^{1} x^{2}dx', 'I{0/π}5xdx=4': '\\int_{0}^{\\pi} 5xdx=4', 'I{a/b}f(x)dx': '\\int_{a}^{b} f(x)dx', 'I{0/2}{1/x}dx': '\\int_{0}^{2} \\frac{1}{x}dx' },
  sums: { 'S{i=1/n}i^2': '\\sum_{i=1}^{n} i^{2}', 'S{n=0/∞}{1/n}': '\\sum_{n=0}^{\\infty} \\frac{1}{n}', 'P{k=1/5}k': '\\prod_{k=1}^{5} k', 'S{k=1/8}(2k+1)': '\\sum_{k=1}^{8} (2k+1)' },
  derivatives: { "f^'(x)=2x": "f'(x)=2x", '{d/dx}x^3=3x^2': '\\frac{d}{dx}x^{3}=3x^{2}', '{dy/dx}=5': '\\frac{dy}{dx}=5', "y^{''}+y=0": "y''+y=0", '{∂f/∂x}': '\\frac{\\partial f}{\\partial x}' },
  'plain lines': { '3x+5=20': '3x+5=20', '7-3=4': '7-3=4', '3.5+2': '3.5+2', '3×4=12': '3\\times 4=12', 'sin(x)+c0s(x)': '\\sin (x)+\\cos (x)', '8÷2=4': '8\\div 2=4' },
};

/** The exam: written after the rules were finished and not used to change them. */
export const EXAM = {
  exam: { '5x^2-2x=8': '5x^{2}-2x=8', '{a+b/c}': '\\frac{a+b}{c}', '√{a^2+b^2}': '\\sqrt{a^{2}+b^{2}}', '{3/x^2}': '\\frac{3}{x^{2}}', 'k={m/2}+4': 'k=\\frac{m}{2}+4', 'z^4': 'z^{4}', '(x+3)(x-3)': '(x+3)(x-3)', '{√{5}+1/2}': '\\frac{\\sqrt{5}+1}{2}', 'πr^2': '\\pi r^{2}', '{x-1/3}={5/6}': '\\frac{x-1}{3}=\\frac{5}{6}', '2^{3x}': '2^{3x}', '√{{a/b}}+1': '\\sqrt{\\frac{a}{b}}+1', '6.25-4': '6.25-4', 'n_1+n_2=9': 'n_{1}+n_{2}=9', 'tan(θ)={4/3}': '\\tan (\\theta)=\\frac{4}{3}' },
  // Second exam, run once after fixing what the first one found.
  exam2: { '4y^3+6=2': '4y^{3}+6=2', '{5/x+2}': '\\frac{5}{x+2}', '√{2x-1}=3': '\\sqrt{2x-1}=3', '(a-b)(a+b)': '(a-b)(a+b)', '{x^3/4}-x': '\\frac{x^{3}}{4}-x', '2√{{x/3}}-7': '2\\sqrt{\\frac{x}{3}}-7', 'x^2y^2': 'x^{2}y^{2}', '{2/3}x+1': '\\frac{2}{3}x+1', 'a_1+a_2': 'a_{1}+a_{2}', '(2x+1)^3': '(2x+1)^{3}', '√{x}+√{y}': '\\sqrt{x}+\\sqrt{y}', '0.75+x': '0.75+x', '{1/x^2+1}': '\\frac{1}{x^{2}+1}', 'y={√{x}/2}': 'y=\\frac{\\sqrt{x}}{2}', '3^{x+1}=27': '3^{x+1}=27' },
  // Calculus exam: written before the calculus rules were tried, run once they were finished.
  calc: { 'L{x→3}{x^2-9/x-3}=6': '\\lim_{x\\to 3} \\frac{x^{2}-9}{x-3}=6', 'L{x→∞}√{x+1}': '\\lim_{x\\to \\infty} \\sqrt{x+1}', 'L{x→-1}(x+4)': '\\lim_{x\\to -1} (x+4)', '2+L{t→0}3t': '2+\\lim_{t\\to 0} 3t', 'I{1/3}(2x+1)dx=10': '\\int_{1}^{3} (2x+1)dx=10', 'I{-1/1}x^4dx': '\\int_{-1}^{1} x^{4}dx', 'I√{x}dx': '\\int \\sqrt{x}dx', 'y=I{0/x}t^2dt': 'y=\\int_{0}^{x} t^{2}dt', 'S{n=1/∞}{1/n^2}={π^2/6}': '\\sum_{n=1}^{\\infty} \\frac{1}{n^{2}}=\\frac{\\pi^{2}}{6}', 'S{k=0/n}x^k': '\\sum_{k=0}^{n} x^{k}', '3P{i=1/4}i': '3\\prod_{i=1}^{4} i', "f^{''}(x)=6x": "f''(x)=6x", '{d/dx}(x^2+1)=2x': '\\frac{d}{dx}(x^{2}+1)=2x', '{dy/dt}+3y=0': '\\frac{dy}{dt}+3y=0' },
  // Reading exam: only for writers in groups 2 and 3, run once after the reading work is finished.
  messy: { 'L{x→4}{x^2-16/x-4}=8': '\\lim_{x\\to 4} \\frac{x^{2}-16}{x-4}=8', 'L{h→0}{c0s(h)-1/h}': '\\lim_{h\\to 0} \\frac{\\cos (h)-1}{h}', 'L{n→∞}{3n+2/n+5}': '\\lim_{n\\to \\infty} \\frac{3n+2}{n+5}', 'I{0/3}(x^2+4x)dx': '\\int_{0}^{3} (x^{2}+4x)dx', 'I{1/e}{1/x}dx=1': '\\int_{1}^{e} \\frac{1}{x}dx=1', 'Ix^3-6xdx': '\\int x^{3}-6xdx', 'I{0/π}xsin(x)dx': '\\int_{0}^{\\pi} x\\sin (x)dx', 'S{k=1/n}k^3': '\\sum_{k=1}^{n} k^{3}', 'S{n=0/∞}{x^n/2}': '\\sum_{n=0}^{\\infty} \\frac{x^{n}}{2}', 'S{i=2/7}(3i-1)': '\\sum_{i=2}^{7} (3i-1)', '{d/dx}(5x^4+2)': '\\frac{d}{dx}(5x^{4}+2)', '{d/dt}sin(3t)': '\\frac{d}{dt}\\sin (3t)', "f^'(x)=8x^3": "f'(x)=8x^{3}", 'y^{\'\'}-4y=0': "y''-4y=0", '√{x^2+9}=5': '\\sqrt{x^{2}+9}=5', 'e^{2x}=7': 'e^{2x}=7' },
};

