const CACHE = 'bingo-v17';
const VOCES = 'bingo-voces3';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== VOCES).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const voz = e.request.url.indexOf('/voces/') >= 0;
  e.respondWith(caches.open(voz ? VOCES : CACHE).then(async c => {
    const cached = await c.match(e.request, { ignoreSearch: true });
    if (cached && voz) return cached;
    const red = fetch(e.request).then(r => { if (r && r.status === 200) c.put(e.request, r.clone()); return r; }).catch(() => null);
    return cached || (await red) || (voz ? Response.error() : c.match('./index.html'));
  }));
});
