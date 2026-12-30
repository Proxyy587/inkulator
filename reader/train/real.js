// Real handwriting (HWRT). The archive's own test split shares its writers with training, so we split by person instead.
import { existsSync, readFileSync } from 'node:fs';
const file = process.env.INK ?? new URL('../../datasets/hwrt/strokes.jsonl', import.meta.url);
export const CROWD = '16925';        // thousands of unnamed web visitors under one id: used for training only
export const FOLDS = 4;
export const fold = u => { let h = 7; for (const c of u) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return (h >>> 8) % FOLDS; };
export const load = () => { if (!existsSync(file)) return []; return readFileSync(file, 'utf8').trim().split('\n').map(l => JSON.parse(l)).filter(d => d.l !== 'I' || wide(d.s) > .3); };
// An I without its two small lines is just a 1.
const wide = s => { const p = s.flat(), x = p.map(q => q[0]), y = p.map(q => q[1]); return (Math.max(...x) - Math.min(...x)) / (Math.max(...y) - Math.min(...y) || 1); };
export const KIND = l => /^[0-9]$/.test(l) ? 'digits' : /^[a-z]$/.test(l) ? 'letters' : 'αβγδεθλμπσφψωΩ'.includes(l) ? 'Greek' : 'maths signs';
