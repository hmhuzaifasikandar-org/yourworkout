// Works offline: the network is tried first so updates arrive, then the saved copy.
const CACHE = 'yourworkout-2';
const FILES = ['/', '/css/style.css', '/js/rules.js', '/js/moves.js', '/js/app.js', '/manifest.webmanifest', '/icons/icon.svg', '/icons/icon-180.png', '/icons/icon-512.png', '/fonts/sofia-sans-latin-wght-normal.woff2', '/fonts/sofia-sans-extra-condensed-latin-wght-normal.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))) });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('yourworkout-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), key = e.request.mode === 'navigate' ? '/' : e.request;
    try {
      const r = await fetch(e.request, { signal: AbortSignal.timeout(4000) });
      if (r.ok) e.waitUntil(cache.put(key, r.clone()));
      return r;
    } catch (x) { return await cache.match(key) || Response.error() }
  })());
});
