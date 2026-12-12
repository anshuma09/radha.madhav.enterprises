"use client";

import React from "react";
import Link from "next/link";
import { FileSpreadsheet, ArrowRight } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";

export function CTABanner() {
  const { settings } = useSettings();

  return (
    <section className="py-10 sm:py-14 md:py-20 bg-primary border-t border-secondary/80">
      <div className="container mx-auto px-3 sm:px-4 md:px-6 max-w-5xl">
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-secondary shadow-sm px-4 py-8 sm:px-8 sm:py-12 md:px-12 md:py-16 text-center">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary border border-secondary text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-navy mb-3 sm:mb-4">
            <FileSpreadsheet className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-gold" />
            Wholesale &amp; Retail Supply
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-5xl font-normal font-[family-name:var(--font-editorial)] mb-3 sm:mb-4 text-foreground text-balance leading-[1.12]">
            Need Volume Pricing or{" "}
            <span className="italic text-gold">Custom Supply Contracts?</span>
          </h2>
          <p className="text-muted-foreground text-xs sm:text-base md:text-lg mb-6 sm:mb-8 max-w-2xl mx-auto text-balance">
            Submit a Bulk Quotation Request (RFQ) to {settings.business.companyName} for tiered wholesale rates, direct UPI settlement, and fast dispatch from Vrindavan.
          </p>

          <div className="grid grid-cols-2 sm:flex sm:flex-row justify-center items-center gap-2.5 sm:gap-3.5">
            <Link
              href="/bulk-order"
              className="bg-navy text-white px-3 sm:px-8 py-3 sm:py-3.5 rounded-xl text-xs sm:text-sm font-semibold hover:bg-slate-ink transition-colors shadow-sm sm:w-auto flex items-center justify-center gap-1.5 sm:gap-2"
            >
              <span>Bulk Quote</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </Link>
            <Link
              href="/partner"
              className="bg-primary border border-secondary text-foreground px-3 sm:px-8 py-3 sm:py-3.5 rounded-xl text-xs sm:text-sm font-semibold hover:bg-muted transition-colors sm:w-auto text-center"
            >
              Partner Portal
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
