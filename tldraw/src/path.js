// tldraw 4.2 and later pack a pen line into text (base64): the first point as 32-bit numbers, then small 16-bit steps from point to point.
// dim 2 means x, y. Otherwise there is a third number, the pen pressure. Older boards keep a plain list of points.
const f32 = 4, f16 = 2;
const toBytes = text => { const s = atob(text), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return new DataView(b.buffer); };

const half = bits => { const sign = bits & 0x8000 ? -1 : 1, e = bits >> 10 & 31, m = bits & 1023; return e === 31 ? (m ? NaN : sign * Infinity) : sign * (e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -14 * (m / 1024)); };
const toHalf = v => {
  const sign = v < 0 || Object.is(v, -0) ? 0x8000 : 0, a = Math.abs(v); if (a >= 65520) return sign | 0x7bff;      // the largest step it can hold
  if (a < 2 ** -14) return sign | Math.round(a * 2 ** 24);
  let e = Math.floor(Math.log2(a)); if (2 ** e > a) e--; const m = Math.round((a / 2 ** e - 1) * 1024); return sign | ((e + 15 << 10) + m);
};

/** One segment of a tldraw pen line → [[x, y], …] */
export function decode(segment) {
  if (Array.isArray(segment.points)) return segment.points.map(p => [p.x, p.y]);
  if (!segment.path) return [];
  const d = toBytes(segment.path), n = segment.dim === 2 ? 2 : 3; let x = d.getFloat32(0, true), y = d.getFloat32(f32, true); const out = [[x, y]];
  for (let o = n * f32; o + n * f16 <= d.byteLength; o += n * f16) out.push([x += half(d.getUint16(o, true)), y += half(d.getUint16(o + f16, true))]);
  return out;
}

/** [[x, y], …] → one free-hand segment. Each step is measured from where the reader of the text will be, so rounding never adds up. */
export function encode(points) {
  const d = new DataView(new ArrayBuffer(3 * f32 + (points.length - 1) * 3 * f16)); d.setFloat32(0, points[0][0], true); d.setFloat32(f32, points[0][1], true); d.setFloat32(2 * f32, .5, true);
  let x = Math.fround(points[0][0]), y = Math.fround(points[0][1]);
  points.slice(1).forEach(([X, Y], i) => { const o = 3 * f32 + i * 3 * f16, a = toHalf(X - x), b = toHalf(Y - y); d.setUint16(o, a, true); d.setUint16(o + f16, b, true); x += half(a); y += half(b); });
  let s = ''; for (const b of new Uint8Array(d.buffer)) s += String.fromCharCode(b); return { type: 'free', path: btoa(s) };
}
