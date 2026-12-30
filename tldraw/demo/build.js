// Builds the test whiteboard into demo/out, for use on this computer only (see the licence note in README.md).
import { build } from 'esbuild'; import { cpSync, rmSync, mkdirSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname, out = here + 'out/', assets = here + '../node_modules/@tldraw/assets/';
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
await build({ entryPoints: [here + 'app.jsx'], outdir: out, bundle: true, format: 'esm', minify: true, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"development"' }, logLevel: 'warning', target: 'es2022' });
cpSync(here + 'index.html', out + 'index.html'); for (const d of ['fonts', 'icons', 'embed-icons', 'translations']) cpSync(assets + d, out + 'assets/' + d, { recursive: true }); cpSync(assets + 'LICENSE.md', out + 'LICENSE-tldraw.md'); console.log('built demo/out');
