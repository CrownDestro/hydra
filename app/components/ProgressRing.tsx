"use client";

import { motion } from "framer-motion";

interface ProgressRingProps {
  progress: number; // 0 to 1
  size?: number;
  strokeWidth?: number;
}

export default function ProgressRing({
  progress,
  size = 320,
  strokeWidth = 3,
}: ProgressRingProps) {
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);

  const angle = progress * 360 - 90;
  const rad = (angle * Math.PI) / 180;
  const dotX = size / 2 + radius * Math.cos(rad);
  const dotY = size / 2 + radius * Math.sin(rad);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      style={{ position: "absolute", top: 0, left: 0, pointerEvents: "none" }}
    >
      <defs>
        <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00d4ff" stopOpacity="0.9" />
          <stop offset="50%" stopColor="#7b2fff" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#00eeff" stopOpacity="0.9" />
        </linearGradient>
        <filter id="ringGlow">
          <feGaussianBlur stdDeviation="3" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient id="trackGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00d4ff" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#7b2fff" stopOpacity="0.06" />
        </linearGradient>
      </defs>

      {/* Track */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="url(#trackGradient)"
        strokeWidth={strokeWidth}
      />

      {/* Progress arc */}
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="url(#ringGradient)"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        initial={{ strokeDashoffset: circumference }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        filter="url(#ringGlow)"
      />

      {/* Dot indicator at end of arc */}
      {progress > 0.01 && (
        <motion.circle
          cx={dotX}
          cy={dotY}
          r={6}
          fill="#00d4ff"
          filter="url(#ringGlow)"
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
        />
      )}

      {/* Tick marks */}
      {[0, 0.25, 0.5, 0.75].map((t) => {
        const a = t * 360 - 90;
        const r2 = (a * Math.PI) / 180;
        const innerR = radius - 8;
        const outerR = radius + 8;
        const x1 = size / 2 + innerR * Math.cos(r2);
        const y1 = size / 2 + innerR * Math.sin(r2);
        const x2 = size / 2 + outerR * Math.cos(r2);
        const y2 = size / 2 + outerR * Math.sin(r2);
        return (
          <line
            key={t}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={progress >= t ? "#00d4ff" : "rgba(0,212,255,0.2)"}
            strokeWidth={1.5}
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
}
