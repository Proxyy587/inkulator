// What floats over the board: a dot that follows a curve, a few buttons beside a graph, sliders for its letters, and the choices for a symbol that was read wrongly.
import { mountOffers } from './offers.js'; import { mountTaps } from './taps.js';
import { SPRING, addStyle, dress, button, drawing, keepIn, make } from './dom.js';

const CSS = `.mt{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;z-index:1}.mt>*{position:absolute}.mt [hidden]{display:none!important}
.mt-bar,.mt-pick{display:flex;gap:2px;padding:3px;border-radius:var(--mi-round);background:var(--mi-bg);color:var(--mi-text);box-shadow:var(--mi-shadow);pointer-events:auto;user-select:none;-webkit-user-select:none}
.mt-pick{align-items:center;font-size:14px}.mt-pick button{min-width:32px;font-size:17px}.mt-pick form{display:flex;gap:2px}.mt-pick input{all:unset;box-sizing:border-box;width:58px;height:30px;padding:0 8px;border-radius:calc(var(--mi-round) - 3px);background:var(--mi-hover);font-size:14px;cursor:text}.mt-pick input::placeholder{color:inherit;opacity:.65}
.mt-live{pointer-events:none}.mt-live svg{display:block;width:100%;height:100%}.mt-live.on{pointer-events:auto;cursor:grab;touch-action:none;outline:1.5px solid var(--mi-main);outline-offset:3px;border-radius:4px}.mt-live.on:active{cursor:grabbing}
.mt-dot{width:11px;height:11px;margin:-5.5px 0 0 -5.5px;border-radius:50%;background:var(--mi-main);box-shadow:0 0 0 2px var(--mi-bg)}.mt-say{padding:2px 7px;border-radius:6px;background:var(--mi-bg);color:var(--mi-text);box-shadow:var(--mi-shadow);font-size:12.5px;line-height:18px;white-space:nowrap;font-variant-numeric:tabular-nums}
.mt-slide{display:grid;gap:2px;pointer-events:auto;color:var(--mi-text)}.mt-slide label{display:grid;grid-template-columns:16px 1fr 38px;gap:8px;align-items:center;height:28px;font-size:14px}.mt-slide i{font-family:"STIX Two Math","Cambria Math",serif;font-size:17px;text-align:right}.mt-slide output{font-variant-numeric:tabular-nums}
.mt input[type=range]{all:unset;height:24px;width:100%;cursor:pointer;touch-action:none;background:linear-gradient(var(--mi-line),var(--mi-line)) center/100% 3px no-repeat}.mt input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:15px;height:15px;border-radius:50%;background:var(--mi-main)}.mt input[type=range]::-moz-range-thumb{width:15px;height:15px;border:0;border-radius:50%;background:var(--mi-main)}
.mt-bar,.mt-pick{transition:opacity .16s ease-out,scale .5s ${SPRING}}@starting-style{.mt-bar,.mt-pick{opacity:0;scale:.8}}.mt-bar button,.mt-pick button{transition:background .14s,scale .45s ${SPRING}}:is(.mt-bar,.mt-pick) button:active{scale:.9;transition:scale .09s ease-out}
.mt .grip{cursor:move;touch-action:none}.mt.touch :is(.mt-bar,.mt-pick) button{min-width:42px;height:42px}.mt.touch .mt-bar svg{width:21px;height:21px}.mt.touch .mt-pick input{height:42px;width:72px;font-size:16px}.mt.touch .mt-slide label{height:40px;grid-template-columns:18px 1fr 42px}.mt.touch input[type=range]{height:40px}.mt.touch input[type=range]::-webkit-slider-thumb{width:26px;height:26px}.mt.touch input[type=range]::-moz-range-thumb{width:26px;height:26px}`;
const ICON = { grip: '<path d="M12 3v18M3 12h18M9.5 5.500L12 3l2.500 2.500M9.500 18.500L12 21l2.500-2.500M5.500 9.500L3 12l2.500 2.500M18.500 9.500L21 12l-2.500 2.500"/>', look: '<path d="M8 12V5.700a1.500 1.500 0 013 0V11m0-.5V4.500a1.500 1.500 0 013 0V11m0-.5V6a1.500 1.500 0 013 0v7.500c0 4-2.300 6.500-5.700 6.500-2.600 0-4-1.100-5.300-3.200L4 13.400a1.500 1.500 0 012.500-1.600L8 13.600"/>', less: '<path d="M5 12h14"/>', more: '<path d="M5 12h14M12 5v14"/>', home: '<path d="M4.500 12a7.500 7.500 0 102.400-5.500M4.500 4v4.500H9"/>' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), say = v => { const s = Math.abs(v) >= 1e5 || (v && Math.abs(v) < 1e-3) ? v.toPrecision(3) : String(+v.toFixed(3)); return s.replace('-', '−'); };

export function mountTools(host, controls) {
  const layer = make('div', 'mt'), win = host.ownerDocument.defaultView, root = () => host.parentElement ?? host; host.append(layer); addStyle(host, CSS);
  const live = make('div', 'mt-live'), dot = make('div', 'mt-dot'), tag = make('div', 'mt-say'), bar = make('div', 'mt-bar'), pick = make('div', 'mt-pick'), slides = new Map(); layer.append(live, dot, tag, bar, pick); for (const e of [live, dot, tag, bar, pick]) e.hidden = true;
  let mouse = null, near = null, act = null, look = null, frame = 0, dead = false, fade = 0, saving = 0; const cache = new Map();
  // act: what is being changed, { g, box, view, set, wait }. look: the key of the graph being looked around in.
  const g = () => controls()?.graphs, later = () => { if (!frame && !dead) frame = win.requestAnimationFrame(paint); };

  /** From board places to places on the screen, and where this layer starts. */
  function frameOf() { const v = g().view(), r = root().getBoundingClientRect(), k = r.width / (root().clientWidth || r.width || 1), o = layer.getBoundingClientRect(); return { v, z: v.zoom * k, x: r.left - v.x * v.zoom * k, y: r.top - v.y * v.zoom * k, r, o }; }
  const on = (f, b) => ({ x: f.x + b.x * f.z, y: f.y + b.y * f.z, w: b.w * f.z, h: b.h * f.z }), put = (e, f, x, y) => { e.style.left = x - f.o.left + 'px'; e.style.top = y - f.o.top + 'px'; e.hidden = false; };
  const now = q => act?.g.key === q.key ? { ...q, box: act.box, view: act.view, set: act.set } : q;
  function shown(q) { const key = q.key + JSON.stringify([q.box.w, q.box.h, q.view, q.set]); if (!cache.has(key)) { if (cache.size > 30) cache.clear(); cache.set(key, g().draw(q.key, q.box, q)); } return cache.get(key); }

  function paint() {
    frame = 0; if (dead || !g()) return; const f = frameOf(), list = g().list().filter(q => q.box.w * f.z > 110).map(now), inside = (b, m) => mouse && mouse.x > b.x - m && mouse.x < b.x + b.w + m && mouse.y > b.y - m - 34 && mouse.y < b.y + b.h + m;
    if (look && !list.some(q => q.key === look)) look = null;
    const drawing_ = mouse?.down && !act, hit = drawing_ ? null : list.find(q => q.key === (act?.g.key ?? look)) ?? (mouse?.over === false ? null : [...list].reverse().find(q => inside(on(f, q.box), 10))); near = hit ?? null;
    dot.hidden = tag.hidden = true;
    // The graph while it is being changed. The one on the board is hidden until then.
    const q = hit ?? null, b = q && on(f, q.box);
    if (act || (look && q)) { put(live, f, b.x, b.y); live.style.width = b.w + 'px'; live.style.height = b.h + 'px'; live.classList.toggle('on', !!look); if (act) { const s = shown(q); if (s && live.dataset.svg !== s.svg) { live.dataset.svg = s.svg; live.replaceChildren(drawing(s.svg)); } dress(live, root().querySelector('canvas')); } else if (live.dataset.svg) { delete live.dataset.svg; live.replaceChildren(); } } else if (!saving) { live.hidden = true; live.classList.remove('on'); if (live.dataset.svg) { delete live.dataset.svg; live.replaceChildren(); } }
    if (q && (b.w > 150)) {
      home.hidden = !q.view; eye.setAttribute('aria-pressed', look === q.key); bar.hidden = false; const w = bar.offsetWidth, h = bar.offsetHeight; put(bar, f, clamp(b.x + b.w - w, f.r.left + 6, f.r.right - w - 6), clamp(b.y - h - 6, f.r.top + 6, f.r.bottom - h - 6));
      if (mouse && !act?.moving && mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h) trace(q, b, f);
    } else bar.hidden = true;
    sliders(list, f); choices(f); offers.paint(f);
  }
  /** The dot on the nearest curve. It jumps to the special points: crossings, turning points and meetings. */
  function trace(q, b, f) {
    const s = shown(q); if (!s) return; const k = s.wide / b.w, mx = (mouse.x - b.x) * k, my = (mouse.y - b.y) * (s.high / b.h), v = s.pic.view, X = px => v.x0 + px / s.wide * (v.x1 - v.x0), Y = py => v.y1 - py / s.high * (v.y1 - v.y0), PY = y => (v.y1 - y) / (v.y1 - v.y0) * s.high; let best = null;
    const take = (px, py, x, y, d) => { if (py >= -2 && py <= s.high + 2 && (!best || d < best.d)) best = { px, py, x, y, d }; };
    s.pic.curves.forEach((c, i) => { if (!c) return; const at = s.along[i]; if (at) { const y = at(X(mx)); if (Number.isFinite(y)) take(mx, PY(y), X(mx), y, Math.min(Math.abs(PY(y) - my), 1e6)); } for (const l of c.strokes) for (const p of l) { const d = Math.hypot(p[0] - mx, p[1] - my); if (!at || d < 14 * k) take(p[0], p[1], X(p[0]), at ? at(X(p[0])) : Y(p[1]), d); } });
    for (const p of s.pic.points) { const d = Math.hypot(p.px - mx, p.py - my); if (d < 13 * k) { best = { px: p.px, py: p.py, x: p.x, y: p.y, d: 0 }; } }
    if (!best || best.d > (look ? 1e6 : 42 * k)) return; const x = b.x + best.px / k, y = b.y + best.py / (s.high / b.h); put(dot, f, x, y); const r = (v.x1 - v.x0) / b.w, digits = z => +z.toFixed(Math.max(0, Math.min(6, Math.ceil(-Math.log10(r)) + 0))); tag.textContent = best.d ? `(${say(digits(best.x))}, ${say(digits(best.y))})` : `(${say(best.x)}, ${say(best.y)})`; tag.hidden = false;
    put(tag, f, clamp(x + 11, f.r.left + 4, f.r.right - tag.offsetWidth - 4), y - 32 < f.r.top + 4 ? y + 12 : y - 32);
  }
  function sliders(list, f) {
    const want = new Set(); for (const q of list) { if (!q.free.length || q.box.w * f.z < 150) continue; want.add(q.key); const b = on(f, q.box); let s = slides.get(q.key);
      if (!s || s.free !== q.free.join()) { s?.node.remove(); const node = make('div', 'mt-slide'), rows = {}; keepIn(node); for (const n of q.free) { const l = make('label'), i = make('input'), o = make('output'); i.type = 'range'; i.min = -10; i.max = 10; i.step = .1; i.setAttribute('aria-label', 'Value of ' + n); i.oninput = () => { const q = list_(key); if (!q) return; const held = act ?? begin(q); held.view ??= shown(q).pic.view; held.set = { ...held.set, [n]: +i.value }; later(); }; i.onchange = () => finish(); l.append(make('i', '', n), i, o); node.append(l); rows[n] = [i, o]; } const key = q.key; layer.append(node); slides.set(q.key, s = { node, rows, free: q.free.join() }); }
      put(s.node, f, b.x, b.y + b.h + 4); s.node.style.width = Math.min(b.w, 300) + 'px'; for (const n of q.free) { const [i, o] = s.rows[n], v = q.set[n]; if (+i.value !== v) i.value = v; o.textContent = say(v); } }
    for (const [k, s] of slides) if (!want.has(k)) { s.node.remove(); slides.delete(k); }
  }

  // ---- changing a graph ----
  const list_ = key => g()?.list().find(q => q.key === key);
  function begin(q) { win.clearTimeout(fade); saving = 0; act = { g: q, box: { ...q.box }, view: q.view, set: q.set }; g().hide(q.id, true); return act; }
  function finish() { const a = act; if (!a) return; win.clearTimeout(a.wait); const moved = a.box.x !== a.g.box.x || a.box.y !== a.g.box.y; act = null; g().set(a.g.key, { view: a.view, set: a.set, ...(moved && { box: a.box }) }); if (list_(a.g.key)?.id === a.g.id) g().hide(a.g.id, false);
    // The board needs a moment to show the new picture, so this one stays until then.
    saving = 1; fade = win.setTimeout(() => { saving = 0; later(); }, 160); later(); }
  const soon = () => { win.clearTimeout(act.wait); act.wait = win.setTimeout(finish, 260); later(); };
  const current = () => act ?? (near ? begin(list_(near.key)) : null);
  function zoom(k, X, Y) { const a = current(); if (!a) return; const v = a.view ?? shown({ ...a.g, view: a.view, set: a.set, box: a.box }).pic.view, f = frameOf(), b = on(f, a.box), px = X === undefined ? .5 : clamp((X - b.x) / b.w, 0, 1), py = Y === undefined ? .5 : clamp((Y - b.y) / b.h, 0, 1), cx = v.x0 + px * (v.x1 - v.x0), cy = v.y1 - py * (v.y1 - v.y0), w = (v.x1 - v.x0) * k; if (w < 1e-6 || w > 1e7) return; a.view = { x0: cx - (cx - v.x0) * k, x1: cx + (v.x1 - cx) * k, y0: cy - (cy - v.y0) * k, y1: cy + (v.y1 - cy) * k }; }
  function pan(dx, dy) { const a = current(); if (!a) return; const v = a.view ?? shown({ ...a.g, box: a.box }).pic.view, f = frameOf(), b = on(f, a.box), x = dx / b.w * (v.x1 - v.x0), y = dy / b.h * (v.y1 - v.y0); a.view = { x0: v.x0 - x, x1: v.x1 - x, y0: v.y0 + y, y1: v.y1 + y }; }

  const grip = button('Move the graph', ICON.grip, () => {}), eye = button('Look around inside the graph', ICON.look, () => { look = look ? null : near?.key ?? null; later(); }), home = button('Back to the first view', ICON.home, () => { const a = current(); if (a) { a.view = undefined; finish(); } }); grip.className = 'grip';
  bar.append(grip, eye, button('Zoom out', ICON.less, () => { zoom(1.4); if (act) soon(); }), button('Zoom in', ICON.more, () => { zoom(1 / 1.4); if (act) soon(); }), home); bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Graph'); keepIn(bar); keepIn(live); keepIn(pick);
  grip.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); const a = current(); if (!a) return; const s = (e.shiftKey ? 40 : 10) / frameOf().z; a.box = { ...a.box, x: a.box.x + d[0] * s, y: a.box.y + d[1] * s }; soon(); });
  /** Follows a finger, pen or mouse from the moment it goes down. */
  function drag(node, start, moved, end) { const on = new Map(); node.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); node.setPointerCapture(e.pointerId); on.set(e.pointerId, [e.clientX, e.clientY]); start(e); }); node.addEventListener('pointermove', e => { const p = on.get(e.pointerId); if (!p) return; const was = [...on.values()]; on.set(e.pointerId, [e.clientX, e.clientY]); moved(e.clientX - p[0], e.clientY - p[1], was, [...on.values()]); later(); }); for (const t of ['pointerup', 'pointercancel']) node.addEventListener(t, e => { if (on.delete(e.pointerId) && !on.size) end(); }); }
  drag(grip, () => { const a = current(); if (a) a.moving = true; }, (x, y) => { if (!act) return; const z = frameOf().z; act.box = { ...act.box, x: act.box.x + x / z, y: act.box.y + y / z }; }, () => { if (act && act.box.x === act.g.box.x && act.box.y === act.g.box.y) { const a = act; act = null; g().hide(a.g.id, false); later(); } else finish(); });
  drag(live, () => { if (act) win.clearTimeout(act.wait); }, (x, y, was, is) => { if (is.length > 1) { const mid = l => [(l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2], far = l => Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) || 1, m = mid(was), n = mid(is); pan(n[0] - m[0], n[1] - m[1]); zoom(far(was) / far(is), ...n); } else pan(x, y); }, () => { if (act) finish(); });
  live.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -60, 60) * (e.ctrlKey ? .012 : .005)), e.clientX, e.clientY); if (act) soon(); }, { passive: false });

  // ---- a symbol that was read wrongly ----
  let sel = null, built = ''; const field = make('input'), form = make('form'); field.type = 'text'; field.maxLength = 6; field.placeholder = 'other'; field.setAttribute('aria-label', 'What the selected ink says'); form.append(field); form.onsubmit = e => { e.preventDefault(); if (field.value.trim() && controls().teach(field.value)) field.value = ''; };
  function choices(f) {
    const show = sel?.guesses.length && !g().busy() && !mouse?.down; pick.hidden = !show; if (!show) return; if (built !== sel.key) { built = sel.key; pick.replaceChildren(...sel.guesses.map(l => { const b = button(`This is ${l}`, '', () => controls().teach(l)); b.textContent = l; return b; }), form); }
    pick.hidden = false; const b = on(f, sel.box), w = pick.offsetWidth, h = pick.offsetHeight, y = b.y + b.h + 14; put(pick, f, clamp(b.x + b.w / 2 - w / 2, f.r.left + 6, f.r.right - w - 6), y + h > f.r.bottom - 6 ? b.y - h - 14 : y);
  }

  /** The top of whatever the board keeps along its lower edge. */
  const foot = f => { const { root: r, list = [] } = g().menus?.() ?? {}; return [...list].map(e => e.getBoundingClientRect()).filter(b => b.width && b.top > f.r.top + .7 * f.r.height).reduce((y, b) => Math.min(y, b.top), f.r.bottom); };
  const offers = mountOffers({ layer, controls, on, put, later, root, win, mouse: () => mouse, foot });
  /** A tap on a faint answer keeps it. A tap on a graph while the pen tool is on shows its buttons. Right after a stroke, a dot on a graph is a dot. */
  let wrote = -1e9; const clock = () => win.performance.now(), untap = mountTaps({ win, layer, find(e) {
    const path = e.composedPath(); if (!g() || act || !path.includes(root()) || path[0].closest?.('button,a,input,textarea,select,label,[role=menu],[role=dialog],[contenteditable=true]')) return null;
    const s = offers.under(e.clientX, e.clientY), calm = clock() - wrote > 900; if (s && (!s.graph || calm)) return s.take; if (!calm || look || !g().drawing()) return null;
    const f = frameOf(), q = g().list().find(q => { const b = on(f, q.box); return b.w > 150 && e.clientX > b.x && e.clientX < b.x + b.w && e.clientY > b.y && e.clientY < b.y + b.h; }); return q && (() => { mouse = { x: e.clientX, y: e.clientY, over: true, down: false }; later(); });
  } });
  const track = e => { const into = e.composedPath(), over = into.includes(root()) || !!act; mouse = { x: e.clientX, y: e.clientY, over, down: e.type === 'pointerdown' ? !into.includes(layer) && !(e.pointerType === 'touch' && offers.pen) : e.type === 'pointerup' || e.type === 'pointercancel' ? false : e.buttons ? mouse?.down : false }; if (e.type === 'pointerup' && !into.includes(layer)) wrote = clock(); if (e.type === 'pointerdown' && look && !into.includes(layer)) look = null; later(); };
  const esc = e => { if (e.key === 'Escape' && look) { look = null; later(); } }; const types = ['pointermove', 'pointerdown', 'pointerup', 'pointercancel']; for (const t of types) win.addEventListener(t, track, { capture: true, passive: true }); win.addEventListener('keydown', esc, true);
  // Moving or zooming the board is not announced, so look again while something is showing.
  let before = ''; const beat = win.setInterval(() => { if (!g() || document.hidden) return; const v = g().view(), key = [v.x, v.y, v.zoom, v.w, v.h, ...g().list().map(q => q.id + q.box.x + q.box.y + q.box.w + q.box.h)].join(); if (key !== before) { before = key; follow(); } }, 120); let steps = 0;
  function follow() { steps = 14; const go = () => { if (dead) return; paint(); if (--steps > 0) win.requestAnimationFrame(go); }; go(); }
  for (const e of [win]) e.addEventListener('wheel', later, { capture: true, passive: true });
  return {
    update(s) { sel = s.on ? s.selection : null; if (!sel) built = ''; cache.clear(); if (g()) controls().offers.show(); offers.update(s); later(); },
    remove() { if (act) finish(); dead = true; untap(); offers.remove(); win.clearTimeout(fade); win.clearInterval(beat); for (const t of types) win.removeEventListener(t, track, true); win.removeEventListener('keydown', esc, true); win.removeEventListener('wheel', later, true); layer.remove(); },
  };
}
