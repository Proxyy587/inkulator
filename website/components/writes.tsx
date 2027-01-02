'use client';
import * as React from 'react';

/** Ink that writes itself, stroke by stroke, the first time it comes into view, and again when pointed at. */
export function Writes({ children, className, style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const box = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = box.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ink = [...el.querySelectorAll<SVGGeometryElement>('.ink, .answer:not(.dot), .curve')], len = ink.map(l => l.getTotalLength()), total = len.reduce((a, b) => a + b, 0), time = Math.min(1500, 500 + total * .7);
    let busy = false;
    const play = () => {
      if (busy || !total) return;
      busy = true;
      let at = 0;
      const all = ink.map((l, i) => { const long = len[i] / total * time, a = l.animate([{ strokeDasharray: `${len[i] + 1}`, strokeDashoffset: len[i] + 1, opacity: 0 }, { strokeDasharray: `${len[i] + 1}`, strokeDashoffset: len[i] + 1, opacity: 1, offset: .001 }, { strokeDasharray: `${len[i] + 1}`, strokeDashoffset: 0, opacity: 1 }], { duration: Math.max(40, long), delay: at, fill: 'backwards', easing: 'ease-in-out' }); at += long; return a.finished; });
      Promise.allSettled(all).then(() => { busy = false; });
    };
    const eye = new IntersectionObserver(([e]) => { if (e.isIntersecting) { eye.disconnect(); play(); } }, { threshold: .6 }), over = (e: PointerEvent) => { if (e.pointerType === 'mouse') play(); };
    eye.observe(el); el.addEventListener('pointerenter', over);
    return () => { eye.disconnect(); el.removeEventListener('pointerenter', over); };
  }, []);
  return <div ref={box} className={className} style={style}>{children}</div>;
}
