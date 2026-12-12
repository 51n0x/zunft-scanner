// Macht die Seite offline nutzbar: erst Netz, ohne Netz aus dem Speicher.
const CACHE = 'zunft-scanner-v1';
const DATEIEN = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('zunft-scanner-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function antworten(req) {
  const cache = await caches.open(CACHE);
  const abbruch = new AbortController();
  // Bei schlechtem Netz nach 3 Sekunden die gespeicherte Fassung nehmen
  const uhr = setTimeout(() => abbruch.abort(), 3000);
  try {
    const antwort = await fetch(req.url, { signal: abbruch.signal });
    if (antwort.ok) await cache.put(req, antwort.clone());
    return antwort;
  } catch (e) {
    return (await cache.match(req, { ignoreSearch: true })) || Response.error();
  } finally {
    clearTimeout(uhr);
  }
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(antworten(e.request));
});
