import { Writes } from '@/components/writes';
import hands from '@/content/hands.json';

type Line = number[][];
const path = (lines: Line[], cls: string) => lines.map((l, i) => <polyline key={i} className={cls} points={l.map(p => p.join()).join(' ')} />);

/** One sum by one person, and the answer Inkulator wrote in that person's hand. */
export function Hand({ of, still }: { of: number; still?: boolean }) {
  const h = hands[of], all = [...h.question, ...h.answer].flat(), x = all.map(p => p[0]), y = all.map(p => p[1]), a = Math.min(...x) - 3, b = Math.min(...y) - 3;
  const pic = <svg viewBox={`${a} ${b} ${Math.max(...x) - a + 3} ${Math.max(...y) - b + 3}`} role="img" aria-label="35 + 18 = 53, handwritten">{path(h.question, 'ink')}{path(h.answer, 'answer')}</svg>;
  return still ? <div className="drawn w-full">{pic}</div> : <Writes className="drawn">{pic}</Writes>;
}

/** A picture from the engine, drawn so that all of them share one pen width and size. */
export function Sheet({ html, scale = 1 }: { html: string; scale?: number }) {
  const [, , w] = html.match(/viewBox="([^"]+)"/)![1].split(' ').map(Number);
  return <Writes className="drawn max-w-full" style={{ width: w * scale }}><div dangerouslySetInnerHTML={{ __html: html }} /></Writes>;
}
