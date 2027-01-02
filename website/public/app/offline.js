// Keeps a copy of the board so it opens without the internet. The newest version is used whenever there is a connection.
const NAME = 'board-' + "636b0e31a5", FILES = ["board.html","board.webmanifest","icon.svg","icons/180.png","board-own.css","board-own.js","js/chunk-EKRSJNXP.js","js/chunk-AC64MPDA.js","js/chunk-5VLR27BF.js","fonts/stix-two-math-math-400-normal-ZSIKMG4L.woff2"], KEEP = new Set(FILES.map(f => new URL(f, registration.scope).href));
addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('board-') && k !== NAME).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', e => { const url = e.request.url.split(/[?#]/)[0]; if (e.request.method === 'GET' && KEEP.has(url)) e.respondWith(fetch(e.request).catch(() => caches.match(url))); });
