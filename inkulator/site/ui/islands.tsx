// The parts of the site that react to clicks. Everything else is plain HTML.
import { GET } from '@/link';
import * as React from 'react'; import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button'; import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'; import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'; import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Code } from '@/code'; import { FAQ, KIT, EXAMPLES } from '@/content';

export const Theme = () => <Button variant="ghost" size="icon" className="text-muted-foreground" aria-label="Switch between light and dark" onClick={() => (window as any).flipTheme?.()}><Moon className="dark:hidden" /><Sun className="hidden dark:block" /></Button>;

export const Shots = () => <Tabs defaultValue="Excalidraw" className="gap-4">
  <TabsList aria-label="Whiteboard">{['Excalidraw', 'tldraw'].map(n => <TabsTrigger key={n} value={n} className="px-4">{n}</TabsTrigger>)}</TabsList>
  {['Excalidraw', 'tldraw'].map(n => <TabsContent key={n} value={n}>{['light', 'dark'].map(t => <img key={t} src={`shots/${n.toLowerCase()}-${t}.png`} width={1280} height={800} loading="lazy" alt={`Handwritten maths solved and graphed inside ${n}`} className={'h-auto w-full rounded-xl border ' + (t === 'dark' ? 'hidden dark:block' : 'dark:hidden')} />)}</TabsContent>)}
</Tabs>;

export const Kit = () => <Tabs defaultValue={KIT[0].name} className="gap-1"><div className="overflow-x-auto"><TabsList aria-label="Your whiteboard">{KIT.map(k => <TabsTrigger key={k.name} value={k.name} className="px-3">{k.name}</TabsTrigger>)}</TabsList></div>
  {KIT.map(k => <TabsContent key={k.name} value={k.name}><Code>{k.code}</Code><p className="text-muted-foreground">{k.note}</p></TabsContent>)}</Tabs>;

export const Faq = () => <Accordion type="single" collapsible className="w-full">{FAQ.map(([q, a]) => <AccordionItem key={q} value={q}><AccordionTrigger className="py-5 text-[17px] hover:no-underline">{q}</AccordionTrigger><AccordionContent className="max-w-[60ch] pb-5 text-base text-muted-foreground">{a}</AccordionContent></AccordionItem>)}</Accordion>;

export const Snippet = ({ text }: { text: string }) => <Code>{text}</Code>;

const BOARDS = [['own', 'Our board'], ['excalidraw', 'Excalidraw'], ['tldraw', 'tldraw']] as const;
/** Each whiteboard lives in its own frame, so it keeps your drawing while you look at another one. */
export function Deck({ local }: { local: boolean }) {
  const [now, setNow] = React.useState<string>('own'), [seen, setSeen] = React.useState<string[]>([]), frames = React.useRef<Record<string, HTMLIFrameElement | null>>({});
  const show = (id: string) => { setNow(id); setSeen(s => s.includes(id) ? s : [...s, id]); history.replaceState(null, '', '#' + id); };
  React.useEffect(() => { const go = () => { const id = location.hash.slice(1); show(BOARDS.some(b => b[0] === id) ? id : 'own'); }; go(); addEventListener('hashchange', go); return () => removeEventListener('hashchange', go); }, []);
  const missing = !local && now === 'tldraw';
  return <div className="flex min-h-0 flex-1 flex-col">
    <div className="flex flex-wrap items-center gap-3 border-b px-4 py-2.5 sm:px-6"><Tabs value={now} onValueChange={show}><TabsList aria-label="Whiteboard">{BOARDS.map(([id, t]) => <TabsTrigger key={id} value={id} className="px-3">{t}</TabsTrigger>)}</TabsList></Tabs>
      {!missing && <NativeSelect className="deck-example" aria-label="Write an example on the board" value="" onChange={e => (frames.current[now]?.contentWindow as any)?.writeExample?.(e.target.value)}><NativeSelectOption value="">Write an example</NativeSelectOption>{EXAMPLES.map(([k, t]) => <NativeSelectOption key={k} value={k}>{t}</NativeSelectOption>)}</NativeSelect>}
      {now === 'own' && <Button asChild variant="ghost" size="sm" className="text-[15px] text-muted-foreground sm:ml-auto"><a href="board.html">Full screen</a></Button>}</div>
    <div className="relative min-h-0 flex-1">{BOARDS.map(([id, t]) => seen.includes(id) && (local || id !== 'tldraw') && <iframe key={id} ref={f => { frames.current[id] = f; }} src={`boards/${id}.html`} title={t + ' whiteboard'} allow="clipboard-read; clipboard-write" className={'absolute inset-0 h-full w-full border-0 ' + (id === now ? '' : 'invisible')} />)}
      {missing && <div className="grid h-full place-content-center gap-4 p-6 text-center"><p className="max-w-[44ch] text-muted-foreground">tldraw needs a licence to run on other websites, so use the real tldraw.com with the extension.</p><Button asChild className="mx-auto"><a href={GET}>Get the extension</a></Button></div>}</div>
  </div>;
}
