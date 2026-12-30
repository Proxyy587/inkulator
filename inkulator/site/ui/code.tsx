import * as React from 'react'; import { Check, Copy } from 'lucide-react'; import { Button } from '@/components/ui/button';
const esc = (s: string) => s.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]!), tint = (s: string) => esc(s).replace(/(^|\s)(\/\/[^\n]*|# [^\n]*)/gm, '$1<span class="c">$2</span>');
export function Code({ children }: { children: string }) {
  const [done, setDone] = React.useState(false), text = children.trim();
  const copy = async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); } catch {} };
  return <div className="relative my-4 rounded-lg border bg-card"><pre className="overflow-x-auto p-4 pr-14 font-mono text-[13.5px] leading-6"><code dangerouslySetInnerHTML={{ __html: tint(text) }} /></pre><Button variant="ghost" size="icon-sm" className="absolute top-2.5 right-2.5 bg-card text-muted-foreground" onClick={copy} aria-label={done ? 'Copied' : 'Copy code'}>{done ? <Check /> : <Copy />}</Button></div>;
}
