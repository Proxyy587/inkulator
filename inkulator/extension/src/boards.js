// Runs inside excalidraw.com and tldraw.com. Finds the open whiteboard and connects to it.
import { attachMaths as excalidraw, mountPanel } from 'inkulator/excalidraw'; import { attachMaths as tldraw } from 'inkulator/tldraw';
window.__inkulator?.stop?.();      // an older copy, left from before an update
const KEY = 'inkulator-settings', settings = (() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } })(), save = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch {} };

/** Excalidraw's own page does not hand out its controls, so walk up from the board's element to the part that has them. */
export function findExcalidraw(root = document) {
  const box = root.querySelector('.excalidraw'), key = box && Object.keys(box).find(k => k.startsWith('__reactFiber$')); let f = key ? box[key] : null;
  for (let i = 0; f && i < 60; i++, f = f.return) { const a = f.stateNode; if (a && typeof a.updateScene === 'function' && typeof a.getSceneElements === 'function' && a.onChangeEmitter?.on) return { box, app: a, api: { getSceneElements: () => a.getSceneElements(), getSceneElementsIncludingDeleted: () => a.getSceneElementsIncludingDeleted(), getAppState: () => a.state, updateScene: d => a.updateScene(d), addFiles: f => a.addFiles(f), onChange: f => a.onChangeEmitter.on(f) } }; }
  return null;
}
const findTldraw = () => { for (const e of [window.editor, window.app]) if (e && typeof e.createShapes === 'function' && typeof e.getContainer === 'function' && e.store) return { box: e.getContainer(), app: e }; return null; };

let now = null; const name = location.hostname.includes('tldraw') ? 'tldraw' : 'Excalidraw';
const drop = () => { if (!now) return; try { now.maths.stop(); now.panel.remove(); } catch {} now.host.remove(); now = null; };
function connect(found) {
  const host = document.createElement('div'); host.className = 'inkulator-host'; Object.assign(host.style, { position: 'absolute', right: '12px', bottom: name === 'tldraw' ? '56px' : '64px', zIndex: 300, pointerEvents: 'none' }); found.box.append(host);
  now = { app: found.app, box: found.box, host }; now.panel = mountPanel(host, () => now.maths); const o = { on: settings.on ?? true, degrees: settings.degrees ?? false, cover: () => host.firstElementChild, onUpdate: s => { settings.on = s.on; settings.degrees = s.degrees; save(); now?.panel.update(s); } };
  now.maths = found.api ? excalidraw(found.api, o) : tldraw(found.app, o); now.panel.update(now.maths.state);
}
const look = () => { try { const found = name === 'tldraw' ? findTldraw() : findExcalidraw(); if (now && (!found || found.app !== now.app || !now.box.isConnected)) drop(); if (found && !now) connect(found); else if (now && !now.host.isConnected) now.box.append(now.host); } catch (e) { console.warn('Inkulator could not connect:', e.message); } };
look(); const timer = setInterval(look, 900);
const view = () => now ? { board: name, on: now.maths.state.on, degrees: now.maths.state.degrees, lines: now.maths.state.lines.map(({ text, latex, mathml, answers, note }) => ({ text, latex, mathml, note, answers: answers.map(a => ({ text: a.text, latex: a.latex })) })), hand: Object.keys(now.maths.state.hand ?? {}).length || now.maths.state.hand } : { board: name, waiting: true };
window.__inkulator = { view, setOn: v => now?.maths.setOn(v), setDegrees: v => now?.maths.setDegrees(v), forget: () => now?.maths.forget(), stop() { clearInterval(timer); drop(); } };
