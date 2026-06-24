"use client";

/**
 * useHydra — central state hook.
 *
 * Hydration fixes applied:
 * 1. useState initializer NO LONGER calls StorageService.load() directly.
 *    Server renders with DEFAULT_STATE so server HTML matches client HTML.
 *    On mount (useEffect), we read localStorage and patch state once.
 *    This eliminates the server-rendered "0" vs client-loaded "1500ml" mismatch.
 * 2. `today` string is computed inside useEffect / callbacks only, never
 *    in the render body (avoids SSR timezone mismatch).
 * 3. Missed-reminder check deferred to useEffect (reads Date.now()).
 * 4. SW message listener properly re-registers when drinkWater changes
 *    (fixed stale closure bug).
 * 5. goalReached celebration uses a ref to avoid double-firing on StrictMode
 *    double-invoke.
 */

import { useState, useEffect, useCallback, useRef } from "react";
import {
  HydraState,
  HydraSettings,
  WaterLog,
  MOTIVATIONAL_MESSAGES,
  CUTE_MESSAGES,
  MissedReminderState,
  DEFAULT_STATE,
} from "../types";
import { StorageService } from "../services/StorageService";
import { StreakService, getTodayString } from "../services/StreakService";
import { NotificationService } from "../services/NotificationService";

const MISSED_THRESHOLD_MS = 2 * 60 * 60 * 1000; // 2 hours

export function useHydra() {
  // ─── Initialize with DEFAULT_STATE so SSR output matches client first paint.
  //     Real data is loaded from localStorage in the mount effect below.
  const [state, setState] = useState<HydraState>({ ...DEFAULT_STATE });
  const [mounted, setMounted] = useState(false);

  const [currentMessage, setCurrentMessage] = useState(MOTIVATIONAL_MESSAGES[0]);
  const [justDrank, setJustDrank]     = useState(false);
  const [goalReached, setGoalReached] = useState(false);
  const prevGoalReachedRef = useRef(false);
  const celebrationTimer   = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [missedReminder, setMissedReminder] = useState<MissedReminderState>({
    show: false,
    hoursSinceLastDrink: 0,
    lastDrinkTime: null,
  });

  // ─── Derived values (always computed from state, safe to run during render) ─
  //     We derive `today` inside callbacks/effects to stay timezone-safe.
  const today     = mounted ? getTodayString() : "";
  const todayLogs = state.logs.filter((l) => l.date === today);
  const todayMl   = todayLogs.reduce((sum, l) => sum + l.amount, 0);
  const progress  = state.settings.dailyGoalMl > 0
    ? Math.min(todayMl / state.settings.dailyGoalMl, 1)
    : 0;
  const isGoalReached = progress >= 1;

  // ─── Mount: load persisted state from localStorage ──────────────────────────
  useEffect(() => {
    const loaded = StorageService.load();
    const checkedStreak = StreakService.checkOnStartup(loaded.streak);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({ ...loaded, streak: checkedStreak });
    setMounted(true);
  }, []); // runs once, client-only

  // ─── Persist on every state change (skip before mount to avoid overwriting) ─
  useEffect(() => {
    if (!mounted) return;
    StorageService.save(state);
  }, [state, mounted]);

  // ─── Midnight reset check ───────────────────────────────────────────────────
  useEffect(() => {
    if (!mounted) return;
    const startDay = getTodayString();

    const id = setInterval(() => {
      const currentDay = getTodayString();
      if (currentDay !== startDay) {
        setState((prev) => {
          const updatedStreak = StreakService.onDailyReset(
            prev.streak,
            prev.logs,
            prev.settings.dailyGoalMl
          );
          return { ...prev, streak: updatedStreak };
        });
      }
    }, 60_000);

    return () => clearInterval(id);
  }, [mounted]);

  // ─── Goal reached detection ─────────────────────────────────────────────────
  useEffect(() => {
    if (!mounted) return;
    if (isGoalReached && !prevGoalReachedRef.current) {
      // Clear any prior celebration timer before starting a new one
      if (celebrationTimer.current) clearTimeout(celebrationTimer.current);
      setGoalReached(true);
      NotificationService.sendGoalReached();
      celebrationTimer.current = setTimeout(() => setGoalReached(false), 4500);
    }
    prevGoalReachedRef.current = isGoalReached;
  }, [isGoalReached, mounted]);

  // Cleanup celebration timer on unmount
  useEffect(() => {
    return () => {
      if (celebrationTimer.current) clearTimeout(celebrationTimer.current);
    };
  }, []);

  // ─── Missed reminder check on focus / visibility change ─────────────────────
  useEffect(() => {
    if (!mounted) return;

    const check = () => {
      const todayStr    = getTodayString();
      const allLogs     = StorageService.load().logs;
      const todayLogNow = allLogs.filter((l) => l.date === todayStr);

      if (todayLogNow.length === 0) {
        const midnight = new Date();
        midnight.setHours(0, 0, 0, 0);
        const msSinceMidnight = Date.now() - midnight.getTime();
        if (msSinceMidnight > MISSED_THRESHOLD_MS) {
          setMissedReminder({
            show: true,
            hoursSinceLastDrink: Math.floor(msSinceMidnight / 3_600_000),
            lastDrinkTime: null,
          });
        }
        return;
      }

      const lastLog      = todayLogNow.reduce((a, b) => (a.timestamp > b.timestamp ? a : b));
      const msSinceLast  = Date.now() - lastLog.timestamp;
      if (msSinceLast > MISSED_THRESHOLD_MS) {
        setMissedReminder({
          show: true,
          hoursSinceLastDrink: Math.floor(msSinceLast / 3_600_000),
          lastDrinkTime: lastLog.timestamp,
        });
      }
    };

    const handleFocus      = () => check();
    const handleVisibility = () => { if (document.visibilityState === "visible") check(); };

    check(); // initial check on mount
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [mounted]);

  // ─── Actions ────────────────────────────────────────────────────────────────
  const drinkWater = useCallback(
    (amountMl?: number) => {
      const amount = amountMl ?? state.settings.defaultServingMl;
      const log: WaterLog = {
        id: crypto.randomUUID(),
        amount,
        timestamp: Date.now(),
        date: getTodayString(),
      };

      const pool = state.settings.cuteMode
        ? [...MOTIVATIONAL_MESSAGES, ...CUTE_MESSAGES]
        : MOTIVATIONAL_MESSAGES;
      setCurrentMessage(pool[Math.floor(Math.random() * pool.length)]);
      setJustDrank(true);
      setTimeout(() => setJustDrank(false), 1500);
      setMissedReminder({ show: false, hoursSinceLastDrink: 0, lastDrinkTime: null });

      setState((prev) => {
        const newLogs      = [...prev.logs, log];
        const updatedStreak = StreakService.onDrink(
          prev.streak,
          prev.logs,
          prev.settings.dailyGoalMl,
          amount
        );
        return { ...prev, logs: newLogs, streak: updatedStreak };
      });
    },
    [state.settings.defaultServingMl, state.settings.cuteMode]
  );

  // ─── SW quick-drink listener (re-registers when drinkWater ref changes) ─────
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    const handler = (event: MessageEvent) => {
      if (event.data?.type === "QUICK_DRINK") drinkWater();
    };
    navigator.serviceWorker.addEventListener("message", handler);
    return () => navigator.serviceWorker.removeEventListener("message", handler);
  }, [drinkWater]);

  const undoLast = useCallback(() => {
    setState((prev) => {
      const day     = getTodayString();
      const dayLogs = prev.logs.filter((l) => l.date === day);
      if (dayLogs.length === 0) return prev;
      const lastLog = dayLogs[dayLogs.length - 1];
      return { ...prev, logs: prev.logs.filter((l) => l.id !== lastLog.id) };
    });
  }, []);

  const updateSettings = useCallback((partial: Partial<HydraSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  }, []);

  const requestNotifications = useCallback(async (): Promise<boolean> => {
    const perm = await NotificationService.requestPermission();
    if (perm === "granted") {
      updateSettings({ notificationsEnabled: true });
      return true;
    }
    return false;
  }, [updateSettings]);

  const dismissMissedReminder = useCallback(() => {
    setMissedReminder({ show: false, hoursSinceLastDrink: 0, lastDrinkTime: null });
  }, []);

  return {
    state,
    mounted,
    todayMl,
    todayLogs,
    progress,
    isGoalReached,
    goalReached,
    currentMessage,
    justDrank,
    streak: state.streak,
    missedReminder,
    drinkWater,
    undoLast,
    updateSettings,
    requestNotifications,
    dismissMissedReminder,
  };
}
