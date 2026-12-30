// One button beside the board's own buttons. It opens a small box with the line you are on, its answer, and two switches.
import { addStyle, button, keepIn, make, setHTML } from './dom.js'; import { mountTools } from './tools.js';
export { addStyle, setHTML };

// Sizes, corners and colours are the ones the board itself uses: first Excalidraw's, then tldraw's, then our own canvas.
const CSS = `.mi,.mt{--mi-bg:var(--island-bg-color,var(--tl-color-panel,var(--ink-bar,#fff)));--mi-text:var(--color-on-surface,var(--tl-color-text-1,var(--ink-bar-text,#1b1b1f)));--mi-line:var(--default-border-color,var(--tl-color-divider,#dcdce0));--mi-hover:var(--button-hover-bg,var(--tl-color-muted-2,color-mix(in srgb,currentColor 9%,transparent)));--mi-main:var(--color-primary,var(--tl-color-selected,#2f5fe0));--mi-shadow:var(--shadow-island,var(--tl-shadow-2,0 0 0 1px var(--mi-line)));--mi-round:var(--border-radius-lg,var(--tl-radius-3,10px));--mi-size:40px;font:14px/1.45 var(--ui-font,var(--tl-font-sans,inherit));letter-spacing:normal;text-align:left;color-scheme:light}.tl-container :is(.mi,.mt){font-family:inherit;font-size:13px;font-weight:500}
.excalidraw.theme--dark :is(.mi,.mt),.tl-theme__dark :is(.mi,.mt),.dark:is(.mi,.mt),.mi.dark~.mt{color-scheme:dark}.mi{position:relative;z-index:2;color:var(--mi-text);pointer-events:auto}.mi *,.mt *{box-sizing:border-box}
:is(.mi,.mt) button{all:unset;box-sizing:border-box;display:grid;place-items:center;min-width:30px;height:30px;border-radius:calc(var(--mi-round) - 3px);cursor:pointer}:is(.mi,.mt) button:hover{background:var(--mi-hover)}.mt button[aria-pressed=true]{background:var(--mi-main);color:var(--mi-bg)}:is(.mi,.mt) :focus-visible{outline:2px solid var(--mi-main);outline-offset:1px}
:is(.mi,.mt) button svg{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.mt-bar svg,.mi svg{width:18px;height:18px}.mi [hidden]{display:none!important}
.mi .mi-open{position:relative;width:var(--mi-size);height:var(--mi-size);border-radius:var(--mi-round);background:var(--mi-face,var(--mi-bg));box-shadow:var(--mi-edge,var(--mi-shadow))}.mi .mi-open:hover{background:linear-gradient(var(--mi-hover),var(--mi-hover)),var(--mi-face,var(--mi-bg))}.mi .mi-open svg{width:20px;height:20px}.mi.off .mi-open svg{opacity:.45}
.mi .mi-open.news::after{content:'';position:absolute;right:7px;top:7px;width:6px;height:6px;border-radius:50%;background:var(--mi-main)}
.mi .mi-pop{position:absolute;right:0;bottom:calc(100% + 8px);width:min(280px,calc(100vw - 24px));padding:6px;border-radius:var(--mi-round);background:var(--mi-bg);box-shadow:var(--mi-shadow)}.mi .mi-now{padding:6px 8px 10px;border-bottom:1px solid var(--mi-line);margin-bottom:6px;overflow-wrap:anywhere}
.mi .mi-line,.mi .mi-a{overflow-x:auto;overflow-y:hidden;padding:2px 0}.mi .mi-a{font-size:1.1em}.mi .mi-a small{font-size:13px;opacity:.75}.mi math{display:inline math;font-size:18px;font-family:"STIX Two Math","Cambria Math","Noto Sans Math",math;line-height:1.35}.mi .mi-n{font-size:13px;opacity:.85;margin-top:4px}
.mi label{display:flex;align-items:center;justify-content:space-between;gap:12px;height:34px;padding:0 8px;border-radius:calc(var(--mi-round) - 3px);cursor:pointer}.mi label:hover{background:var(--mi-hover)}.mi input[type=checkbox]{all:unset;box-sizing:border-box;width:30px;height:18px;border-radius:9px;background:color-mix(in srgb,currentColor 28%,transparent);position:relative;cursor:pointer}.mi input[type=checkbox]::after{content:'';position:absolute;left:2px;top:2px;width:14px;height:14px;border-radius:50%;background:#fff}.mi input[type=checkbox]:checked{background:var(--mi-main)}.mi input[type=checkbox]:checked::after{left:14px}
.mi .mi-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}`;
const ICON = '<path d="M3 13.500l2-1 3.200 6.500L12 5h9"/><path d="M13.500 11l5 6.500M18.500 11l-5 6.500"/>';

/** Returns { update, remove }. Pass update as attachMaths' onUpdate. The host only has to be inside the board's element: the button finds its own place. */
export function mountPanel(host, controls) {
  const doc = host.ownerDocument, box = make('div', 'mi'), pop = make('div', 'mi-pop'), now = make('div', 'mi-now'), heard = make('div', 'mi-sr'); heard.setAttribute('aria-live', 'polite'); pop.hidden = true; pop.setAttribute('role', 'group'); pop.setAttribute('aria-label', 'Maths');
  const tick = (text, fn) => { const l = make('label', '', text), i = make('input'); i.type = 'checkbox'; i.setAttribute('role', 'switch'); i.onchange = () => fn(i.checked); l.append(i); return [l, i]; }, [onL, on] = tick('Solve as I write', v => controls().setOn(v)), [degL, deg] = tick('Angles in degrees', v => controls().setDegrees(v));
  const open = button('Maths', ICON, () => show(pop.hidden)), show = v => { pop.hidden = !v; open.setAttribute('aria-expanded', v); if (v) { seen = said; open.classList.remove('news'); } }; open.classList.add('mi-open'); open.setAttribute('aria-expanded', 'false');
  pop.append(now, onL, degL); box.append(open, pop, heard); keepIn(box); host.append(box); addStyle(host, CSS); const tools = mountTools(host, controls); let said = '', seen = '', last = null;
  const away = e => { if (!pop.hidden && !e.composedPath().includes(box)) show(false); }, esc = e => { if (e.key === 'Escape' && !pop.hidden) { show(false); open.focus(); e.stopPropagation(); } }; doc.addEventListener('pointerdown', away, true); box.addEventListener('keydown', esc);

  /** Beside the board's own help button, or in the corner, above anything that is already there. */
  function dock() {
    const root = host.parentElement; if (!root) return; const r = root.getBoundingClientRect(), rect = s => [...root.querySelectorAll(s)].map(e => e.getBoundingClientRect()).filter(b => b.width && b.height), help = rect('.help-icon, .tlui-help-menu')[0]; let right = 14, bottom = 14, size = 40;
    if (help && r.right - help.right < 120 && r.bottom - help.bottom < 120) { size = Math.round(help.height); right = r.right - help.left + 8; bottom = r.bottom - help.bottom; } else { const bar = rect('.ink-bar')[0]; if (bar) { size = Math.round(bar.height); bottom = r.bottom - bar.bottom; } }
    const at = () => ({ l: r.right - right - size, t: r.bottom - bottom - size, r: r.right - right, b: r.bottom - bottom }); for (const o of rect('[class*="tl-watermark"], .App-bottom-bar > .Island, .ink-bar, .tlui-main-toolbar__inner, .tlui-toolbar__inner, .layer-ui__wrapper__footer-right > *')) { const a = at(); if (o.left < a.r + 6 && o.right > a.l - 6 && o.top < a.b + 6 && o.bottom > a.t - 6 && !(help && o.left <= help.left && o.right >= help.right && o.width < help.width + 20)) bottom = r.bottom - o.top + 8; }
    // Anything else that can be clicked there, such as a link the site added: go above it.
    for (let i = 0; i < 3; i++) { const p = at(), hit = [[p.l, p.t], [p.r, p.t], [p.l, p.b], [p.r, p.b], [(p.l + p.r) / 2, (p.t + p.b) / 2]].flatMap(([x, y]) => doc.elementsFromPoint?.(x, y) ?? []).map(e => e.closest('a, button')).find(e => e && !host.contains(e)); if (!hit) break; bottom = r.bottom - hit.getBoundingClientRect().top + 8; }
    Object.assign(host.style, { position: 'absolute', left: 'auto', top: 'auto', right: right + 'px', bottom: bottom + 'px', zIndex: host.style.zIndex || 300, pointerEvents: 'none' }); box.style.setProperty('--mi-size', size + 'px');
  }
  const eye = globalThis.ResizeObserver ? new ResizeObserver(dock) : null; eye?.observe(host.parentElement ?? host); dock(); const again = [100, 600, 2000].map(t => setTimeout(dock, t));      // the board's own buttons may arrive later

  function update(s) {
    dock(); tools.update(s); on.checked = s.on; deg.checked = s.degrees; box.classList.toggle('off', !s.on); degL.hidden = !s.on || !(s.degrees || s.lines.some(l => /sin|cos|tan|sec|csc|cot/.test(l.text)));
    const chosen = s.selection && s.lines.find(l => l.symbols.some(y => y.ids.some(i => s.selection.key.split(',').includes(String(i))))), l = !s.on ? null : chosen ?? s.lines[s.latest] ?? s.lines.at(-1), key = s.on + JSON.stringify(l ? [l.mathml, l.answers, l.note, l.right] : null); if (key === last) return; last = key;
    if (!l) { now.replaceChildren(make('div', 'mi-n', s.on ? 'Write something like 3x + 5 = 20. If a symbol is read wrongly, select it and choose the right one.' : 'Solving is off.')); return; }
    const line = make('div', 'mi-line'); setHTML(line, l.mathml, l.text); now.replaceChildren(line);
    if (l.answers.length) { const a = make('div', 'mi-a'); l.answers.forEach((z, i) => { if (i) a.append(l.kind === 'range' ? ' or ' : ', '); const one = make('span'); setHTML(one, z.mathml, z.text); a.append(one); if (z.approx) a.append(make('small', '', ` ≈ ${z.approx.replace('-', '−')}`)); }); now.append(a); }
    if (l.note) now.append(make('div', 'mi-n', l.note));
    said = l.note ?? ''; const plain = l.text + ' ' + l.answers.map(z => z.text).join(', ') + ' ' + said; if (heard.textContent !== plain) heard.textContent = plain; if (!pop.hidden) seen = said; open.classList.toggle('news', !!said && said !== seen);
  }
  return { update, remove: () => { eye?.disconnect(); again.forEach(clearTimeout); doc.removeEventListener('pointerdown', away, true); tools.remove(); box.remove(); } };
}
