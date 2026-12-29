const CACHE = 'bingo-v30';
const VOCES = 'bingo-voces3';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== VOCES).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  // Lo de otros servidores (la conexión de los móviles) va siempre directo: guardarlo repetiría su identificador.
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  const voz = e.request.url.indexOf('/voces/') >= 0;
  e.respondWith(caches.open(voz ? VOCES : CACHE).then(async c => {
    const cached = await c.match(e.request, { ignoreSearch: true });
    if (cached && voz) return trozo(e.request, cached);
    const red = fetch(e.request).then(r => { if (r && r.status === 200) c.put(e.request, r.clone()); return r; }).catch(() => null);
    return cached || (await red) || (voz ? Response.error() : c.match('./index.html'));
  }));
});
// Safari pide los audios por trozos (Range) y no los reproduce si se le da el archivo entero.
async function trozo(req, res) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
  if (!m || (!m[1] && !m[2])) return res;
  const b = await res.arrayBuffer(), n = b.byteLength;
  const ini = m[1] ? +m[1] : Math.max(0, n - +m[2]), fin = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (ini > fin) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + n } });
  return new Response(b.slice(ini, fin + 1), { status: 206, headers: { 'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': 'bytes ' + ini + '-' + fin + '/' + n, 'Content-Length': String(fin - ini + 1), 'Accept-Ranges': 'bytes' } });
}
