'use client';
import Image, { type StaticImageData } from 'next/image';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import excalidrawDark from '@/public/shots/excalidraw-dark.png';
import excalidrawLight from '@/public/shots/excalidraw-light.png';
import tldrawDark from '@/public/shots/tldraw-dark.png';
import tldrawLight from '@/public/shots/tldraw-light.png';

const BOARDS = ['Excalidraw', 'tldraw'], SHOTS: Record<string, StaticImageData> = { 'Excalidraw-light': excalidrawLight, 'Excalidraw-dark': excalidrawDark, 'tldraw-light': tldrawLight, 'tldraw-dark': tldrawDark };
export const Shots = () => (
  <Tabs defaultValue={BOARDS[0]} className="gap-6">
    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
      <div><h2 className="text-2xl leading-tight font-medium">On the board you already use</h2><p className="mt-2 max-w-[30rem] text-muted-foreground">Answers and graphs are normal shapes. Move them, export them, share them.</p></div>
      <TabsList aria-label="Whiteboard">{BOARDS.map(n => <TabsTrigger key={n} value={n} className="px-3.5">{n}</TabsTrigger>)}</TabsList>
    </div>
    {BOARDS.map(n => <TabsContent key={n} value={n} className="overflow-hidden rounded-3xl border">{['light', 'dark'].map(t => <Image key={t} src={SHOTS[`${n}-${t}`]} sizes="(min-width: 1120px) 1056px, 94vw" alt={`Handwritten maths solved and graphed inside ${n}`} className={'h-auto w-full ' + (t === 'dark' ? 'hidden dark:block' : 'dark:hidden')} />)}</TabsContent>)}
  </Tabs>
);
