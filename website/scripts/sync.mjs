// Copies the engine, its pictures and the offline board from the packages next door into this site.
// Run "npm run sync" after changing the engine. The results are committed, so the site builds on its own.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const here = new URL('..', import.meta.url).pathname, ink = here + '../inkulator/';
const run = (...a) => execFileSync('node', a, { cwd: ink, stdio: ['ignore', 'ignore', 'inherit'] });
run('build.js');
run('site/build.js');

const { build } = await import(pathToFileURL(ink + 'node_modules/esbuild/lib/main.js').href).then(m => m.default ?? m);
await build({ stdin: { contents: `export { createBoard } from './dist/canvas.js'; export { createReader } from './dist/index.js';`, resolveDir: ink }, bundle: true, minify: true, format: 'esm', target: 'es2022', outfile: here + 'lib/ink.js', legalComments: 'none', logLevel: 'warning' });
cpSync(ink + 'site/src/samples.json', here + 'content/samples.json');

const F = await import(pathToFileURL(ink + 'site/figures.js').href);
const pictures = {
  equation: F.answered(['equation']).svg, quadratic: F.answered(['quadratic']).svg, fraction: F.answered(['fraction']).svg,
  limit: F.answered(['limit']).svg, area: F.answered(['area']).svg, matrix: F.answered(['matrix', 'inverse'], 40).svg,
  graph: F.graph(['parabola', 'line']), root: F.answered(['root']).svg, dots: F.dots('root'), symbols: F.symbols('root'), tree: F.tree('root'), curve: F.graph(['parabola', 'line'], 560, 320),
};
writeFileSync(here + 'content/pictures.json', JSON.stringify({ pictures, count: F.count('root') }));

// The full-screen board is a small app of its own, so it can be installed and opened without the internet.
const app = here + 'public/app/', from = ink + 'site/public/';
rmSync(app, { recursive: true, force: true });
for (const f of [...JSON.parse(readFileSync(from + 'offline.js', 'utf8').match(/FILES = (\[.*?\])/)[1]), 'offline.js', 'icons/512.png']) { mkdirSync(dirname(app + f), { recursive: true }); cpSync(from + f, app + f); }
cpSync(ink + 'site/shots', here + 'public/shots', { recursive: true });
console.log('synced');
