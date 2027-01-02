'use client';
import Image from 'next/image';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const BOARDS = ['Excalidraw', 'tldraw'];
export const Shots = () => (
  <Tabs defaultValue={BOARDS[0]} className="gap-4">
    <TabsList aria-label="Whiteboard">{BOARDS.map(n => <TabsTrigger key={n} value={n} className="px-4">{n}</TabsTrigger>)}</TabsList>
    {BOARDS.map(n => <TabsContent key={n} value={n}>{['light', 'dark'].map(t => <Image key={t} src={`/shots/${n.toLowerCase()}-${t}.png`} width={1280} height={800} alt={`Handwritten maths solved and graphed inside ${n}`} className={'h-auto w-full rounded-xl border ' + (t === 'dark' ? 'hidden dark:block' : 'dark:hidden')} />)}</TabsContent>)}
  </Tabs>
);
