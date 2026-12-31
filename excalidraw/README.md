# math-ink-excalidraw

Write maths with the pen in [Excalidraw](https://github.com/excalidraw/excalidraw). The answer appears next to it in your own handwriting, and `y = x²` gets a graph. Everything runs on the person's computer.

## Try it

```bash
npm install
npm run demo      # then open http://localhost:4180
```

## Use it

```jsx
import { attachMaths, mountPanel } from 'math-ink-excalidraw';

const maths = attachMaths(excalidrawAPI);   // the object from Excalidraw's excalidrawAPI prop
maths.setDegrees(true);
maths.setOn(false);                         // stops suggestions; kept answers stay
maths.stop();                               // when the board closes
```

`mountPanel(element, () => maths)` adds one button beside Excalidraw's own help button, the controls on graphs, and the choices when a symbol was read wrongly. It is optional: `onUpdate` gives you the same facts for your own buttons. `demo/app.jsx` shows both.

## How it behaves

- Answers are normal pen strokes and graphs are pictures, so they save, move and export with the drawing.
- With `mountPanel`, an answer first appears as faint handwriting right after the `=` or `?`, following a short pause. Tab or a click keeps it, Esc or writing on does not. On a tablet, tap the tick, or tap the faint answer with a finger while you write with a pencil. The menu can show Solve and Graph buttons instead.
- An accepted answer is ordinary ink: it never moves or changes by itself. If the line later gives something else, the new answer is offered in its place. Undo takes an accepted answer back in one step.
- Without `mountPanel`, answers are written straight away and follow their line when it changes, moves or is erased.
- Rub out an answer and it stays away until the line changes, the plug-in is switched off and on, or the board is opened again.
- Graphs share one picture per block of writing. Move or resize one and it stays there. Point at a graph to follow the curve, look around inside it, or zoom. Letters without a value, like `a` in `y = ax²`, get a slider.
- A pasted copy of an answer counts as your own ink, so it can go into the next sum.
- Drawings are left alone when the shapes don't look like maths. This is a guess and can be wrong.
- Handwriting samples are kept in `localStorage`, or wherever you pass as `storage`.

## Checked and not checked

Tested with Excalidraw 0.18.1 in one desktop browser, with recorded handwriting: writing, undo, redo, moving, erasing, zoom from 30% to 250%, dark mode. The page contacted only its own address.

Not tested yet: a real stylus or finger, several people on one board, ink inside frames, and very full boards.

On 30 December 2026, `npm audit` listed 12 known problems in the packages downloaded for the test board (Excalidraw, React and esbuild). None come from this plug-in, which itself depends only on `math-ink-board` and `math-ink-reader`. Look at them again before putting a board online.
