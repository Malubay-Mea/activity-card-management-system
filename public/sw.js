// TCC ActiPass Background Service Worker
// Enables GCash-style background push notifications directly on lock screens
// even when the user is logged out or the website is closed.

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Listen for background push notifications
self.addEventListener('push', (event) => {
  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data = {
        title: 'TCC Campus Event Alert',
        message: event.data.text(),
      };
    }
  }

  const title = data.title || '🔔 Tagoloan Community College Alert';
  const body = data.message || data.body || 'A new campus event or announcement has been published!';
  const url = data.clickUrl || data.url || '/student';

  const options = {
    body,
    icon: '/tcc-seal.png',
    badge: '/tcc-seal.png',
    vibrate: [200, 100, 200, 100, 200],
    data: { url },
    tag: 'tcc-event-notification',
    renotify: true,
    requireInteraction: true,
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// Handle clicking on the lock-screen notification
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/student';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes('/student') && 'focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
