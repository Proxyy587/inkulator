# Inkulator website

Next.js, Tailwind and shadcn/ui. Every page is static.

```
npm install
npm run dev
```

**On Vercel:** import the repository, set the root directory to `website`, and deploy. Nothing else needs setting. With your own domain, set `NEXT_PUBLIC_SITE_URL` to its address so link previews use it.

`lib/ink.js`, `public/app`, `public/shots`, `content/pictures.json` and `content/samples.json` are made from the engine. After changing the engine, run `npm install` in `../inkulator` once, then `npm run sync` here. `content/bench.json` is a copy of `../reader/bench/results.json`.
