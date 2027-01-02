import { Coffee } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Bar } from '@/components/bar';
import { FeedbackButton } from '@/components/feedback';
import { Chrome } from '@/components/marks';
import { Burger, Nav } from '@/components/nav';
import { Theme } from '@/components/theme';
import { COFFEE, GITHUB, STORE } from '@/lib/links';

export const Logo = ({ className = 'size-6' }: { className?: string }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <rect x=".5" y=".5" width="63" height="63" rx="14.5" fill="#fff" stroke="#e4e4e4" />
    <g transform="scale(.0777) translate(-100 -112)" strokeLinecap="round">
      <path d="M410 160H614A24 24 0 0 1 638 184V244C638 312 752 330 752 436C752 566 604 708 527 866Q512 892 497 866C420 708 272 566 272 436C272 330 386 312 386 244V184A24 24 0 0 1 410 160Z" fill="#111114" />
      <path d="M402 398Q512 384 624 386" fill="none" stroke="#fff" strokeWidth="62" />
      <path d="M400 512Q510 500 626 498" fill="none" stroke="#5f92ff" strokeWidth="62" />
      <path d="M512 622V810" stroke="#fff" strokeWidth="22" />
    </g>
  </svg>
);

/** The one column. Everything on every page lines up with it. */
export const wide = 'mx-auto w-full max-w-[1184px] px-4 sm:px-8';
export const Top = () => (
  <div className={wide + ' pointer-events-none sticky top-3 z-40 mt-3 h-12'}>
    <Bar>
      <Link href="/" aria-label="Inkulator" className="flex h-11 items-center text-sm font-medium"><Logo className="size-6 shrink-0" /><span className="name">Inkulator</span></Link>
      <Nav />
      <div className="flex items-center gap-0.5">
        <FeedbackButton variant="ghost" size="sm" className="hidden font-normal text-muted-foreground min-[600px]:max-[919px]:inline-flex">Feedback</FeedbackButton>
        <Button asChild variant="ghost" size="icon" className="text-muted-foreground max-[420px]:hidden"><a href={COFFEE} aria-label="Buy me a coffee" title="Buy me a coffee"><Coffee /></a></Button>
        <Theme />
        <Burger />
        <Button asChild variant="brand" size="sm" className="ml-1"><a href={STORE} aria-label="Add to Chrome"><Chrome className="size-4" /><span className="max-[359px]:hidden"><span className="max-[420px]:hidden">Add to </span>Chrome</span></a></Button>
      </div>
    </Bar>
  </div>
);

export const Foot = () => (
  <footer className={wide + ' mt-28 pb-10 text-[13px] text-muted-foreground'}>
    <div className="flex flex-wrap justify-between gap-x-12 gap-y-4 border-t pt-6">
      <p className="max-w-[68ch]">Free and open source under the MIT licence. Trained partly on the <a className="underline underline-offset-3" href="https://zenodo.org/records/50022">HWRT database</a> (ODbL 1.0), which also gave the example ink. Not affiliated with Excalidraw, tldraw or Apple.</p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2"><a className="inline-flex items-center gap-1.5 hover:text-foreground" href={COFFEE}><Coffee className="size-3.5" aria-hidden />Buy me a coffee</a><FeedbackButton variant="link" className="h-auto p-0 text-[13px] font-normal text-muted-foreground hover:text-foreground hover:no-underline">Feedback</FeedbackButton><Link className="hover:text-foreground" href="/privacy">Privacy</Link><a className="hover:text-foreground" href={GITHUB}>GitHub</a></div>
    </div>
  </footer>
);

export const Page = ({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) => (
  <main id="main" className={wide}>
    <div className="prose pt-14 sm:pt-20">
      <h1 className="text-3xl leading-[1.15] font-medium sm:text-4xl">{title}</h1>
      {intro && <p className="mt-4 text-base text-muted-foreground">{intro}</p>}
      {children}
    </div>
  </main>
);

export const Drawn = ({ html, className = '' }: { html: string; className?: string }) => <div className={`drawn ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
