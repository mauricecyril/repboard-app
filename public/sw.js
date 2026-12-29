// Keeps the app working offline: network first, last good copy as a fallback. The build fills in FILES.
const C = 'repboard-1', FILES = [/*FILES*/];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then((c) => c.addAll(FILES))); });
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const c = await caches.open(C), now = new Set(FILES.map((f) => new URL(f, location).href));
  // Files of older versions go, so storage does not grow with each update.
  if (now.size) for (const k of await c.keys()) if (k.url.includes('/assets/') && !now.has(k.url)) await c.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(C).then((c) => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
