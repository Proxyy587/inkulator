# math-ink-tldraw

Write maths with the pen in [tldraw](https://tldraw.dev/) and the answer appears next to it in your own handwriting.

## Try it (on your own computer only)

```bash
npm install
npm run demo      # then open http://localhost:4181
```

The test board uses tldraw, so tldraw's licence below applies to it. Don't put it online without a key.

## Use it

```jsx
import { attachMaths } from 'math-ink-tldraw';

<Tldraw onMount={editor => {
  const maths = attachMaths(editor);
  return () => maths.stop();
}} />
```

## tldraw's licence (read on 30 December 2026)

- With `mountPanel`, an answer first appears as faint handwriting right after the `=` or `?`, following a short pause. Tab or a click keeps it, Esc or writing on does not. On a tablet, tap the tick, or tap the faint answer with a finger while you write with a pencil. The menu can show Solve and Graph buttons instead.
- An accepted answer is ordinary ink: it never moves or changes by itself. If the line later gives something else, the new answer is offered in its place. Undo takes an accepted answer back in one step.
- tldraw is free for development. Real users need a trial, commercial or hobby key from tldraw, and the hobby one is for non-commercial projects.
- This plug-in contains no tldraw code, so whoever runs the whiteboard needs the key.
- The name "tldraw" has [trademark rules](https://tldraw.dev/community/license). Check them before selling something with it in the name.
- tldraw loads fonts and icons from its own servers unless they are hosted locally. For an offline board, host them.
- By its source, 5.7.0 reports unlicensed public sites and some licence types back to tldraw. Development on localhost is not reported.

## How it behaves

As in the Excalidraw plug-in: a rubbed-out answer stays away until the line changes. Each tldraw page has its own maths. Answers are grouped, and use the ink's thickness.

## Checked and not checked

Tested with tldraw 5.7.0 in one desktop browser, with recorded handwriting and a simulated pen: writing, undo, redo, dragging ink, the eraser, pasted copies, frames, a second page, 35% zoom and dark mode. The page contacted only its own address.

Not tested yet: a real stylus or finger, several people on one board, and very full boards. In dark mode the graph is still a white card.
