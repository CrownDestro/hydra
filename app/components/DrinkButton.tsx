"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Droplets } from "lucide-react";

interface DrinkButtonProps {
  onDrink: () => void;
  servingMl: number;
  isGoalReached: boolean;
}

interface Ripple {
  id: number;
  x: number;
  y: number;
}

export default function DrinkButton({ onDrink, servingMl, isGoalReached }: DrinkButtonProps) {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const [droplets, setDroplets] = useState<{ id: number; x: number; animY: number; animX: number; duration: number }[]>([]);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const nextId = useRef(0);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const id = nextId.current++;
      setRipples((prev) => [...prev, { id, x, y }]);
      setTimeout(() => setRipples((prev) => prev.filter((r) => r.id !== id)), 700);

      // Water droplets spraying out
      const newDroplets = Array.from({ length: 5 }, () => ({
        id: nextId.current++,
        x: 40 + Math.random() * 20,
        animY: -(30 + Math.random() * 40),
        animX: (Math.random() - 0.5) * 60,
        duration: 0.8 + Math.random() * 0.4,
      }));
      setDroplets((prev) => [...prev, ...newDroplets]);
      setTimeout(
        () =>
          setDroplets((prev) =>
            prev.filter((d) => !newDroplets.find((nd) => nd.id === d.id))
          ),
        1200
      );
    }
    onDrink();
  };

  return (
    <div className="relative flex flex-col items-center gap-4">
      {/* Flying droplets */}
      <AnimatePresence>
        {droplets.map((d) => (
          <motion.div
            key={d.id}
            className="absolute pointer-events-none"
            style={{ left: `${d.x}%`, top: "10%" }}
            initial={{ y: 0, opacity: 1, scale: 1 }}
            animate={{
              y: [0, d.animY],
              x: [d.animX],
              opacity: [1, 0],
              scale: [1, 0.3],
            }}
            transition={{ duration: d.duration, ease: "easeOut" }}
          >
            <div
              className="w-2 h-3 rounded-full"
              style={{
                background: "linear-gradient(180deg, #00eeff, #00aacc)",
                boxShadow: "0 0 6px #00d4ff",
              }}
            />
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Main button */}
      <motion.button
        ref={buttonRef}
        onClick={handleClick}
        className="relative overflow-hidden rounded-3xl font-semibold text-white transition-all
          select-none cursor-pointer"
        style={{
          fontFamily: "var(--font-display)",
          background: isGoalReached
            ? "linear-gradient(135deg, rgba(123,47,255,0.9), rgba(0,212,255,0.9))"
            : "linear-gradient(135deg, rgba(0,180,220,0.95), rgba(0,100,200,0.85), rgba(0,180,220,0.95))",
          backgroundSize: "200% 100%",
          boxShadow: isGoalReached
            ? "0 0 40px rgba(123,47,255,0.5), 0 0 80px rgba(0,212,255,0.2), inset 0 1px 0 rgba(255,255,255,0.2)"
            : "0 0 40px rgba(0,212,255,0.4), 0 0 80px rgba(0,212,255,0.15), inset 0 1px 0 rgba(255,255,255,0.2)",
          padding: "20px 48px",
          fontSize: "18px",
          letterSpacing: "0.02em",
          border: "1px solid rgba(255,255,255,0.15)",
        }}
        whileHover={{
          scale: 1.04,
          boxShadow: "0 0 60px rgba(0,212,255,0.6), 0 0 100px rgba(0,212,255,0.2), inset 0 1px 0 rgba(255,255,255,0.2)",
        }}
        whileTap={{ scale: 0.96 }}
        animate={{
          backgroundPosition: ["0% 0%", "100% 0%", "0% 0%"],
        }}
        transition={{
          backgroundPosition: { duration: 3, repeat: Infinity, ease: "linear" },
        }}
      >
        {/* Shimmer */}
        <motion.div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.12) 50%, transparent 60%)",
            backgroundSize: "200% 100%",
          }}
          animate={{ backgroundPosition: ["-100% 0", "200% 0"] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: "linear", repeatDelay: 1 }}
        />

        {/* Ripples */}
        {ripples.map((r) => (
          <motion.div
            key={r.id}
            className="absolute rounded-full bg-white/20 pointer-events-none"
            style={{ left: r.x, top: r.y, translateX: "-50%", translateY: "-50%" }}
            initial={{ width: 0, height: 0, opacity: 0.6 }}
            animate={{ width: 200, height: 200, opacity: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          />
        ))}

        {/* Button content */}
        <span className="relative z-10 flex items-center gap-3">
          <Droplets size={22} className="opacity-90" />
          {isGoalReached ? "Keep going!" : `Drink ${servingMl} ml`}
        </span>
      </motion.button>

      {/* Sub-label */}
      <motion.p
        className="text-white/30 text-xs tracking-widest uppercase"
        animate={{ opacity: [0.4, 0.7, 0.4] }}
        transition={{ duration: 3, repeat: Infinity }}
      >
        tap to hydrate
      </motion.p>
    </div>
  );
}
