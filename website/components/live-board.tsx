'use client';
import * as React from 'react';
import { Button } from '@/components/ui/button';
import type { Board } from '@/lib/ink';
import { colors, isDark, onTheme } from '@/lib/theme';

type Samples = Record<string, { strokes: [number, number][][]; h: number }>;
const TRY = [['quadratic', 'An equation'], ['area', 'An integral'], ['parabola', 'A graph'], ['inverse', 'A matrix']];

/** A real board. It writes one example, then it is yours. */
export function LiveBoard() {
  const host = React.useRef<HTMLDivElement>(null), board = React.useRef<Board | null>(null), samples = React.useRef<Samples | null>(null);
  const [ready, setReady] = React.useState(false);

  const show = React.useCallback((key: string) => {
    const b = board.current, all = samples.current, el = host.current;
    if (!b || !all || !el) return;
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
    <div>
      <div ref={host} className="relative h-[clamp(320px,44svh,520px)] overflow-hidden rounded-[28px] bg-card" />
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <span className="w-full text-center text-[15px] text-muted-foreground sm:mr-2 sm:w-auto">Write on it, or see one solved:</span>
        {TRY.map(([k, t]) => <Button key={k} variant="secondary" size="sm" disabled={!ready} onClick={() => show(k)}>{t}</Button>)}
      </div>
    </div>
  );
}
