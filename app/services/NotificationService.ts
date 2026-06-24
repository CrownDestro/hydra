import { ActiveHours } from "../types";

export interface NotificationPayload {
  title: string;
  body: string;
  tag?: string;
  icon?: string;
  badge?: string;
  data?: Record<string, unknown>;
}

const ICON = "/icons/icon-192.png";
const BADGE = "/icons/badge-72.png";

const REMINDER_MESSAGES = [
  "Time for water 💧",
  "Hydration check! 🌊",
  "Take a sip and glow ✨",
  "Good girl ❤️ drink some water",
  "A quick sip goes a long way 💙",
  "Stay radiant, stay hydrated 💎",
  "Your skin is asking for water 🫧",
];

function randomMessage(): string {
  return REMINDER_MESSAGES[Math.floor(Math.random() * REMINDER_MESSAGES.length)];
}

function isWithinActiveHours(hours: ActiveHours): boolean {
  const now = new Date();
  const [startH, startM] = hours.start.split(":").map(Number);
  const [endH, endM] = hours.end.split(":").map(Number);
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const startMins = startH * 60 + startM;
  const endMins = endH * 60 + endM;
  return nowMins >= startMins && nowMins <= endMins;
}

export const NotificationService = {
  async requestPermission(): Promise<NotificationPermission> {
    if (!("Notification" in window)) return "denied";
    if (Notification.permission === "granted") return "granted";
    return await Notification.requestPermission();
  },

  isSupported(): boolean {
    return typeof window !== "undefined" && "Notification" in window;
  },

  isGranted(): boolean {
    return typeof window !== "undefined" && Notification.permission === "granted";
  },

  sendLocal(payload: NotificationPayload): void {
    if (!NotificationService.isGranted()) return;
    try {
      new Notification(payload.title, {
        body: payload.body,
        icon: payload.icon ?? ICON,
        badge: payload.badge ?? BADGE,
        tag: payload.tag ?? "hydra",
      });
    } catch {}
  },

  sendReminder(activeHours: ActiveHours): void {
    if (!isWithinActiveHours(activeHours)) return;
    NotificationService.sendLocal({
      title: "💧 Hydra",
      body: randomMessage(),
      tag: "hydra-reminder",
    });
  },

  sendGoalReached(): void {
    NotificationService.sendLocal({
      title: "🎉 Daily Goal Reached!",
      body: "You're absolutely glowing today 💎",
      tag: "hydra-goal",
    });
  },

  scheduleReminders(
    intervalMin: number,
    activeHours: ActiveHours,
    onFire: () => void
  ): () => void {
    if (intervalMin <= 0) return () => {};
    const id = setInterval(() => {
      if (isWithinActiveHours(activeHours)) {
        onFire();
        NotificationService.sendReminder(activeHours);
      }
    }, intervalMin * 60 * 1000);
    return () => clearInterval(id);
  },

  isWithinActiveHours,
};
