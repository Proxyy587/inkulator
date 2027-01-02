'use client';
import * as React from 'react';
import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { openFeedback } from '@/components/feedback';
import { Button } from '@/components/ui/button';
import { BOARD, COFFEE, GITHUB } from '@/lib/links';

const PAGES = [['/benchmarks', 'Benchmarks'], ['/how', 'How it works'], ['/docs', 'Docs']] as const;
const wide = 'flex h-8 items-center rounded-full px-3 whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground hover:bg-foreground/6 aria-[current=page]:bg-foreground/8 aria-[current=page]:text-foreground';
const row = 'flex h-10 items-center rounded-full px-3.5 text-sm transition-colors hover:bg-foreground/6 aria-[current=page]:bg-foreground/8';

const Items = ({ look, onPick }: { look: string; onPick?: () => void }) => {
  const now = usePathname();
  return <>
    <a href={BOARD} className={look} onClick={onPick}>Board</a>
    {PAGES.map(([href, name]) => <Link key={href} href={href} aria-current={href === now ? 'page' : undefined} className={look} onClick={onPick}>{name}</Link>)}
    <button type="button" aria-haspopup="dialog" className={look} onClick={() => { onPick?.(); openFeedback(); }}>Feedback</button>
  </>;
};

export const Nav = () => <nav aria-label="Pages" className="hidden items-center text-[13px] min-[920px]:flex"><Items look={wide} /></nav>;

/** The same pages behind one button, for narrow windows. */
export function Burger() {
  const [open, setOpen] = React.useState(false), box = React.useRef<HTMLDivElement>(null), button = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', key); };
  }, [open]);
  return (
    <div ref={box} className="min-[920px]:hidden">
      <Button ref={button} variant="ghost" size="icon" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</Button>
      <nav id="menu" aria-label="Pages" inert={!open} className={'absolute inset-x-0 top-full mt-2 grid origin-top gap-0.5 rounded-3xl glass p-2 transition-[opacity,scale] duration-150 ' + (open ? '' : 'pointer-events-none scale-[.97] opacity-0')}>
        <Items look={row} onPick={() => setOpen(false)} /><a href={GITHUB} className={row}>GitHub</a><a href={COFFEE} className={row}>Buy me a coffee</a>
      </nav>
    </div>
  );
}
