import Link from 'next/link';
import { Apple } from '@/components/apple-note';
import { Bars } from '@/components/bars';
import { CodeTabs } from '@/components/code';
import { Drawn } from '@/components/frame';
import { LiveBoard } from '@/components/live-board';
import { Shots } from '@/components/shots';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import content from '@/content/pictures.json';
import { people, subjects, total } from '@/lib/bench';
import { FAQ, KIT } from '@/lib/content';
import { BOARD, STORE } from '@/lib/links';

const P = content.pictures, CELLS: [string, string][] = [['Equations', P.equation], ['Fractions', P.fraction], ['Limits', P.limit], ['Integrals', P.area], ['Matrices', P.matrix], ['Graphs', P.graph]];
const link = 'text-foreground underline underline-offset-4';
const Head = ({ title, children }: { title: string; children: React.ReactNode }) => <div className="mb-9 max-w-[54ch]"><h2 className="text-3xl leading-tight font-semibold sm:text-4xl">{title}</h2><p className="mt-3 text-muted-foreground">{children}</p></div>;

export default function Home() {
  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-5 sm:px-8">
      <section className="grid gap-x-16 gap-y-6 pt-10 pb-10 sm:pt-16 lg:grid-cols-[1.45fr_1fr] lg:items-end">
        <h1 className="text-[2.6rem] leading-[1.02] font-semibold sm:text-[3.4rem]">Write maths by hand. <br className="hidden sm:block" />Get the answer.</h1>
        <div>
          <p className="max-w-[44ch] text-lg text-muted-foreground">Inkulator reads your writing inside Excalidraw and tldraw, solves it, and answers in your own handwriting. Nothing leaves your device.</p>
          <div className="mt-6 flex flex-wrap gap-3"><Button asChild size="lg"><a href={STORE}>Add to Chrome</a></Button><Button asChild size="lg" variant="secondary"><a href={BOARD}>Open the board</a></Button></div>
        </div>
      </section>
      <section aria-label="Try it"><LiveBoard /></section>

      <section className="mt-28"><Head title="What it solves">Everything in <span className="text-answer">blue</span> was worked out and written by Inkulator.</Head>
        <div className="grid overflow-hidden rounded-xl border sm:grid-cols-2 lg:grid-cols-3">{CELLS.map(([t, html]) => <figure key={t} className="-mr-px -mb-px border-r border-b p-6"><Drawn html={html} className="h-40" /><figcaption className="mt-5 text-[15px] text-muted-foreground">{t}</figcaption></figure>)}</div>
      </section>

      <section className="mt-28 grid gap-x-16 gap-y-4 lg:grid-cols-[1fr_1.35fr]">
        <div><Head title={`${Math.round(total.percent)} of 100 lines read and solved correctly`}>We wrote 46 questions 160 times each, using the handwriting of {people} people the program had never seen. It counts only when the final answer is right.</Head><p className="-mt-4 text-[15px]"><Link className={link} href="/benchmarks">See the full results and how we tested</Link></p></div>
        <Bars rows={subjects} label="Questions read and answered correctly, by subject" />
      </section>

      <section className="mt-28"><Head title="Next to Apple Math Notes">Apple’s tool is good at everyday sums. Inkulator goes further into the maths you meet in class.</Head><Apple /></section>

      <section className="mt-28"><Head title="Works on the board you already use">Answers and graphs become normal shapes that you can move, export and share. One extension covers Excalidraw and tldraw, in Chrome, Edge and Brave.</Head><Shots /></section>

      <section className="mt-28 grid gap-x-16 lg:grid-cols-[1fr_1.35fr]"><Head title="Add it to your own app">One package with no dependencies. It runs in the visitor’s browser, so there is nothing to host and no key to buy. <Link className={link} href="/docs">Read the docs</Link></Head><CodeTabs list={KIT} /></section>

      <section className="mt-28 grid gap-x-16 lg:grid-cols-[1fr_1.35fr]"><Head title="Questions">There is more in <Link className={link} href="/how">How it works</Link>.</Head>
        <Accordion type="single" collapsible>{FAQ.map(([q, a]) => <AccordionItem key={q} value={q}><AccordionTrigger className="text-base">{q}</AccordionTrigger><AccordionContent className="max-w-[62ch] text-base text-muted-foreground">{a}</AccordionContent></AccordionItem>)}</Accordion>
      </section>
    </main>
  );
}
