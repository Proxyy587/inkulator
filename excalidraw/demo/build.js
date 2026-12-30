// Builds the test whiteboard into demo/out. Fonts are copied too, so nothing is fetched from the internet.
import { build } from 'esbuild'; import { cpSync, rmSync, mkdirSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname, out = here + 'out/', lib = here + '../node_modules/@excalidraw/excalidraw/dist/prod/';
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
await build({ entryPoints: [here + 'app.jsx'], outdir: out, bundle: true, splitting: true, format: 'esm', minify: true, jsx: 'automatic', conditions: ['production'], define: { 'process.env.NODE_ENV': '"production"', 'process.env.IS_PREACT': '"false"' }, loader: { '.woff2': 'file' }, external: ['/fonts/*'], logLevel: 'warning', target: 'es2022' });
cpSync(here + 'index.html', out + 'index.html'); cpSync(lib + 'fonts', out + 'fonts', { recursive: true }); console.log('built demo/out');
