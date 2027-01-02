export const EXAMPLES: [string, string][] = [['equation', '3x + 5 = 20'], ['quadratic', 'x² − 5x + 6 = 0'], ['fraction', '1/2 + 1/3'], ['root', '√49 + 2³'], ['parabola', 'y = x² − 3'], ['line', 'y = 2x'], ['limit', 'Limit of sin(x)/x'], ['area', 'Integral of x²'], ['matrix', 'Matrix A'], ['inverse', 'Inverse of A'], ['abs', '|x − 3| = 5']];

export const FAQ: [string, string][] = [
  ['Does my writing leave my computer?', 'No. Reading and solving both happen inside the page. There is no server, no account and no tracking.'],
  ['How often is it right?', 'On handwriting it had never seen, it named 95.2% of single symbols correctly and read 8 to 9 out of 10 whole lines perfectly. A small panel shows what it read, so you can spot a mistake. Correct a symbol once and it remembers.'],
  ['Does it work on an iPad or a phone?', 'Yes, with our own board. Open the playground, press Full screen, then add the page to your home screen. It works without the internet after that. Write with a pencil or a finger, and tap the faint answer to keep it. The browser extension is for computers.'],
  ['What if I write at an angle?', 'That works. On lines slanted by 25 degrees, about 3 in 4 were read perfectly, and the answer follows your slope.'],
  ['What can’t it do?', 'Word problems, complex numbers, eigenvalues and differential equations. If it can’t solve a line, it says so and does not guess.'],
];

export const KIT = [
  { name: 'Excalidraw', code: `import { attachMaths } from 'inkulator/excalidraw';\n\n<Excalidraw excalidrawAPI={api => {\n  attachMaths(api);\n}} />`, note: 'Answers and graphs are normal Excalidraw shapes, so saving and sharing keep working.' },
  { name: 'tldraw', code: `import { attachMaths } from 'inkulator/tldraw';\n\n<Tldraw onMount={editor => {\n  const maths = attachMaths(editor);\n  return () => maths.stop();\n}} />`, note: 'Answers are normal tldraw shapes. A public site needs its own tldraw licence.' },
  { name: 'No whiteboard yet', code: `import { createBoard } from 'inkulator/canvas';\n\n// any element with a width and a height\ncreateBoard(document.querySelector('#board'));`, note: 'A finished whiteboard with pen, eraser, undo and zoom.' },
  { name: 'Engine only', code: `import { createReader, solve } from 'inkulator';\n\n// strokes: [[[x, y], [x, y], ...], ...]\nconst { lines } = createReader().understand(strokes);\nconst answers = solve(lines);\n\nlines[0].latex;              // '3x+5=20'\nanswers[0].answers[0].text;  // 'x=5'`, note: 'Give it lists of points and draw the result yourself.' },
];
