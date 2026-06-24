"use client";

/**
 * MissedReminderBanner
 *
 * Fix: Math.random() was called directly in the component body to pick a
 * message from MISSED_REMINDER_MESSAGES. The component body runs on both
 * server and client, producing different messages → hydration mismatch.
 * Fix: derive the message in a useEffect (client-only) and store in state,
 * defaulting to the first message as the SSR-safe value.
 */

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Droplets, X } from "lucide-react";
import { MISSED_REMINDER_MESSAGES } from "../types";

interface Props {
  show: boolean;
  hoursSinceLastDrink: number;
  onDrink: () => void;
  onDismiss: () => void;
}

export default function MissedReminderBanner({
  show,
  hoursSinceLastDrink,
  onDrink,
  onDismiss,
}: Props) {
  // SSR-safe default: always index 0. Randomised client-side on first show.
  const [message, setMessage] = useState(MISSED_REMINDER_MESSAGES[0]);

  useEffect(() => {
    if (show) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMessage(
        MISSED_REMINDER_MESSAGES[
          Math.floor(Math.random() * MISSED_REMINDER_MESSAGES.length)
        ]
      );
    }
  }, [show]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed top-0 inset-x-0 z-50 px-4"
          style={{ paddingTop: "max(env(safe-area-inset-top), 16px)" }}
          initial={{ y: -120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -120, opacity: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 32 }}
        >
          <div
            className="max-w-md mx-auto glass-cyan rounded-2xl p-4 flex items-center gap-3"
            style={{
              borderColor: "rgba(0,212,255,0.3)",
              boxShadow:
                "0 8px 32px rgba(0,212,255,0.15), 0 2px 8px rgba(0,0,0,0.4)",
            }}
          >
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="text-cyan-400 shrink-0"
            >
              <Droplets size={22} />
            </motion.div>

            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium leading-tight">
                {message}
              </p>
              <p className="text-white/40 text-xs mt-0.5">
                {hoursSinceLastDrink >= 24
                  ? "No water logged today"
                  : `${hoursSinceLastDrink}h since your last sip`}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <motion.button
                onClick={onDrink}
                className="bg-cyan-400/20 border border-cyan-400/40 text-cyan-300 rounded-xl px-3 py-1.5 text-xs font-semibold"
                whileHover={{ scale: 1.05, backgroundColor: "rgba(0,212,255,0.3)" }}
                whileTap={{ scale: 0.95 }}
              >
                Log now
              </motion.button>
              <motion.button
                onClick={onDismiss}
                className="text-white/30 hover:text-white/60 p-1"
                whileTap={{ scale: 0.9 }}
              >
                <X size={16} />
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
