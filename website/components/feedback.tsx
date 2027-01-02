'use client';
import * as React from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LIMITS } from '@/lib/feedback';
import { GITHUB } from '@/lib/links';

const OPEN = 'inkulator-feedback';
export const openFeedback = () => dispatchEvent(new Event(OPEN));
export const FeedbackButton = (props: React.ComponentProps<typeof Button>) => <Button type="button" aria-haspopup="dialog" {...props} onClick={openFeedback} />;

const field = 'block w-full rounded-xl border bg-background px-3 text-base outline-none transition-colors placeholder:text-muted-foreground focus:border-foreground/50 sm:text-sm';

/** One form for the whole site. Any FeedbackButton opens it. */
export function Feedback() {
  const box = React.useRef<HTMLDialogElement>(null);
  const [state, setState] = React.useState<'writing' | 'sending' | 'sent'>('writing'), [error, setError] = React.useState('');
  React.useEffect(() => {
    const open = () => { setError(''); setState(was => was === 'sent' ? 'writing' : was); if (!box.current?.open) box.current?.showModal(); box.current?.querySelector('textarea')?.focus(); };
    addEventListener(OPEN, open);
    return () => removeEventListener(OPEN, open);
  }, []);
  const close = () => box.current?.close();

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, data = Object.fromEntries(new FormData(form));
    setState('sending'); setError('');
    try {
      const r = await fetch('/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data, page: location.pathname }) });
      if (r.ok) { form.reset(); setState('sent'); return; }
      setError((await r.json().catch(() => null))?.error ?? 'It could not be sent just now.');
    } catch { setError('It could not be sent. Are you online?'); }
    setState('writing');
  }

  return (
    <dialog ref={box} aria-labelledby="feedback-title" onPointerDown={e => { if (e.target === box.current) close(); }} className="feedback m-auto w-[min(23rem,calc(100vw-1.5rem))] rounded-3xl border bg-background text-foreground">
      <div className="p-5">
        <div className="flex items-center justify-between">
          <h2 id="feedback-title" className="text-base font-medium tracking-normal">{state === 'sent' ? 'Thank you' : 'Feedback'}</h2>
          <Button type="button" variant="ghost" size="icon" aria-label="Close" className="-my-1 -mr-2 text-muted-foreground" onClick={close}><X /></Button>
        </div>
        {state === 'sent' && <p role="status" className="mt-1.5 text-sm text-muted-foreground">Your message was sent.</p>}
        <form onSubmit={send} hidden={state === 'sent'} className="mt-4">
          <textarea name="message" aria-label="Your message" required minLength={LIMITS.least} maxLength={LIMITS.message} rows={5} placeholder="What could be better?" className={field + ' resize-none py-2.5'} />
          <input name="contact" aria-label="Email or Discord name, optional" maxLength={LIMITS.contact} placeholder="Email or Discord (optional)" autoComplete="off" className={field + ' mt-2 h-10'} />
          <div hidden><input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" /></div>
          {error && <p role="alert" className="mt-3 text-[13px] text-muted-foreground">{error} You can also <a className="text-foreground underline underline-offset-3" href={GITHUB + '/issues'}>write on GitHub</a>.</p>}
          <Button type="submit" className="mt-3 w-full" disabled={state === 'sending'}>{state === 'sending' ? 'Sending' : 'Send'}</Button>
        </form>
      </div>
    </dialog>
  );
}
