'use client';
import * as React from 'react';

/** The menu's glass pill: wide at the top of the page, small once you scroll. */
export function Bar({ children }: { children: React.ReactNode }) {
  const [small, setSmall] = React.useState(false);
  React.useEffect(() => {
    const look = () => setSmall(was => scrollY > (was ? 8 : 24));
    look();
    addEventListener('scroll', look, { passive: true });
    return () => removeEventListener('scroll', look);
  }, []);
  return <header data-small={small || undefined} className="bar glass pointer-events-auto relative mx-auto flex items-center justify-between gap-2 rounded-full">{children}</header>;
}
