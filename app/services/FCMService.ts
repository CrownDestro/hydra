/**
 * Firebase Cloud Messaging service.
 *
 * Setup instructions:
 * 1. Create a Firebase project at https://console.firebase.google.com
 * 2. Enable Cloud Messaging in the project settings
 * 3. Add a Web App and copy the config values into .env.local
 * 4. Generate a VAPID key pair in Project Settings → Cloud Messaging → Web Push certificates
 * 5. Copy the public VAPID key into NEXT_PUBLIC_FIREBASE_VAPID_KEY
 *
 * Required .env.local keys:
 *   NEXT_PUBLIC_FIREBASE_API_KEY
 *   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
 *   NEXT_PUBLIC_FIREBASE_PROJECT_ID
 *   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
 *   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
 *   NEXT_PUBLIC_FIREBASE_APP_ID
 *   NEXT_PUBLIC_FIREBASE_VAPID_KEY
 */

// All imports are dynamic so the module is safe to import even when env vars
// are missing — the service degrades gracefully.

export interface FCMToken {
  token: string;
  timestamp: number;
}

export const FCMService = {
  /**
   * Returns true only if all required env vars are present.
   */
  isConfigured(): boolean {
    return !!(
      process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
      process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY
    );
  },

  /**
   * Initialise Firebase and return an FCM registration token.
   * Returns null if config is missing, permission is denied, or any error occurs.
   */
  async getToken(): Promise<string | null> {
    if (typeof window === "undefined") return null;
    if (!FCMService.isConfigured()) return null;

    try {
      const { initializeApp, getApps } = await import("firebase/app");
      const { getMessaging, getToken } = await import("firebase/messaging");

      const firebaseConfig = {
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
        authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
        messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
        appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
      };

      const app =
        getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
      const messaging = getMessaging(app);

      const token = await getToken(messaging, {
        vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY!,
        serviceWorkerRegistration: await navigator.serviceWorker.ready,
      });

      return token || null;
    } catch (err) {
      console.warn("[FCMService] Failed to get token:", err);
      return null;
    }
  },

  /**
   * Listen for foreground messages and show a local notification.
   */
  async onForegroundMessage(
    callback: (payload: { title: string; body: string }) => void
  ): Promise<() => void> {
    if (typeof window === "undefined" || !FCMService.isConfigured()) {
      return () => {};
    }

    try {
      const { initializeApp, getApps } = await import("firebase/app");
      const { getMessaging, onMessage } = await import("firebase/messaging");

      const firebaseConfig = {
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
        authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
        messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
        appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
      };

      const app =
        getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
      const messaging = getMessaging(app);

      const unsub = onMessage(messaging, (payload) => {
        callback({
          title: payload.notification?.title ?? "💧 Hydra",
          body: payload.notification?.body ?? "Time for water!",
        });
      });

      return unsub;
    } catch {
      return () => {};
    }
  },
};
