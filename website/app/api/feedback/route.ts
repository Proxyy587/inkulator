import { LIMITS } from '@/lib/feedback';

const WINDOW = 10 * 60_000, MOST = 5, seen = new Map<string, number[]>();

/** A light brake on spam. It lives in memory, so nothing about visitors is stored. */
function tooMany(who: string) {
  const now = Date.now();
  for (const [key, times] of seen) if (now - times[times.length - 1] > WINDOW) seen.delete(key);
  const times = (seen.get(who) ?? []).filter(t => now - t < WINDOW);
  if (times.length >= MOST) return true;
  seen.set(who, [...times, now]);
  return false;
}

const no = (status: number, error: string) => Response.json({ error }, { status });
const text = (value: unknown, most: number) => typeof value === 'string' ? value.trim().slice(0, most) : '';

export async function POST(request: Request) {
  const hook = process.env.DISCORD_WEBHOOK_URL, user = process.env.DISCORD_USER_ID;
  const origin = request.headers.get('origin');
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get('host')) return no(403, 'Please send this from the website.');
  if (Number(request.headers.get('content-length') ?? 0) > 20_000) return no(413, 'That is too long.');

  let body: Record<string, unknown>;
  try { body = Object(await request.json()); } catch { return no(400, 'That did not arrive properly.'); }
  // Hidden from people, so only a bot fills it in. It is told all went well.
  if (body.website) return Response.json({ ok: true });

  const message = text(body.message, LIMITS.message), contact = text(body.contact, LIMITS.contact), page = text(body.page, 100);
  if (message.length < LIMITS.least) return no(400, 'Please write a little more.');
  if (!hook) return no(503, 'Feedback is not set up here yet.');
  if (tooMany(request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown')) return no(429, 'That is a lot of messages. Please try again in a few minutes.');

  const ping = user && /^\d{15,22}$/.test(user) ? user : null;
  const fields = [...(contact ? [{ name: 'Reply to', value: contact }] : []), ...(page ? [{ name: 'Page', value: page }] : [])];
  try {
    const sent = await fetch(hook, {
      method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        username: 'Inkulator feedback',
        content: (ping ? `<@${ping}> ` : '') + 'New feedback',
        // Only this one person can be pinged, whatever a visitor writes.
        allowed_mentions: { parse: [], users: ping ? [ping] : [] },
        embeds: [{ description: message, color: 0x2763ec, fields, timestamp: new Date().toISOString() }],
      }),
    });
    if (sent.ok) return Response.json({ ok: true });
    console.error('Feedback was not accepted by Discord:', sent.status);
  } catch { console.error('Feedback could not reach Discord.'); }
  return no(502, 'It could not be sent just now.');
}
