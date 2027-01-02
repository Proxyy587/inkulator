'use client';
import * as React from 'react';
import { ChartSpline, Grid2x2, Radical, Sigma } from 'lucide-react';
import type { Board } from '@/lib/ink';
import { colors, isDark, onTheme } from '@/lib/theme';

type Samples = Record<string, { strokes: [number, number][][]; h: number }>;
const TRY = [['quadratic', 'Equation', Radical], ['area', 'Integral', Sigma], ['parabola', 'Graph', ChartSpline], ['inverse', 'Matrix', Grid2x2]] as const;

/** A real board. It writes one example, then it is yours. */
export function LiveBoard() {
  const host = React.useRef<HTMLDivElement>(null), board = React.useRef<Board | null>(null), samples = React.useRef<Samples | null>(null);
  const [ready, setReady] = React.useState(false), [now, setNow] = React.useState('quadratic');

  const show = React.useCallback((key: string) => {
    const b = board.current, all = samples.current, el = host.current;
    if (!b || !all || !el) return;
    setNow(key);
    b.stopWriting();
    b.load([]);
    b.setCamera({ x: 0, y: 0, z: 1 });
    const keys = key === 'inverse' ? ['matrix', 'inverse'] : [key], W = el.clientWidth, H = el.clientHeight - 76;
    const wide = Math.max(...keys.flatMap(k => all[k].strokes.flat().map(p => p[0]))), high = keys.reduce((n, k) => n + all[k].h, 46 * (keys.length - 1));
    const scale = Math.min(keys.length > 1 ? .95 : 1.15, (W - 60) / (wide * 1.9), (H - 40) / high), graph = key === 'parabola' && W > 640;
    const x = Math.max(24, W * .5 - wide * scale * (graph ? 1.3 : 1));
    let y = keys.length > 1 ? (H - high * scale) / 2 : graph ? H * .12 : W > 640 ? (H - high * scale) / 2 : H * .22;
    b.write(keys.flatMap(k => { const s = all[k].strokes.map(l => l.map(([a, c]) => [a * scale + x, c * scale + y] as [number, number])); y += (all[k].h + 46) * scale; return s; }), { speed: 1.7 });
  }, []);

  React.useEffect(() => {
    let off = () => {}, dead = false;
    Promise.all([import('@/lib/ink'), import('@/content/samples.json')]).then(([{ createBoard }, s]) => {
      if (dead || !host.current) return;
      samples.current = s.default as unknown as Samples;
      const b = board.current = createBoard(host.current, { ...colors(isDark()), panel: false, wheel: false, storage: null, width: 3.4 });
      const stop = onTheme(d => b.setColors(colors(d)));
      off = () => { stop(); b.destroy(); board.current = null; };
      setReady(true);
      show('quadratic');
    });
    return () => { dead = true; off(); };
  }, [show]);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-3xl bg-background shadow-[0_1px_2px_#10203a1f,0_18px_40px_-12px_#10203a4d]">
      <div className="flex items-center justify-between gap-4 border-b p-1.5 pl-2">
        <div role="group" aria-label="Examples" className="flex gap-1">{TRY.map(([k, t, Icon]) => <button key={k} type="button" disabled={!ready} aria-pressed={now === k} onClick={() => show(k)} className="flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] text-muted-foreground transition-colors hover:text-foreground aria-pressed:text-foreground sm:h-7 aria-pressed:raised"><Icon className="hidden size-3.5 min-[480px]:block" aria-hidden="true" />{t}</button>)}</div>
        <p className="hidden pr-4 text-[13px] text-muted-foreground lg:block">A real board. Write on it.</p>
      </div>
      <div ref={host} className="relative min-h-0 flex-1 overflow-hidden" />
    </div>
  );
}
