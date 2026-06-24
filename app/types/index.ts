// ─── Core Data ────────────────────────────────────────────────────────────────

export interface WaterLog {
  id: string;
  amount: number; // ml
  timestamp: number;
  date: string; // YYYY-MM-DD
}

export interface ActiveHours {
  start: string; // "HH:MM" 24h
  end: string;   // "HH:MM" 24h
}

export interface HydraSettings {
  dailyGoalMl: number;
  defaultServingMl: number;
  reminderIntervalMin: number;
  notificationsEnabled: boolean;
  unitPreference: "ml" | "glasses" | "liters";
  userName: string;
  cuteMode: boolean;
  soundEnabled: boolean;
  activeHours: ActiveHours;
  fcmToken: string | null;
}

// ─── Streak ───────────────────────────────────────────────────────────────────

export interface StreakData {
  current: number;
  longest: number;
  totalDaysCompleted: number;
  totalMlConsumed: number;
  lastActiveDate: string;
  completedDates: string[]; // YYYY-MM-DD list of days goal was met
}

// ─── Analytics ────────────────────────────────────────────────────────────────

export interface DayStats {
  date: string;
  totalMl: number;
  goalMl: number;
  goalReached: boolean;
  logs: WaterLog[];
}

export interface WeekStats {
  weekStart: string; // YYYY-MM-DD of Monday
  days: DayStats[];
  completionRate: number; // 0–1
  avgMl: number;
}

export interface MonthStats {
  month: string; // YYYY-MM
  days: DayStats[];
  completionRate: number;
  avgMl: number;
  totalMl: number;
}

export interface AnalyticsSnapshot {
  last7Days: DayStats[];
  last30Days: DayStats[];
  weeklyCompletionRate: number;
  monthlyCompletionRate: number;
  avgDailyMl: number;
  bestDay: DayStats | null;
}

// ─── State ────────────────────────────────────────────────────────────────────

export interface HydraState {
  settings: HydraSettings;
  logs: WaterLog[];
  streak: StreakData;
}

// ─── PWA ──────────────────────────────────────────────────────────────────────

export interface PWAInstallState {
  canInstall: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isStandalone: boolean;
}

// ─── Missed Reminder ──────────────────────────────────────────────────────────

export interface MissedReminderState {
  show: boolean;
  hoursSinceLastDrink: number;
  lastDrinkTime: number | null;
}

// ─── Defaults ─────────────────────────────────────────────────────────────────

export const DEFAULT_ACTIVE_HOURS: ActiveHours = {
  start: "09:00",
  end: "22:00",
};

export const DEFAULT_STREAK: StreakData = {
  current: 0,
  longest: 0,
  totalDaysCompleted: 0,
  totalMlConsumed: 0,
  lastActiveDate: "",
  completedDates: [],
};

export const DEFAULT_SETTINGS: HydraSettings = {
  dailyGoalMl: 2500,
  defaultServingMl: 250,
  reminderIntervalMin: 60,
  notificationsEnabled: false,
  unitPreference: "ml",
  userName: "love",
  cuteMode: true,
  soundEnabled: false,
  activeHours: DEFAULT_ACTIVE_HOURS,
  fcmToken: null,
};

export const DEFAULT_STATE: HydraState = {
  settings: DEFAULT_SETTINGS,
  logs: [],
  streak: DEFAULT_STREAK,
};

// ─── Messages ─────────────────────────────────────────────────────────────────

export const MOTIVATIONAL_MESSAGES = [
  "Good girl ❤️ Time for water",
  "Hydration check! You're glowing 💧",
  "Take a sip and glow ✨",
  "Your skin says thank you 🫧",
  "Stay radiant, stay hydrated 💎",
  "One sip closer to perfection 🌊",
  "Water is your best accessory 💙",
  "Glow from the inside out 🌟",
  "Sip, sip, gorgeous 💦",
  "Your future self thanks you ✨",
  "Proud of you 💙",
  "You're doing amazing 🌸",
  "One more glass, superstar ⭐",
  "Hydrate and elevate 💫",
];

export const CUTE_MESSAGES = [
  "Good girl ❤️",
  "Drink up, love 💙",
  "That's my girl 🌸",
  "You're glowing already 💧",
  "Proud of you, always ✨",
  "Sip sip hooray 🎉",
  "Beautiful and hydrated 💎",
];

export const GOAL_REACHED_MESSAGES = [
  "Goal crushed! You're absolutely glowing 🌟",
  "That's my girl! Daily goal smashed 💎",
  "Perfection. Hydrated and radiant 💙",
  "Daily goal done. You're unstoppable 🌊",
  "100%! You make me so proud 🌸",
];

export const MISSED_REMINDER_MESSAGES = [
  "You haven't logged water in a while 💧 Quick sip?",
  "Hey love, staying hydrated? 🌊 Log a glass!",
  "Your body is asking for water 💙",
  "A quick sip goes a long way ✨",
];

// ─── Unit helpers ─────────────────────────────────────────────────────────────

export const ML_PER_GLASS = 250;

export function mlToDisplay(ml: number, unit: HydraSettings["unitPreference"]): string {
  switch (unit) {
    case "liters":
      return `${(ml / 1000).toFixed(1)}L`;
    case "glasses":
      return `${Math.round(ml / ML_PER_GLASS)} glasses`;
    default:
      return ml >= 1000 ? `${(ml / 1000).toFixed(1)}L` : `${Math.round(ml)}ml`;
  }
}

export function mlToDisplayShort(ml: number, unit: HydraSettings["unitPreference"]): string {
  switch (unit) {
    case "liters":
      return `${(ml / 1000).toFixed(1)}L`;
    case "glasses":
      return `${Math.round(ml / ML_PER_GLASS)}`;
    default:
      return ml >= 1000 ? `${(ml / 1000).toFixed(1)}L` : `${Math.round(ml)}`;
  }
}
