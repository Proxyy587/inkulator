// Handwritten maths inside tldraw. This file only calls the editor object it is given; it contains no tldraw code.
import { attach, boxOf, hash, name } from 'math-ink-board';
import { decode, encode } from './path.js';
export { mountPanel } from 'math-ink-board';

const TAG = 'mathInk', SIZES = ['s', 'm', 'l', 'xl'];
/** Was this shape made by the plug-in? A copy that someone pasted is ordinary ink, so it can be used in the next sum. */
export const isOurs = s => s.meta?.[TAG]?.self === s.id;
export const isInk = s => s.type === 'draw' && s.props.isComplete !== false && !isOurs(s);

/** Graphs are drawn straight on the board, without a card, in colours that suit its light or dark theme. */
const LIGHT = { name: 'light', card: false, colors: { '#fff': '#f9fafb', '#e9ecef': '#e6e8eb' } };
const DARK = { name: 'dark', card: false, colors: { '#fff': '#101011', '#e9ecef': '#26282b', '#ced4da': '#3a3d41', '#495057': '#a9adb3', '#1f2a44': '#f2f2f2', '#1971c2': '#6ea8ff', '#2f9e44': '#5fce7b', '#9c36b5': '#d48bee', '#c2255c': '#fa9dbd', '#e8590c': '#ffa861' } };

/** Tells the shared part what is on a tldraw page. */
function adapter(editor, color) {
  const shapes = () => editor.getCurrentPageShapes(), box = s => { const b = editor.getShapePageBounds(s); return b ? { x: b.x, y: b.y, w: b.w, h: b.h } : { x: 0, y: 0, w: 0, h: 0 }; };
  // tldraw never changes a shape in place: a new object means a new version. Moving a group moves the ink inside it too, so the place counts as well.
  const seen = new WeakMap(), spots = new WeakMap(); let count = 0;
  const version = s => { if (!seen.has(s)) seen.set(s, ++count); const m = editor.getShapePageTransform(s); let at = spots.get(m); if (at === undefined) spots.set(m, at = [m.a, m.b, m.c, m.d, m.e, m.f].map(v => Math.round(v * 1000) / 1000).join()); return seen.get(s) + '@' + at; };
  const points = s => { const m = editor.getShapePageTransform(s), { segments, scaleX = 1, scaleY = 1 } = s.props; return segments.flatMap(decode).map(([x, y]) => [x * scaleX, y * scaleY]).map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]); };
  const quiet = f => editor.run(f, { history: 'ignore', ignoreShapeLock: true });      // undo stays about what the person did
  const assets = () => new Set(shapes().map(s => s.props.assetId).filter(Boolean));
  return {
    ink: () => shapes().filter(isInk).map(s => ({ id: s.id, version: version(s), points: points(s) })),
    version: () => (editor.user?.getIsDarkMode?.() ? 'dark ' : '') + editor.getCurrentPageId() + shapes().filter(s => !isOurs(s) && s.type !== 'group').map(s => s.id + version(s)).join(),
    ours: () => shapes().filter(isOurs).map(s => ({ id: s.id, box: box(s), data: s.meta[TAG], turned: Math.abs(editor.getShapePageTransform(s).b) > 1e-4 })),
    others: () => shapes().filter(s => !isOurs(s) && !['draw', 'highlight', 'group', 'frame'].includes(s.type)).map(box),
    selected: () => { const all = new Map(shapes().map(s => [s.id, s])); return editor.getSelectedShapeIds().filter(id => all.has(id) && isInk(all.get(id))); },
    busy: () => editor.getIsReadonly() || editor.isInAny('draw.drawing', 'eraser.erasing', 'select.translating', 'select.resizing', 'select.rotating'),
    view: () => { const b = editor.getViewportPageBounds(); return { zoom: editor.getZoomLevel(), x: b.x, y: b.y, w: b.w, h: b.h }; },
    page: () => editor.getCurrentPageId(),
    skin: () => editor.user?.getIsDarkMode?.() ? DARK : LIGHT,
    watch(fn) {
      // tldraw also reports every mouse move, so listen only for what matters here.
      const near = r => ['shape', 'instance_page_state', 'instance'].includes(r.typeName), off = editor.store.listen(({ changes: c }) => { if ([...Object.values(c.added), ...Object.values(c.updated).map(u => u[1]), ...Object.values(c.removed)].some(near)) fn(); });
      // The theme is not part of the drawing, so its change is seen on the board's element.
      const box = editor.getContainer?.(), eye = box && globalThis.MutationObserver ? new MutationObserver(() => { const d = editor.user?.getIsDarkMode?.(); if (d !== was) { was = d; fn(); } }) : null; let was = editor.user?.getIsDarkMode?.(); eye?.observe(box, { attributes: true, attributeFilter: ['class'] });
      return () => { off(); eye?.disconnect(); };
    },
    drawing: () => editor.getCurrentToolId?.() === 'draw',
    menus: () => { const root = editor.getContainer?.(); return { root, list: root?.querySelectorAll?.('.tlui-style-panel__wrapper, .tlui-menu-zone, .tlui-main-toolbar__inner, .tlui-toolbar__inner, .mi-open') ?? [] }; },
    hide(id, on) { const s = editor.getShape(id); if (s) quiet(() => editor.updateShapes([{ id, type: s.type, opacity: on ? 0 : 1 }])); },
    pen: like => { const s = like.map(i => editor.getShape(i)).filter(Boolean), at = s[s.length >> 1], dark = editor.user?.getIsDarkMode?.(); return { color: color === 'blue' ? (dark ? '#4f72fc' : '#4465e9') : 'currentColor', width: ({ s: 2, m: 3.5, l: 5, xl: 10 }[at?.props.size] ?? 3.5) * 1.15 * (at?.props.scale ?? 1) }; },
    change(add, gone, { undo = false } = {}) {
      if (undo) editor.markHistoryStoppingPoint?.('answer'); (undo ? f => editor.run(f, { ignoreShapeLock: true }) : quiet)(() => {
        const here = assets(), old = [...gone].filter(id => editor.getShape(id)); if (old.length) editor.deleteShapes(old);
        for (const a of add) {
          const id = 'shape:' + name(), meta = { [TAG]: { ...a.data, self: id, group: a.group ?? null } };
          if (a.kind === 'answer') {
            const like = a.like.map(i => editor.getShape(i)).filter(Boolean), size = like.map(s => SIZES.indexOf(s.props.size)).filter(i => i >= 0).sort((p, q) => p - q), scale = like.map(s => s.props.scale ?? 1).sort((p, q) => p - q), [x, y] = a.points[0];
            editor.createShapes([{ id, type: 'draw', parentId: a.home, x, y, meta, props: { color, size: SIZES[size[size.length >> 1] ?? 1], scale: scale[scale.length >> 1] ?? 1, dash: 'draw', fill: 'none', segments: [encode(a.points.map(p => [p[0] - x, p[1] - y]))], isComplete: true, isClosed: false, isPen: false } }]);
          } else {
            const assetId = 'asset:' + hash(a.svg) + hash(a.svg + 'x'); if (!editor.getAsset(assetId)) editor.createAssets([{ id: assetId, typeName: 'asset', type: 'image', meta: {}, props: { name: 'graph.svg', src: 'data:image/svg+xml;base64,' + btoa(a.svg), w: a.width, h: a.height, mimeType: 'image/svg+xml', isAnimated: false } }]);
            editor.createShapes([{ id, type: 'image', parentId: a.home, x: a.box.x, y: a.box.y, meta, props: { assetId, w: a.box.w, h: a.box.h } }]);
          }
        }
        // Once an answer is finished it becomes one thing to pick up. Grouping stops whatever the hand tool is doing, so only at rest.
        const done = add.filter(a => a.last); if (done.length && (!editor.isIn('select') || editor.isIn('select.idle'))) for (const a of done) { const ids = shapes().filter(s => isOurs(s) && s.meta[TAG].group === a.group).map(s => s.id); if (ids.length > 1) editor.groupShapes(ids, { select: false }); }
        const still = assets(), unused = [...here].filter(id => !still.has(id) && /^asset:/.test(id) && editor.getAsset(id)?.props.name === 'graph.svg' && !editor.store.allRecords().some(r => r.typeName === 'shape' && r.props.assetId === id)); if (unused.length) editor.deleteAssets(unused);
      });
    },
  };
}

/** const maths = attachMaths(editor); call maths.stop() when the board goes away. */
export const attachMaths = (editor, { color = 'blue', ...options } = {}) => attach(adapter(editor, color), options);
