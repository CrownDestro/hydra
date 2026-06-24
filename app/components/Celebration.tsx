"use client";
/* eslint-disable react-hooks/purity */

import { useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GOAL_REACHED_MESSAGES } from "../types";

interface CelebrationProps {
  active: boolean;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
}

const COLORS = ["#00d4ff", "#7b2fff", "#00eeff", "#ffffff", "#a855f7", "#06b6d4"];

function createParticles(count: number): Particle[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    x: 50 + (Math.random() - 0.5) * 30,
    y: 50 + (Math.random() - 0.5) * 20,
    vx: (Math.random() - 0.5) * 12,
    vy: -(Math.random() * 8 + 4),
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    size: Math.random() * 6 + 3,
  }));
}
export default function Celebration({ active }: CelebrationProps) {
  const message = useMemo(() => GOAL_REACHED_MESSAGES[Math.floor(Math.random() * GOAL_REACHED_MESSAGES.length)], []);

  const particles = useMemo(() => {
    return Array.from({ length: 40 }).map((_, i) => ({
      id: i,
      x: (Math.random() - 0.5) * 800,
      y: (Math.random() - 0.5) * 800,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      size: Math.random() * 6 + 3,
      rotate2: Math.random() * 360,
      rotate3: Math.random() * 720,
      duration: 2 + Math.random(),
      delay: Math.random() * 0.3,
    }));
  }, []);

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Particles */}
          {particles.map((p) => (
            <motion.div
              key={p.id}
              className="absolute rounded-full"
              style={{
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
                boxShadow: `0 0 ${p.size * 2}px ${p.color}`,
              }}
              animate={{
                x: [0, p.x],
                y: [0, p.y],
                opacity: [1, 1, 0],
                scale: [1, 1.2, 0],
                rotate: [0, p.rotate2, p.rotate3],
              }}
              transition={{
                duration: p.duration,
                ease: "easeOut",
                delay: p.delay,
              }}
            />
          ))}

          {/* Goal reached message */}
          <div className="absolute inset-0 flex items-center justify-center">
            <motion.div
              className="glass-cyan rounded-3xl px-10 py-6 text-center"
              initial={{ scale: 0.5, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: -20 }}
              transition={{ type: "spring", bounce: 0.4 }}
            >
              <motion.div
                className="text-5xl mb-3"
                animate={{ rotate: [0, -10, 10, -5, 5, 0] }}
                transition={{ duration: 0.6, delay: 0.3 }}
              >
                💎
              </motion.div>
              <p
                className="text-2xl font-semibold text-white"
                style={{ fontFamily: "var(--font-display)", textShadow: "0 0 30px rgba(0,212,255,0.8)" }}
              >
                Daily goal reached!
              </p>
              <p className="text-cyan-300 mt-1 text-sm opacity-80">{message}</p>
            </motion.div>
          </div>

          {/* Full-screen glow burst */}
          <motion.div
            className="absolute inset-0"
            style={{
              background: "radial-gradient(circle at 50% 50%, rgba(0,212,255,0.12) 0%, transparent 70%)",
            }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 2, opacity: [0, 1, 0] }}
            transition={{ duration: 1.2, ease: "easeOut" }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
