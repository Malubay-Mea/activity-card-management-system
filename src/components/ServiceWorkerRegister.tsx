'use client';

import { useEffect } from 'react';

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          // Service worker registered for background notifications
        })
        .catch((error) => {
          console.warn('[ServiceWorker] Registration skipped:', error);
        });
    }
  }, []);

  return null;
}
