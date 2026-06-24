"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, TrendingUp, Calendar, Award, Droplets, ChevronLeft, ChevronRight } from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import { WaterLog, StreakData, HydraSettings, mlToDisplayShort } from "../types";
import { AnalyticsService } from "../services/AnalyticsService";
import { format, parseISO } from "date-fns";

interface Props {
  open: boolean;
  onClose: () => void;
  logs: WaterLog[];
  streak: StreakData;
  settings: HydraSettings;
}

type Tab = "week" | "month" | "streaks";

// ─── Custom tooltip ────────────────────────────────────────────────────────────
function CustomTooltip({ active, payload, label, unit }: {
  active?: boolean;
  payload?: { value: number }[];
  label?: string;
  unit: HydraSettings["unitPreference"];
}) {
  if (!active || !payload?.length) return null;
  const ml = payload[0].value;
  return (
    <div className="glass-cyan rounded-xl px-3 py-2 text-sm">
      <p className="text-white/50 text-xs">{label}</p>
      <p className="text-cyan-300 font-semibold">{mlToDisplayShort(ml, unit)}{unit === "ml" ? "ml" : ""}</p>
    </div>
  );
}

// ─── Completion calendar ───────────────────────────────────────────────────────
function CompletionCalendar({ logs, goalMl }: { logs: WaterLog[]; goalMl: number }) {
  const last30 = useMemo(() => AnalyticsService.getLast30Days(logs, goalMl), [logs, goalMl]);

  return (
    <div className="grid grid-cols-10 gap-1.5 mt-2">
      {last30.map((day) => {
        const pct = Math.min(day.totalMl / goalMl, 1);
        const label = format(parseISO(day.date), "MMM d");
        return (
          <motion.div
            key={day.date}
            title={`${label}: ${Math.round(pct * 100)}%`}
            className="aspect-square rounded-md cursor-default"
            style={{
              background: day.goalReached
                ? `rgba(0,212,255,${0.4 + pct * 0.6})`
                : day.totalMl > 0
                ? `rgba(0,212,255,${0.1 + pct * 0.3})`
                : "rgba(255,255,255,0.04)",
              boxShadow: day.goalReached ? "0 0 6px rgba(0,212,255,0.4)" : "none",
            }}
            whileHover={{ scale: 1.2 }}
            transition={{ type: "spring", stiffness: 400 }}
          />
        );
      })}
    </div>
  );
}

// ─── Week bar chart ─────────────────────────────────────────────────────────
function WeekView({ logs, settings }: { logs: WaterLog[]; settings: HydraSettings }) {
  const [weekOffset, setWeekOffset] = useState(0);
  const week = useMemo(
    () => AnalyticsService.getWeekStats(logs, settings.dailyGoalMl, weekOffset),
    [logs, settings.dailyGoalMl, weekOffset]
  );

  const data = week.days.map((d) => ({
    name: format(parseISO(d.date), "EEE"),
    ml: d.totalMl,
    goal: d.goalMl,
    reached: d.goalReached,
  }));

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-white/50 text-xs uppercase tracking-widest">Week of</p>
          <p className="text-white font-semibold" style={{ fontFamily: "var(--font-display)" }}>
            {format(parseISO(week.weekStart), "MMM d, yyyy")}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <motion.button
            onClick={() => setWeekOffset((o) => o + 1)}
            className="glass p-2 rounded-xl text-white/40 hover:text-white"
            whileTap={{ scale: 0.9 }}
          >
            <ChevronLeft size={16} />
          </motion.button>
          <motion.button
            onClick={() => setWeekOffset((o) => Math.max(0, o - 1))}
            className="glass p-2 rounded-xl text-white/40 hover:text-white"
            whileTap={{ scale: 0.9 }}
            disabled={weekOffset === 0}
          >
            <ChevronRight size={16} />
          </motion.button>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={data} barCategoryGap="30%">
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 11 }}
          />
          <Tooltip content={<CustomTooltip unit={settings.unitPreference} />} cursor={false} />
          <Bar dataKey="ml" radius={[6, 6, 0, 0]}>
            {data.map((entry, i) => (
              <Cell
                key={i}
                fill={
                  entry.reached
                    ? "url(#barGradientReached)"
                    : entry.ml > 0
                    ? "url(#barGradientPartial)"
                    : "rgba(255,255,255,0.06)"
                }
              />
            ))}
          </Bar>
          <defs>
            <linearGradient id="barGradientReached" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00d4ff" stopOpacity={0.9} />
              <stop offset="100%" stopColor="#00aacc" stopOpacity={0.6} />
            </linearGradient>
            <linearGradient id="barGradientPartial" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7b2fff" stopOpacity={0.7} />
              <stop offset="100%" stopColor="#5520cc" stopOpacity={0.4} />
            </linearGradient>
          </defs>
        </BarChart>
      </ResponsiveContainer>

      <div className="glass rounded-2xl p-4 mt-3 flex items-center justify-between">
        <div className="text-center">
          <p className="text-2xl font-bold text-cyan-300" style={{ fontFamily: "var(--font-mono)" }}>
            {Math.round(week.completionRate * 100)}%
          </p>
          <p className="text-white/40 text-xs mt-0.5">Completion</p>
        </div>
        <div className="w-px h-8 bg-white/10" />
        <div className="text-center">
          <p className="text-2xl font-bold text-purple-300" style={{ fontFamily: "var(--font-mono)" }}>
            {mlToDisplayShort(week.avgMl, settings.unitPreference)}
            <span className="text-sm text-white/30 font-normal">
              {settings.unitPreference === "ml" ? "ml" : ""}
            </span>
          </p>
          <p className="text-white/40 text-xs mt-0.5">Daily avg</p>
        </div>
        <div className="w-px h-8 bg-white/10" />
        <div className="text-center">
          <p className="text-2xl font-bold text-white" style={{ fontFamily: "var(--font-mono)" }}>
            {week.days.filter((d) => d.goalReached).length}
            <span className="text-white/30 font-normal text-sm">/{week.days.length}</span>
          </p>
          <p className="text-white/40 text-xs mt-0.5">Goals met</p>
        </div>
      </div>
    </div>
  );
}

// ─── Month area chart ──────────────────────────────────────────────────────────
function MonthView({ logs, settings }: { logs: WaterLog[]; settings: HydraSettings }) {
  const [monthOffset, setMonthOffset] = useState(0);
  const month = useMemo(
    () => AnalyticsService.getMonthStats(logs, settings.dailyGoalMl, monthOffset),
    [logs, settings.dailyGoalMl, monthOffset]
  );

  const data = month.days.map((d) => ({
    name: format(parseISO(d.date), "d"),
    ml: d.totalMl,
  }));

  const monthLabel = (() => {
    const [y, m] = month.month.split("-");
    return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  })();

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-white/50 text-xs uppercase tracking-widest">Month</p>
          <p className="text-white font-semibold" style={{ fontFamily: "var(--font-display)" }}>
            {monthLabel}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <motion.button
            onClick={() => setMonthOffset((o) => o + 1)}
            className="glass p-2 rounded-xl text-white/40 hover:text-white"
            whileTap={{ scale: 0.9 }}
          >
            <ChevronLeft size={16} />
          </motion.button>
          <motion.button
            onClick={() => setMonthOffset((o) => Math.max(0, o - 1))}
            className="glass p-2 rounded-xl text-white/40 hover:text-white"
            whileTap={{ scale: 0.9 }}
            disabled={monthOffset === 0}
          >
            <ChevronRight size={16} />
          </motion.button>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={150}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00d4ff" stopOpacity={0.4} />
              <stop offset="100%" stopColor="#00d4ff" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10 }}
            interval={4}
          />
          <Tooltip content={<CustomTooltip unit={settings.unitPreference} />} cursor={false} />
          <Area
            type="monotone"
            dataKey="ml"
            stroke="#00d4ff"
            strokeWidth={2}
            fill="url(#areaGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>

      {/* 30-day calendar heatmap */}
      <div className="mt-4">
        <p className="text-white/40 text-xs uppercase tracking-widest mb-2">30-day heatmap</p>
        <CompletionCalendar logs={logs} goalMl={settings.dailyGoalMl} />
        <div className="flex items-center gap-3 mt-3 text-xs text-white/30">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-cyan-400/80" />
            <span>Goal reached</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-cyan-400/20" />
            <span>Partial</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-white/5 border border-white/10" />
            <span>None</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Streaks view ──────────────────────────────────────────────────────────────
function StreaksView({ streak, logs, settings }: {
  streak: StreakData;
  logs: WaterLog[];
  settings: HydraSettings;
}) {
  const snapshot = useMemo(
    () => AnalyticsService.getSnapshot(logs, settings.dailyGoalMl),
    [logs, settings.dailyGoalMl]
  );

  const stats = [
    { label: "Current streak", value: `${streak.current}`, sub: "days" },
    { label: "Longest streak", value: `${streak.longest}`, sub: "days" },
    { label: "Days completed", value: `${streak.totalDaysCompleted}`, sub: "total" },
    {
      label: "Total consumed",
      value: mlToDisplayShort(streak.totalMlConsumed, settings.unitPreference),
      sub: settings.unitPreference === "ml" ? "ml" : "",
    },
    {
      label: "7-day rate",
      value: `${Math.round(snapshot.weeklyCompletionRate * 100)}%`,
      sub: "completion",
    },
    {
      label: "Daily avg (30d)",
      value: mlToDisplayShort(snapshot.avgDailyMl, settings.unitPreference),
      sub: settings.unitPreference === "ml" ? "ml" : "",
    },
  ];

  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            className="glass rounded-2xl p-4"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
          >
            <p
              className="text-xl font-bold text-white"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {s.value}{" "}
              <span className="text-sm text-white/30 font-normal">{s.sub}</span>
            </p>
            <p className="text-white/40 text-xs mt-1">{s.label}</p>
          </motion.div>
        ))}
      </div>

      {snapshot.bestDay && (
        <motion.div
          className="glass-cyan rounded-2xl p-4 mt-3 flex items-center gap-4"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Award size={28} className="text-cyan-300 shrink-0" />
          <div>
            <p className="text-white/50 text-xs uppercase tracking-widest">Best day</p>
            <p className="text-white font-semibold" style={{ fontFamily: "var(--font-display)" }}>
              {format(parseISO(snapshot.bestDay.date), "MMMM d, yyyy")}
            </p>
            <p className="text-cyan-300 text-sm">
              {mlToDisplayShort(snapshot.bestDay.totalMl, settings.unitPreference)}
              {settings.unitPreference === "ml" ? "ml" : ""} consumed
            </p>
          </div>
        </motion.div>
      )}
    </div>
  );
}

// ─── Main dashboard ────────────────────────────────────────────────────────────
export default function AnalyticsDashboard({ open, onClose, logs, streak, settings }: Props) {
  const [tab, setTab] = useState<Tab>("week");

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "week", label: "Week", icon: <TrendingUp size={14} /> },
    { id: "month", label: "Month", icon: <Calendar size={14} /> },
    { id: "streaks", label: "Stats", icon: <Award size={14} /> },
  ];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed inset-x-0 bottom-0 z-50 glass-strong rounded-t-3xl max-w-lg mx-auto"
            style={{ maxHeight: "92vh" }}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 380 }}
          >
            {/* Handle */}
            <div className="w-12 h-1 bg-white/20 rounded-full mx-auto mt-4 mb-1" />

            {/* Header */}
            <div className="flex items-center justify-between px-6 py-3 border-b border-white/06">
              <div className="flex items-center gap-2">
                <Droplets size={18} className="text-cyan-400" />
                <h2
                  className="text-lg font-semibold text-white"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Analytics
                </h2>
              </div>
              <motion.button
                onClick={onClose}
                className="p-2 rounded-xl hover:bg-white/10 text-white/40 hover:text-white"
                whileTap={{ scale: 0.9 }}
              >
                <X size={18} />
              </motion.button>
            </div>

            {/* Tab bar */}
            <div className="flex gap-2 px-6 pt-4 pb-2">
              {tabs.map((t) => (
                <motion.button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    tab === t.id
                      ? "bg-cyan-400/15 text-cyan-300 border border-cyan-400/25"
                      : "glass text-white/40 hover:text-white border border-white/05"
                  }`}
                  whileTap={{ scale: 0.97 }}
                >
                  {t.icon}
                  {t.label}
                </motion.button>
              ))}
            </div>

            {/* Content */}
            <div className="px-6 pb-10 overflow-y-auto" style={{ maxHeight: "calc(92vh - 140px)" }}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={tab}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  {tab === "week" && <WeekView logs={logs} settings={settings} />}
                  {tab === "month" && <MonthView logs={logs} settings={settings} />}
                  {tab === "streaks" && <StreaksView streak={streak} logs={logs} settings={settings} />}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
