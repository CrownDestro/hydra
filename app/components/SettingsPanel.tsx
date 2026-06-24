"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Settings, X, Bell, BellOff, Droplets, Target, Clock,
  User, Heart, Volume2, VolumeX, Moon, Sun, BarChart2
} from "lucide-react";
import { HydraSettings, ActiveHours } from "../types";

interface Props {
  settings: HydraSettings;
  onUpdate: (partial: Partial<HydraSettings>) => void;
  onRequestNotifications: () => Promise<boolean>;
  onOpenAnalytics: () => void;
}

const INTERVALS = [
  { label: "15m", value: 15 },
  { label: "30m", value: 30 },
  { label: "45m", value: 45 },
  { label: "1h", value: 60 },
  { label: "90m", value: 90 },
  { label: "2h", value: 120 },
];

const GOAL_PRESETS = [
  { label: "1.5L", value: 1500 },
  { label: "2L", value: 2000 },
  { label: "2.5L", value: 2500 },
  { label: "3L", value: 3000 },
];

const SERVING_PRESETS = [
  { label: "150ml", value: 150 },
  { label: "200ml", value: 200 },
  { label: "250ml", value: 250 },
  { label: "350ml", value: 350 },
];

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => {
  const h = i.toString().padStart(2, "0");
  return { label: `${h}:00`, value: `${h}:00` };
});

function SectionLabel({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="flex items-center gap-2 text-white/40 text-xs font-medium uppercase tracking-widest mb-3">
      {icon}
      {children}
    </label>
  );
}

function ChipGrid<T extends number | string>({
  options,
  value,
  onSelect,
  color = "cyan",
}: {
  options: { label: string; value: T }[];
  value: T;
  onSelect: (v: T) => void;
  color?: "cyan" | "purple";
}) {
  const activeClass =
    color === "cyan"
      ? "bg-cyan-400/15 text-cyan-300 border-cyan-400/35"
      : "bg-purple-400/15 text-purple-300 border-purple-400/35";

  return (
    <div className={`grid gap-2`} style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      {options.map((o) => (
        <motion.button
          key={String(o.value)}
          onClick={() => onSelect(o.value)}
          className={`rounded-xl py-2.5 text-xs font-semibold transition-all border ${
            value === o.value
              ? activeClass
              : "glass text-white/50 hover:text-white border-white/06"
          }`}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
        >
          {o.label}
        </motion.button>
      ))}
    </div>
  );
}

function Toggle({
  enabled,
  onToggle,
  label,
  sub,
  icon,
  color = "cyan",
}: {
  enabled: boolean;
  onToggle: () => void;
  label: string;
  sub?: string;
  icon: React.ReactNode;
  color?: "cyan" | "purple";
}) {
  const trackColor = enabled
    ? color === "cyan"
      ? "rgba(0,212,255,0.35)"
      : "rgba(123,47,255,0.35)"
    : "rgba(255,255,255,0.08)";

  return (
    <motion.button
      onClick={onToggle}
      className="w-full flex items-center justify-between px-4 py-3.5 rounded-2xl glass border border-white/06 transition-all"
      whileHover={{ backgroundColor: "rgba(255,255,255,0.05)" }}
      whileTap={{ scale: 0.99 }}
    >
      <div className="flex items-center gap-3">
        <span className={enabled ? (color === "cyan" ? "text-cyan-400" : "text-purple-400") : "text-white/30"}>
          {icon}
        </span>
        <div className="text-left">
          <p className={`text-sm font-medium ${enabled ? "text-white" : "text-white/50"}`}>{label}</p>
          {sub && <p className="text-white/30 text-xs mt-0.5">{sub}</p>}
        </div>
      </div>
      <div
        className="w-10 h-5.5 rounded-full transition-all duration-300 relative shrink-0"
        style={{ background: trackColor, height: "22px", width: "40px" }}
      >
        <motion.div
          className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-md"
          animate={{ left: enabled ? "20px" : "2px" }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
        />
      </div>
    </motion.button>
  );
}

export default function SettingsPanel({ settings, onUpdate, onRequestNotifications, onOpenAnalytics }: Props) {
  const [open, setOpen] = useState(false);

  const handleNotificationToggle = async () => {
    if (settings.notificationsEnabled) {
      onUpdate({ notificationsEnabled: false });
    } else {
      await onRequestNotifications();
    }
  };

  const handleActiveHours = (field: keyof ActiveHours, value: string) => {
    onUpdate({ activeHours: { ...settings.activeHours, [field]: value } });
  };

  return (
    <>
      <div className="flex items-center gap-2">
        {/* Analytics shortcut */}
        <motion.button
          onClick={onOpenAnalytics}
          className="glass rounded-2xl p-3 text-white/50 hover:text-cyan-300 transition-all"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          aria-label="Analytics"
        >
          <BarChart2 size={20} />
        </motion.button>

        {/* Settings */}
        <motion.button
          onClick={() => setOpen(true)}
          className="glass rounded-2xl p-3 text-white/50 hover:text-white transition-all"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          aria-label="Settings"
        >
          <Settings size={20} />
        </motion.button>
      </div>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="fixed inset-0 bg-black/65 backdrop-blur-sm z-40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />

            <motion.div
              className="fixed bottom-0 inset-x-0 z-50 glass-strong rounded-t-3xl max-w-lg mx-auto"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 32, stiffness: 380 }}
            >
              <div className="w-12 h-1 bg-white/20 rounded-full mx-auto mt-4" />

              <div className="flex items-center justify-between px-6 py-4 border-b border-white/06">
                <h2 className="text-lg font-semibold text-white" style={{ fontFamily: "var(--font-display)" }}>
                  Settings
                </h2>
                <motion.button
                  onClick={() => setOpen(false)}
                  className="p-2 rounded-xl hover:bg-white/08 text-white/40 hover:text-white"
                  whileTap={{ scale: 0.9 }}
                >
                  <X size={18} />
                </motion.button>
              </div>

              <div className="overflow-y-auto px-6 py-5 space-y-6" style={{ maxHeight: "72vh" }}>
                {/* Name */}
                <section>
                  <SectionLabel icon={<User size={12} />}>Your name</SectionLabel>
                  <input
                    type="text"
                    value={settings.userName}
                    onChange={(e) => onUpdate({ userName: e.target.value })}
                    placeholder="love"
                    className="w-full glass rounded-xl px-4 py-3 text-white bg-transparent outline-none text-sm
                      border border-white/08 focus:border-cyan-400/40 placeholder:text-white/25 transition-all"
                  />
                </section>

                {/* Daily goal */}
                <section>
                  <SectionLabel icon={<Target size={12} />}>Daily goal</SectionLabel>
                  <ChipGrid options={GOAL_PRESETS} value={settings.dailyGoalMl} onSelect={(v) => onUpdate({ dailyGoalMl: v })} />
                </section>

                {/* Per sip */}
                <section>
                  <SectionLabel icon={<Droplets size={12} />}>Per sip</SectionLabel>
                  <ChipGrid options={SERVING_PRESETS} value={settings.defaultServingMl} onSelect={(v) => onUpdate({ defaultServingMl: v })} />
                </section>

                {/* Reminder interval */}
                <section>
                  <SectionLabel icon={<Clock size={12} />}>Remind every</SectionLabel>
                  <ChipGrid
                    options={INTERVALS}
                    value={settings.reminderIntervalMin}
                    onSelect={(v) => onUpdate({ reminderIntervalMin: v })}
                    color="purple"
                  />
                </section>

                {/* Active hours */}
                <section>
                  <SectionLabel icon={<Sun size={12} />}>Active hours</SectionLabel>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-white/30 text-xs mb-1.5 ml-1">Start</p>
                      <select
                        value={settings.activeHours.start}
                        onChange={(e) => handleActiveHours("start", e.target.value)}
                        className="w-full glass rounded-xl px-3 py-2.5 text-white text-sm bg-transparent
                          border border-white/08 outline-none focus:border-purple-400/40 transition-all
                          appearance-none cursor-pointer"
                        style={{ colorScheme: "dark" }}
                      >
                        {HOUR_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value} style={{ background: "#0a0f2e" }}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <p className="text-white/30 text-xs mb-1.5 ml-1">End</p>
                      <select
                        value={settings.activeHours.end}
                        onChange={(e) => handleActiveHours("end", e.target.value)}
                        className="w-full glass rounded-xl px-3 py-2.5 text-white text-sm bg-transparent
                          border border-white/08 outline-none focus:border-purple-400/40 transition-all
                          appearance-none cursor-pointer"
                        style={{ colorScheme: "dark" }}
                      >
                        {HOUR_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value} style={{ background: "#0a0f2e" }}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <p className="text-white/25 text-xs mt-2 ml-1">
                    No reminders outside these hours
                  </p>
                </section>

                {/* Toggles */}
                <section className="space-y-2">
                  <SectionLabel icon={<Moon size={12} />}>Preferences</SectionLabel>

                  <Toggle
                    enabled={settings.notificationsEnabled}
                    onToggle={handleNotificationToggle}
                    label="Reminders"
                    sub={settings.notificationsEnabled ? `Every ${settings.reminderIntervalMin} min` : "Tap to enable"}
                    icon={settings.notificationsEnabled ? <Bell size={16} /> : <BellOff size={16} />}
                  />

                  <Toggle
                    enabled={settings.cuteMode}
                    onToggle={() => onUpdate({ cuteMode: !settings.cuteMode })}
                    label="Cute mode"
                    sub="Extra love in every message"
                    icon={<Heart size={16} />}
                    color="purple"
                  />

                  <Toggle
                    enabled={settings.soundEnabled}
                    onToggle={() => onUpdate({ soundEnabled: !settings.soundEnabled })}
                    label="Sound effects"
                    sub="Gentle water sounds"
                    icon={settings.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                  />
                </section>

                {/* Unit preference */}
                <section>
                  <SectionLabel icon={<Droplets size={12} />}>Display units</SectionLabel>
                  <ChipGrid
                    options={[
                      { label: "ml", value: "ml" as const },
                      { label: "Liters", value: "liters" as const },
                      { label: "Glasses", value: "glasses" as const },
                    ]}
                    value={settings.unitPreference}
                    onSelect={(v) => onUpdate({ unitPreference: v as HydraSettings["unitPreference"] })}
                  />
                </section>

                <div className="pb-2" />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
