export const FAQ: [string, string][] = [
  ['Does my writing leave my computer?', 'No. Reading and solving both happen inside the page. There is no server behind it, no account and no tracking.'],
  ['Does it work on an iPad or a phone?', 'Yes, with our own board. Open it, then add the page to your home screen. After that it works without the internet. Write with a pencil or a finger, and tap the faint answer to keep it. The browser extension is for computers only.'],
  ['What happens when it reads something wrong?', 'The panel shows what it read. Correct a symbol once and it remembers how you write it. If a line can’t be solved, a short note on the board says why.'],
  ['What can’t it do?', 'Word problems, units and currency, 3D graphs, and sums written in a column. Some integrals have no neat answer, and it says so.'],
  ['Is it really free?', 'Yes. The code is open source under the MIT licence, and it costs nothing to run because your own device does the work.'],
];
export const KIT = [
  { name: 'Excalidraw', code: `import { attachMaths } from 'inkulator/excalidraw';\n\n<Excalidraw excalidrawAPI={api => {\n  attachMaths(api);\n}} />`, note: 'Answers and graphs are normal Excalidraw shapes, so saving and sharing keep working.' },
  { name: 'tldraw', code: `import { attachMaths } from 'inkulator/tldraw';\n\n<Tldraw onMount={editor => {\n  const maths = attachMaths(editor);\n  return () => maths.stop();\n}} />`, note: 'Answers are normal tldraw shapes. A public site needs its own tldraw licence.' },
  { name: 'No whiteboard yet', code: `import { createBoard } from 'inkulator/canvas';\n\n// any element with a width and a height\ncreateBoard(document.querySelector('#board'));`, note: 'A finished whiteboard with pen, eraser, undo and zoom.' },
  { name: 'Engine only', code: `import { createReader, solve } from 'inkulator';\n\n// strokes: [[[x, y], [x, y], ...], ...]\nconst { lines } = createReader().understand(strokes);\nconst answers = solve(lines);\n\nlines[0].latex;              // '3x+5=20'\nanswers[0].answers[0].text;  // 'x=5'`, note: 'Give it lists of points and draw the result yourself.' },
];
