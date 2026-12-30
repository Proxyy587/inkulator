// Learns how much empty space people leave inside each symbol. Writes src/gaps.js.
import { writeFileSync } from 'node:fs';
import { bounds } from '../src/features.js';
import { loose } from '../src/segment.js';
import { load, fold, CROWD, FOLDS } from './real.js';
let rows;
/** skip = the test group whose people must not be used. */
export function learnGaps(skip = -1, share = .95) {
  rows ??= load().map(d => { const dim = d.s.map(s => { const b = bounds([s]); return Math.max(b.w, b.h); }), top = Math.max(...dim), solid = d.s.filter((_, i) => dim[i] > .13 * top); return { l: d.l, f: d.u === CROWD ? -2 : fold(d.u), n: solid.length, g: solid.length > 1 && solid.length < 5 ? loose(solid) : 0 }; });
  const seen = {}; for (const r of rows) if (r.f !== skip && r.n < 5) (seen[r.l] ??= []).push(r.g);
  const out = {}; for (const [l, all] of Object.entries(seen)) { const a = all.filter(Boolean).sort((p, q) => p - q); out[l] = a.length < 12 ? .08 : +Math.max(.05, a[Math.floor(a.length * share)]).toFixed(2); }
  return { ...out, '=': 1, i: .5, j: .5 };   // "=" is not in HWRT and is all gap. A dot on an i may be a short dash, far away.
}
if (process.argv[1]?.endsWith('gaps.js')) {
  const out = learnGaps(); writeFileSync(new URL('../src/gaps.js', import.meta.url), `// Made by train/gaps.js from HWRT (ODbL): the space 95% of people stay under inside each symbol, as a part of its size.\nexport const GAPS = ${JSON.stringify(out)};\n`);
  console.log(Object.entries(out).sort((a, b) => b[1] - a[1]).map(e => e.join(' ')).join('  '));
}
