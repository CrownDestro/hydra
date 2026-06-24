import { StreakData, WaterLog, DEFAULT_STREAK } from "../types";

export function getTodayString(): string {
  return new Date().toISOString().split("T")[0];
}

export function getYesterdayString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split("T")[0];
}

export const StreakService = {
  /**
   * Called when user logs water. Returns updated StreakData.
   */
  onDrink(
    prev: StreakData,
    logs: WaterLog[],
    goalMl: number,
    amount: number
  ): StreakData {
    const today = getTodayString();
    const yesterday = getYesterdayString();
    const totalToday = logs
      .filter((l) => l.date === today)
      .reduce((s, l) => s + l.amount, 0) + amount;

    // Streak continuity
    let current = prev.current;
    if (prev.lastActiveDate !== today) {
      if (prev.lastActiveDate === yesterday || prev.current === 0) {
        current = current + 1;
      } else {
        // Gap — reset
        current = 1;
      }
    }

    const longest = Math.max(prev.longest, current);
    const totalMlConsumed = prev.totalMlConsumed + amount;

    // Track completed dates
    const wasComplete = totalToday - amount >= goalMl;
    const isNowComplete = totalToday >= goalMl;
    let completedDates = [...prev.completedDates];
    let totalDaysCompleted = prev.totalDaysCompleted;

    if (!wasComplete && isNowComplete && !completedDates.includes(today)) {
      completedDates = [...completedDates, today];
      totalDaysCompleted = totalDaysCompleted + 1;
    }

    return {
      current,
      longest,
      totalDaysCompleted,
      totalMlConsumed,
      lastActiveDate: today,
      completedDates,
    };
  },

  /**
   * Called on app init to check if streak was broken overnight.
   */
  checkOnStartup(prev: StreakData): StreakData {
    const today = getTodayString();
    const yesterday = getYesterdayString();

    if (
      prev.lastActiveDate &&
      prev.lastActiveDate !== today &&
      prev.lastActiveDate !== yesterday
    ) {
      // More than 1 day gap — streak broken
      return { ...prev, current: 0 };
    }
    return prev;
  },

  /**
   * Midnight reset: clears today's in-memory state but preserves history.
   * Actual log history is preserved; only streak continuity is rechecked.
   */
  onDailyReset(prev: StreakData, logs: WaterLog[], goalMl: number): StreakData {
    const today = getTodayString();
    const yesterday = getYesterdayString();

    // Did user complete yesterday's goal?
    const yesterdayMl = logs
      .filter((l) => l.date === yesterday)
      .reduce((s, l) => s + l.amount, 0);

    if (yesterdayMl < goalMl && prev.lastActiveDate === yesterday) {
      // Yesterday's goal not met — check if we should reset
      return { ...prev, current: 0 };
    }

    return prev;
  },

  isGoalMetForDate(logs: WaterLog[], date: string, goalMl: number): boolean {
    const total = logs
      .filter((l) => l.date === date)
      .reduce((s, l) => s + l.amount, 0);
    return total >= goalMl;
  },
};
