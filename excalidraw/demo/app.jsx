import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Excalidraw } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';
import { attachMaths, mountPanel } from '../src/index.js';

function Board() {
  const [api, setApi] = useState(null), host = useRef(null), maths = useRef(null);
  useEffect(() => {
    if (!api || !host.current) return;
    const panel = mountPanel(host.current, () => maths.current);
    maths.current = attachMaths(api, { onUpdate: panel.update }); panel.update(maths.current.state);
    window.board = { api, maths: maths.current };      // for trying things from the console
    return () => { maths.current.stop(); panel.remove(); };
  }, [api]);
  const ready = useCallback(a => setApi(a), []);
  return <Excalidraw excalidrawAPI={ready} initialData={{ appState: { activeTool: { type: 'freedraw', customType: null, locked: true, lastActiveTool: null }, currentItemStrokeWidth: 1 } }}>
    <div className="maths-host" ref={host} />
  </Excalidraw>;
}
createRoot(document.getElementById('root')).render(<Board />);
