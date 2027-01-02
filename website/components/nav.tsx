'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BOARD, GITHUB } from '@/lib/links';

const PAGES = [['/benchmarks', 'Benchmarks'], ['/how', 'How it works'], ['/docs', 'Docs']];
const look = 'rounded-full px-2.5 py-2.5 sm:px-3 sm:py-1.5 whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-foreground';

export function Nav() {
  const now = usePathname();
  return (
    <nav aria-label="Pages" className="order-3 -mx-2.5 flex w-full overflow-x-auto text-[15px] sm:order-none sm:mx-0 sm:w-auto">
      <a href={BOARD} className={look}>Board</a>
      {PAGES.map(([href, name]) => <Link key={href} href={href} aria-current={href === now ? 'page' : undefined} className={look}>{name}</Link>)}
      <a href={GITHUB} className={look + ' hidden sm:block'}>GitHub</a>
    </nav>
  );
}
