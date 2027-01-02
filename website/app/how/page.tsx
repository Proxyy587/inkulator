import type { Metadata } from 'next';
import Link from 'next/link';
import { Drawn, Page } from '@/components/frame';
import { SymbolPad } from '@/components/symbol-pad';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import content from '@/content/pictures.json';
import { symbols, total } from '@/lib/bench';

export const metadata: Metadata = { title: 'How it works', description: 'A plain explanation of how a computer reads, solves and writes maths by hand.' };
const { pictures: P, count: c } = content;
const Figure = ({ html, children }: { html: string; children: React.ReactNode }) => <figure><Drawn html={html} /><figcaption>{children}</figcaption></figure>;
const WORDS = [['Stroke', 'One path from pen down to pen up'], ['Model', 'The learned numbers that name a symbol'], ['Training', 'Guess, check, fix, many times over'], ['Weights', 'Those learned numbers'], ['LaTeX', 'A way to type maths that printers and websites understand']];

export default function How() {
  return (
    <Page title="How it works" intro="No programming or machine learning needed. Every picture here was made by the real engine.">
      <section><h2>The idea in one minute</h2><p>Imagine a friend who sees only the path your pen took. They can’t see “7”. They see “right, then down and left”. After watching hundreds of people write, they know that path usually means 7.</p><p>Inkulator is four such friends in a row. The first names the symbols. The second works out how they belong together. The third does the maths. The fourth writes the answer in your style.</p><p>There is no chatbot. Only the first friend uses machine learning. The other three follow rules that people can read and check.</p></section>
      <section><h2>1. The pen gives points</h2><p>As the pen moves, the screen reports its position many times a second. One path from pen down to pen up is called a stroke.</p><Figure html={P.dots}>{c.points} points in {c.strokes} strokes. A computer sees only this list of positions.</Figure></section>
      <section><h2>2. Strokes become symbols</h2><p>A 5 is often two strokes, and so is =. Which strokes go together? The program tries many groupings and scores each one. Groupings that make no sense score badly and lose.</p><Figure html={P.symbols}>The grouping that won, and the name each group got.</Figure><p>To name a symbol, its shape is turned into 326 numbers, such as “how much ink runs upwards in the top left”. A small neural network turns those into a score for each of 93 symbols.</p><h3>Try it: draw one symbol</h3><SymbolPad /><h3>What is a neural network?</h3><p>It is a long list of adding and multiplying. This one has about 216,000 numbers, called weights, that say how much each clue matters for each symbol. Nobody types them in. The program guesses, checks the right answer, nudges the weights, and repeats this many times.</p></section>
      <section><h2>3. Symbols become meaning</h2><p>“2” next to “3” is twenty-three. A small raised “3” means cubed. The second part looks at size and position, and builds a family tree. If the whole line climbs or falls, it is turned level first.</p><Figure html={P.tree}>√49 + 2³ = as a tree. The 49 sits inside the root, and the 3 belongs to the power.</Figure><p>It also uses common sense. A <i>lim</i> needs something under it, and an integral usually ends in <i>dx</i>. If the first reading looks odd, it tries the next best one. It never changes your sum to make it come out right, so your mistakes stay yours.</p></section>
      <section><h2>4. The maths gets done</h2><p>The solver applies the rules you learn in school: move terms across, factor, use the quadratic formula, differentiate, integrate. Then it puts the answer back into the question to check it. If that fails, it says it can’t solve the line and does not guess.</p></section>
      <section><h2>5. The answer in your handwriting</h2><p>While you write, it keeps your last few clear examples of each symbol. To write “15” it takes your own 1 and your own 5, sizes them to match the line and draws them stroke by stroke. If it has never seen you write a symbol, it borrows a simple drawn one.</p><Figure html={P.root}>The answer, in blue, is written by the engine.</Figure></section>
      <section><h2>6. Graphs</h2><p>For a line like y = x² − 3 it works out many points and joins them. It looks for the interesting places first, such as where the curve crosses an axis or another curve, and picks a view that shows them.</p><Figure html={P.curve}>y = x² − 3 and y = 2x. The circles mark crossings and turning points.</Figure></section>
      <section><h2>How often is it right?</h2><p>On people it had never seen, it named {symbols.right.toFixed(1)}% of single symbols correctly, and got {total.percent.toFixed(1)}% of whole questions completely right. The <Link href="/benchmarks">benchmarks page</Link> shows every question and how we tested.</p></section>
      <section><h2>Words worth knowing</h2><Table><TableBody>{WORDS.map(([a, b]) => <TableRow key={a}><TableCell className="font-medium">{a}</TableCell><TableCell>{b}</TableCell></TableRow>)}</TableBody></Table></section>
    </Page>
  );
}
