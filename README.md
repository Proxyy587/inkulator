# Inkulator

Write maths by hand on a whiteboard. It reads it, solves it, draws graphs, and writes the answer back in your own handwriting. Everything runs on your device: no server, no account, no tracking.

![Three handwritten lines on Excalidraw with their answers and a graph](inkulator/extension/store/screenshot-5.png)

**[Add it to Chrome, Edge or Brave](https://chromewebstore.google.com/detail/inkulator-handwritten-mat/ncabghbpmneiebafgmoondckfhbdhhkd)**, then open excalidraw.com or tldraw.com, pick the pen and write `3x + 5 = 20`. Press Tab to keep the answer.

The package for your own app is not on npm or PyPI yet. Build it from here.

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

## What is where

| Folder | What it does |
|---|---|
| `reader` | Reads the ink, works out the structure, solves, draws graphs, writes answers. No dependencies. |
| `board` | The part every whiteboard shares: when to read, where answers go, the graph controls and the Maths button. |
| `excalidraw`, `tldraw` | Connect it to those two boards. |
| `inkulator` | The package people install, plus the website, browser extension, Python widget and paper. |

[inkulator/README.md](inkulator/README.md) shows how to use it in your own app, what it can solve and how often it reads correctly.

## Tests

`reader` needs no install: run `npm test` there. In `board`, `excalidraw`, `tldraw` and `inkulator`, run `npm install` first (`board` has no tests of its own). In `inkulator`, also run `npm run build` before `npm test`.

## Licences

The code is MIT. The handwriting model was trained partly on the HWRT database (ODbL 1.0), see [NOTICE.md](NOTICE.md). tldraw is not included. It has its own licence and needs a key on a public site.
