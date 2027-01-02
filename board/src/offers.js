// A suggestion: the answer is written faintly after the line and becomes ink when the person accepts it, or, if they prefer, only a Solve or Graph button is shown. Tab, or a tap on the answer with a pen, finger or mouse, accepts; Esc, or simply writing on, does not.
import { SPRING, addStyle, dress, button, drawing, keepIn, make, setHTML } from './dom.js';

const CSS = `.mt .mo-note{display:flex;align-items:flex-start;gap:6px;max-width:min(270px,calc(100vw - 24px));padding:5px 10px 5px 7px;border-radius:var(--mi-round);background:var(--mi-bg);color:var(--mi-text);box-shadow:var(--mi-shadow);font-size:13px;font-weight:500;line-height:1.4;pointer-events:none;width:max-content}.mt .mo-note svg{flex:none;width:16px;height:16px;margin-top:1px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;opacity:.7}.mt .mo-note.yes svg{color:#2b9348;opacity:1}.mt .mo-note.no svg{color:#d6453d;opacity:1}.mt .mo-note math{font-size:15px;font-family:"STIX Two Math","Cambria Math","Noto Sans Math",math}.mt .mo-note .was{display:block;font-weight:400;opacity:.8}
.mo{pointer-events:none;overflow:visible}.mo svg{display:block;overflow:visible;width:100%;height:100%;fill:none;stroke-linecap:round;stroke-linejoin:round}.mo .faint{opacity:.42;transition:opacity .2s}.mo.dim .faint{opacity:.16}.excalidraw.theme--dark .own svg{filter:var(--theme-filter,invert(93%) hue-rotate(180deg))}.excalidraw.theme--dark .mo .faint{opacity:.55}.excalidraw.theme--dark .mo.dim .faint{opacity:.2}
.mt .mo-chip{display:flex;align-items:center;gap:2px;padding:2px;border-radius:var(--mi-round);background:var(--mi-face,var(--mi-bg));color:var(--mi-text);box-shadow:var(--mi-edge,var(--mi-shadow));pointer-events:auto;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.mt .mo-chip button{display:flex;align-items:center;justify-content:center;gap:5px;min-width:0;height:24px;padding:0 8px;border-radius:calc(var(--mi-round) - 2px);font-size:12px;font-weight:500;line-height:1;touch-action:manipulation;transition:background .14s,scale .45s ${SPRING}}.mt .mo-chip button:active{scale:.9;transition:scale .09s ease-out}.mt .mo-chip svg{width:14px;height:14px;stroke-width:2.2}
.mt .mo-chip .no{width:24px;padding:0;opacity:.6}.mt .mo-chip.touch button{height:44px;min-width:44px;padding:0;font-size:15px;color:var(--mi-main)}.mt .mo-chip.touch .yes{padding:0 14px 0 11px}.mt .mo-chip.touch svg{width:20px;height:20px}.mt .mo-chip.touch .no{width:44px;color:inherit}.mt .mo-chip:not(.touch) .say,.mt .mo-chip.touch .tab,.mt .mo-chip.touch.later .yes span,.mt .mo-chip:not(.touch) .yes svg,.mt .mo-chip:not(.touch) .no{display:none}.mt .mo-chip.done .yes svg{display:block}.mt .mo-chip.done span,.mt .mo-chip.done .no{display:none}.mt .mo-chip.done .yes{background:var(--mi-main);color:var(--mi-bg)}
.mt .mo-chip.touch.later .yes{padding:0}.mt .mo-chip.touch.thumb{gap:6px;padding:5px}.mt .mo-chip.touch.thumb .yes{height:48px;min-width:132px;font-size:16px;background:var(--mi-main);color:var(--mi-bg)}.mt .mo-chip.touch.thumb .no{width:48px;height:48px}
.mt .mo-chip.later:not(.touch) .yes span{display:none}.mt .mo-chip.later:not(.touch) .yes svg{display:block}.mt .mo-chip.later:not(.touch) .yes{width:24px;padding:0;opacity:.7}
.mt .mo-chip.ask{border-radius:var(--mi-round)}.mt .mo-chip.ask button{height:28px;padding:0 10px 0 8px;border-radius:calc(var(--mi-round) - 3px);font-size:13px;color:inherit}.mt .mo-chip.ask svg,.mt .mo-chip.ask:not(.touch) .yes svg{display:block;width:16px;height:16px;stroke-width:1.8;color:var(--mi-main)}.mt .mo-chip.ask.touch span{display:block}.mt .mo-chip.ask.touch button{height:44px;padding:0 14px 0 12px;font-size:15px}.mt .mo-chip.ask .no{display:none!important}.mt .mo-chip.ask.done span{display:none}.mt .mo-chip.ask.done .yes svg{color:inherit}.mt .mo-chip.ask.done .also{display:none}`;
const PEN = 'cubic-bezier(.42,.02,.3,1)', SOFT = 'cubic-bezier(.2,.9,.3,1)', TICK = '<path d="M5 12.500l4.500 4.500L19 7.500" pathLength="1"/>', ROOT = '<path d="M3 13.500l2-1 3.200 6.500L12 5h9"/><path d="M13.500 11l5 6.500M18.500 11l-5 6.500"/>', WAVE = '<path d="M4 4v16h16"/><path d="M7 15c3-9 6-9 7-4s3 4 6-4"/>', CROSS = '<path d="M7 7l10 10M17 7L7 17"/>';
const size = p => p.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0), n = v => +v.toFixed(2);
/** Pen points as one smooth line. */
const curve = (p, x, y) => { const q = p.map(a => [a[0] - x, a[1] - y]); if (q.length < 3) return `M${q.map(a => a.map(n).join(' ')).join('L')}${q.length < 2 ? 'h.01' : ''}`; let d = `M${q[0].map(n).join(' ')}`; for (let i = 1; i < q.length - 1; i++) d += `Q${q[i].map(n).join(' ')} ${n((q[i][0] + q[i + 1][0]) / 2)} ${n((q[i][1] + q[i + 1][1]) / 2)}`; return d + `L${q.at(-1).map(n).join(' ')}`; };

const INFO = '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.800h.01"/>';
export function mountOffers({ layer, controls, on, put, later, root, win, mouse, foot }) {
  addStyle(layer, CSS); const shown = new Map(), slips = new Map(), calm = () => win.matchMedia?.('(prefers-reduced-motion: reduce)').matches; let touch = !!win.matchMedia?.('(pointer: coarse)').matches, penSeen = false;
  const run = (e, frames, o) => e.animate(frames, { fill: 'both', ...o, ...(calm() ? { duration: 1, delay: 0 } : {}) }), after = (list, f) => Promise.allSettled(list.map(a => a.finished)).then(f);

  /** One stroke after another, with the small lift of the pen in between. */
  function write(paths, strokes, zoom, { quick = false } = {}) {
    const time = strokes.map(s => Math.max(60, Math.min(320, size(s) * zoom * 1.3))), lift = 36, all = time.reduce((a, b) => a + b + lift, 0), k = (quick ? Math.min(340, .45 * all) : Math.min(1000, all)) / all; let t = 0;
    return paths.map((p, i) => { const a = run(p, [{ strokeDashoffset: 1, opacity: 0 }, { opacity: 1, offset: .02 }, { strokeDashoffset: 0, opacity: 1 }], { duration: time[i] * k, delay: t, easing: PEN }); t += (time[i] + lift) * k; return a; });
  }
  function answer(o, zoom) {
    const w = o.pen.width, attrs = `stroke="${o.pen.color}" stroke-width="${w}" pathLength="1" stroke-dasharray="1.001 2"`, svg = cls => { const s = drawing(`<svg viewBox="0 0 ${n(o.box.w || 1)} ${n(o.box.h || 1)}" preserveAspectRatio="none" aria-hidden="true">${o.strokes.map(p => `<path d="${curve(p, o.box.x, o.box.y)}" ${attrs}/>`).join('')}`); s.classList.add(cls); return s; };
    const node = make('div', 'mo'), faint = svg('faint'), ink = svg('ink'); ink.style.cssText = 'position:absolute;inset:0'; node.append(faint, ink); const f = [...faint.children], k = [...ink.children]; for (const p of k) p.style.opacity = 0; layer.append(node);
    return { node, start: () => write(f, o.strokes, zoom), alone: () => { faint.style.display = 'none'; return write(k, o.strokes, zoom); }, ink: () => (f.forEach(p => p.getAnimations().forEach(a => a.finish())), write(k, o.strokes, zoom, { quick: true })) };
  }
  function graph(o) {
    const node = make('div', 'mo'), svg = drawing(o.svg); svg.setAttribute('preserveAspectRatio', 'none'); node.append(svg); layer.append(node); const lines = [...svg.querySelectorAll('polyline[stroke-width="3"]:not([stroke-dasharray])')], full = .5;
    return { node, start: () => [run(svg, [{ opacity: 0 }, { opacity: full }], { duration: 320, easing: 'ease-out' }), ...lines.map(p => { p.setAttribute('pathLength', 1); p.setAttribute('stroke-dasharray', '1.001 2'); return run(p, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 900, delay: 140, easing: PEN }); })], alone() { this.start(); return [run(svg, [{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' }), ...lines.flatMap(p => p.getAnimations())]; }, ink: () => [run(svg, [{ opacity: full }, { opacity: 1 }], { duration: 300, easing: SOFT })] };
  }
  function add(o, f) {
    const c = root().querySelector('canvas'), look = o.kind === 'graph' ? graph(o) : answer(o, f.z), s = { ...look, o, chip: null, written: false, going: false }; dress(s.node, c); shown.set(o.key, s);
    s.asks = !controls().state.ask; if (s.asks) { s.node.style.visibility = 'hidden'; s.written = true; return; }
    s.start(); win.setTimeout(() => { s.written = true; later(); }, 80);
  }
  function chip(s) {
    const c = s.chip = make('div', 'mo-chip'), graph = s.o.kind === 'graph', word = s.asks ? (graph ? 'Graph' : 'Solve') : 'Tab', yes = button(s.asks ? (graph ? 'Draw the graph' : 'Solve this') : graph ? 'Keep this graph (Tab)' : 'Keep this answer (Tab)', s.asks ? (graph ? WAVE : ROOT) : TICK, () => take(s)), no = button('Not now (Esc)', CROSS, () => leave(s)); if (s.asks) c.classList.add('ask'); yes.classList.add('yes'); no.classList.add('no'); yes.append(make('span', s.asks ? '' : 'tab', word)); if (!s.asks) yes.append(make('span', 'say', 'Keep')); yes.tabIndex = no.tabIndex = -1; c.append(yes, no); keepIn(c); layer.append(c); run(c, [{ opacity: 0, transform: 'translateY(3px) scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: SPRING });
  }
  /** Yes: ink runs through the faint writing, the button turns into a tick, and then the board has it. */
  function take(s) {
    if (s.going) return; s.going = true; if (s.chip) { const c = s.chip; c.classList.add('done'); if (s.asks) c.querySelector('.yes svg').replaceWith(drawing(`<svg viewBox="0 0 24 24" aria-hidden="true">${TICK}`)); const t = c.querySelector('.yes path'); t.style.strokeDasharray = '1'; run(t, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 200, easing: PEN }); after([run(c, [{ opacity: 1, transform: 'none' }, { opacity: 1, transform: 'scale(1.06)', offset: .25 }, { opacity: 1, transform: 'none', offset: .65 }, { opacity: 0, transform: 'scale(.9)' }], { duration: 560, easing: 'ease-out' })], () => c.remove()); try { win.navigator.vibrate?.(8); } catch {} }
    s.node.style.visibility = ''; after(s.asks ? s.alone() : s.ink(), () => { controls()?.offers.accept(s.o.key); win.setTimeout(() => gone(s, 140), 90); });
  }
  const gone = (s, time = 180) => { s.going = true; if (shown.get(s.o.key) === s) shown.delete(s.o.key); after([run(s.node, [{ opacity: 1 }, { opacity: 0 }], { duration: time, easing: 'ease-out' })], () => s.node.remove()); if (s.chip && !s.chip.classList.contains('done')) { const c = s.chip; after([run(c, [{ opacity: 1 }, { opacity: 0, transform: 'scale(.94)' }], { duration: 120 })], () => c.remove()); } };
  const leave = s => { if (s.going) return; controls()?.offers.dismiss(s.o.key); if (shown.has(s.o.key)) gone(s); };

  // ---- keys and fingers ----
  /** The line written last comes first. An answer and its graph go together. */
  const front = () => { const open = [...shown.values()].filter(s => !s.going), last = open.at(-1); return last ? open.filter(s => s === last || s.o.of.some(i => last.o.of.includes(i))) : []; };
  const key = e => {
    if ((e.key !== 'Tab' && e.key !== 'Escape') || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return; const at = e.composedPath()[0]; if (at?.isContentEditable || (at?.matches?.('a,button,input,textarea,select') && at.matches(':focus-visible')) || at?.closest?.('.mi')) return;
    const f = front(); if (!f.length) return; e.preventDefault(); e.stopImmediatePropagation(); f.forEach(e.key === 'Tab' ? take : leave);
  };
  /** Buttons are larger for a pen or finger than for a mouse. */
  const point = e => { const was = touch; touch = e.pointerType !== 'mouse'; if (e.pointerType === 'pen') penSeen = true; if (was !== touch) later(); };
  /** The suggestion under a tap. */
  const at = (x, y) => [...shown.values()].reverse().find(s => { if (s.asks || s.going || !s.written) return false; const r = s.node.getBoundingClientRect(), m = s.o.kind === 'graph' ? 0 : 14; return x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m; });
  win.addEventListener('keydown', key, true); win.addEventListener('pointerdown', point, true);

  return {
    update(state) { const now = new Map((state.on ? state.offers ?? [] : []).map(o => [o.key, o])); for (const s of [...shown.values()]) if (!now.has(s.o.key) && !s.going) gone(s); this.list = [...now.values()]; const asks = !state.ask; this.notes = state.on ? state.notes ?? [] : []; for (const s of [...shown.values()]) if (s.asks !== asks && !s.going) { s.node.remove(); s.chip?.remove(); shown.delete(s.o.key); } later(); },
    list: [], notes: [], get pen() { return penSeen; },
    /** What a tap here would accept: the answer, and its graph with it. */
    under(x, y) { const s = at(x, y); if (!s) { const t = [...slips.values()].find(t => { const r = t.node.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom; }); return t && { graph: false, take: () => controls()?.offers.hush(t.key) }; } return { graph: s.o.kind === 'graph', take: () => { const f = front(); (f.includes(s) ? f : [s]).forEach(take); } }; },
    paint(f) {
      const now = new Map(this.notes.map(n => [n.key, n])); for (const [k, t] of slips) if (!now.has(k)) { slips.delete(k); after([run(t.node, [{ opacity: 1 }, { opacity: 0 }], { duration: 120 })], () => t.node.remove()); }
      for (const o of this.notes) {
        let t = slips.get(o.key); if (!t) { const node = make('div', 'mo-note ' + o.tone), say = make('span', '', ''); node.setAttribute('role', 'status'); node.append(drawing(`<svg viewBox="0 0 24 24" aria-hidden="true">${o.tone === 'yes' ? TICK : o.tone === 'no' ? CROSS : INFO}`)); if (o.read) { const was = make('span', 'was', 'I read '), m = make('span'); setHTML(m, o.read, o.words); was.append(m); say.append(was); } say.append(o.text); node.append(say); layer.append(node); run(node, [{ opacity: 0, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: SOFT }); slips.set(o.key, t = { key: o.key, node }); }
        const p = on(f, { ...o.near, w: 0, h: 0 }), b = on(f, o.box), w = t.node.offsetWidth, h = t.node.offsetHeight, side = p.x + 14 + w < f.r.right - 6; t.node.hidden = !!mouse()?.down; put(t.node, f, side ? p.x + 14 : Math.max(f.r.left + 6, Math.min(b.x, f.r.right - w - 8)), side ? p.y - h / 2 : b.y + b.h + 8);
      }
      for (const o of this.list) if (!shown.has(o.key)) add(o, f);
      const first = front(), busy = mouse()?.down, phone = touch && !penSeen && f.r.width < 600; layer.classList.toggle('touch', touch);
      for (const s of shown.values()) {
        const b = on(f, s.o.box); put(s.node, f, b.x, b.y); s.node.style.width = b.w + 'px'; s.node.style.height = b.h + 'px'; s.node.classList.toggle('dim', !!busy && !s.going); if (s.going || !s.written) continue; if (!s.chip) chip(s);
        // An answer and its graph share one Tab. The other suggestions keep a small tick of their own.
        const c = s.chip, lead = first.includes(s); c.classList.toggle('touch', touch); c.classList.toggle('later', !s.asks && !lead); c.classList.toggle('thumb', phone && !s.asks && lead); c.hidden = !!busy || (!s.asks && lead && s !== first[0]); if (c.hidden) continue; const w = c.offsetWidth, h = c.offsetHeight;
        if (s.asks) { const p = on(f, { ...s.o.near, w: 0, h: 0 }), mate = s.o.kind === 'graph' && [...shown.values()].find(q => q !== s && q.o.kind === 'answer' && !q.going && q.chip && s.o.of.some(i => q.o.of.includes(i)) && Math.abs(q.o.near.y - s.o.near.y) < 1), x = p.x + 14 + (mate ? mate.chip.offsetWidth + 6 : 0), side = x + w < f.r.right - 6; put(c, f, side ? x : f.r.right - w - 8, side ? p.y - h / 2 : p.y + 26); continue; }
        if (phone && lead) { put(c, f, f.r.left + (f.r.width - w) / 2, foot(f) - h - 10); continue; }      // where the thumb is
        const side = b.x + b.w + 10 + w < f.r.right - 6;
        put(c, f, side ? b.x + b.w + 10 : Math.max(f.r.left + 6, Math.min(b.x + b.w - w, f.r.right - w - 6)), s.o.kind === 'graph' ? Math.max(f.r.top + 6, side ? b.y : b.y - h - 6) : side ? b.y + b.h / 2 - h / 2 : b.y + b.h + 8);
      }
    },
    remove() { win.removeEventListener('keydown', key, true); win.removeEventListener('pointerdown', point, true); for (const s of shown.values()) { s.node.remove(); s.chip?.remove(); } shown.clear(); for (const t of slips.values()) t.node.remove(); slips.clear(); },
  };
}
