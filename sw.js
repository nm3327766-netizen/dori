const CACHE = 'dori-v1';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Аввал интернетдан, бўлмаса кэшдан (янгиланишлар тез келиши учун)
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});

self.addEventListener('notificationclick', e => {
  const n = e.notification;
  const data = n.data || {};
  const act = e.action || 'open';
  n.close();
  e.waitUntil((async () => {
    const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (cs.length) {
      cs[0].postMessage({ type: act, date: data.date, key: data.key });
      try { await cs[0].focus(); } catch (_) {}
      return;
    }
    const url = './?act=' + act + '&date=' + encodeURIComponent(data.date || '') + '&key=' + encodeURIComponent(data.key || '');
    return self.clients.openWindow(url);
  })());
});
