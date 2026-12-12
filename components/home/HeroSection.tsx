"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { FileCheck2, Layers, Truck } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";

export function HeroSection() {
  const { settings } = useSettings();

  return (
    <section className="relative bg-primary text-foreground overflow-hidden border-b border-secondary">
      <div className="container mx-auto px-4 md:px-6 lg:min-h-[calc(100vh-5rem)] py-5 sm:py-10 lg:py-0 flex items-center relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-10 lg:gap-12 items-center w-full">
          {/* Left Column: Clean Editorial Typography & Dual CTAs */}
          <motion.div
            className="lg:col-span-6 space-y-3.5 sm:space-y-6 lg:pr-8 py-1 lg:py-16"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
          >
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-gold">
              {settings.business.companyName} • B2B &amp; Retail
            </p>

            <h1 className="text-[2rem] sm:text-5xl lg:text-[56px] xl:text-[66px] font-medium font-[family-name:var(--font-editorial)] leading-[1.06] tracking-tight text-foreground text-balance">
              Enterprise <span className="italic text-gold">supply</span>
              <br />
              for your growing trade.
            </h1>

            <p className="text-muted-foreground text-[13px] sm:text-base md:text-[17px] max-w-md leading-relaxed line-clamp-3 sm:line-clamp-none">
              {settings.business.description} Shop everyday utility essentials or unlock MOQ-tiered wholesale pricing and direct bulk quotations.
            </p>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3.5 pt-1">
              <Link
                href="/shop"
                className="bg-navy text-white px-4 sm:px-7 py-3 sm:py-3.5 rounded-lg text-xs sm:text-sm font-semibold hover:bg-slate-ink transition-colors shadow-xs text-center sm:w-auto"
              >
                Shop Catalog
              </Link>
              <Link
                href="/bulk-order"
                className="bg-white text-foreground border border-secondary px-3.5 sm:px-7 py-3 sm:py-3.5 rounded-lg text-xs sm:text-sm font-semibold hover:bg-muted transition-colors shadow-xs text-center sm:w-auto"
              >
                Request Bulk Quote
              </Link>
            </div>
          </motion.div>

          {/* Right Column: Curved Showcase Image + Floating Enterprise Trust Badge */}
          <motion.div
            className="lg:col-span-6 relative flex items-center justify-end"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1, ease: "easeOut" }}
          >
            <div className="relative w-full h-[235px] sm:h-[380px] md:h-[430px] lg:h-[calc(100vh-6rem)] lg:max-h-[660px]">
              <div className="hidden lg:block absolute -inset-4 right-0 bg-white/75 rounded-tl-[300px] rounded-bl-[260px] pointer-events-none border border-secondary/60" />

              <div className="relative w-full h-full overflow-hidden rounded-2xl rounded-tl-[110px] rounded-bl-[90px] sm:rounded-3xl lg:rounded-none lg:rounded-tl-[280px] lg:rounded-bl-[240px] border border-secondary bg-muted shadow-sm">
                <img
                  src="/hero-main.jpg"
                  alt="Radha Madhav Enterprises curated wholesale and retail product range"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-navy/10 via-transparent to-transparent pointer-events-none" />
              </div>

              {/* Floating Enterprise Trust Pill */}
              <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:right-auto sm:bottom-5 sm:left-4 lg:-left-6 bg-white/95 backdrop-blur-md border border-secondary rounded-xl sm:rounded-2xl px-3 py-2 sm:px-4 sm:py-3 shadow-md flex items-center gap-2.5 sm:gap-3 sm:max-w-[330px]">
                <div className="flex -space-x-2 flex-shrink-0">
                  <span className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-primary border border-secondary flex items-center justify-center text-navy">
                    <Layers className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  </span>
                  <span className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-accent border border-secondary flex items-center justify-center text-gold">
                    <FileCheck2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  </span>
                  <span className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald">
                    <Truck className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="font-[family-name:var(--font-editorial)] font-semibold text-xs sm:text-sm text-foreground leading-tight">
                    500+ Enterprise Clients
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-muted-foreground mt-0.5 truncate">
                    Wholesale MOQ • UPI Verified • Pan-India
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
