// A short tap with a pen, finger or mouse can mean "yes" without leaving a dot. Anything that moves or lasts longer is writing, and goes to the board from its very first point.
const KEEP = ['bubbles', 'cancelable', 'composed', 'pointerId', 'pointerType', 'isPrimary', 'clientX', 'clientY', 'screenX', 'screenY', 'button', 'buttons', 'pressure', 'width', 'height', 'tiltX', 'tiltY', 'twist', 'detail', 'ctrlKey', 'shiftKey', 'altKey', 'metaKey'];
const REACH = { pen: 6, touch: 12, mouse: 4 }, LONG = 450, TYPES = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'];

/** find(e) returns what a tap in this place would do, or null. Also keeps a resting palm away from the board while the pen is writing. */
export function mountTaps({ win, find, layer }) {
  let held = null, pen = null; const given = new WeakSet(), palms = new Set(), stop = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  /** It was writing after all: the board gets the start it has not seen yet. */
  const release = () => { const h = held; held = null; const e = new win.PointerEvent('pointerdown', h.init); given.add(e); h.target.dispatchEvent(e); };
  const on = e => {
    if (given.has(e)) return; const id = e.pointerId, type = e.type, ends = type === 'pointerup' || type === 'pointercancel';
    if (palms.has(id)) { if (ends) palms.delete(id); return stop(e); }
    if (e.pointerType === 'pen') { if (type === 'pointerdown') pen = id; else if (ends || !e.buttons) pen = null; } else if (type === 'pointerdown' && e.pointerType === 'touch' && pen !== null) { palms.add(id); return stop(e); }
    if (type === 'pointerdown') {
      if (held) return release();      // a second finger: the person is zooming
      if (e.button || e.ctrlKey || e.metaKey || e.composedPath().includes(layer)) return; const act = find(e); if (!act) return;
      held = { id, act, at: win.performance.now(), x: e.clientX, y: e.clientY, reach: REACH[e.pointerType] ?? 6, target: e.composedPath()[0], init: Object.fromEntries(KEEP.map(k => [k, e[k]])) }; return stop(e);
    }
    if (held?.id !== id) return; if (type === 'pointercancel') { held = null; return stop(e); }
    if (Math.hypot(e.clientX - held.x, e.clientY - held.y) > held.reach || win.performance.now() - held.at > LONG) return release(); stop(e); if (ends) { const { act } = held; held = null; act(); }
  };
  for (const t of TYPES) win.addEventListener(t, on, { capture: true });
  return () => { for (const t of TYPES) win.removeEventListener(t, on, true); };
}
