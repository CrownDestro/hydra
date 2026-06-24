# Hydra — Complete Deployment Guide

## Table of Contents
1. [Quick Start (Local)](#1-quick-start-local)
2. [Firebase Setup (Push Notifications)](#2-firebase-setup)
3. [Vercel Deployment](#3-vercel-deployment)
4. [iPhone PWA Installation](#4-iphone-pwa-installation)
5. [Environment Variables Reference](#5-environment-variables)
6. [Architecture Overview](#6-architecture)

---

## 1. Quick Start (Local)

```bash
# Clone / unzip the project
cd hydra

# Install dependencies
npm install

# Copy env example
cp .env.local.example .env.local
# (Fill in Firebase values — see Section 2. App works without them too.)

# Start development server
npm run dev
# → Open http://localhost:3000

# Production build
npm run build -- --webpack
npm start
```

> **Note:** Pass `--webpack` to the build command because `next-pwa` uses
> webpack under the hood and Next.js 16 defaults to Turbopack.

---

## 2. Firebase Setup

Firebase is **optional** — the app works fully without it using browser
`Notification` API reminders. Firebase adds:
- Push notifications when the app is **closed** on Android / desktop
- (iOS 16.4+ on home-screen PWA only)

### Step-by-step

1. Go to **https://console.firebase.google.com** and click **Add project**
2. Name it `hydra-reminder`, disable Google Analytics (not needed), click Create
3. In the project dashboard, click **"<>"** (Web app icon) to add a web app
4. Name it `hydra-web`, check **"Also set up Firebase Hosting"** (optional),
   click Register
5. Copy the `firebaseConfig` values — you'll need them for `.env.local`

### Enable Cloud Messaging

1. In Firebase Console → **Project Settings** (gear icon) → **Cloud Messaging** tab
2. Under **Web Push certificates**, click **Generate key pair**
3. Copy the **public key** — this is your `NEXT_PUBLIC_FIREBASE_VAPID_KEY`

### Configure the Service Worker

Open `public/firebase-messaging-sw.js` and replace the `FIREBASE_CONFIG`
object with your actual values:

```js
const FIREBASE_CONFIG = {
  apiKey: "AIza...",
  authDomain: "hydra-xxxxx.firebaseapp.com",
  projectId: "hydra-xxxxx",
  storageBucket: "hydra-xxxxx.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123",
};
```

> ⚠️ These values are safe to include in a public service worker file because
> Firebase security is enforced via Security Rules, not API key secrecy.

### Fill in .env.local

```env
NEXT_PUBLIC_FIREBASE_API_KEY=AIza...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=hydra-xxxxx.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=hydra-xxxxx
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=hydra-xxxxx.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123
NEXT_PUBLIC_FIREBASE_VAPID_KEY=BKd...your_vapid_public_key
```

---

## 3. Vercel Deployment

### One-click deploy

1. Push your project to a GitHub repo
2. Go to **https://vercel.com/new** and import the repo
3. In **Environment Variables**, add all `NEXT_PUBLIC_FIREBASE_*` values from
   your `.env.local`
4. Under **Build & Development Settings**, set:
   - Build Command: `npm run build -- --webpack`
   - Output Directory: `.next`
5. Click **Deploy**

### Custom domain (optional)

1. In Vercel project → **Settings → Domains**
2. Add your domain (e.g. `hydra.yourdomain.com`)
3. Update DNS records as shown by Vercel

### Environment variables in Vercel dashboard

```
NEXT_PUBLIC_FIREBASE_API_KEY          → your value
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN      → your value
NEXT_PUBLIC_FIREBASE_PROJECT_ID       → your value
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET   → your value
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID → your value
NEXT_PUBLIC_FIREBASE_APP_ID           → your value
NEXT_PUBLIC_FIREBASE_VAPID_KEY        → your value
```

All free tier — Vercel Hobby plan is sufficient for a single-user app.

---

## 4. iPhone PWA Installation

iOS Safari does not support the `beforeinstallprompt` event, so you must
guide the user manually. Hydra shows an automatic banner with instructions,
but here are the manual steps:

### Steps

1. Open Hydra in **Safari** on iPhone (must be Safari, not Chrome/Firefox)
2. Tap the **Share button** (box with arrow pointing up) in the bottom toolbar
3. Scroll down and tap **"Add to Home Screen"**
4. Change the name to **"Hydra"** if desired
5. Tap **"Add"** in the top right

### After installation

- Hydra opens full-screen without Safari UI
- The app icon appears on your home screen
- Background notifications work on **iOS 16.4+** when installed as PWA

### iOS Push Notification Limitations

- iOS requires the PWA to be **installed** (added to home screen) for push
- The user must grant notification permission **inside the installed PWA**
- Notifications work when the app is backgrounded but **not force-quit**
- This is an Apple limitation — Hydra's in-app reminder system compensates

### Missed Reminder Recovery

Because iOS push can be unreliable, Hydra checks on every app open whether
more than 2 hours have passed since the last logged drink. If so, a banner
appears asking the user to log water immediately.

---

## 5. Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | For FCM | Firebase Web API key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | For FCM | Firebase auth domain |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | For FCM | Firebase project ID |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | For FCM | Firebase storage bucket |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | For FCM | FCM sender ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | For FCM | Firebase app ID |
| `NEXT_PUBLIC_FIREBASE_VAPID_KEY` | For FCM | Web push VAPID public key |

All Firebase variables are optional — the app works fully with browser
notifications only (which work in-app and as background notifications on
Android Chrome and desktop browsers without Firebase).

---

## 6. Architecture

```
hydra/
├── app/
│   ├── components/
│   │   ├── AnalyticsDashboard.tsx  ← Week/month charts, streaks, heatmap
│   │   ├── Celebration.tsx         ← Goal-reached particle burst
│   │   ├── DrinkButton.tsx         ← CTA with ripple + droplet effects
│   │   ├── LogHistory.tsx          ← Today's drink log + undo
│   │   ├── MessageTicker.tsx       ← Animated motivational messages
│   │   ├── MissedReminderBanner.tsx← iOS missed-notification recovery
│   │   ├── ProgressRing.tsx        ← SVG ring with gradient glow
│   │   ├── PWABanner.tsx           ← iOS/Android install prompt
│   │   ├── SettingsPanel.tsx       ← Full settings bottom sheet
│   │   ├── StatsCards.tsx          ← Today/streak/remaining/last sip
│   │   └── WaterBottle3D.tsx       ← Three.js animated 3D bottle
│   ├── hooks/
│   │   ├── useHydra.ts             ← Central state, all logic wired together
│   │   ├── useParallax.ts          ← Mouse parallax effect
│   │   └── useReminders.ts         ← Notification scheduling
│   ├── services/
│   │   ├── AnalyticsService.ts     ← Day/week/month stats computation
│   │   ├── FCMService.ts           ← Firebase Cloud Messaging
│   │   ├── NotificationService.ts  ← Browser notifications + scheduling
│   │   ├── StorageService.ts       ← LocalStorage with v1→v2 migration
│   │   └── StreakService.ts        ← Streak logic, daily reset
│   ├── types/
│   │   └── index.ts                ← All TypeScript types + constants
│   ├── globals.css                 ← Design system, glassmorphism
│   ├── layout.tsx                  ← HTML shell, PWA meta, fonts
│   └── page.tsx                    ← Main app shell
├── public/
│   ├── firebase-messaging-sw.js    ← FCM background push handler
│   ├── sw-push.js                  ← Generic push SW (non-FCM fallback)
│   ├── manifest.json               ← PWA manifest
│   └── icons/                      ← App icons (replace with real PNGs)
├── .env.local.example              ← Environment variable template
├── DEPLOYMENT.md                   ← This file
├── next.config.ts                  ← Next.js + PWA config
└── tailwind.config.ts              ← Design tokens
```

### Data Flow

```
User taps "Drink"
  → useHydra.drinkWater()
    → StreakService.onDrink()   (updates streak, tracks completed days)
    → StorageService.save()     (persists to localStorage immediately)
    → State update → React re-render
      → WaterBottle3D refills    (progress 0→1)
      → ProgressRing updates     (SVG arc animation)
      → StatsCards refresh
      → MessageTicker shows cute message
      → MissedReminderBanner dismisses (if shown)
      → Celebration fires (if goal just reached)
        → NotificationService.sendGoalReached()
```

### Notification Priority Chain

```
1. Firebase FCM (background push, requires setup + iOS PWA install)
2. Browser Notification API (foreground + background, works everywhere)
3. MissedReminderBanner (on-screen, always works, iOS fallback)
```

---

## App Icons

The included icons are SVG placeholders. For production, replace with real PNGs:

```
public/icons/icon-192.png   (192×192 PNG)
public/icons/icon-512.png   (512×512 PNG)
public/icons/badge-72.png   (72×72 PNG, monochrome for notification badge)
```

Use a tool like https://realfavicongenerator.net to generate all sizes from
a single high-res image.
