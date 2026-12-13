"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSettings } from "@/context/SettingsContext";

const emptySubscribe = () => () => {};

export function SplashScreen() {
  const [show, setShow] = useState(false);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const { settings } = useSettings();

  useEffect(() => {
    if (!mounted) return;
    try {
      const hasVisited = sessionStorage.getItem("rme_has_visited");
      if (!hasVisited) {
        sessionStorage.setItem("rme_has_visited", "true");
        const startTimer = setTimeout(() => setShow(true), 0);
        const hideTimer = setTimeout(() => setShow(false), 1150);
        return () => {
          clearTimeout(startTimer);
          clearTimeout(hideTimer);
        };
      }
    } catch {
      // Ignore storage access errors
    }
  }, [mounted]);

  if (!mounted) return null;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="splash-overlay"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-primary text-foreground overflow-hidden"
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 1.03, opacity: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="flex flex-col items-center text-center px-6"
          >
            <div className="w-24 h-24 rounded-full border border-secondary bg-white p-1.5 shadow-md mb-5 flex items-center justify-center overflow-hidden">
              <img
                src={
                  !settings.business.logoUrl || settings.business.logoUrl === "/logo.svg"
                    ? "/logo.png"
                    : settings.business.logoUrl
                }
                alt={settings.business.companyName}
                className="w-full h-full object-contain rounded-full"
                onError={() => setShow(false)}
              />
            </div>
            <h2 className="font-serif text-2xl md:text-3xl font-bold tracking-tight text-foreground">
              {settings.business.companyName}
            </h2>
            <p className="text-xs uppercase tracking-[0.22em] text-navy font-semibold mt-2">
              {settings.business.tagline}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
