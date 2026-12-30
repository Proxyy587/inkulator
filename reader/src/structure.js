// Big shapes that hold other symbols: a fraction bar and a root sign.
// Spotting them first stops their contents from being glued to them.
import { bounds } from './features.js';
const right = b => b.x + b.w, low = b => b.y + b.h, cx = b => b.x + b.w / 2, cy = b => b.y + b.h / 2;

const pad = (bar, o) => Math.min(.1 * bar.w, .3 * o.w);      // an "=" just beside the bar is not on the bar
const crosses = (s, bar) => s.some((p, k) => k && (p[1] - cy(bar)) * (s[k - 1][1] - cy(bar)) <= 0 && Math.min(p[0], s[k - 1][0]) < right(bar) && Math.max(p[0], s[k - 1][0]) > bar.x);

const side = (a, b, p) => Math.sign((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
export const meet = (s, t) => s.some((p, i) => i && t.some((q, j) => j && side(s[i - 1], p, t[j - 1]) !== side(s[i - 1], p, q) && side(t[j - 1], q, s[i - 1]) !== side(t[j - 1], q, p)));

/** Returns Map(stroke index -> '-' or '√'). */
export function findHolders(strokes, isDot) {
  const box = strokes.map(s => bounds([s])), found = new Map(), all = [...box.keys()];
  const flat = box.map((b, i) => !isDot(i) && b.h < .22 * b.w), solid = j => !flat[j] && !isDot(j);
  const heights = all.filter(solid).map(j => box[j].h).sort((a, b) => a - b), tall = heights[Math.floor(heights.length * .6)] ?? 0;

  // A root starts low on the left, dips to the bottom, then runs flat along the top, over something.
  strokes.forEach((s, i) => {
    const b = box[i];
    if (flat[i] || isDot(i) || b.w < .6 * b.h) return;
    const p = s[0][0] <= s.at(-1)[0] ? s : [...s].reverse(), q = p.map(a => [(a[0] - b.x) / b.w, (a[1] - b.y) / b.h]);
    const deep = q.reduce((a, c) => c[1] > a[1] ? c : a), roof = q.filter(a => a[0] > Math.max(.6, deep[0] + .2));
    if (q[0][1] < .2 || q[0][0] > .3 || deep[0] > .55 || q.at(-1)[0] < .8 || !roof.length || roof.some(a => a[1] > .28)) return;
    // The roof must already be up at 60%, otherwise it is just a slanted line, like half an x.
    const k = q.findIndex((a, n) => n && a[0] >= .6 && q[n - 1][0] < .6 && a[0] > deep[0]);
    if (k > 0) { const [a, c] = [q[k - 1], q[k]]; if (a[1] + (c[1] - a[1]) * (.6 - a[0]) / (c[0] - a[0] || 1) > .3) return; }
    if (all.some(j => j !== i && !isDot(j) && cx(box[j]) > b.x + .2 * b.w && cx(box[j]) < right(b) && box[j].y > b.y - .1 * b.h && cy(box[j]) < low(b) && box[j].h < 1.15 * b.h && !meet(s, strokes[j]))) found.set(i, '√');
  });

  // The foot of a "1" standing on a fraction bar is part of the 1, not a second bar.
  const foot = new Set(all.filter(i => flat[i] && all.some(k => { const u = box[k], b = box[i]; if (!solid(k) || u.w > .5 * u.h || b.w > .95 * u.h || Math.abs(low(u) - cy(b)) > .1 * u.h) return false;
    const end = strokes[k].reduce((a, p) => p[1] > a[1] ? p : a); if (end[0] < b.x - .05 * u.h || end[0] > right(b) + .05 * u.h) return false;
    return all.some(j => { const v = box[j]; return j !== i && flat[j] && cy(v) > cy(b) && cy(v) - cy(b) < .5 * u.h && v.w > .8 * b.w && cx(b) > v.x - .1 * v.w && cx(b) < right(v) + .1 * v.w && all.some(m => solid(m) && cx(box[m]) > v.x - .1 * v.w && cx(box[m]) < right(v) + .1 * v.w && box[m].y > cy(v) - .1 * u.h && box[m].y - cy(v) < .8 * u.h); }); })));

  strokes.forEach((s, i) => {
    const b = box[i];
    if (!flat[i] || foot.has(i)) return;
    const near = all.filter(j => j !== i && !(found.get(j) === '√' && box[j].x < b.x && right(box[j]) > right(b) - .1 * b.w && box[j].y < cy(b) && low(box[j]) > cy(b))
      && cx(box[j]) > b.x - pad(b, box[j]) && cx(box[j]) < right(b) + pad(b, box[j]) && box[j].y < cy(b) + 1.3 * tall && low(box[j]) > cy(b) - 1.3 * tall);
    if (near.some(j => !flat[j] && crosses(strokes[j], b) && Math.min(cy(b) - box[j].y, low(box[j]) - cy(b)) > .2 * box[j].h)) return;   // +, ≠, t ...
    const up = near.filter(j => cy(box[j]) < cy(b)), down = near.filter(j => cy(box[j]) > cy(b));
    if (!up.some(solid) || !down.some(solid)) return;
    // The flat cap of a 5 touches the top left tip of the stroke below it. With a line of writing above, it is still not a fraction bar.
    const under = down.filter(solid), tip = s[0][0] < s.at(-1)[0] ? s[0] : s.at(-1);
    if (under.length === 1) { const k = under[0], h = box[k].h, touch = p => Math.hypot(p[0] - tip[0], p[1] - tip[1]) < .14 * h; if (b.w < 1.5 * box[k].w && box[k].x > b.x - .5 * b.w && (touch(strokes[k][0]) || touch(strokes[k].at(-1))) && !up.some(j => solid(j) && cy(b) - low(box[j]) < .08 * h)) return; }
    // Two legs hanging from the line: that is a ∏ or a π.
    if (down.filter(j => solid(j) && box[j].w < .5 * box[j].h && Math.abs(box[j].y - cy(b)) < .16 * box[j].h).length > 1 && down.filter(solid).length < 4) return;
    // The two bars of an "=": a similar line right next to it with nothing between.
    const twin = near.some(j => flat[j] && !foot.has(j) && box[j].w > .55 * b.w && box[j].w < 1.8 * b.w && Math.abs(cx(box[j]) - cx(b)) < .3 * b.w && Math.abs(cy(box[j]) - cy(b)) < .8 * Math.min(b.w, box[j].w)
      && !near.some(k => solid(k) && cy(box[k]) > Math.min(cy(b), cy(box[j])) && cy(box[k]) < Math.max(cy(b), cy(box[j]))));
    const close = (l, gap) => l.some(j => solid(j) && Math.max(0, gap(box[j])) < .8 * Math.max(box[j].h, .5 * tall));
    const cover = l => { const a = l.filter(solid), x = Math.min(...a.map(j => box[j].x)), X = Math.max(...a.map(j => right(box[j]))); return b.w > .55 * (X - x); };
    if (!twin && close(up, o => cy(b) - low(o)) && close(down, o => o.y - cy(b)) && cover(up) && cover(down)) found.set(i, '-');
  });
  return found;
}

/** True when a fraction bar lies between two strokes, so they can never be one symbol. */
export function separated(a, b, bar) {
  const inside = o => cx(o) > bar.x - pad(bar, o) && cx(o) < right(bar) + pad(bar, o);
  return inside(a) && inside(b) && (cy(a) - cy(bar)) * (cy(b) - cy(bar)) < 0;
}
