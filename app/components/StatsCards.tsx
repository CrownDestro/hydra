"use client";

/**
 * StatsCards
 *
 * Hydration fix:
 * - getLastDrinkTime() calls new Date(timestamp).toLocaleTimeString() which
 *   differs between server (UTC) and client (local timezone) → hydration error.
 * - Fix: render a stable placeholder ("—") until mounted=true, then show the
 *   real locale-formatted time on the client only.
 * - Same guard applied to `todayLogs.length` display and all derived numbers
 *   that depend on the loaded localStorage state.
 */


import { motion } from "framer-motion";
import { Flame, Droplets, Target, Clock } from "lucide-react";
import { WaterLog, StreakData, HydraSettings, mlToDisplay } from "../types";

interface StatsProps {
  todayMl: number;
  settings: HydraSettings;
  streak: StreakData;
  todayLogs: WaterLog[];
  /** Pass through from useHydra so we don't re-run our own mount check */
  mounted: boolean;
}

function formatDrinkTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function StatsCards({
  todayMl,
  settings,
  streak,
  todayLogs,
  mounted,
}: StatsProps) {
  // Before mount: show SSR-safe neutral values to prevent hydration mismatch.
  // After mount: real values from localStorage-loaded state.
  const remaining  = mounted ? Math.max(0, settings.dailyGoalMl - todayMl) : 0;
  const logCount   = mounted ? todayLogs.length : 0;

  // Last drink time — client-only (toLocaleTimeString is locale/timezone dependent)
  const lastDrink: string = (() => {
    if (!mounted || todayLogs.length === 0) return "—";
    const last = todayLogs.reduce((a, b) => (a.timestamp > b.timestamp ? a : b));
    return formatDrinkTime(last.timestamp);
  })();

  const displayToday    = mounted ? mlToDisplay(todayMl, settings.unitPreference) : "0ml";
  const displayGoal     = mounted ? mlToDisplay(settings.dailyGoalMl, settings.unitPreference) : "—";
  const displayRemaining = mounted
    ? remaining === 0
      ? "Done!"
      : mlToDisplay(remaining, settings.unitPreference)
    : "—";
  const streakCount     = mounted ? streak.current : 0;

  const cards = [
    {
      icon:  <Droplets size={14} />,
      label: "Today",
      value: displayToday,
      sub:   `of ${displayGoal}`,
      color: "cyan",
    },
    {
      icon:  <Flame size={14} />,
      label: "Streak",
      value: `${streakCount}`,
      sub:   streakCount === 1 ? "day" : "days",
      color: mounted && streakCount >= 3 ? "purple" : "white",
    },
    {
      icon:  <Target size={14} />,
      label: "Left",
      value: displayRemaining,
      sub:   mounted && remaining === 0 ? "Goal reached" : "to go",
      color: mounted && remaining === 0 ? "cyan" : "white",
    },
    {
      icon:  <Clock size={14} />,
      label: "Last sip",
      value: lastDrink,
      sub:   `${logCount} logs`,
      color: "white",
    },
  ] as const;

  return (
    <div className="grid grid-cols-4 gap-2.5">
      {cards.map((card, i) => (
        <motion.div
          key={card.label}
          className="glass rounded-2xl p-3 text-center"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.06 + 0.2 }}
          whileHover={{ scale: 1.04, backgroundColor: "rgba(255,255,255,0.06)" }}
        >
          <div
            className={`flex justify-center mb-1.5 ${
              card.color === "cyan"
                ? "text-cyan-400"
                : card.color === "purple"
                ? "text-purple-400"
                : "text-white/35"
            }`}
          >
            {card.icon}
          </div>
          <div
            className={`font-bold leading-none mb-1 transition-opacity duration-700 ease-out ${
              mounted ? "opacity-100" : "opacity-0"
            } ${
              card.color === "cyan"
                ? "text-cyan-300"
                : card.color === "purple"
                ? "text-purple-300"
                : "text-white"
            }`}
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(11px, 3.2vw, 16px)",
            }}
          >
            {card.value}
          </div>
          <div className={`text-white/28 text-xs leading-tight transition-opacity duration-700 ease-out delay-75 ${
              mounted ? "opacity-100" : "opacity-0"
            }`}>
            {card.sub}
          </div>
        </motion.div>
      ))}
    </div>
  );
}
