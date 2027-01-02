'use client';
import * as React from 'react';
import { Hand } from '@/components/ink';

/** Pick a person and watch the same sum get answered in their hand. */
export function People() {
  const [who, setWho] = React.useState(0);
  return (
    <div className="flex h-full flex-col">
      <div className="grid flex-1 place-items-center py-10 sm:py-12"><div className="bold w-full max-w-[34rem]"><Hand key={who} of={who} /></div></div>
      <div role="group" aria-label="Choose a person" className="grid grid-cols-3 gap-2 sm:grid-cols-6">{[0, 1, 2, 3, 4, 5].map(i => <button key={i} type="button" aria-label={`Person ${i + 1}`} aria-pressed={who === i} onClick={() => setWho(i)} className="still grid h-9 place-items-center rounded-full border bg-background px-3.5 transition-[border-color,transform] duration-150 hover:border-input active:scale-95 aria-pressed:border-foreground"><Hand of={i} still /></button>)}</div>
    </div>
  );
}
