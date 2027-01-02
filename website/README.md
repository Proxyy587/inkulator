# Inkulator website

Next.js, Tailwind and shadcn/ui. Every page is static, apart from the small route that passes feedback on.

```
npm install
npm run dev
```

**On Vercel:** import the repository, set the root directory to `website`, and deploy. The feedback form also needs `DISCORD_WEBHOOK_URL` (and `DISCORD_USER_ID` if someone should be pinged) in the project's environment variables. For local work, copy `.env.example` to `.env.local`. Keep the real link out of git. With your own domain, set `NEXT_PUBLIC_SITE_URL` to its address so link previews use it.

`lib/ink.js`, `public/app`, `public/shots`, `content/pictures.json` and `content/samples.json` are made from the engine. After changing the engine, run `npm install` in `../inkulator` once, then `npm run sync` here. `content/bench.json` is a copy of `../reader/bench/results.json`.
