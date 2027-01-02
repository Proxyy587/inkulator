# Inkulator

Write maths by hand on a whiteboard. It reads it, solves it, draws graphs, and writes the answer back in your own handwriting.

Answers appear as a faint suggestion after you pause. Press Tab to keep one, or tap it with a pen or finger. Press Esc to leave it.

- Runs on the device. No server, no API key, no account, no tracking.
- No dependencies. About 260 KB compressed, with the handwriting model inside.
- Works with Excalidraw, tldraw, its own canvas whiteboard, or any board that can give you lists of points.

Only want to use it on excalidraw.com or tldraw.com? [Add the browser extension](https://chromewebstore.google.com/detail/inkulator-handwritten-mat/ncabghbpmneiebafgmoondckfhbdhhkd).

It is not on npm yet. Build it from the repository, then install the folder in your app:

```
npm install && npm run build            # here, with Node 24 or newer
npm install ../path/to/inkulator        # in your app
```

## A finished whiteboard

```js
import { createBoard } from 'inkulator/canvas';
const board = createBoard(document.querySelector('#board'));   // the element needs a height
```

## Excalidraw

```jsx
import { attachMaths } from 'inkulator/excalidraw';
<Excalidraw excalidrawAPI={api => { attachMaths(api); }} />
```

## tldraw

```jsx
import { attachMaths } from 'inkulator/tldraw';
<Tldraw onMount={editor => { const maths = attachMaths(editor); return () => maths.stop(); }} />
```

tldraw is not included and needs its own licence key on a public site.

## Only the engine

```js
import { createReader, solve } from 'inkulator';
const { lines } = createReader().understand(strokes);   // [[[x, y], [x, y], ...], ...]
solve(lines)[0].answers[0].text;                         // 'x=5'
```

## Any other whiteboard

Give `attach` from `inkulator/board` an object with nine small functions. The types in `dist/board.d.ts` describe each one, and `src/canvas.js` is a full example.

## How often is it right?

On people it had never seen, it read and answered 89.4% of whole questions correctly, and named 94.4% of single symbols. Graphs, algebra, trigonometry and calculus are at 92 to 94%, arithmetic and complex numbers at 89%, sums at 76% and matrices at 72%. The questions were put together from real people's symbols, so real pages may differ. See [the benchmark](../reader/bench). Always show the person what was read.

## What it can solve

Arithmetic, equations and systems, inequalities, powers, roots and logs, trigonometry, imaginary numbers, factorials, sums and products (also endless ones), limits, derivatives, integrals, slope equations like y″ + y = 0, and matrices.

- `x² − 6x + 13 = 0` gives `x = 3 ± 2i`.
- `1 + 2 + 3 + …` gives `∞, −1/12 (R)`. The ordinary sum grows without end. (R) marks Ramanujan's value, which is a different kind of sum.

Point at a graph to follow the curve, look around inside it or zoom. Letters without a value, like a in y = ax², get a slider.

It does not do eigenvalues, partial differential equations or proofs. When it finds no answer it says so.

## Credit

MIT licence. The model was trained partly on the HWRT database (ODbL 1.0). See NOTICE.md.
