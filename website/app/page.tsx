import { ArrowRight, Brackets, Check, Coffee, Divide, Equal, MessageCircle, PenLine, Radical } from 'lucide-react';
import Link from 'next/link';
import { wide } from '@/components/frame';
import { Art } from '@/components/art';
import { Curve } from '@/components/curve';
import { Sheet } from '@/components/ink';
import { Chrome } from '@/components/marks';
import { People } from '@/components/people';
import { LiveBoard } from '@/components/live-board';
import { Shots } from '@/components/shots';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import content from '@/content/pictures.json';
import { total } from '@/lib/bench';
import { FAQ } from '@/lib/content';
import { FeedbackButton } from '@/components/feedback';
import { BOARD, COFFEE, STORE } from '@/lib/links';

const P = content.pictures, gap = ' mt-20 sm:mt-24', h2 = 'text-2xl leading-tight font-medium', grey = 'text-muted-foreground';
const link = 'whitespace-nowrap text-foreground underline decoration-input underline-offset-4 transition-colors hover:decoration-foreground';
const AHEAD = ['Solving for x', 'Integrals', 'Complex numbers', 'Works in Excalidraw and tldraw'], BEHIND = ['Units and currency', '3D graphs', 'Adding numbers in a column'];
const FACTS = [['cloud', 'Works offline', 'It all runs in the page.'], ['lock', 'No account', 'Nothing to sign up for.'], ['tag', 'Free', 'And open source.'], ['mouse', 'Pen, finger or mouse', 'Use what you have.']] as const;
const Integral = () => <span className="font-serif text-lg leading-none italic" aria-hidden="true">∫</span>;
const KINDS: [React.ComponentType<{ className?: string; strokeWidth?: number }>, string, string, string, number][] = [
  [Divide, 'Fractions', 'Exact, not rounded', P.fraction, .8], [Integral, 'Integrals', 'With or without limits', P.area, .74], [Equal, 'Equations', 'Solved for x', P.equation, .53],
  [Brackets, 'Matrices', 'Name one, then use it', P.matrix, .5], [ArrowRight, 'Limits', 'Even where the top and bottom are 0', P.limit, .64], [Radical, 'Roots and powers', 'Mixed in one line', P.root, .66],
];
const List = ({ title, items }: { title: string; items: string[] }) => <div><h3 className="font-medium">{title}</h3><ul className={'mt-3 grid gap-2 ' + grey}>{items.map(i => <li key={i} className="flex gap-2"><Check className="mt-1 size-3.5 shrink-0" aria-hidden="true" />{i}</li>)}</ul></div>;

export default function Home() {
  return (
    <main id="main">
      <section className={wide + ' pt-11 text-center sm:pt-12'}>
        <h1 className="mx-auto max-w-[12em] text-[clamp(2.25rem,7vw,3.75rem)] leading-[1.05] font-medium tracking-[-.045em]">Handwritten maths that solves itself</h1>
        <p className={'mx-auto mt-4 max-w-[28rem] text-base ' + grey}>Write 3x + 5 = 20 on Excalidraw or tldraw. Inkulator writes x = 5 beside it, in your handwriting.</p>
        <div className="mx-auto mt-6 flex flex-wrap justify-center gap-2"><Button asChild size="xl" variant="brand"><a href={STORE}><Chrome className="size-4" />Add to Chrome</a></Button><Button asChild size="xl" variant="secondary"><a href={BOARD}><PenLine className="size-4" aria-hidden="true" />Try the board</a></Button></div>
      </section>
      <section className={wide + ' mt-8'}>
        <div className="relative aspect-[900/1500] overflow-hidden rounded-3xl min-[480px]:aspect-[1200/1180] sm:rounded-3xl lg:aspect-[2000/1000]">
          <div className="absolute inset-0 min-[480px]:hidden"><Art first name="herom" w={900} h={1500} sizes="(min-width: 1184px) 1120px, 95vw" className="size-full object-cover" /></div>
          <div className="absolute inset-0 hidden min-[480px]:block lg:hidden"><Art first name="heros" w={1200} h={1180} sizes="(min-width: 1184px) 1120px, 95vw" className="size-full object-cover" /></div>
          <div className="absolute inset-0 hidden lg:block"><Art first name="hero" w={2000} h={1000} sizes="(min-width: 1184px) 1120px, 95vw" className="size-full object-cover" /></div>
          <div className="absolute inset-x-2.5 top-[17.5%] bottom-2.5 min-[480px]:inset-x-3 min-[480px]:top-[23.5%] min-[480px]:bottom-3 lg:inset-x-[11%] lg:top-[4%] lg:bottom-[4%]"><LiveBoard /></div>
          <div className="pointer-events-none absolute inset-0 [clip-path:inset(0_0_70%_60%)] min-[480px]:hidden"><Art first cut name="herom" w={900} h={1500} sizes="(min-width: 1184px) 1120px, 95vw" className="size-full object-cover" /></div>
          <div className="pointer-events-none absolute inset-0 [clip-path:inset(0_0_60%_65%)] hidden min-[480px]:block lg:hidden"><Art first cut name="heros" w={1200} h={1180} sizes="(min-width: 1184px) 1120px, 95vw" className="size-full object-cover" /></div>
          <div className="pointer-events-none absolute inset-0 [clip-path:inset(0_0_45%_80%)] hidden lg:block"><Art first cut name="hero" w={2000} h={1000} sizes="(min-width: 1184px) 1120px, 94vw" className="size-full object-cover" /></div>
        </div>
      </section>

      <section className={wide + gap}>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">{FACTS.map(([art, t, more]) => <li key={art} className="group"><div className="overflow-hidden rounded-3xl"><Art name={art} w={720} h={720} sizes="(min-width: 1024px) 265px, 46vw" className="h-auto w-full transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-[1.06] group-hover:-rotate-3 motion-reduce:transition-none" /></div><h2 className="mt-3.5 text-[15px] font-medium tracking-normal">{t}</h2><p className={'text-sm ' + grey}>{more}</p></li>)}</ul>
      </section>

      <section className={wide + gap + ' grid gap-3 sm:gap-5 lg:grid-cols-[1.45fr_1fr]'}>
        <div className="flex flex-col rounded-3xl border bg-card p-6 sm:p-8"><h2 className={h2}>It answers in your handwriting</h2><p className={'mt-2 max-w-[30rem] ' + grey}>Pick a person. The blue 53 is built from their own 5 and 3, even the zigzag one.</p><People /></div>
        <div className="flex flex-col rounded-3xl border bg-card p-6 sm:p-8"><h2 className={h2}>Graphs you can drag</h2><p className={'mt-2 mb-4 ' + grey}>Pull the black dot up or down.</p><Curve /></div>
      </section>

      <section className={wide + gap}>
        <h2 className={h2}>What it solves</h2>
        <ul className="mt-7 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">{KINDS.map(([Icon, name, more, html, scale]) => (
          <li key={name}>
            <div className="grid aspect-[4/3] grid-cols-[minmax(0,1fr)] place-items-center rounded-3xl border bg-card p-5"><Sheet html={html} scale={scale} /></div>
            <div className="mt-3.5 flex items-center gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full border"><Icon className="size-4" strokeWidth={1.75} /></span><div className="leading-snug"><h3 className="text-sm font-medium tracking-normal">{name}</h3><p className={'text-[13px] ' + grey}>{more}</p></div></div>
          </li>))}</ul>
      </section>

      <section className={wide + gap}><Shots /></section>

      <section className={wide + gap + ' grid gap-x-20 gap-y-10 lg:grid-cols-[1fr_32rem]'}>
        <div><h2 className={h2}>Right {Math.round(total.percent)} times out of 100</h2><p className={'mt-2 max-w-[28rem] ' + grey}>Tested on the handwriting of people it had never seen. The answer shows about 0.3 seconds after you write “=”. <Link className={link} href="/benchmarks">See every result</Link></p></div>
        <div><div className="grid grid-cols-2 gap-8"><List title="Ahead of Apple Math Notes" items={AHEAD} /><List title="Where Apple is ahead" items={BEHIND} /></div>
          <p className={'mt-6 text-[13px] ' + grey}>From lines typed on a Mac and Apple’s guides. Handwriting on an iPad is not tested yet. <Link className={link} href="/benchmarks#apple">How we compared</Link></p></div>
      </section>

      <section className={wide + gap + ' grid gap-x-20 gap-y-6 lg:grid-cols-[18rem_1fr]'}>
        <div><h2 className={h2}>Questions</h2><p className={'mt-2 ' + grey}>Found a problem, or have an idea?</p><FeedbackButton variant="secondary" className="mt-4"><MessageCircle aria-hidden="true" />Send feedback</FeedbackButton></div>
        <Accordion type="single" collapsible className="lg:-mt-3">{FAQ.map(([q, a]) => <AccordionItem key={q} value={q}><AccordionTrigger className="items-center py-3.5 text-[15px] font-normal hover:no-underline">{q}</AccordionTrigger><AccordionContent className={'max-w-[62ch] pb-5 text-[15px] ' + grey}>{a}</AccordionContent></AccordionItem>)}</Accordion>
      </section>

      <section className={wide + gap}>
        <div className="relative flex flex-col gap-7 sm:block">
          <div className="sm:absolute sm:top-8 sm:left-8 lg:top-10 lg:left-10 sm:z-10 sm:px-0"><h2 className="text-[clamp(1.9rem,4vw,2.75rem)] leading-none font-medium tracking-[-.045em]">Your turn</h2><div className="mt-5 flex flex-wrap gap-2"><Button asChild size="xl" variant="brand"><a href={STORE}><Chrome className="size-4" />Add to Chrome</a></Button><Button asChild size="xl" variant="secondary"><a href={COFFEE}><Coffee className="size-4" />Buy me a coffee</a></Button></div></div>
          <div className="h-72 overflow-hidden rounded-3xl sm:aspect-[2000/774] sm:h-auto sm:rounded-3xl"><Art name="end" w={2000} h={774} sizes="(min-width: 1184px) 1120px, 180vw" className="size-full object-cover object-[78%_50%]" /></div>
        </div>
      </section>
    </main>
  );
}
