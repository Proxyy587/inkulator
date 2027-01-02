'use client';
import * as React from 'react';
import { Button } from '@/components/ui/button';
import type { Board } from '@/lib/ink';
import { colors, isDark, onTheme } from '@/lib/theme';

const say = (v: number) => v > .995 ? '99%+' : v < .01 ? '<1%' : Math.round(v * 100) + '%';

/** Draw one symbol and see what the model thinks. */
export function SymbolPad() {
  const host = React.useRef<HTMLDivElement>(null), board = React.useRef<Board | null>(null), [list, setList] = React.useState<{ label: string; confidence: number }[]>([]);
  React.useEffect(() => {
    let off = () => {}, dead = false;
    import('@/lib/ink').then(({ createBoard, createReader }) => {
      if (dead || !host.current) return;
      const reader = createReader(), b = board.current = createBoard(host.current, { ...colors(isDark()), toolbar: false, panel: false, wheel: false, on: false, storage: null, width: 5 });
      b.onChange(() => setList(b.ink.length ? reader.classify(b.ink.map(s => s.points)).slice(0, 4) : []));
      const stop = onTheme(d => b.setColors(colors(d)));
      off = () => { stop(); b.destroy(); };
    });
    return () => { dead = true; off(); };
  }, []);
  return (
    <div className="my-5 grid items-center gap-7 sm:grid-cols-[240px_1fr]">
      <div><div ref={host} className="h-60 overflow-hidden rounded-3xl border bg-card" /><Button variant="secondary" size="sm" className="mt-3" disabled={!list.length} onClick={() => board.current?.clear()}>Clear</Button></div>
      <div aria-live="polite" className="grid gap-2.5">
        {!list.length && <span className="text-muted-foreground">Draw one symbol in the box: a digit, a letter, +, ∫, √ or π.</span>}
        {list.map(g => <div key={g.label} className="grid grid-cols-[36px_1fr_52px] items-center gap-3"><b className="text-center text-2xl font-medium">{g.label}</b><span className="h-1.5 overflow-hidden rounded-full bg-muted"><i className="block h-full origin-left bg-answer" style={{ transform: `scaleX(${g.confidence})` }} /></span><span className="text-sm text-muted-foreground">{say(g.confidence)}</span></div>)}
      </div>
    </div>
  );
}
