import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        hydra: {
          deep: "#050818",
          navy: "#0a0f2e",
          blue: "#0d1b4b",
          cyan: "#00d4ff",
          "cyan-dim": "#0099bb",
          purple: "#7b2fff",
          "purple-dim": "#5520cc",
          glow: "#00eeff",
          frost: "rgba(255,255,255,0.06)",
          glass: "rgba(0,212,255,0.08)",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui"],
        body: ["var(--font-body)", "system-ui"],
        mono: ["var(--font-mono)", "monospace"],
      },
      backgroundImage: {
        "hydra-gradient": "linear-gradient(135deg, #050818 0%, #0a0f2e 40%, #0d1b4b 70%, #050818 100%)",
        "glow-cyan": "radial-gradient(circle, rgba(0,212,255,0.15) 0%, transparent 70%)",
        "glow-purple": "radial-gradient(circle, rgba(123,47,255,0.15) 0%, transparent 70%)",
      },
      animation: {
        "float": "float 6s ease-in-out infinite",
        "pulse-glow": "pulseGlow 2s ease-in-out infinite",
        "shimmer": "shimmer 3s linear infinite",
        "droplet": "droplet 4s ease-in-out infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px) rotate(0deg)" },
          "50%": { transform: "translateY(-20px) rotate(2deg)" },
        },
        pulseGlow: {
          "0%, 100%": { boxShadow: "0 0 20px rgba(0,212,255,0.3)" },
          "50%": { boxShadow: "0 0 60px rgba(0,212,255,0.7)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        droplet: {
          "0%": { transform: "translateY(-20px) scale(0)", opacity: "0" },
          "20%": { opacity: "1" },
          "80%": { opacity: "0.8" },
          "100%": { transform: "translateY(100px) scale(0.5)", opacity: "0" },
        },
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
};

export default config;
