'use client';
import * as React from 'react';
import { BookOpen, ChartNoAxesColumn, Lightbulb, Menu, PenLine, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Github } from '@/components/marks';
import { Button } from '@/components/ui/button';
import { BOARD, GITHUB } from '@/lib/links';

const PAGES = [['/benchmarks', 'Benchmarks', ChartNoAxesColumn], ['/how', 'How it works', Lightbulb], ['/docs', 'Docs', BookOpen]] as const;
const wide = 'flex h-8 items-center gap-1.5 rounded-full px-2.5 whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground hover:bg-foreground/6 aria-[current=page]:bg-foreground/8 aria-[current=page]:text-foreground [&>svg]:size-[15px]';
const row = 'flex h-10 items-center gap-2.5 rounded-full px-3.5 text-sm transition-colors hover:bg-foreground/6 aria-[current=page]:bg-foreground/8 [&>svg]:size-4 [&>svg]:text-muted-foreground';

const Items = ({ look, onPick }: { look: string; onPick?: () => void }) => {
  const now = usePathname();
  return <>
    <a href={BOARD} className={look} onClick={onPick}><PenLine aria-hidden="true" />Board</a>
    {PAGES.map(([href, name, Icon]) => <Link key={href} href={href} aria-current={href === now ? 'page' : undefined} className={look} onClick={onPick}><Icon aria-hidden="true" />{name}</Link>)}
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
        <Items look={row} onPick={() => setOpen(false)} /><a href={GITHUB} className={row}><Github />GitHub</a>
      </nav>
    </div>
  );
}
