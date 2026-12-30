# math-ink-board

The part every whiteboard plug-in shares: it reads the ink, solves it, and decides which answers to write, change or take away. It knows nothing about any particular whiteboard.

To support a new board, write an adapter with the calls listed under `Board` in `src/index.d.ts`, then:

```js
import { attach } from 'math-ink-board';
const maths = attach(adapter, { degrees: true });
```

Its tests live with the plug-ins: `../excalidraw/test` and `../tldraw/test`.
