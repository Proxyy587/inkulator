'use client';
import * as React from 'react';
import { Button } from '@/components/ui/button';
import type { Board } from '@/lib/ink';
import { colors, isDark, onTheme } from '@/lib/theme';

type Samples = Record<string, { strokes: [number, number][][]; h: number }>;
const TRY = [['quadratic', 'x² − 5x + 6 = 0'], ['area', '∫ x² dx'], ['parabola', 'y = x² − 3'], ['limit', 'lim sin(x)/x'], ['fraction', '1/2 + 1/3'], ['inverse', 'A⁻¹']];

/** A real board. It writes one example, then it is yours. */
export function LiveBoard() {
  const host = React.useRef<HTMLDivElement>(null), board = React.useRef<Board | null>(null), samples = React.useRef<Samples | null>(null);
  const [ready, setReady] = React.useState(false);

  const show = React.useCallback((key: string) => {
    const b = board.current, all = samples.current, el = host.current;
    if (!b || !all || !el) return;
    b.stopWriting();
    b.load([]);
    const keys = key === 'inverse' ? ['matrix', 'inverse'] : [key], z = b.camera.z;
    const wide = Math.max(...keys.flatMap(k => all[k].strokes.flat().map(p => p[0]))), scale = Math.min(1.15, (el.clientWidth / z - 60) / (wide * 1.9));
    let y = (el.clientHeight / z) * (keys.length > 1 ? .16 : .3) + b.camera.y;
    const x = Math.max(30, (el.clientWidth / z) * .5 - wide * scale) + b.camera.x;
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
      <div ref={host} className="relative h-[400px] overflow-hidden rounded-xl border bg-card sm:h-[500px]" />
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-[15px] text-muted-foreground">Write on it, or try</span>
        {TRY.map(([k, t]) => <Button key={k} variant="secondary" size="sm" disabled={!ready} onClick={() => show(k)}>{t}</Button>)}
        <Button variant="ghost" size="sm" disabled={!ready} className="text-muted-foreground" onClick={() => { board.current?.stopWriting(); board.current?.clear(); }}>Clear</Button>
      </div>
    </div>
  );
}
