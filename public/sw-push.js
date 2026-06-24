// Hydra Push Notification Service Worker
// This file handles background push events from Firebase Cloud Messaging.
// It is imported by the main next-pwa generated sw.js via importScripts.

self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch {
    payload = { notification: { title: '💧 Hydra', body: event.data.text() } };
  }

  const { title, body, icon, badge, tag, data } = {
    title: payload.notification?.title ?? '💧 Hydra',
    body: payload.notification?.body ?? 'Time to drink some water!',
    icon: payload.notification?.icon ?? '/icons/icon-192.png',
    badge: '/icons/badge-72.png',
    tag: payload.notification?.tag ?? 'hydra-reminder',
    data: payload.data ?? {},
  };

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon,
      badge,
      tag,
      renotify: true,
      data,
      actions: [
        { action: 'drink', title: '💧 Log water' },
        { action: 'dismiss', title: 'Later' },
      ],
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'drink') {
    event.waitUntil(
      clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            client.postMessage({ type: 'QUICK_DRINK' });
            return client.focus();
          }
        }
        return clients.openWindow('/?action=drink');
      })
    );
  } else {
    event.waitUntil(
      clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) return client.focus();
        }
        return clients.openWindow('/');
      })
    );
  }
});
