"use client";

/**
 * page.tsx — Hydra main app shell
 *
 * Hydration fixes applied:
 * 1. getDayPhase() called new Date().getHours() in the useState() initializer.
 *    On the server this runs in UTC; the client runs in the user's local tz.
 *    Fix: initialize phase to "night" (server-safe default), then set the real
 *    phase in useEffect (client-only, after mount).
 *
 * 2. new Date().toLocaleDateString() in the header JSX ran on the server and
 *    could produce a different string than on the client (locale / timezone).
 *    Fix: render an empty string until mounted, then set the real date string.
 *
 * 3. window.location.search accessed directly inside a useEffect without a
 *    typeof window check — fine in practice since useEffect is client-only, but
 *    now explicitly guarded.
 *
 * 4. `mounted` prop threaded through to StatsCards so it can apply its own
 *    client-only rendering guard without needing a second useState.
 */

import { Suspense, lazy, useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useHydra } from "./hooks/useHydra";
import { useReminders } from "./hooks/useReminders";
import { useParallax } from "./hooks/useParallax";
import ProgressRing from "./components/ProgressRing";
import DrinkButton from "./components/DrinkButton";
import StatsCards from "./components/StatsCards";
import MessageTicker from "./components/MessageTicker";
import LogHistory from "./components/LogHistory";
import SettingsPanel from "./components/SettingsPanel";
import Celebration from "./components/Celebration";
import MissedReminderBanner from "./components/MissedReminderBanner";
import AnalyticsDashboard from "./components/AnalyticsDashboard";
import PWABanner from "./components/PWABanner";

const WaterBottle3D = lazy(() => import("./components/WaterBottle3D"));

// ─── Day/night phase helpers ──────────────────────────────────────────────────
type DayPhase = "dawn" | "day" | "dusk" | "night";

function getDayPhase(): DayPhase {
  const h = new Date().getHours(); // safe — only called client-side
  if (h >= 5  && h < 9)  return "dawn";
  if (h >= 9  && h < 18) return "day";
  if (h >= 18 && h < 21) return "dusk";
  return "night";
}

const PHASE_GRADIENTS: Record<DayPhase, string> = {
  dawn:  "linear-gradient(160deg, #0a0620 0%, #1a0a3e 40%, #0d0530 100%)",
  day:   "linear-gradient(160deg, #050818 0%, #080e28 50%, #050818 100%)",
  dusk:  "linear-gradient(160deg, #0d0520 0%, #1a0830 40%, #0a0418 100%)",
  night: "linear-gradient(160deg, #020510 0%, #050818 50%, #020510 100%)",
};

const PHASE_ORB1: Record<DayPhase, string> = {
  dawn:  "rgba(180,100,255,0.10)",
  day:   "rgba(0,212,255,0.07)",
  dusk:  "rgba(220,80,150,0.09)",
  night: "rgba(0,150,255,0.06)",
};

// ─── Component ────────────────────────────────────────────────────────────────
export default function HydraApp() {
  const {
    state,
    mounted,
    todayMl,
    todayLogs,
    progress,
    isGoalReached,
    goalReached,
    currentMessage,
    justDrank,
    streak,
    missedReminder,
    drinkWater,
    undoLast,
    updateSettings,
    requestNotifications,
    dismissMissedReminder,
  } = useHydra();

  useReminders(
    state.settings.reminderIntervalMin,
    state.settings.notificationsEnabled,
    state.settings.activeHours
  );

  const mouse = useParallax();
  const [analyticsOpen, setAnalyticsOpen] = useState(false);

  // Phase defaults to "night" on the server (safe static value).
  // Set to the real local-time phase after mount to avoid SSR mismatch.
  const [phase, setPhase] = useState<DayPhase>("night");

  // Date string — empty on server, real value after mount
  const [dateLabel, setDateLabel] = useState("");

  useEffect(() => {
    // Both of these are client-only — set after hydration completes
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPhase(getDayPhase());
    setDateLabel(
      new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric",
      })
    );

    // Update phase every minute (handles midnight crossover)
    const id = setInterval(() => {
      setPhase(getDayPhase());
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  // Handle ?action=drink from PWA shortcut / notification tap
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("action") === "drink") {
      drinkWater();
      window.history.replaceState({}, "", "/");
    }
  // drinkWater is stable (useCallback), only run on mount
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bottleSize = 300;

  return (
    <div
      className="min-h-screen relative overflow-hidden transition-all duration-[3000ms]"
      style={{ background: PHASE_GRADIENTS[phase] }}
    >
      {/* Missed reminder banner */}
      <MissedReminderBanner
        show={missedReminder.show}
        hoursSinceLastDrink={missedReminder.hoursSinceLastDrink}
        onDrink={drinkWater}
        onDismiss={dismissMissedReminder}
      />

      {/* Ambient orbs */}
      <div
        className="orb-1 transition-all duration-[3000ms]"
        style={{
          background: `radial-gradient(circle, ${PHASE_ORB1[phase]} 0%, transparent 70%)`,
        }}
      />
      <div className="orb-2" />
      <div className="orb-3" />

      {/* Background grid */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          backgroundImage: `
            linear-gradient(rgba(0,212,255,0.025) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0,212,255,0.025) 1px, transparent 1px)
          `,
          backgroundSize: "60px 60px",
          opacity: 0.8,
        }}
      />

      {/* Parallax blobs */}
      <motion.div
        className="fixed pointer-events-none z-0 rounded-full"
        style={{
          width: 580, height: 580,
          background: `radial-gradient(circle, ${PHASE_ORB1[phase]} 0%, transparent 65%)`,
          top: "15%", left: "25%",
          translateX: "-50%", translateY: "-50%",
        }}
        animate={{ x: mouse.x * 28, y: mouse.y * 18 }}
        transition={{ type: "spring", stiffness: 38, damping: 20 }}
      />
      <motion.div
        className="fixed pointer-events-none z-0 rounded-full"
        style={{
          width: 380, height: 380,
          background: "radial-gradient(circle, rgba(123,47,255,0.07) 0%, transparent 65%)",
          bottom: "12%", right: "15%",
        }}
        animate={{ x: mouse.x * -18, y: mouse.y * -12 }}
        transition={{ type: "spring", stiffness: 28, damping: 20 }}
      />

      {/* Main content */}
      <div className="relative z-10 min-h-screen px-4 pb-32 lg:pb-12 max-w-7xl mx-auto flex flex-col lg:h-screen lg:overflow-hidden">

        {/* ── Header ── */}
        <motion.header
          className="flex items-center justify-between pt-14 pb-4 lg:pt-8 lg:pb-6"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
        >
          <div>
            <h1
              className="text-2xl font-bold text-white tracking-tight"
              style={{
                fontFamily: "var(--font-display)",
                textShadow: "0 0 24px rgba(0,212,255,0.35)",
              }}
            >
              Hydra
            </h1>
            {/* dateLabel is empty string on server → no hydration mismatch */}
            <p className="text-white/28 text-xs tracking-widest uppercase mt-0.5 h-4">
              {dateLabel}
            </p>
          </div>

          <SettingsPanel
            settings={state.settings}
            onUpdate={updateSettings}
            onRequestNotifications={requestNotifications}
            onOpenAnalytics={() => setAnalyticsOpen(true)}
          />
        </motion.header>

        <div className="flex-1 flex flex-col lg:grid lg:grid-cols-12 lg:gap-10 lg:items-center">
          
          {/* ── LEFT COLUMN: 3D Bottle + Progress Ring ── */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            <motion.div
              className="relative flex items-center justify-center mt-2 mb-1 mx-auto w-full max-w-[400px] aspect-square"
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.75, ease: "easeOut", delay: 0.08 }}
            >
              <div className="absolute inset-0">
                <ProgressRing progress={progress} strokeWidth={3} />
              </div>

              <motion.div
                className="absolute inset-0 pointer-events-none"
                animate={{ x: mouse.x * 7, y: mouse.y * 5 }}
                transition={{ type: "spring", stiffness: 55, damping: 24 }}
              >
                <Suspense
                  fallback={
                    <div className="w-full h-full flex items-center justify-center">
                      <motion.div
                        className="w-14 h-14 rounded-full border border-cyan-400/25"
                        animate={{ scale: [1, 1.2, 1], opacity: [0.25, 0.6, 0.25] }}
                        transition={{ duration: 1.6, repeat: Infinity }}
                      />
                    </div>
                  }
                >
                  <WaterBottle3D progress={progress} justDrank={justDrank} />
                </Suspense>
              </motion.div>

              {/* Percentage overlay */}
              <div className="absolute inset-0 flex flex-col items-center justify-end pb-[15%] pointer-events-none">
                <motion.span
                  key={Math.round(progress * 100)}
                  className="text-5xl lg:text-6xl font-bold text-white/88 leading-none drop-shadow-lg"
                  style={{
                    fontFamily: "var(--font-mono)",
                    textShadow: "0 0 32px rgba(0,212,255,0.6)",
                  }}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  {Math.round(progress * 100)}
                  <span className="text-xl text-white/40 font-normal">%</span>
                </motion.span>
              </div>
            </motion.div>
          </div>

          {/* ── CENTER COLUMN: Drink controls ── */}
          <div className="lg:col-span-3 flex flex-col items-center justify-center py-6 lg:py-0 space-y-8 z-20 relative">
            <MessageTicker
              message={currentMessage}
              justDrank={justDrank}
              userName={state.settings.userName}
            />

            <motion.div
              className="flex flex-col items-center w-full"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
            >
              <DrinkButton
                onDrink={drinkWater}
                servingMl={state.settings.defaultServingMl}
                isGoalReached={isGoalReached}
              />
            </motion.div>
          </div>

          {/* ── RIGHT COLUMN: Analytics, streak, history ── */}
          <div className="lg:col-span-4 flex flex-col space-y-6 lg:max-h-[calc(100vh-160px)] lg:overflow-y-auto pb-10 lg:pr-2 lg:pb-0 scrollbar-hide">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
            >
              <StatsCards
                todayMl={todayMl}
                settings={state.settings}
                streak={streak}
                todayLogs={todayLogs}
                mounted={mounted}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.55 }}
              className="flex-1"
            >
              <LogHistory logs={state.logs} onUndo={undoLast} />
            </motion.div>
          </div>
        </div>
      </div>

      {/* ── Overlays ── */}
      <Celebration active={goalReached} />

      <AnalyticsDashboard
        open={analyticsOpen}
        onClose={() => setAnalyticsOpen(false)}
        logs={state.logs}
        streak={streak}
        settings={state.settings}
      />

      <PWABanner />
    </div>
  );
}
