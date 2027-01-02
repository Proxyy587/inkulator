# Inkulator

Write maths by hand on a whiteboard. It reads it, solves it, draws graphs, and writes the answer back in your own handwriting. Everything runs on your device: no server, no account, no tracking.

![Three handwritten lines on Excalidraw with their answers and a graph](docs/preview.png)

**[Add it to Chrome, Edge or Brave](https://chromewebstore.google.com/detail/inkulator-handwritten-mat/ncabghbpmneiebafgmoondckfhbdhhkd)**, then open excalidraw.com or tldraw.com, pick the pen and write `3x + 5 = 20`. Press Tab to keep the answer, or tap it with your pen or finger.

For your own app, run `npm install inkulator` and read the [package guide](inkulator/README.md). For Jupyter notebooks, run `pip install inkulator` and read the [notebook guide](inkulator/python/README.md).

## Build it yourself

You need Node 24 or newer.

```
cd inkulator
npm install
npm run build
node site/build.js
python3 -m http.server 4190 --bind 127.0.0.1 --directory site/public
```

Then open http://localhost:4190.

To build the browser extension yourself, run `node extension/build.js`, open `chrome://extensions`, turn on Developer mode, choose "Load unpacked" and pick `inkulator/extension/out`. It works on excalidraw.com and tldraw.com.

## How good is it?

It read and answered 89.4% of 7,360 handwritten test questions correctly. The symbols came from 167 people it had never seen. An answer appears about 0.3 seconds after you write `=`. See [the benchmark](reader/bench) for the method and the weak spots: matrices and long sums.

## What is where

| Folder | What it does |
|---|---|
| `reader` | Reads the ink, works out the structure, solves, draws graphs, writes answers. No dependencies. |
| `board` | The part every whiteboard shares: when to read, where answers go, the graph controls and the Maths button. |
| `excalidraw`, `tldraw` | Connect it to those two boards. |
| `inkulator` | The package people install, plus the test boards, browser extension and Python widget. |
| `website` | The website, in Next.js. [How to run and deploy it](website/README.md). |

[inkulator/README.md](inkulator/README.md) shows how to use it in your own app, what it can solve and how often it reads correctly.

## Tests

`reader` needs no install: run `npm test` there. In `board`, `excalidraw`, `tldraw` and `inkulator`, run `npm install` first (`board` has no tests of its own). In `inkulator`, also run `npm run build` before `npm test`.

## Support

Inkulator is free. If it helps you, you can [buy me a coffee](https://buymeacoffee.com/proxyy).

## Licences

The code is MIT. The handwriting model was trained partly on the HWRT database (ODbL 1.0), see [NOTICE.md](NOTICE.md). tldraw is not included. It has its own licence and needs a key on a public site.
