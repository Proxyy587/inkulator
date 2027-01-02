// Handwritten maths inside Excalidraw. Answers are normal pen strokes and graphs are pictures, so they save, move and export like everything else.
import { fromExcalidraw } from 'math-ink-reader';
import { attach, boxOf, hash, name } from 'math-ink-board';
const PLAIN = { name: 'plain', card: false };      // graphs sit straight on the board, without a box
export { mountPanel, blocks } from 'math-ink-board';

const TAG = 'mathInk', number = () => Math.floor(Math.random() * 2 ** 31);
/** Was this element made by the plug-in? A copy that someone pasted is ordinary ink, so it can be used in the next sum. */
export const isOurs = e => e.customData?.[TAG]?.self === e.id;
export const isInk = e => e.type === 'freedraw' && !e.isDeleted && !isOurs(e);

/** An Excalidraw element with everything the board expects. */
function element(type, box, extra) {
  const id = name(); const { data, ...rest } = extra;
  return { id, type, x: box.x, y: box.y, width: box.w, height: box.h, angle: 0, strokeColor: '#1971c2', backgroundColor: 'transparent', fillStyle: 'solid', strokeWidth: 2, strokeStyle: 'solid', roughness: 0, opacity: 100, groupIds: [], frameId: null, index: null, roundness: null,
    seed: number(), version: 1, versionNonce: number(), isDeleted: false, boundElements: null, updated: Date.now(), link: null, locked: false, customData: { [TAG]: { ...data, self: id } }, ...rest };
}
const penStroke = (pts, extra) => { const [x, y] = pts[0], b = boxOf(pts); return element('freedraw', { x, y, w: b.w, h: b.h }, { ...extra, points: pts.map(p => [p[0] - x, p[1] - y]), pressures: [], simulatePressure: true, lastCommittedPoint: null }); };
const spot = e => ({ x: e.x + (e.points ? Math.min(...e.points.map(p => p[0])) : Math.min(0, e.width)), y: e.y + (e.points ? Math.min(...e.points.map(p => p[1])) : Math.min(0, e.height)), w: Math.abs(e.width), h: Math.abs(e.height) });

/** Tells the shared part what is on an Excalidraw board. */
function adapter(api, color) {
  const ink = () => api.getSceneElements().filter(isInk);
  return {
    ink: () => { const all = ink(); return fromExcalidraw(all).map((s, i) => ({ ...s, version: all[i].version })); },
    version: () => api.getSceneElements().filter(e => !isOurs(e)).map(e => e.id + e.version).join(),
    ours: () => api.getSceneElements().filter(isOurs).map(e => ({ id: e.id, box: spot(e), data: e.customData[TAG], turned: !!e.angle })),
    others: () => api.getSceneElements().filter(e => !isOurs(e) && e.type !== 'freedraw' && e.type !== 'frame').map(spot),
    selected: () => { const on = api.getAppState().selectedElementIds ?? {}; return ink().filter(e => on[e.id]).map(e => e.id); },
    skin: () => PLAIN, busy: () => { const s = api.getAppState(); return !!(s.newElement || s.resizingElement || s.selectedElementsAreBeingDragged || s.isRotating || s.isResizing); },
    view: () => { const s = api.getAppState(), zoom = s.zoom?.value ?? 1; return { zoom, x: -(s.scrollX ?? 0), y: -(s.scrollY ?? 0), w: (s.width ?? 1200) / zoom, h: (s.height ?? 800) / zoom }; },
    watch: fn => api.onChange(() => fn()),
    drawing: () => api.getAppState().activeTool?.type === 'freedraw',
    menus: () => { const root = globalThis.document?.querySelector?.('.excalidraw'); return { root, list: root?.querySelectorAll?.('.App-menu__left, .App-toolbar, .App-bottom-bar > .Island, .mobile-misc-tools-container, .mi-open') ?? [] }; },
    hide(id, on) { api.updateScene({ elements: api.getSceneElementsIncludingDeleted().map(e => e.id === id ? { ...e, opacity: on ? 0 : 100, version: e.version + 1, versionNonce: number(), updated: Date.now() } : e), captureUpdate: 'NEVER' }); },
    pen: like => { const w = api.getSceneElements().filter(e => like.includes(e.id)).map(e => e.strokeWidth).sort((p, q) => p - q); return { color, width: (w[w.length >> 1] ?? 2) * 2.6 }; },
    change(add, gone, { undo = false } = {}) {
      const all = api.getSceneElementsIncludingDeleted(), wide = new Map(all.map(e => [e.id, e.strokeWidth]));
      const made = add.map(a => {
        if (a.kind === 'answer') { const w = a.like.map(id => wide.get(id) ?? 2).sort((p, q) => p - q); return penStroke(a.points, { strokeColor: color, strokeWidth: w[w.length >> 1] ?? 2, groupIds: [a.group], data: a.data }); }
        const fileId = hash(a.svg) + hash(a.svg + 'x'); api.addFiles([{ id: fileId, mimeType: 'image/svg+xml', dataURL: 'data:image/svg+xml;base64,' + btoa(a.svg), created: Date.now() }]);
        return element('image', a.box, { strokeColor: 'transparent', fileId, status: 'saved', scale: [1, 1], crop: null, data: a.data });
      });
      // Undo stays about what the person did, and accepting an answer is one of those things.
      api.updateScene({ elements: [...all.map(e => gone.has(e.id) && !e.isDeleted ? { ...e, isDeleted: true, version: e.version + 1, versionNonce: number(), updated: Date.now() } : e), ...made], captureUpdate: undo ? 'IMMEDIATELY' : 'NEVER' });
    },
  };
}

/** const maths = attachMaths(excalidrawAPI); call maths.stop() when the board goes away. */
export const attachMaths = (api, { color = '#1971c2', ...options } = {}) => attach(adapter(api, color), options);
