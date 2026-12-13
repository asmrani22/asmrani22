const RUNTIME_CACHE = 'workshop-manager-runtime-v2';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key !== RUNTIME_CACHE).map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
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

  if (isAlwaysFresh) {
    event.respondWith(
      fetch(request, { cache: 'no-store' }).catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        throw new Error('Network request failed');
      })
    );
    return;
  }

  const isCacheableStatic =
    url.pathname.startsWith('/_next/static/') ||
    /\.(png|jpg|jpeg|svg|ico|webp|woff2?)$/.test(url.pathname);

  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok && isCacheableStatic) {
        const cache = await caches.open(RUNTIME_CACHE);
        await cache.put(request, response.clone());
      }
      return response;
    })()
  );
});
