import test from 'node:test';
import assert from 'node:assert/strict';
import { solve, arrange, createReader } from '../src/index.js';
import { tree } from '../train/notation.js';
import { write } from '../train/layout.js';
import { rng } from '../train/augment.js';
const page = (p, o) => solve(p.split(' ; ').map(tree), o), said = (p, o) => page(p, o).at(-1), text = (p, o) => said(p, o).answers.map(a => a.text.replace(/\s/g, '')).join(', ');
const table = (name, rows) => test(name, () => { for (const [q, want] of Object.entries(rows)) assert.equal(text(q), want, q); });

table('arithmetic is exact', { '3+5=': '8', '{1/3}+{1/6}': '=1/2', '√{8}+√{2}': '=3sqrt(2)', '0.1+0.2': '=0.3', '8÷2×4': '=16', '-3^2': '=-9', '3{1/2}+1': '=9/2', '2^{100}': '=1267650600228229401496703205376', 'log 1000': '=3', 'sin(π)': '=0' });
table('equations', { '3x+5=20': 'x=5', 'x^2-5x+6=0': 'x=2, x=3', '2x^2+3x-1=0': 'x=(-3-sqrt(17))/4, x=(sqrt(17)-3)/4', '√{x+1}=x-1': 'x=3', '2^x=8': 'x=3', 'e^{2x}-3e^x+2=0': 'x=0, x=ln(2)', 'ln(x)+ln(x-3)=ln(10)': 'x=5', 'x+y=5 ; x-y=1': 'x=3, y=2', 'x^3+x+1=0': 'x≈-0.6823278, x≈0.3411639±1.161541i' });
table('inequalities', { '2x+3<7': 'x<2', 'x^2-4>0': 'x<-2, x>2', 'x^2≤9': '-3≤x≤3', '2-x≤5': 'x≥-3', '{2x+1/x-3}<0': '-1/2<x<3' });
table('trigonometry', { 'sin x={1/2}': 'x=π/6, x=(5π)/6', 'cos{π/3}': '=1/2', 'sin^{-1}(1)': '=π/2', 'sin^2(x)+cos^2(x)': '=1' });
table('derivatives and integrals', { '{d/dx}x^3': '=3x^2', '{d/dx}sin(x^2)': '=2xcos(x^2)', '{d^2/dx^2}x^4': '=12x^2', 'I{0/1}x^2dx': '=1/3', 'I{}x^2dx': '=(x^3)/3+C', 'I{0/π}sin(x)dx=': '2', 'I{}{dx/x}': '=ln(|x|)+C', 'I{0/1}e^{-x^2}dx': '≈0.7468241' });
table('limits and sums', { 'L{x→0}{sin(x)/x}': '=1', 'L{x→3}{x^2-9/x-3}': '=6', 'L{x→∞}(1+{1/x})^x': '=e', 'L{h→0}{(x+h)^2-x^2/h}': '=2x', 'S{i=1/n}i^2': '=(n(n+1)(2n+1))/6', 'S{n=1/∞}{1/n^2}': '=(π^2)/6', 'P{k=1/5}k': '=120' });
table('uses other lines', { 'a=3 ; b=4 ; √{a^2+b^2}=': '5', 'f(x)=x^2+1 ; f(3)=': '10', "f(x)=x^2+1 ; f^'(x)=": '2x', 'y=x^2 ; {dy/dx}=': '2x', 'F=ma ; m=2 ; a=5 ; F=': '10' });
table('imaginary numbers', { 'x^2-6x+13=0': 'x=3±2i', 'x^2+1=0': 'x=±i', 'x^2+x+1=0': 'x=(-1±sqrt(3)i)/2', 'x^3=1': 'x=1, x=(-1±sqrt(3)i)/2', 'x^3-2x+4=0': 'x=-2, x=1±i', '√{-4}': '=2i', '(2+3i)(1-i)': '=5+i', '{2+3i/1-i}': '=(-1+5i)/2', '|3+4i|': '=5', 'e^{iπ}+1': '=0', 'ln(-1)': '=πi', '√{i}': '=(sqrt(2)+sqrt(2)i)/2', 'z^2+2iz-2=0': 'z=-1-i, z=1-i', '2i=10': 'i=5', 'S{i=1/n}i': '=(n(n+1))/2', 'x=3±2': '=5, =1' });
table('endless sums', { 'S{n=1/∞}n': '=∞, -1/12(R)', '1+2+3+4+…': '=∞, -1/12(R)', 'S{n=1/∞}n^3': '=∞, 1/120(R)', 'S{n=0/∞}(-1)^n': '=1/2(A)', 'S{n=1/∞}{1/n}': '=∞', 'S{n=1/∞}{1/n^3}': '≈1.202057', 'S{n=1/∞}{n/2^n}': '=2', 'S{n=1/∞}{(-1)^{n+1}/n}': '=ln(2)', 'S{n=0/∞}{(-1)^n/2n+1}': '=π/4', '1+{1/4}+{1/9}+{1/16}+…': '=(π^2)/6', '1+2+3+…+100': '=5050', 'S{n=0/∞}{x^n/n!}': '=e^x', 'S{n=0/∞}{(-1)^nx^{2n+1}/(2n+1)!}': '=sin(x)', 'P{n=2/∞}(1-{1/n^2})': '=1/2', 'P{k=1/n}k': '=n!', 'S{k=1/n}{1/k(k+1)}': '=n/(n+1)', '5!': '=120', '{n!/(n-1)!}': '=n' });
table('slope equations', { '{dy/dx}=2x': 'y=x^2+C', "y^'=2y": 'y=Ce^(2x)', "y^''+y=0": 'y=C_1cos(x)+C_2sin(x)', "y^'=2y ; y(0)=3": 'y=3e^(2x)' });
table('more kinds of question', { 'a^2=b^2+c^2 ; b=3 ; c=4 ; a=': '-5, 5', 'v=u+at ; v=10 ; u=0 ; a=2 ; t=': '5', 'S{n=1/∞}n+3': '=∞', 'L{n→∞}{n!/n^n}': '=0', 'L{n→∞}{(n+1)!/n!n}': '=1', '1<2x+3<7': '-1<x<2', '√{x}<3': '0≤x<9', 'e^x>5': 'x>ln(5)', 'sin(x)>0': '0<x<π', 'x^2+y^2=25 ; y=x+1': 'x=-4,y=-3, x=3,y=4', 'I{0/1}I{0/x}xydydx': '=1/8', 'I{0/∞}{sin(x)/x}dx': '=π/2', 'I{}x√{x+1}dx': '=(2(x+1)^(5/2))/5-(2(x+1)^(3/2))/3+C', 'sin x=cos x': 'x=π/4, x=(5π)/4', '4^x=2^{x+1}': 'x=1', '1-sin^2(x)': '=cos^2(x)', 'sec(0)': '=1' });
test('knows Ramanujan’s value from an ordinary sum', () => { const r = said('S{n=1/∞}n=-{1/12}'); assert.equal(r.right, true); assert.match(r.note, /Ramanujan/); assert.equal(said('i^2=-1').right, true); assert.equal(said('S{n=1/∞}n=5').right, false); });
test('degrees', () => { assert.equal(text('sin(30)', { degrees: true }), '=1/2'); assert.equal(text('sin(x)=1', { degrees: true }), 'x=90'); });
test('says so instead of guessing', () => {
  for (const q of ['{1/0}', 'L{x→0}{1/x}', 'I{-1/1}{1/x}dx', '3+', '9^{{9^9/1}}', '0^0']) { const r = said(q); assert.equal(r.kind, 'unsolved', q); assert.equal(r.answers.length, 0, q); assert.ok(r.note, q); assert.equal(r.error, undefined, q); }
  for (const q of ['x+1=x', 'sin(x)=2', '√{x}=-2', '{x^2-1/x-1}=2']) assert.equal(said(q).kind, 'none', q);
});
test('checks your own answer', () => { assert.equal(said('8÷2=4').right, true); assert.equal(said('7-3=5').right, false); });
test('stays quiet when nothing is asked', () => { for (const q of ['x', '5', 'a=3', 'f(x)=x^2']) assert.equal(said(q), null, q); });
test('from ink to answer', () => {
  const r = createReader(), R = rng(6); for (const [q, want] of [['3x+5=20', 'x=5'], ['{1/2}+{1/3}', '=5/6'], ['x^2=9', 'x=-3,x=3'], ['sin(π)', '=0']]) { let n = 0; for (let i = 0; i < 20; i++) n += solve(arrange(r.read(write(q, R).strokes))).at(-1)?.answers.map(a => a.text.replace(/\s/g, '')).join() === want; assert.ok(n >= 15, `${q}: ${n}/20`); }
});
table('a root that comes more than once is given once', { 'x^3+21x^2+147x+343=0': 'x=-7', 'x^3-27x^2+243x-729=0': 'x=9', '(x^2+x+1)^2=0': 'x=(-1±sqrt(3)i)/2', '(x-1)^3(x+2)=0': 'x=-2, x=1', 'x^4-4x^2+4=0': 'x=-sqrt(2), x=sqrt(2)' });

test('areas with names of their own, and radians in calculus', () => {
  const say = (q, degrees = false) => solve([tree(q)], { degrees })[0].answers[0]?.text.trim();
  for (const [q, want] of [['I{}e^{-x^2}dx=', '1/2sqrt(π)erf (x)+C'], ['I{}{sin(x)/x}dx=', 'Si (x)+C'], ['I{}{e^x/x}dx=', 'Ei (x)+C'], ['I{}{1/ln(x)}dx=', 'Ei (ln (x))+C'], ['I{-∞/∞}e^{-x^2}dx=', 'sqrt(π)'], ['I{0/1}e^{-x^2}dx=', '0.7468241'], ['I{0/π}sin(x)dx=', '2'], ['{d/dx}sin(x)=', 'cos (x)'], ['L{x→0}{sin(x)/x}=', '1'], ['sin(π)=', '0']]) for (const d of [false, true]) assert.equal(say(q, d), want, q);
  assert.equal(say('sin(30)=', true), '1/2');
});
