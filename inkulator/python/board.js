// The notebook side: our own canvas board, kept in step with Python.
import { createBoard } from 'inkulator/canvas';
export default { render({ model, el }) {
  const host = document.createElement('div'); const size = () => { host.style.height = model.get('height') + 'px'; }; size(); host.style.cssText += ';border:1px solid #d6deee;border-radius:6px;background:#fff'; el.append(host); let mine = false;
  const board = createBoard(host, { degrees: model.get('degrees'), wheel: false, onUpdate(s) { model.set('lines', s.lines.map(l => ({ text: l.text, latex: l.latex, answers: l.answers.map(a => a.text) }))); model.set('degrees', s.degrees); model.save_changes(); } }); if (model.get('strokes').length) board.load(model.get('strokes'));
  const off = board.onChange(() => { mine = true; model.set('strokes', board.toJSON()); mine = false; model.save_changes(); }), fresh = () => { if (!mine) board.load(model.get('strokes')); }, turn = () => { if (board.maths.state.degrees !== model.get('degrees')) board.maths.setDegrees(model.get('degrees')); };
  model.on('change:strokes', fresh); model.on('change:height', size); model.on('change:degrees', turn); return () => { off(); model.off('change:strokes', fresh); model.off('change:height', size); model.off('change:degrees', turn); board.destroy(); };
} };
