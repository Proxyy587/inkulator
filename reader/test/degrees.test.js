import test from 'node:test';
import assert from 'node:assert/strict';
import { solve, arrange, createReader, createWriter, toLatex, toMathML } from '../src/index.js';
import { tree } from '../train/notation.js';
import { write } from '../train/layout.js';
import { rng } from '../train/augment.js';
const said = (p, o) => solve(p.split(' ; ').map(tree), o).at(-1), text = (p, o) => said(p, o).answers.map(a => a.text.replace(/\s/g, '')).join(', ');
/** "sin 30°" as written on tldraw, traced from a picture. */
const SIN30 = [[[203, 265], [155, 262], [133, 295], [150, 335], [235, 400], [255, 445], [225, 478], [170, 480], [150, 450], [165, 428], [203, 422]], [[290, 287], [298, 370], [308, 464]], [[284, 185], [285, 186]], [[339, 280], [362, 380], [384, 475], [392, 390], [408, 318], [435, 292], [470, 320], [495, 375], [511, 428]], [[542, 262], [545, 232], [585, 200], [618, 228], [627, 275], [620, 305], [655, 325], [674, 365], [655, 388], [630, 397], [619, 377]], [[757, 204], [727, 245], [710, 320], [722, 378], [748, 391], [785, 365], [808, 315], [810, 240], [797, 215], [770, 218]], [[880, 158], [864, 170], [864, 190], [882, 195], [900, 180], [903, 160], [885, 155]]];
test('reads and solves sin 30° as the user wrote it', () => {
  const page = createReader().understand(SIN30.map((points, id) => ({ id, points }))); assert.equal(page.lines.map(l => l.text).join(), 'sin 30°'); assert.equal(solve(page.lines)[0].answers[0].text, '=1/2');
});
test('angles in degrees', () => { for (const [q, want] of Object.entries({ 'sin30^°=': '1/2', 'tan45^°': '=1', 'sec60^°': '=2', 'sin^2 30^°+cos^2 30^°': '=1', 'sin(90^°-30^°)=': 'sqrt(3)/2', 'sin37^°=': '0.601815', 'cos37^°': '≈0.7986355', '90^°-30^°=': '60°', '180^°-22.5^°': '=157.5°', '{360^°/6}': '=60°', 'x+30^°=90^°': 'x=60°', 'sin(x^°)={1/2}': 'x=30, x=150', 'θ=30^° ; cos(2θ)=': '1/2' })) for (const degrees of [false, true]) assert.equal(text(q, { degrees }).replace('(sqrt(3))', 'sqrt(3)'), want, q); });
test('an angle alone is only a label, and π is 180°', () => { assert.equal(said('45^°'), null); assert.equal(said('θ=30^°'), null); assert.equal(said('180^°=π').right, true); assert.equal(said('sin30^°=0.4').right, false); });
test('a power of zero stays a power', () => { const r = createReader(), R = rng(5); for (const [q, want] of [['5^0=', '5^0='], ['3^0+2^0=', '3^0+2^0='], ['x^0=', 'x^0='], ['2^{10}=', '2^10='], ['sin30^0=', 'sin 30°=']]) { let n = 0; for (let i = 0; i < 20; i++) n += r.understand(write(q, R).strokes).lines.map(l => l.text).join(';') === want; assert.ok(n >= 17, `${q}: ${n}/20`); } });
test('can write a degree sign that reads back', () => {
  const t = said('90^°-30^°=').answers[0].tree, w = createWriter(), r = createReader(); let n = 0; for (let seed = 1; seed <= 20; seed++) n += r.understand(w.draw(t, { size: 100, seed, loose: 1 })).lines.map(l => l.text).join(';') === '60°'; assert.ok(n >= 17, `${n}/20`);
  assert.match(toLatex(t), /60\^\{\\circ\}/); assert.match(toMathML(t), /°/);
});
