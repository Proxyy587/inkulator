'use client';
import * as React from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function Code({ children }: { children: string }) {
  const [done, setDone] = React.useState(false), text = children.trim();
  const copy = async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); } catch {} };
  return (
    <div className="relative my-4 min-w-0 rounded-3xl border bg-card">
      <pre className="overflow-x-auto px-6 py-5 pr-16 font-mono text-[13px] leading-6"><code>{text}</code></pre>
      <Button variant="ghost" size="icon" className="absolute top-3 right-3 bg-card text-muted-foreground" onClick={copy} aria-label={done ? 'Copied' : 'Copy code'}>{done ? <Check /> : <Copy />}</Button>
    </div>
  );
}

export const CodeTabs = ({ list }: { list: { name: string; code: string; note: string }[] }) => (
  <Tabs defaultValue={list[0].name} className="min-w-0 gap-1">
    <div className="-m-1 overflow-x-auto overflow-y-hidden p-1"><TabsList aria-label="Your whiteboard">{list.map(k => <TabsTrigger key={k.name} value={k.name} className="px-3">{k.name}</TabsTrigger>)}</TabsList></div>
    {list.map(k => <TabsContent key={k.name} value={k.name} className="min-w-0"><Code>{k.code}</Code><p className="text-[15px] text-muted-foreground">{k.note}</p></TabsContent>)}
  </Tabs>
);
