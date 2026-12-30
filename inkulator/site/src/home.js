import { onTheme, colors, dark } from './theme.js'; import { createBoard } from 'inkulator/canvas'; import samples from './samples.json';
// A real board with one line already on it.
const host = document.querySelector('.board'), board = createBoard(host, { ...colors(dark()), panel: false, wheel: false, storage: null, delay: 300, animate: false, center: true, fit: 1.6 }); window.board = board;
const put = k => board.load(samples[k].strokes.map(points => ({ points })));
put('equation'); onTheme(d => board.setColors(colors(d)));
for (const b of document.querySelectorAll('[data-example]')) b.onclick = () => put(b.dataset.example); document.querySelector('[data-clear]').onclick = () => board.clear();
