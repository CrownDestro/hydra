import {
  WaterLog,
  DayStats,
  WeekStats,
  MonthStats,
  AnalyticsSnapshot,
} from "../types";
import { format, subDays, startOfWeek, eachDayOfInterval, startOfMonth, endOfMonth } from "date-fns";

function dateStr(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

function buildDayStats(
  date: string,
  logs: WaterLog[],
  goalMl: number
): DayStats {
  const dayLogs = logs.filter((l) => l.date === date);
  const totalMl = dayLogs.reduce((s, l) => s + l.amount, 0);
  return {
    date,
    totalMl,
    goalMl,
    goalReached: totalMl >= goalMl,
    logs: dayLogs,
  };
}

export const AnalyticsService = {
  getLast7Days(logs: WaterLog[], goalMl: number): DayStats[] {
    const today = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = subDays(today, 6 - i);
      return buildDayStats(dateStr(d), logs, goalMl);
    });
  },

  getLast30Days(logs: WaterLog[], goalMl: number): DayStats[] {
    const today = new Date();
    return Array.from({ length: 30 }, (_, i) => {
      const d = subDays(today, 29 - i);
      return buildDayStats(dateStr(d), logs, goalMl);
    });
  },

  getWeekStats(logs: WaterLog[], goalMl: number, weekOffset = 0): WeekStats {
    const today = new Date();
    const weekStart = startOfWeek(subDays(today, weekOffset * 7), { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start: weekStart, end: subDays(weekStart, -6) })
      .filter((d) => d <= today)
      .map((d) => buildDayStats(dateStr(d), logs, goalMl));

    const completionRate = days.length
      ? days.filter((d) => d.goalReached).length / days.length
      : 0;
    const avgMl = days.length
      ? days.reduce((s, d) => s + d.totalMl, 0) / days.length
      : 0;

    return { weekStart: dateStr(weekStart), days, completionRate, avgMl };
  },

  getMonthStats(logs: WaterLog[], goalMl: number, monthOffset = 0): MonthStats {
    const today = new Date();
    const ref = new Date(today.getFullYear(), today.getMonth() - monthOffset, 1);
    const monthStart = startOfMonth(ref);
    const monthEnd = monthOffset === 0 ? today : endOfMonth(ref);

    const days = eachDayOfInterval({ start: monthStart, end: monthEnd }).map((d) =>
      buildDayStats(dateStr(d), logs, goalMl)
    );

    const completionRate = days.length
      ? days.filter((d) => d.goalReached).length / days.length
      : 0;
    const totalMl = days.reduce((s, d) => s + d.totalMl, 0);
    const avgMl = days.length ? totalMl / days.length : 0;

    return {
      month: format(ref, "yyyy-MM"),
      days,
      completionRate,
      avgMl,
      totalMl,
    };
  },

  getSnapshot(logs: WaterLog[], goalMl: number): AnalyticsSnapshot {
    const last7Days = AnalyticsService.getLast7Days(logs, goalMl);
    const last30Days = AnalyticsService.getLast30Days(logs, goalMl);

    const weeklyCompletionRate = last7Days.filter((d) => d.goalReached).length / 7;
    const monthlyCompletionRate =
      last30Days.filter((d) => d.goalReached).length / 30;

    const activeDays = last30Days.filter((d) => d.totalMl > 0);
    const avgDailyMl = activeDays.length
      ? activeDays.reduce((s, d) => s + d.totalMl, 0) / activeDays.length
      : 0;

    const bestDay = [...last30Days].sort((a, b) => b.totalMl - a.totalMl)[0] ?? null;

    return {
      last7Days,
      last30Days,
      weeklyCompletionRate,
      monthlyCompletionRate,
      avgDailyMl,
      bestDay: bestDay?.totalMl > 0 ? bestDay : null,
    };
  },

  getDailyTotals(
    logs: WaterLog[],
    days: number
  ): { date: string; ml: number }[] {
    const today = new Date();
    return Array.from({ length: days }, (_, i) => {
      const d = subDays(today, days - 1 - i);
      const date = dateStr(d);
      const ml = logs
        .filter((l) => l.date === date)
        .reduce((s, l) => s + l.amount, 0);
      return { date, ml };
    });
  },
};
