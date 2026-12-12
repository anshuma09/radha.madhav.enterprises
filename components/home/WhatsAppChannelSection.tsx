"use client";

import Link from "next/link";
import { ArrowUpRight, MessageCircle, QrCode, ShieldCheck } from "lucide-react";
import { QrCodeDisplay } from "@/components/ui/QrCodeDisplay";
import { useSettings } from "@/context/SettingsContext";
import { DEFAULT_STORE_SETTINGS } from "@/lib/config";

export function WhatsAppChannelSection() {
  const { settings } = useSettings();
  const cleanPhone = (
    settings.business.whatsappNumber ||
    settings.business.phone ||
    DEFAULT_STORE_SETTINGS.business.whatsappNumber
  ).replace(/\D/g, "");
  const fallbackWaLink = `https://wa.me/${cleanPhone}`;
  const channelUrl = settings.business.whatsappChannelUrl?.trim() || fallbackWaLink;
  const isOfficialChannel =
    channelUrl.includes("whatsapp.com/channel") ||
    channelUrl.includes("chat.whatsapp.com/");

  return (
    <section className="py-8 md:py-16 bg-secondary/35 border-y border-border/60">
      <div className="container mx-auto px-3 sm:px-4 md:px-6 max-w-6xl">
        <div className="rounded-2xl sm:rounded-3xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-10 items-center p-4 sm:p-8 md:p-12">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-3.5 sm:space-y-5 text-left">
              <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-600/20 text-emerald-700 text-[10px] sm:text-xs font-semibold uppercase tracking-widest">
                <MessageCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                <span>WhatsApp Updates &amp; Channel</span>
              </div>

              <h2 className="font-serif text-xl sm:text-3xl md:text-4xl font-bold text-foreground tracking-tight leading-tight">
                Join Our Official WhatsApp Channel for New Stock &amp; Daily Wholesale Rates
              </h2>

              <p className="text-muted-foreground text-xs sm:text-base max-w-2xl leading-relaxed">
                Get instant alerts on fresh arrivals across Mobile Accessories, Home &amp; Kitchen, Toys, Beauty, Gifts, Bags, and Packing Materials. Scan the QR or tap below to join directly on WhatsApp.
              </p>

              <div className="grid grid-cols-2 sm:flex sm:flex-row items-center gap-2.5 sm:gap-3 pt-1">
                <Link
                  href={channelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 sm:gap-2.5 px-3 sm:px-6 py-2.5 sm:py-3.5 rounded-full bg-emerald-600 text-white text-[11px] sm:text-sm font-semibold shadow-sm hover:bg-emerald-700 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span className="truncate">
                    {isOfficialChannel ? "Open Channel" : "Open WhatsApp"}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                </Link>

                <Link
                  href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                    "Hello Radha Madhav Enterprises, I would like to connect regarding wholesale catalog & orders."
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-5 py-2.5 sm:py-3.5 rounded-full border border-border bg-background hover:bg-secondary/60 text-foreground text-[11px] sm:text-sm font-medium transition-colors"
                >
                  <span className="truncate">
                    {settings.business.phone || DEFAULT_STORE_SETTINGS.business.phone}
                  </span>
                </Link>
              </div>

              <div className="hidden sm:flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  New Arrivals &amp; Festive Deals
                </span>
                <span>•</span>
                <span>Tap QR or Scan with Camera</span>
                <span>•</span>
                <span>{settings.business.cityStatePin}</span>
              </div>
            </div>

            {/* Right Clickable Scannable QR Card */}
            <div className="lg:col-span-5 flex justify-center">
              <Link
                href={channelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative flex flex-row lg:flex-col items-center justify-between lg:justify-center gap-4 p-3.5 sm:p-6 rounded-2xl bg-background border border-border/80 shadow-sm hover:shadow-xl hover:border-emerald-500/40 transition-all w-full lg:max-w-[260px]"
                aria-label="Scan or click to open WhatsApp Channel"
              >
                <div className="p-1.5 sm:p-2.5 bg-white rounded-xl border border-border/50 group-hover:scale-[1.02] transition-transform shrink-0">
                  <QrCodeDisplay
                    value={channelUrl}
                    size={112}
                    className="sm:w-[164px] sm:h-[164px]"
                    alt="WhatsApp Channel QR Code - Radha Madhav Enterprises"
                  />
                </div>

                <div className="flex-1 lg:flex-none text-left lg:text-center space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-foreground/70">
                    <QrCode className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600" />
                    <span>Scan or Tap QR</span>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-foreground">
                    {settings.business.companyName}
                  </p>
                  <p className="text-[11px] text-emerald-700 font-medium group-hover:underline">
                    Tap QR to join on WhatsApp →
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
