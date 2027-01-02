import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Nav } from '@/components/nav';
import { Theme } from '@/components/theme';
import { GITHUB, STORE } from '@/lib/links';

/** The pen from the logo, pointing down at 512, 880. */
export const Nib = () => (
  <g strokeLinecap="round">
    <path d="M410 160H614A24 24 0 0 1 638 184V244C638 312 752 330 752 436C752 566 604 708 527 866Q512 892 497 866C420 708 272 566 272 436C272 330 386 312 386 244V184A24 24 0 0 1 410 160Z" fill="var(--nib, #10142a)" stroke="var(--background)" strokeWidth="26" paintOrder="stroke" />
    <path d="M402 398Q512 384 624 386" fill="none" stroke="#fff" strokeWidth="62" /><path d="M400 512Q510 500 626 498" fill="none" stroke="#5f92ff" strokeWidth="62" /><path d="M512 622V810" stroke="#fff" strokeWidth="22" />
  </g>
);

const Logo = () => (
  <svg viewBox="0 0 64 64" className="size-7" aria-hidden="true">
    <rect x=".5" y=".5" width="63" height="63" rx="14.5" fill="#fff" stroke="#dcdce0" />
    <g transform="scale(.0777) translate(-100 -112)" strokeLinecap="round">
      <path d="M410 160H614A24 24 0 0 1 638 184V244C638 312 752 330 752 436C752 566 604 708 527 866Q512 892 497 866C420 708 272 566 272 436C272 330 386 312 386 244V184A24 24 0 0 1 410 160Z" fill="#111114" />
      <path d="M402 398Q512 384 624 386" fill="none" stroke="#fff" strokeWidth="62" />
      <path d="M400 512Q510 500 626 498" fill="none" stroke="#5f92ff" strokeWidth="62" />
      <path d="M512 622V810" stroke="#fff" strokeWidth="22" />
    </g>
  </svg>
);

export const Top = () => (
  <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-8 gap-y-1 px-5 py-4 sm:px-8">
    <Link href="/" className="flex items-center gap-2.5 text-lg font-semibold tracking-tight"><Logo />Inkulator</Link>
    <Nav />
    <div className="ml-auto flex items-center gap-1">
      <Theme />
      <Button asChild size="sm" variant="secondary" className="ml-1 hidden sm:inline-flex"><a href={STORE}>Add to Chrome</a></Button>
    </div>
  </header>
);

export const Foot = () => (
  <footer className="mx-auto mt-28 w-full max-w-6xl px-5 pb-12 text-sm text-muted-foreground sm:px-8">
    <div className="flex flex-wrap justify-between gap-x-12 gap-y-4 pt-2">
      <p className="max-w-[62ch]">Free and open source under the MIT licence. Trained partly on the <a className="underline underline-offset-4" href="https://zenodo.org/records/50022">HWRT database</a> (ODbL 1.0), which also gave the example ink. Not affiliated with Excalidraw, tldraw or Apple.</p>
      <div className="flex gap-5"><Link className="hover:text-foreground" href="/privacy">Privacy</Link><a className="hover:text-foreground" href={GITHUB}>GitHub</a></div>
    </div>
  </footer>
);

export const Page = ({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) => (
  <main id="main" className="mx-auto w-full max-w-6xl px-5 sm:px-8">
    <div className="prose pt-12 sm:pt-16">
      <h1 className="text-4xl leading-[1.05] font-semibold sm:text-5xl">{title}</h1>
      {intro && <p className="mt-5 text-lg text-muted-foreground">{intro}</p>}
      {children}
    </div>
  </main>
);

export const Drawn = ({ html, className = '' }: { html: string; className?: string }) => <div className={`drawn ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
