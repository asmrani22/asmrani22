'use client';

import { useEffect } from 'react';

export default function PwaServiceWorker() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    if (process.env.NODE_ENV !== 'production') return;

    let cancelled = false;
    let updateInterval: number | undefined;
    let cleanupUpdateChecks: (() => void) | undefined;
    let refreshing = false;

    const onControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    (async () => {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
          updateViaCache: 'none',
        });
        if (cancelled) return;

        if (registration.waiting && navigator.serviceWorker.controller) {
          registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        }

        registration.addEventListener('updatefound', () => {
          const installingWorker = registration.installing;
          if (!installingWorker) return;
          installingWorker.addEventListener('statechange', () => {
            if (
              installingWorker.state === 'installed' &&
              navigator.serviceWorker.controller
            ) {
              installingWorker.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });

        const checkForUpdates = () => {
          registration.update().catch(() => undefined);
        };

        checkForUpdates();
        updateInterval = window.setInterval(checkForUpdates, 60 * 60 * 1000);

        const onFocus = () => checkForUpdates();
        const onVisibilityChange = () => {
          if (document.visibilityState === 'visible') checkForUpdates();
        };
        window.addEventListener('focus', onFocus);
        document.addEventListener('visibilitychange', onVisibilityChange);
        cleanupUpdateChecks = () => {
          window.removeEventListener('focus', onFocus);
          document.removeEventListener('visibilitychange', onVisibilityChange);
        };
      } catch {
        return;
      }
    })();

    return () => {
      cancelled = true;
      if (updateInterval !== undefined) window.clearInterval(updateInterval);
      cleanupUpdateChecks?.();
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  return null;
}
