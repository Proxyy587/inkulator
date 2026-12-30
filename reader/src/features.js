// Turns pen strokes into the "clues" (features) the model looks at.
// A stroke is a list of [x, y] points, y pointing down as on screen.
export const GRID = 8;
const CH = 5;                       // 4 line directions + 1 map of where strokes start and end
export const FEATURES = GRID * GRID * CH + 6;

export function bounds(strokes) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of strokes) for (const p of s) {
    if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0];
    if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1];
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

function splat(f, ch, x, y, v) {     // share one bit of ink between the 4 nearest cells
  const gx = Math.min(GRID - 1, Math.max(0, x * GRID - .5)), gy = Math.min(GRID - 1, Math.max(0, y * GRID - .5));
  const ix = Math.min(GRID - 2, Math.floor(gx)), iy = Math.min(GRID - 2, Math.floor(gy)), fx = gx - ix, fy = gy - iy;
  const o = ch * GRID * GRID + iy * GRID + ix;
  f[o] += v * (1 - fx) * (1 - fy); f[o + 1] += v * fx * (1 - fy);
  f[o + GRID] += v * (1 - fx) * fy; f[o + GRID + 1] += v * fx * fy;
}

export function features(strokes) {
  const f = new Float32Array(FEATURES), b = bounds(strokes);
  const size = Math.max(b.w, b.h, 1e-6), pad = .08, k = (1 - 2 * pad) / size;
  const ox = .5 - (b.x + b.w / 2) * k, oy = .5 - (b.y + b.h / 2) * k;
  let ink = 0;
  for (const s of strokes) {
    const q = s.map(p => [p[0] * k + ox, p[1] * k + oy]);
    splat(f, 4, q[0][0], q[0][1], .5); splat(f, 4, q.at(-1)[0], q.at(-1)[1], .5);
    // Skip tiny hand shakes before measuring direction.
    const r = [q[0]];
    for (const p of q) if (Math.hypot(p[0] - r.at(-1)[0], p[1] - r.at(-1)[1]) > .035) r.push(p);
    if (r.length === 1) r.push(q.at(-1));
    for (let i = 1; i < r.length; i++) {
      const [ax, ay] = r[i - 1], dx = r[i][0] - ax, dy = r[i][1] - ay, len = Math.hypot(dx, dy);
      if (!len) continue;
      ink += len;
      const t = ((Math.atan2(dy, dx) + Math.PI) % Math.PI) / Math.PI * 4, a = Math.floor(t) % 4, m = t - Math.floor(t);
      const n = Math.ceil(len / .03);
      for (let j = 0; j < n; j++) {
        const u = (j + .5) / n;
        splat(f, a, ax + dx * u, ay + dy * u, len / n * (1 - m)); splat(f, (a + 1) % 4, ax + dx * u, ay + dy * u, len / n * m);
      }
    }
  }
  const n = GRID * GRID * CH;
  for (let i = 0; i < n; i++) f[i] = Math.sqrt(f[i]) * 2;
  f[n] = Math.max(-2, Math.min(2, Math.log((b.w + .05 * size) / (b.h + .05 * size))));
  f[n + 1] = Math.min(4, ink) / 2;
  f[n + 1 + Math.min(4, strokes.length)] = 1;
  return f;
}
