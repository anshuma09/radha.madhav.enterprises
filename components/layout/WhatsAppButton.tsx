"use client";

import React from "react";
import { MessageCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { usePathname } from "next/navigation";
import { useSettings } from "@/context/SettingsContext";

export function WhatsAppButton() {
  const pathname = usePathname();
  const { settings } = useSettings();
  const shouldHide =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/checkout") ||
    !settings.business.whatsappNumber;

  if (shouldHide) return null;

  const phoneNumber = settings.business.whatsappNumber.replace(/\D/g, "");
  const message = `Hello ${settings.business.companyName}! I would like to inquire about your products and wholesale/retail pricing.`;
  const waUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;

  return (
    <AnimatePresence>
      <motion.a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 bg-[#25D366] text-white p-3.5 sm:p-4 rounded-full shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all flex items-center justify-center group"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0, opacity: 0 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        aria-label="Contact via WhatsApp"
      >
        <MessageCircle className="w-6 h-6" />
        <span className="absolute right-full mr-4 bg-navy text-white px-3 py-1.5 rounded-md text-xs font-medium shadow-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
          Business Desk on WhatsApp
        </span>
      </motion.a>
    </AnimatePresence>
  );
}
