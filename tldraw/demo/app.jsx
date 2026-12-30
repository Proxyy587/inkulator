import React from 'react';
import { createRoot } from 'react-dom/client';
import { Tldraw } from 'tldraw';
import 'tldraw/tldraw.css';
import { getAssetUrls } from '@tldraw/assets/selfHosted';
import { attachMaths, mountPanel } from '../src/index.js';

const assetUrls = getAssetUrls({ baseUrl: '/assets/' });      // fonts and icons from this computer
function start(editor) {
  let maths; const host = document.createElement('div'); host.className = 'maths-host'; editor.getContainer().append(host);
  const panel = mountPanel(host, () => maths); maths = attachMaths(editor, { onUpdate: panel.update }); panel.update(maths.state);
  editor.setCurrentTool('draw'); window.board = { editor, maths };      // for trying things from the console
  return () => { maths.stop(); panel.remove(); host.remove(); };
}
createRoot(document.getElementById('root')).render(<Tldraw assetUrls={assetUrls} onMount={start} />);
