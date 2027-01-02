'use client';
import * as React from 'react';

const W = 400, H = 300, U = 40, OX = W / 2, OY = 190, LOW = -2.5, HIGH = 3.5;
const say = (n: number) => String(Math.round(n * 100) / 100).replace('-', '−');

/** A curve you can drag. Its answers follow. */
export function Curve() {
  const [c, setC] = React.useState(-1.5), svg = React.useRef<SVGSVGElement>(null), held = React.useRef(false);
  const set = (v: number) => setC(Math.max(LOW, Math.min(HIGH, Math.round(v * 4) / 4)));
  const move = (e: React.PointerEvent) => { if (!held.current || !svg.current) return; const r = svg.current.getBoundingClientRect(); set((OY - (e.clientY - r.top) / r.height * H) / U); };
  const pts = Array.from({ length: 81 }, (_, i) => { const x = -4 + i / 10; return `${OX + x * U},${OY - (x * x + c) * U}`; }).join(' '), root = c <= 0 ? Math.sqrt(-c) : null;
  return (
    <div className="flex h-full flex-col">
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="w-full flex-1 touch-none overflow-hidden select-none" onPointerMove={move} onPointerUp={() => { held.current = false; }} onPointerCancel={() => { held.current = false; }}>
        <path d={`M12 ${OY}H${W - 12}M${OX} 12V${H - 8}`} stroke="var(--input)" strokeWidth="1.5" />
        {[-4, -3, -2, -1, 1, 2, 3, 4].map(n => <text key={n} x={OX + n * U} y={OY + 18} textAnchor="middle" fontSize="13" fill="var(--muted-foreground)">{say(n)}</text>)}
        <polyline points={pts} fill="none" stroke="var(--answer)" strokeWidth="4" strokeLinejoin="round" />
        {root !== null && [root, -root].map(x => <circle key={Math.sign(x) + String(1 / x)} cx={OX + x * U} cy={OY} r="5.5" fill="var(--card)" stroke="var(--foreground)" strokeWidth="3" />)}
        <g role="slider" tabIndex={0} aria-label="Move the curve up or down" aria-orientation="vertical" aria-valuemin={LOW} aria-valuemax={HIGH} aria-valuenow={c} className="cursor-grab outline-none active:cursor-grabbing [&:focus-visible>circle:last-child]:stroke-ring"
          onPointerDown={e => { held.current = true; svg.current?.setPointerCapture(e.pointerId); }}
          onKeyDown={e => { const d = e.key === 'ArrowUp' ? .25 : e.key === 'ArrowDown' ? -.25 : 0; if (d) { e.preventDefault(); set(c + d); } }}>
          <circle cx={OX} cy={OY - c * U} r="26" fill="transparent" /><circle cx={OX} cy={OY - c * U} r="12" fill="var(--foreground)" stroke="var(--card)" strokeWidth="4" />
        </g>
      </svg>
      <p className="flex flex-wrap justify-between gap-x-4 text-lg font-medium tabular-nums" aria-live="polite"><span>y = x²{c ? ` ${c < 0 ? '−' : '+'} ${say(Math.abs(c))}` : ''}</span><span className="text-answer">{root === null ? 'Never reaches 0' : root ? `x = ±${say(root)}` : 'x = 0'}</span></p>
    </div>
  );
}
