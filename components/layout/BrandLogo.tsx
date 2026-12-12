"use client";

import React from "react";
import { useSettings } from "@/context/SettingsContext";

interface BrandLogoProps {
  compact?: boolean;
  dark?: boolean;
}

export function BrandLogo({ compact = false, dark = false }: BrandLogoProps) {
  const { settings } = useSettings();
  const companyName = settings.business.companyName || "Radha Madhav Enterprises";
  const tagline = settings.business.tagline || "Wholesale & Retail Supply Solutions";

  const logoSrc =
    !settings.business.logoUrl || settings.business.logoUrl === "/logo.svg"
      ? "/logo.png"
      : settings.business.logoUrl;

  return (
    <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full overflow-hidden flex-shrink-0 border border-secondary bg-white flex items-center justify-center shadow-xs">
        <img
          src={logoSrc}
          alt={companyName}
          className="w-full h-full object-contain"
        />
      </div>
      {!compact && (
        <div className="flex flex-col min-w-0">
          <span
            className={`font-[family-name:var(--font-editorial)] text-[13.5px] sm:text-lg md:text-[19px] font-semibold tracking-tight leading-none whitespace-nowrap max-w-[195px] sm:max-w-none truncate ${
              dark ? "text-white" : "text-foreground"
            }`}
          >
            {companyName}
          </span>
          <span
            className={`text-[7.5px] sm:text-[9.5px] font-medium mt-1 tracking-[0.06em] sm:tracking-[0.11em] uppercase whitespace-nowrap max-w-[195px] sm:max-w-[280px] truncate ${
              dark ? "text-stone-300" : "text-muted-foreground"
            }`}
          >
            {tagline}
          </span>
        </div>
      )}
    </div>
  );
}
