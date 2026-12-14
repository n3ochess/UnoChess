// Service worker mínimo: rede primeiro, cache como reserva (permite abrir offline o ecrã inicial).
const CACHE = 'unochess-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return; // Firebase passa direto
  e.respondWith(
    fetch(r).then((res) => { const c = res.clone(); caches.open(CACHE).then((ch) => ch.put(r, c)); return res; })
      .catch(() => caches.match(r).then((m) => m || caches.match('./index.html'))),
  );
});
