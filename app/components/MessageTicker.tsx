"use client";

import { motion, AnimatePresence } from "framer-motion";

interface MessageTickerProps {
  message: string;
  justDrank: boolean;
  userName: string;
}

export default function MessageTicker({ message, justDrank, userName }: MessageTickerProps) {
  // Replace "love" placeholder with actual name
  const displayMessage = message.replace("love", userName || "love");

  return (
    <div className="relative h-10 flex items-center justify-center overflow-hidden">
      <AnimatePresence mode="wait">
        {justDrank ? (
          <motion.div
            key={`msg-${message}`}
            className="absolute text-center"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          >
            <p
              className="text-sm font-medium"
              style={{
                background: "linear-gradient(90deg, #00d4ff, #a855f7, #00eeff)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                fontFamily: "var(--font-display)",
              }}
            >
              {displayMessage}
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="idle"
            className="absolute text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <p className="text-white/30 text-xs tracking-widest uppercase">
              stay hydrated, stay radiant
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
