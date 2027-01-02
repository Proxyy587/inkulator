import type { Metadata } from 'next';
import { Features, Typed } from '@/components/apple-table';
import { Bars } from '@/components/bars';
import { Page } from '@/components/frame';
import { everyQuestion, people, realInk, subjects, symbols, total } from '@/lib/bench';
import { GITHUB } from '@/lib/links';

export const metadata: Metadata = { title: 'Benchmarks', description: 'How often Inkulator reads and solves handwritten maths correctly, how we measured it, and how it compares with Apple Math Notes.' };

const Number_ = ({ big, children }: { big: string; children: string }) => <div><dt className="text-4xl font-semibold tracking-tight">{big}</dt><dd className="mt-1 text-[15px] text-muted-foreground">{children}</dd></div>;

export default function Benchmarks() {
  return (
    <Page title="Benchmarks" intro="How often it gets handwriting right, where it struggles, and how we measured it. Tested on 2 January 2027.">
      <dl className="mt-10 grid gap-8 border-y py-8 sm:grid-cols-3">
        <Number_ big={total.percent.toFixed(1) + '%'}>of whole questions read and answered correctly</Number_>
        <Number_ big={symbols.right.toFixed(1) + '%'}>of single symbols named correctly at the first guess</Number_>
        <Number_ big="0.3 s">from lifting the pen after “=” to seeing the answer, on an Apple M4</Number_>
      </dl>
      <section id="subjects"><h2>By subject</h2><p>A question counts only when the answer is exactly right. One wrong symbol usually spoils the whole line.</p><div className="mt-6"><Bars rows={subjects} label="By subject" /></div><p className="mt-5">Matrices and long sums are the weakest, because they have the most small symbols to get right at once.</p></section>
      <section id="questions"><h2>Every question</h2><p>All {everyQuestion.length} questions are listed here, best first. Each was written 160 times.</p><details className="mt-4"><summary className="w-fit cursor-pointer rounded-full bg-secondary px-5 py-2 text-[15px] font-medium">Show all {everyQuestion.length}</summary><div className="mt-5"><Bars rows={everyQuestion} label="Every question" /></div></details></section>
      <section id="method"><h2>How we measured it</h2>
        <p>We took real pen strokes by {people} people from the public HWRT database. None of them were used to train the models tested here. A small program then laid their symbols out as whole questions, with uneven sizes and spacing.</p>
        <p>This is harder than your writing in one way: each symbol in a line comes from a different person. It is easier in another: a program placed the symbols, and real pages can be messier. About {realInk}% of the symbols are real ink. The rest were drawn by our program, because the database has no sample of them.</p>
        <p>For single symbols we used {symbols.samples.toLocaleString('en')} samples of {symbols.labels} different symbols. The right one was among the top three guesses {symbols.top3.toFixed(1)}% of the time.</p>
        <p>The version you use was trained on more people than the versions tested here. You can read the <a href={`${GITHUB}/tree/main/reader/bench`}>test code</a> on GitHub.</p></section>
      <section id="speed"><h2>Speed</h2><p>We wrote eight lines on our own board, Excalidraw and tldraw in a real browser, on an Apple M4 Mac. After “=” the answer showed in about 0.3 seconds. Lines without a final “=”, such as 3x + 5 = 20, took 0.4 to 0.6 seconds, because it waits a moment in case you are still writing. Most of that is the wait. The reading and solving itself takes roughly 6 to 17 thousandths of a second.</p></section>
      <section id="apple"><h2>Next to Apple Math Notes</h2>
        <p>We typed nine lines into Apple Notes on a Mac with macOS 26.6.2, and gave the same lines to Inkulator’s solver. This compares the maths only, not the reading of handwriting.</p>
        <div className="my-6"><Typed /></div>
        <p>A tenth line, 4 + d/dt(t³), is left out because Apple read the letters as units. We did not test its limits, sums or matrices.</p>
        <h3>What each one covers</h3><div className="my-4"><Features /></div>
        <p>The Apple column uses our test and Apple’s guides to <a href="https://support.apple.com/guide/ipad/solve-math-with-math-notes-ipadeb38d0f8/ipados">maths</a> and <a href="https://support.apple.com/guide/ipad/work-with-graphs-in-math-notes-ipad7dfe4006/ipados">graphs</a> on iPad.</p>
        <h3>What we have not measured</h3><p>Handwriting in Math Notes on an iPad. That is the fairest test of reading, and it needs a real iPad and pencil. Until it is done, we don’t claim to read handwriting better than Apple.</p></section>
    </Page>
  );
}
