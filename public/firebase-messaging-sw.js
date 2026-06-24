// Firebase Cloud Messaging Service Worker
// This file must live at /public/firebase-messaging-sw.js

importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

// ⚠️  Replace these values with your actual Firebase config
// They are duplicated here because service workers cannot access Next.js env vars at runtime.
// After configuring, replace the placeholder strings below.
const FIREBASE_CONFIG = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
};

firebase.initializeApp(FIREBASE_CONFIG);

const messaging = firebase.messaging();

// Handle background push messages
messaging.onBackgroundMessage((payload) => {
  const { title, body, icon } = payload.notification ?? {};
  self.registration.showNotification(title ?? '💧 Hydra', {
    body: body ?? 'Time to drink some water!',
    icon: icon ?? '/icons/icon-192.png',
    badge: '/icons/badge-72.png',
    tag: 'hydra-fcm',
    renotify: true,
    data: payload.data,
    actions: [
      { action: 'drink', title: '💧 Log water' },
      { action: 'dismiss', title: 'Later' },
    ],
  });
});

// Notification click handling
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          if (event.action === 'drink') {
            client.postMessage({ type: 'QUICK_DRINK' });
          }
          return client.focus();
        }
      }
      const url = event.action === 'drink' ? '/?action=drink' : '/';
      return clients.openWindow(url);
    })
  );
});
