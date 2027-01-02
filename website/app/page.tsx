import Link from 'next/link';
import { Nib } from '@/components/frame';
import { Hand, Sheet } from '@/components/ink';
import { LiveBoard } from '@/components/live-board';
import { Shots } from '@/components/shots';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import content from '@/content/pictures.json';
import { total } from '@/lib/bench';
import { FAQ } from '@/lib/content';
import { BOARD, STORE } from '@/lib/links';

const P = content.pictures;
const link = 'whitespace-nowrap text-foreground underline decoration-1 underline-offset-4';
const wrap = 'mx-auto w-full max-w-6xl px-4 sm:px-8', big = 'text-[2.5rem] leading-[1.02] font-semibold sm:text-6xl';
const AHEAD = ['Solving for x', 'Integrals', 'Complex numbers', 'Works in Excalidraw and tldraw'], BEHIND = ['Units and currency', '3D graphs', 'Adding numbers in a column'];
const List = ({ title, items }: { title: string; items: string[] }) => <div><h3 className="text-lg font-semibold tracking-tight">{title}</h3><ul className="mt-3 grid gap-1.5 text-muted-foreground">{items.map(i => <li key={i}>{i}</li>)}</ul></div>;

export default function Home() {
  return (
    <main id="main">
      <section className={wrap + ' pt-8 text-center sm:pt-10'}>
        <h1 className="text-[clamp(2.15rem,7.4vw,5.5rem)] leading-[.98] font-semibold tracking-[-.045em]">You write the question.<br /><span className="text-answer">It writes the answer.</span></h1>
        <p className="mx-auto mt-5 max-w-[34rem] text-lg text-balance text-muted-foreground">Inkulator solves handwritten maths inside Excalidraw and tldraw. Everything stays on your device.</p>
        <div className="mt-6 mb-8 flex flex-wrap justify-center gap-2.5"><Button asChild size="lg"><a href={STORE}>Add to Chrome</a></Button><Button asChild size="lg" variant="secondary"><a href={BOARD}>Open the board</a></Button></div>
        <LiveBoard />
      </section>

      <section className="mx-auto mt-24 w-full max-w-[88rem] px-2 sm:mt-32 sm:px-4">
        <div className="night rounded-[32px] bg-night px-6 py-16 text-night-ink sm:px-14 sm:py-24">
          <h2 className={big + ' max-w-[14ch]'}>It answers in your handwriting.</h2>
          <p className="mt-5 max-w-[34rem] text-lg text-balance text-night-soft">Six people, one sum. Each 53 is built from that person’s own 5 and 3, even the zigzag one.</p>
          <div className="mt-14 grid items-center gap-x-20 gap-y-12 sm:mt-20 sm:grid-cols-2 sm:gap-y-16">{[0, 1, 2, 3, 4, 5].map(i => <Hand key={i} of={i} />)}</div>
          <p className="mt-14 text-[15px] text-night-soft">Real symbols from the HWRT database. We only placed them in a line.</p>
        </div>
      </section>

      <section className={wrap + ' mt-24 sm:mt-32'}>
        <h2 className={big + ' max-w-[16ch]'}>From fractions to matrices.</h2>
        <p className="mt-5 max-w-[34rem] text-lg text-balance text-muted-foreground">Equations, trigonometry, calculus, complex numbers and graphs too. If it can’t solve something, it tells you why.</p>
        <div className="mt-12 grid grid-cols-1 items-center justify-items-center gap-x-12 gap-y-12 sm:mt-16 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-16 lg:gap-y-16">
          <Sheet html={P.fraction} /><Sheet html={P.area} /><Sheet html={P.limit} scale={.9} /><Sheet html={P.matrix} scale={.95} /><Sheet html={P.graph} scale={.8} /><Sheet html={P.root} scale={.9} />
        </div>
      </section>

      <section className={wrap + ' mt-24 sm:mt-32'}><Shots /></section>

      <section className={wrap + ' mt-24 grid gap-x-20 gap-y-12 sm:mt-32 lg:grid-cols-[1.25fr_1fr]'}>
        <div><h2 className={big}>It gets {Math.round(total.percent)} out of 100 right.</h2>
          <p className="mt-5 max-w-[34rem] text-lg text-balance text-muted-foreground">We tested it on the handwriting of people it had never seen. The answer shows about 0.3 seconds after you write “=”. <Link className={link} href="/benchmarks">See every result</Link></p></div>
        <div className="grid content-start gap-8 lg:pt-2"><div className="grid grid-cols-2 gap-8"><List title="Ahead of Apple Math Notes" items={AHEAD} /><List title="Where Apple is ahead" items={BEHIND} /></div>
          <p className="text-[15px] text-balance text-muted-foreground">From lines typed on a Mac and Apple’s guides. Handwriting on an iPad is not tested yet. <Link className={link} href="/benchmarks#apple">How we compared</Link></p></div>
      </section>

      <section className={wrap + ' mt-24 grid gap-x-20 gap-y-8 sm:mt-32 lg:grid-cols-[1fr_1.5fr]'}>
        <h2 className={big}>Questions</h2>
        <div><Accordion type="single" collapsible>{FAQ.map(([q, a]) => <AccordionItem key={q} value={q}><AccordionTrigger className="items-center py-5 text-lg font-medium hover:no-underline">{q}</AccordionTrigger><AccordionContent className="max-w-[60ch] pb-6 text-base text-muted-foreground">{a}</AccordionContent></AccordionItem>)}</Accordion></div>
      </section>

      <section className="mt-20 overflow-hidden text-center sm:mt-28">
        <svg viewBox="0 -60 1200 310" className="h-auto w-[190%] max-w-none -translate-x-[34%] sm:w-full sm:translate-x-0" fill="none" strokeLinecap="round" aria-hidden="true">
          <path d="M-30 78C260 58 620 48 1230 62" stroke="var(--foreground)" strokeWidth="44" /><path d="M-30 176C220 160 450 152 742 152" stroke="var(--answer)" strokeWidth="44" />
          <g transform="translate(742 152) rotate(52) scale(.36) translate(-512 -872)"><Nib /></g>
        </svg>
        <div className={wrap + ' mt-10'}><h2 className={big}>Your turn.</h2><div className="mt-7 flex justify-center"><Button asChild size="lg"><a href={BOARD}>Write something</a></Button></div></div>
      </section>
    </main>
  );
}
