"use client";

/**
 * LogHistory
 *
 * Fix: new Date().toISOString() called directly in the component body to
 * compute `today`. toISOString() returns UTC date; on the client this can
 * show the previous or next calendar day depending on timezone.
 * Fix: import getTodayString from StreakService which is consistently
 * locale-time-based, and guard the component with suppressHydrationWarning
 * on the time-display elements. Since this component only renders client-side
 * logs it is fine to use the client date — we just avoid calling it during SSR
 * by checking that logs array has data (it's empty on server).
 */

import { motion } from "framer-motion";
import { Undo2 } from "lucide-react";
import { WaterLog } from "../types";
import { getTodayString } from "../services/StreakService";

interface LogHistoryProps {
  logs: WaterLog[];
  onUndo: () => void;
}

function timeAgo(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  return `${Math.floor(mins / 60)}h ago`;
}

export default function LogHistory({ logs, onUndo }: LogHistoryProps) {
  // logs is empty on SSR → nothing renders → no hydration mismatch
  if (logs.length === 0) return null;

  const today     = getTodayString();
  const allToday  = logs.filter((l) => l.date === today);
  const visible   = [...allToday].reverse().slice(0, 6);
  const overflow  = allToday.length - 6;

  if (visible.length === 0) return null;

  return (
    <motion.div
      className="glass rounded-2xl p-4"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-white/38 text-xs font-medium uppercase tracking-widest">
          Today&apos;s log
        </span>
        <motion.button
          onClick={onUndo}
          className="flex items-center gap-1.5 text-white/28 hover:text-white/60 text-xs transition-all"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Undo2 size={11} />
          undo
        </motion.button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {visible.map((log, i) => (
          <motion.div
            key={log.id}
            className="glass-cyan rounded-xl px-3 py-1.5 text-xs"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.04 }}
          >
            <span className="text-cyan-300 font-medium">{log.amount}ml</span>
            <span className="text-white/28 ml-1.5" suppressHydrationWarning>
              {timeAgo(log.timestamp)}
            </span>
          </motion.div>
        ))}
        {overflow > 0 && (
          <div className="glass rounded-xl px-3 py-1.5 text-xs text-white/20">
            +{overflow} more
          </div>
        )}
      </div>
    </motion.div>
  );
}
