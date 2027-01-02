// A small whiteboard of our own, in plain canvas. No framework. Use it as it is, or read it to see how to plug Inkulator into yours.
import { attach, boxOf, name, mountPanel, addStyle, setHTML } from 'math-ink-board';
const PLAIN = { name: 'plain', card: false };      // graphs sit straight on the board, without a box

const near = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(p[0] - a[0] - t * x, p[1] - a[1] - t * y); };
const touches = (p, points, r) => points.length < 2 ? Math.hypot(p[0] - points[0][0], p[1] - points[0][1]) < r : points.some((q, i) => i && near(p, points[i - 1], q) < r);
const length = p => p.reduce((n, q, i) => i ? n + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0);
const inside = (p, b, m = 0) => p[0] >= b.x - m && p[0] <= b.x + b.w + m && p[1] >= b.y - m && p[1] <= b.y + b.h + m;
const smooth = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
// The graph arrives as a tiny SVG made only of these three shapes, so it can be drawn directly: sharp at any zoom, and allowed on every site.
const shapesOf = svg => [...svg.matchAll(/<(rect|circle|polyline)([^>]*)\/>/g)].map(([, type, rest]) => { const a = Object.fromEntries([...rest.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]])); return { type, ...a, points: a.points?.split(' ').map(p => p.split(',').map(Number)) }; });

const ICON = { pen: '<path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 013 3L8 18.8z"/><path d="M14.5 6l3 3"/>', eraser: '<path d="M8.5 19.5l-4-4a1.8 1.8 0 010-2.6l8.4-8.4a1.8 1.8 0 012.6 0l4 4a1.8 1.8 0 010 2.6l-8.4 8.4z"/><path d="M8.7 8.7l6.6 6.6M8.5 19.5H20"/>', select: '<path d="M5 3.5l14 7.2-6 1.8-2.3 6z"/>', hand: '<path d="M8 12V5.7a1.5 1.5 0 013 0V11m0-.5V4.5a1.5 1.5 0 013 0V11m0-.5V6a1.5 1.5 0 013 0v7.5c0 4-2.3 6.5-5.7 6.5-2.6 0-4-1.1-5.3-3.2L4 13.4a1.5 1.5 0 012.5-1.6L8 13.6"/>', undo: '<path d="M8.5 5L4 9.5 8.5 14M4.5 9.5h9.5a5 5 0 010 10h-3"/>', redo: '<path d="M15.5 5L20 9.5 15.5 14M19.5 9.5H10a5 5 0 000 10h3"/>', clear: '<path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.400L17 7M10.5 10.5v6M13.5 10.5v6"/>', fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>' };
const TOOLS = [['pen', 'Pen', 'P'], ['eraser', 'Eraser', 'E'], ['select', 'Select', 'V'], ['hand', 'Move the board', 'H']];
const CSS = `.ink-board .mi{font-family:inherit}.ink-board{position:relative;overflow:hidden;touch-action:none;outline:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}.ink-board>canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
.ink-bar{position:absolute;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));max-width:calc(100% - 12px);translate:-50% 0;display:flex;gap:2px;padding:5px;border-radius:12px;background:var(--ink-bar,#fff);color:var(--ink-bar-text,#1e1e1e);border:1px solid var(--default-border-color,#e2e2e2);z-index:2;user-select:none;-webkit-user-select:none}
.ink-bar button{all:unset;box-sizing:border-box;flex:0 1 38px;width:38px;min-width:0;height:38px;display:grid;place-items:center;border-radius:8px;cursor:pointer;}.ink-bar button:hover{background:color-mix(in srgb,currentColor 9%,transparent)}.ink-bar button[aria-pressed=true]{background:var(--ink-bar-text,#1e1e1e);color:var(--ink-bar,#fff)}.ink-bar button:focus-visible{outline:2px solid #2f5fe0;outline-offset:1px}.ink-bar button[disabled]{opacity:.3;cursor:default;background:none}
.ink-bar svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.ink-bar i{width:1px;margin:6px 4px;background:currentColor;opacity:.15}.ink-panel{position:absolute;right:14px;bottom:14px;z-index:2;pointer-events:none}
@media(max-width:760px){.ink-panel{bottom:72px}}@media(pointer:coarse){.ink-bar button{flex-basis:44px;width:44px;height:44px}.ink-bar svg{width:23px;height:23px}}@media(prefers-reduced-motion:reduce){.ink-bar button{transition:none}}`;

/**
 * const board = createBoard(document.querySelector('#board'));
 * The element needs a size. Everything in `options` is optional; see index.d.ts.
 */
export function createBoard(host, options = {}) {
  const o = { ink: '#1e1e1e', answer: '#2f5fe0', paper: 'transparent', grid: '#dce5f5', background: 'none', animate: true, width: 3.2, square: 28, tool: 'pen', toolbar: true, panel: true, wheel: true, keys: true, fit: 1, saveKey: null, ...options };
  const canvas = document.createElement('canvas'), still = () => !o.animate || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let g = canvas.getContext('2d'); const withContext = (k, f) => { const was = g; g = k; try { f(); } finally { g = was; } };
  host.classList.add('ink-board'); if (!host.hasAttribute('tabindex')) host.tabIndex = 0; host.append(canvas); addStyle(host, CSS); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Whiteboard for handwritten maths');
  let ink = [], ours = new Map(), past = [], future = [], selected = new Set(), cam = { x: 0, y: 0, z: 1 }, tool = o.tool, W = 0, H = 0, frame = 0, free = 0, dead = false, penSeen = false, act = null, tapped = null, robot = null; const subs = new Set(), touch = new Map(), changed = new Set();
  const now = () => performance.now(), draw = () => { if (!frame && !dead) frame = requestAnimationFrame(paint); }, tell = () => { for (const f of [...subs]) f(); for (const f of changed) f(); sync(); draw(); };
  const set = (next, note = true) => { if (note) { past.push(ink); if (past.length > 200) past.shift(); future = []; } ink = next; const ids = new Set(ink.map(s => s.id)); selected = new Set([...selected].filter(i => ids.has(i))); save(); tell(); };
  /** The ink, and the answers that were accepted. */
  const save = () => { if (o.saveKey) try { const at = new Map(ink.map((s, i) => [s.id, i])); localStorage.setItem(o.saveKey, JSON.stringify([...ink.map(({ points, color, width }) => ({ points: points.map(p => p.map(v => +v.toFixed(2))), color, width })), ...[...ours.values()].filter(s => !s.hidden).map(s => ({ kept: { ...s, born: 0, time: 1, data: { ...s.data, of: s.data.of.map(i => at.get(i)).filter(i => i !== undefined) } } }))])); } catch {} };
  const make = (points, more) => ({ id: name(), v: 1, points, color: null, width: o.width, ...more });
  const world = e => { const r = canvas.getBoundingClientRect(), k = r.width / (W || 1) || 1; return [(e.clientX - r.left) / k / cam.z + cam.x, (e.clientY - r.top) / k / cam.z + cam.y]; };

  // ---- drawing ----
  function line(points, color, width, part = 1) {
    let n = points.length; const end = part >= 1 ? null : (() => { const want = length(points) * part; let d = 0, i = 1; for (; i < n; i++) { const s = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]); if (d + s >= want) { const t = (want - d) / (s || 1); n = i; return [points[i - 1][0] + (points[i][0] - points[i - 1][0]) * t, points[i - 1][1] + (points[i][1] - points[i - 1][1]) * t]; } d += s; } return null; })();
    const p = end ? [...points.slice(0, n), end] : points; g.strokeStyle = g.fillStyle = color;
    if (p.length < 2 || length(p) < width * .4) { g.beginPath(); g.arc(p[0][0], p[0][1], width * .62, 0, 7); g.fill(); return; }
    if (p[0].length > 2) { for (let i = 1; i < p.length; i++) { g.lineWidth = width * (.5 + 1.1 * ((p[i][2] ?? .5) + (p[i - 1][2] ?? .5)) / 2); g.beginPath(); g.moveTo(p[i - 1][0], p[i - 1][1]); g.lineTo(p[i][0], p[i][1]); g.stroke(); } return; }
    g.lineWidth = width; g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); g.lineTo(p.at(-1)[0], p.at(-1)[1]); g.stroke();
  }
  const tone = c => o.graphColors?.[c.toLowerCase()] ?? c;
  function graph(q, t) {
    const show = smooth(t * 3); g.save(); g.globalAlpha = show; g.translate(q.box.x, q.box.y + (1 - show) * 8); g.scale(q.box.w / q.w, q.box.h / q.h);
    for (const s of q.shapes) {
      const wide = +(s['stroke-width'] ?? 0), alpha = +(s.opacity ?? 1), curve = s.type === 'polyline' && wide === 3, late = s.type === 'circle' && s.r === '4.5'; g.globalAlpha = show * alpha * (late ? smooth(t * 4 - 3) : 1); g.lineWidth = wide; g.setLineDash(s['stroke-dasharray']?.split(' ').map(Number) ?? []);
      g.beginPath(); if (s.type === 'rect') g.roundRect(+s.x, +s.y, +s.width, +s.height, +(s.rx ?? 0)); else if (s.type === 'circle') g.arc(+s.cx, +s.cy, +s.r, 0, 7);
      else { const part = curve ? smooth(t * 1.4 - .25) : 1, n = Math.max(1, Math.ceil(s.points.length * part)); if (part <= 0) continue; s.points.slice(0, n).forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); }
      if (s.fill && s.fill !== 'none') { g.fillStyle = tone(s.fill); g.fill(); } if (s.stroke && s.stroke !== 'none') { g.strokeStyle = tone(s.stroke); g.stroke(); }
    }
    g.restore();
  }
  function scene(t, x, y, w, h) {
    const seen = b => b.x < x + w && b.x + b.w > x && b.y < y + h && b.y + b.h > y; let more = false; g.lineCap = g.lineJoin = 'round';
    for (const s of ours.values()) if (s.kind === 'graph' && !s.hidden) { const k = Math.min(1, (t - s.born) / s.time); if (k < 1) more = true; if (seen(s.box)) graph(s, k); }
    for (const s of ink) { if (selected.has(s.id)) line(s.points, o.answer + '40', s.width + 7 / cam.z); line(s.points, s.color ?? o.ink, s.width); }
    for (const s of ours.values()) if (s.kind === 'answer') { const k = (t - s.born) / s.time; if (k < 1) more = true; if (k > 0) line(s.points, o.answer, s.width, k); }
    return more;
  }
  function paint() {
    frame = 0; if (dead) return; const d = devicePixelRatio || 1, w = host.clientWidth, h = host.clientHeight; if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); } W = w; H = h;
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); if (o.paper !== 'transparent') { g.fillStyle = o.paper; g.fillRect(0, 0, w, h); }
    if (o.background !== 'none') { let q = o.square * cam.z; while (q < 14) q *= 2; while (q > 64) q /= 2; const a = ((-cam.x * cam.z) % q + q) % q, b = ((-cam.y * cam.z) % q + q) % q; g.strokeStyle = g.fillStyle = o.grid; g.lineWidth = 1; g.beginPath(); if (o.background === 'dots') { for (let x = a; x < w; x += q) for (let y = b; y < h; y += q) g.rect(x - .75, y - .75, 1.5, 1.5); g.fill(); } else { for (let x = a; x < w; x += q) { g.moveTo(Math.round(x) + .5, 0); g.lineTo(Math.round(x) + .5, h); } for (let y = b; y < h; y += q) { g.moveTo(0, Math.round(y) + .5); g.lineTo(w, Math.round(y) + .5); } g.stroke(); } }
    g.setTransform(d * cam.z, 0, 0, d * cam.z, -cam.x * cam.z * d, -cam.y * cam.z * d); const t = now(); let more = scene(t, cam.x, cam.y, w / cam.z, h / cam.z);
    if (act?.points) line(act.points, o.ink, o.width); if (robot) { more = true; robot(t); }
    if (act?.box) { g.fillStyle = o.answer + '14'; g.strokeStyle = o.answer; g.lineWidth = 1 / cam.z; g.beginPath(); g.rect(act.box.x, act.box.y, act.box.w, act.box.h); g.fill(); g.stroke(); }
    if (more) draw();
  }

  // ---- what the shared part asks ----
  const board = {
    ink: () => ink.map(s => ({ id: s.id, version: s.v, points: s.points.map(p => [p[0], p[1]]) })), version: () => ink.map(s => s.id + s.v).join(), ours: () => [...ours.values()].map(s => ({ id: s.id, box: s.box, data: s.data })), others: () => [], selected: () => [...selected],
    skin: () => o.graphColors ? { ...PLAIN, live: { colors: o.graphColors } } : PLAIN, busy: () => (!!act && !(act.pan && !act.moved)) || !!robot, drawing: () => tool === 'pen', menus: () => ({ root: host, list: host.querySelectorAll('.ink-bar, .mi-open') }), view: () => ({ zoom: cam.z, x: cam.x, y: cam.y, w: (W || host.clientWidth) / cam.z, h: (H || host.clientHeight) / cam.z }), watch: f => { subs.add(f); return () => subs.delete(f); },
    hide(id, on) { const s = ours.get(id); if (s) { ours.set(id, { ...s, hidden: on }); draw(); } },
    pen: like => ({ color: o.answer, width: like.map(i => ink.find(s => s.id === i)?.width ?? o.width).sort((p, q) => p - q)[like.length >> 1] ?? o.width }),
    change(add, gone, { undo: noted = false } = {}) {
      for (const id of gone) ours.delete(id); const quick = still() || add.some(a => a.drawn), came = []; let t = Math.max(now(), free);
      for (const a of add) {
        const id = name(); came.push(id);
        if (a.kind === 'answer') { const w = a.like.map(i => ink.find(s => s.id === i)?.width ?? o.width).sort((p, q) => p - q), time = quick ? 1 : Math.max(70, Math.min(420, length(a.points) * cam.z * 2.4)); ours.set(id, { id, kind: 'answer', points: a.points, box: boxOf(a.points), group: a.group, width: w[w.length >> 1] ?? o.width, data: a.data, born: quick ? 0 : t, time }); t += time + 45; if (a.last) t += 60; }
        else ours.set(id, { id, kind: 'graph', box: a.box, w: a.width, h: a.height, shapes: shapesOf(a.svg), data: a.data, born: quick ? 0 : now(), time: quick || [...gone].length ? 1 : 1300 });
      }
      free = t; if (noted && came.length) { past.push({ came: came.map(i => ours.get(i)) }); future = []; sync(); } save(); draw();
    },
  };
  const panel = o.panel ? (() => { const d = document.createElement('div'); d.className = 'ink-panel'; host.append(d); return mountPanel(d, () => maths); })() : null;
  let maths = null, still_ = true, room = 0; const heard = s => { panel?.update(s); if (still_ && s.lines.length) queueMicrotask(tidy); o.onUpdate?.(s); };
  maths = attach(board, { degrees: o.degrees, on: o.on, graphs: o.graphs, delay: o.delay, storage: o.storage, animate: false, onUpdate: heard }); panel?.update(maths.state);

  // ---- keeping everything in sight ----
  const all = () => [...ink.map(s => boxOf(s.points)), ...[...ours.values()].map(s => s.box)];
  /** Moves and zooms so that all writing, answers and graphs can be seen. */
  function fit(most = o.fit || 1) {
    const b = all(), w = host.clientWidth, h = host.clientHeight; if (!b.length || !w || !h) return; const x = Math.min(...b.map(q => q.x)), y = Math.min(...b.map(q => q.y)), X = Math.max(...b.map(q => q.x + q.w)), Y = Math.max(...b.map(q => q.y + q.h));
    const side = Math.min(48, w * .06), top = 24, foot = bar ? host.getBoundingClientRect().bottom - bar.getBoundingClientRect().top + 16 : 24, z = Math.max(.15, Math.min(most, (w - 2 * side) / (X - x || 1), (h - top - foot) / (Y - y || 1))); cam = { z, x: x - (w / z - (X - x)) / 2, y: y - ((h - foot + top) / z - (Y - y)) / 2 }; draw();
  }
  /** After opening a drawing or changing the window: fits it only if something is out of sight, or if `center` is asked for. The person's own moving and zooming is respected. */
  function tidy() { const w = host.clientWidth / cam.z, h = host.clientHeight / cam.z; if (dead || !still_) return; if (o.center || all().some(b => b.x < cam.x || b.y < cam.y || b.x + b.w > cam.x + w || b.y + b.h > cam.y + h)) fit(); }

  // ---- the person's hand ----
  const wipe = p => { const r = 9 / cam.z, hit = ink.filter(s => inside(p, boxOf(s.points), r) && touches(p, s.points, r)); if (hit.length) { if (!act.noted) { past.push(ink); future = []; act.noted = true; } const ids = new Set(hit.map(s => s.id)); ink = ink.filter(s => !ids.has(s.id)); } let any = hit.length > 0;
    for (const s of [...ours.values()]) if (s.kind === 'graph' ? inside(p, s.box) : inside(p, s.box, r) && touches(p, s.points, r)) { any = true; for (const q of [...ours.values()]) if (q === s || (s.group && q.group === s.group)) ours.delete(q.id); } if (any) { save(); draw(); } };
  /** Takes back what an unfinished movement has done so far. */
  const undone = () => { if (act?.noted) set(ink, false); else if (act?.moved && act.from) ink = act.from; act = null; };
  const start = e => {
    still_ = false;
    const rub = e.pointerType === 'pen' && (e.button === 5 || e.button === 2); if (e.button > 1 && !rub) return; o.onStart?.(); if (robot) return; if (o.keys) host.focus({ preventScroll: true }); try { canvas.setPointerCapture(e.pointerId); } catch {}
    if (e.pointerType === 'pen') { penSeen = true; if (act) { undone(); touch.clear(); tapped = null; } }      // the hand landed before the pen did
    if (e.pointerType === 'touch') {
      if (act?.pen) return; touch.set(e.pointerId, [e.clientX, e.clientY]); if (touch.size === 1) tapped = { at: now(), most: 1, far: 0 }; else if (tapped) tapped.most = touch.size;
      if (touch.size === 2) { undone(); act = { pinch: true }; draw(); return; } if (touch.size > 2) return;
    }
    const p = world(e), kind = rub ? 'eraser' : e.button === 1 || (e.pointerType === 'touch' && penSeen && tool !== 'select') ? 'hand' : tool;
    if (kind === 'pen') act = { points: [e.pointerType === 'pen' ? [...p, e.pressure] : p] }; else if (kind === 'eraser') { act = { erase: true }; wipe(p); } else if (kind === 'hand') act = { pan: [e.clientX, e.clientY] };
    else { const r = 10 / cam.z, hit = [...ink].reverse().find(s => inside(p, boxOf(s.points), r) && touches(p, s.points, r)), mine = [...ours.values()].reverse().find(s => s.kind === 'graph' ? inside(p, s.box) : inside(p, s.box, r) && touches(p, s.points, r));
      if (hit) { if (!selected.has(hit.id)) { const sym = maths.state.lines.flatMap(l => l.symbols).find(s => s.ids.includes(hit.id)); selected = new Set([...(e.shiftKey ? selected : []), ...(sym?.ids ?? [hit.id])]); tell(); } act = { drag: p, from: ink }; } else if (mine) act = { carry: p, ids: mine.group ? [...ours.values()].filter(s => s.group === mine.group).map(s => s.id) : [mine.id] }; else { if (selected.size) { selected = new Set(); tell(); } act = { from: p, box: { x: p[0], y: p[1], w: 0, h: 0 } }; } }
    act.by = e.pointerId; act.pen = e.pointerType === 'pen'; draw();
  };
  const shift = (s, x, y) => ({ ...s, points: s.points?.map(p => [p[0] + x, p[1] + y, ...p.slice(2)]), ...(s.box ? { box: { ...s.box, x: s.box.x + x, y: s.box.y + y } } : {}) });
  const move = e => {
    if (touch.has(e.pointerId) && act?.pinch) { const a = [...touch.values()]; touch.set(e.pointerId, [e.clientX, e.clientY]); const b = [...touch.values()]; if (a.length < 2) return; if (tapped) tapped.far += Math.hypot(e.clientX - a[[...touch.keys()].indexOf(e.pointerId)][0], e.clientY - a[[...touch.keys()].indexOf(e.pointerId)][1]); const mid = q => [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2], far = q => Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]), m = mid(a), n = mid(b); cam = { ...cam, x: cam.x - (n[0] - m[0]) / cam.z, y: cam.y - (n[1] - m[1]) / cam.z }; zoomAt(far(b) / (far(a) || 1), n[0], n[1]); return; }
    if (!act || act.pinch || act.by !== e.pointerId) return; const p = world(e);
    if (act.points) { const all = e.getCoalescedEvents?.() ?? []; for (const q of all.length ? all : [e]) { const w = world(q), l = act.points.at(-1); if (Math.hypot(w[0] - l[0], w[1] - l[1]) * cam.z > .8) act.points.push(q.pointerType === 'pen' ? [...w, q.pressure] : w); } } else if (act.erase) wipe(p); else if (act.pan) { if (!act.moved && Math.hypot(e.clientX - act.pan[0], e.clientY - act.pan[1]) < 5) return; act.moved = true; cam = { ...cam, x: cam.x - (e.clientX - act.pan[0]) / cam.z, y: cam.y - (e.clientY - act.pan[1]) / cam.z }; act.pan = [e.clientX, e.clientY]; }
    else if (act.drag) { const x = p[0] - act.drag[0], y = p[1] - act.drag[1]; if (act.moved || Math.hypot(x, y) * cam.z > 3) { act.moved = true; ink = act.from.map(s => selected.has(s.id) ? { ...shift(s, x, y), v: s.v + 1 } : s); } } else if (act.carry) { const x = p[0] - act.carry[0], y = p[1] - act.carry[1]; act.carry = p; for (const id of act.ids) { const s = ours.get(id); if (s) ours.set(id, shift(s, x, y)); } } else if (act.box) act.box = boxOf([act.from, p]);
    draw();
  };
  const stop = e => {
    touch.delete(e.pointerId); const a = act; if (!a || (a.pinch ? touch.size : a.by !== e.pointerId)) return; act = null;
    // Two fingers tapped together undo, three redo, as in other tablet apps.
    if (a.pinch) { if (tapped && now() - tapped.at < 350 && tapped.far < 24) tapped.most === 2 ? undo() : tapped.most === 3 && redo(); tapped = null; draw(); return; }
    if (a.carry) save(); if (a.points) set([...ink, make(a.points)]); else if (a.noted) set(ink, false); else if (a.drag && a.moved) { const next = ink; ink = a.from; set(next); } else if (a.box) { const b = a.box; selected = new Set(ink.filter(s => { const q = boxOf(s.points); return inside([q.x, q.y], b) && inside([q.x + q.w, q.y + q.h], b); }).map(s => s.id)); tell(); } draw();
  };
  const cancel = e => { touch.delete(e.pointerId); if (act?.pinch ? touch.size : act && act.by !== e.pointerId) return; undone(); draw(); };
  function zoomAt(f, X, Y) { const r = canvas.getBoundingClientRect(), x = X - r.left, y = Y - r.top, z = Math.max(.15, Math.min(6, cam.z * f)); cam = { x: cam.x + x / cam.z - x / z, y: cam.y + y / cam.z - y / z, z }; draw(); }
  const wheel = e => { if (!o.wheel) return; still_ = false; e.preventDefault(); if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-Math.max(-40, Math.min(40, e.deltaY)) * .01), e.clientX, e.clientY); else { cam = { ...cam, x: cam.x + e.deltaX / cam.z, y: cam.y + e.deltaY / cam.z }; draw(); } };
  // A step is the ink before it, or the answer that was accepted.
  const undo = () => { if (!past.length || robot) return; const p = past.pop(); if (p.all) { future.push({ again: true }); ours = p.all; set(p.ink, false); return; } if (p.came) { future.push(p); for (const s of p.came) ours.delete(s.id); save(); sync(); draw(); return; } future.push(ink); set(p, false); }, redo = () => { if (!future.length || robot) return; const p = future.pop(); if (p.again) { const f = future; api.clear(); future = f; sync(); return; } if (p.came) { past.push(p); for (const s of p.came) ours.set(s.id, s); save(); sync(); draw(); return; } past.push(ink); set(p, false); };
  const remove = () => { if (selected.size) set(ink.filter(s => !selected.has(s.id))); };
  const key = e => { if (!o.keys || e.composedPath().some(n => n.tagName === 'INPUT')) return; const k = e.key.toLowerCase(), cmd = e.metaKey || e.ctrlKey; if (cmd && k === 'z') { e.shiftKey ? redo() : undo(); } else if (cmd && k === 'y') redo(); else if (!cmd && (k === 'backspace' || k === 'delete')) remove(); else if (!cmd && !e.altKey) { const t = TOOLS.find(t => t[2].toLowerCase() === k); if (!t) return; pick(t[0]); } else return; e.preventDefault(); e.stopPropagation(); };
  canvas.addEventListener('pointerdown', start); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', stop); canvas.addEventListener('pointercancel', cancel); canvas.addEventListener('wheel', wheel, { passive: false });
  // Without this, an iPad takes quick pencil strokes for itself, and a long press opens menus.
  for (const t of ['touchstart', 'touchmove']) canvas.addEventListener(t, e => e.cancelable && e.preventDefault(), { passive: false }); canvas.addEventListener('contextmenu', e => e.preventDefault()); host.addEventListener('keydown', key);

  // ---- buttons ----
  const buttons = {}; let bar = null;
  const pick = t => { tool = t; o.onTool?.(t); canvas.style.cursor = { pen: 'crosshair', eraser: 'cell', select: 'default', hand: 'grab' }[t]; if (t !== 'select' && selected.size) { selected = new Set(); tell(); } sync(); };
  const sync = () => { for (const [t] of TOOLS) buttons[t]?.setAttribute('aria-pressed', t === tool); if (buttons.undo) { buttons.undo.disabled = !past.length; buttons.redo.disabled = !future.length; buttons.clear.disabled = buttons.fit.disabled = !ink.length && !ours.size; } };
  if (o.toolbar) { bar = document.createElement('div'); bar.className = 'ink-bar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Drawing tools');
    const add = (id, label, act) => { const b = document.createElement('button'); b.type = 'button'; b.title = label; b.setAttribute('aria-label', label); setHTML(b, `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[id]}</svg>`, label[0]); b.onclick = act; buttons[id] = b; bar.append(b); }, gap = () => bar.append(document.createElement('i'));
    for (const [t, label, k] of TOOLS) add(t, `${o.labels?.[t] ?? label} (${k})`, e => { if (t === 'pen' && e.pointerType === 'touch') penSeen = false; pick(t); }); add('fit', 'Show everything', () => fit()); gap(); add('undo', 'Undo', undo); add('redo', 'Redo', redo); add('clear', 'Clear the board', () => api.clear()); if (o.onClose) { gap(); add('close', 'Close', o.onClose); } host.append(bar); }
  const watch = new ResizeObserver(() => { const w = host.clientWidth; if (room && w !== room) { still_ = true; tidy(); } room = w; draw(); }); watch.observe(host);

  const api = {
    host, canvas, maths, undo, redo, setTool: pick, get tool() { return tool; }, get ink() { return ink; }, get camera() { return { ...cam }; }, setCamera(c) { still_ = false; cam = { ...cam, ...c }; draw(); }, fit,
    /** Changes colours, for example for a dark page. Ink drawn in the default colour follows. */
    setColors(c) { Object.assign(o, c); draw(); },
    clear() { if (!ink.length && !ours.size) return; past.push({ all: ours, ink }); future = []; ours = new Map(); set([], false); },
    /** Calls back whenever the person's ink changes. Returns a function that stops it. */
    onChange(f) { changed.add(f); return () => changed.delete(f); },
    /** Writes strokes as if by hand, one after another. Resolves when done; false if it was interrupted. */
    write(strokes, { speed = 1, pause = 60 } = {}) {
      if (still() || !strokes.length) { set([...ink, ...strokes.map(p => make(p))]); return Promise.resolve(true); }
      return new Promise(done => { let t = now() + 80; const plan = strokes.map(points => { const time = Math.max(60, length(points) * 2.1 / speed), s = { points, born: t, time }; t += time + pause / speed; return s; }), before = ink; let n = 0;
        const end = ok => { robot = null; api.stopWriting = () => {}; if (ok) { past.push(before); future = []; set([...before, ...plan.map(s => make(s.points))], false); } else draw(); done(ok); };
        robot = t => { for (const s of plan) { const k = (t - s.born) / s.time; if (k > 0) line(s.points, o.ink, o.width, Math.min(1, k)); } if (t > plan.at(-1).born + plan.at(-1).time && !n++) queueMicrotask(() => end(true)); }; api.stopWriting = () => end(false); draw(); });
    },
    stopWriting() {},
    /** Boxes of the answers and graphs. */
    answers: () => [...ours.values()].map(s => ({ ...s.box, kind: s.kind })),
    toJSON: () => ink.map(({ points, color, width }) => ({ points, color, width })),
    load(list) { past = []; future = []; ours = new Map(); still_ = true; const strokes = list.filter(s => !s.kept).map(s => make(s.points, { color: s.color ?? null, width: s.width ?? o.width })); for (const { kept: s } of list) if (s) ours.set(s.id, { ...s, data: { ...s.data, of: s.data.of.map(i => strokes[i]?.id).filter(Boolean) } }); set(strokes, false); tidy(); maths.refresh(); tidy(); },
    /** A picture of everything on the board. */
    toPNG(scale = 2) { const b = [...ink.map(s => boxOf(s.points)), ...[...ours.values()].map(s => s.box)]; if (!b.length) return Promise.resolve(null); const x = Math.min(...b.map(q => q.x)) - 24, y = Math.min(...b.map(q => q.y)) - 24, w = Math.max(...b.map(q => q.x + q.w)) + 24 - x, h = Math.max(...b.map(q => q.y + q.h)) + 24 - y, c = document.createElement('canvas'); c.width = w * scale; c.height = h * scale; const was = selected; selected = new Set(); const k = c.getContext('2d'); k.fillStyle = o.paper === 'transparent' ? '#fff' : o.paper; k.fillRect(0, 0, c.width, c.height); k.setTransform(scale, 0, 0, scale, -x * scale, -y * scale); withContext(k, () => scene(Infinity, x, y, w, h)); selected = was; return new Promise(z => c.toBlob(z, 'image/png')); },
    destroy() { dead = true; cancelAnimationFrame(frame); maths.stop(); panel?.remove(); bar?.remove(); watch.disconnect(); canvas.remove(); host.removeEventListener('keydown', key); host.classList.remove('ink-board'); },
  };
  pick(tool); if (o.saveKey) try { const s = JSON.parse(localStorage.getItem(o.saveKey)); if (s?.length) api.load(s); } catch {} tidy(); draw(); return api;
}
