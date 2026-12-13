const RUNTIME_CACHE = 'workshop-manager-runtime-v3';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('notificationclick', (event) => {
  const data = event.notification.data || {};
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windowClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      const client = windowClients.find((candidate) => 'focus' in candidate);
      if (client) {
        await client.focus();
        client.postMessage({
          type: 'workshop-manager-open-notification',
          itemId: data.itemId || '',
          targetKind: data.targetKind || '',
          targetId: data.targetId || '',
        });
        return;
      }
      if (self.clients.openWindow) {
        const target =
          data.targetKind && data.targetId
            ? `/?communityTarget=${encodeURIComponent(`${data.targetKind}:${data.targetId}`)}`
            : '/';
        await self.clients.openWindow(target);
      }
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isAlwaysFresh =
    request.mode === 'navigate' ||
    url.pathname === '/manifest.json' ||
    url.pathname === '/manifest.webmanifest' ||
    url.pathname === '/sw.js';

  event.respondWith(
    (async () => {
      try {
        const networkResponse = await fetch(request, {
          cache: isAlwaysFresh ? 'no-store' : 'default',
        });
        if (networkResponse && networkResponse.ok) {
          try {
            const cache = await caches.open(RUNTIME_CACHE);
            await cache.put(request, networkResponse.clone());
          } catch {
            // caching is best-effort only; the network response is returned regardless
          }
        }
        return networkResponse;
      } catch (networkError) {
        const cachedResponse = await caches.match(request);
        if (cachedResponse) return cachedResponse;
        if (request.mode === 'navigate') {
          const cachedHome = await caches.match('/');
          if (cachedHome) return cachedHome;
        }
        throw networkError;
      }
    })()
  );
});
