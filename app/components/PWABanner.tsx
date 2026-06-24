"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Share, X, Plus } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function PWABanner() {
  const [show, setShow] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Don't show if already in standalone mode
    if (window.matchMedia("(display-mode: standalone)").matches) return;
    if ((window.navigator as Navigator & { standalone?: boolean }).standalone) return; // iOS standalone
    const alreadyDismissed = localStorage.getItem("hydra_pwa_dismissed");
    if (alreadyDismissed) return;

    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !(window as Window & { MSStream?: unknown }).MSStream;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsIOS(ios);

    if (ios) {
      // Show iOS instructions after 3s
      const t = setTimeout(() => setShow(true), 3000);
      return () => clearTimeout(t);
    }

    // Android/desktop — listen for beforeinstallprompt
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setTimeout(() => setShow(true), 3000);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleDismiss = () => {
    setShow(false);
    setDismissed(true);
    localStorage.setItem("hydra_pwa_dismissed", "1");
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const result = await deferredPrompt.userChoice;
    if (result.outcome === "accepted") setShow(false);
  };

  if (dismissed) return null;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed top-6 inset-x-4 lg:inset-x-auto lg:right-6 lg:w-[400px] z-50 max-w-md mx-auto lg:mx-0"
          initial={{ y: -50, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -50, opacity: 0, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 350, damping: 30 }}
        >
          <div
            className="glass-strong rounded-3xl p-5"
            style={{
              border: "1px solid rgba(0,212,255,0.2)",
              boxShadow: "0 20px 60px rgba(0,0,0,0.5), 0 0 40px rgba(0,212,255,0.1)",
            }}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center text-xl"
                  style={{ background: "linear-gradient(135deg, #0a0f2e, #0d1b4b)", border: "1px solid rgba(0,212,255,0.2)" }}
                >
                  💧
                </div>
                <div>
                  <p className="text-white font-semibold text-sm" style={{ fontFamily: "var(--font-display)" }}>
                    Add Hydra to Home Screen
                  </p>
                  <p className="text-white/40 text-xs">Get the full app experience</p>
                </div>
              </div>
              <motion.button
                onClick={handleDismiss}
                className="text-white/30 hover:text-white/60 p-1 -mt-1 -mr-1"
                whileTap={{ scale: 0.9 }}
              >
                <X size={16} />
              </motion.button>
            </div>

            {isIOS ? (
              <div className="space-y-2">
                <div className="flex items-center gap-3 glass rounded-xl p-3">
                  <div className="w-7 h-7 rounded-lg bg-blue-500/20 flex items-center justify-center shrink-0">
                    <Share size={14} className="text-blue-400" />
                  </div>
                  <p className="text-white/70 text-xs">
                    Tap the <span className="text-white font-semibold">Share</span> button in Safari
                  </p>
                </div>
                <div className="flex items-center gap-3 glass rounded-xl p-3">
                  <div className="w-7 h-7 rounded-lg bg-cyan-400/20 flex items-center justify-center shrink-0">
                    <Plus size={14} className="text-cyan-400" />
                  </div>
                  <p className="text-white/70 text-xs">
                    Select <span className="text-white font-semibold">Add to Home Screen</span>
                  </p>
                </div>
                <p className="text-white/30 text-xs text-center pt-1">
                  Then open from your home screen for the full experience
                </p>
              </div>
            ) : (
              <motion.button
                onClick={handleInstall}
                className="w-full py-3 rounded-2xl text-sm font-semibold text-white"
                style={{
                  background: "linear-gradient(135deg, rgba(0,180,220,0.9), rgba(0,100,200,0.8))",
                  boxShadow: "0 0 30px rgba(0,212,255,0.3)",
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                Install App
              </motion.button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
