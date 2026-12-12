"use client";

import React from "react";
import { ShieldCheck, FileCheck2, PackageCheck, ClipboardList } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";

const standards = [
  {
    icon: PackageCheck,
    title: "Multi-Point Quality Inspection",
    color: "bg-blue-50 text-navy",
    points: [
      "Every batch is verified for SKU accuracy, packaging integrity, and unit count prior to dispatch",
      "Industrial & protective packaging engineered for transit durability",
      "Consistent specification compliance across retail and bulk wholesale lots",
      "Standardized batch labeling for warehouse traceability",
    ],
  },
  {
    icon: FileCheck2,
    title: "Transparent Pricing & Verification",
    color: "bg-emerald-50 text-emerald-700",
    points: [
      "Clear retail and wholesale tier pricing across every product with zero GST markups",
      "Upfront UPI QR verification with exact order totals and instant UTR confirmation flow",
      "Live order confirmation & dispatch tracking accessible anytime from your account",
      "Formal quotation support for bulk RFQ inquiries",
    ],
  },
  {
    icon: ClipboardList,
    title: "Unboxing & Claim Verification",
    color: "bg-amber-50 text-gold",
    points: [
      "Record a continuous unboxing video clearly showing the sealed outer package and shipping label",
      "Store retains a strict No Return Policy once delivered in sound condition",
      "Report any transit damage or wrong item within 2 hours of delivery on WhatsApp with video proof",
      "Keep your Order ID handy for quick WhatsApp verification and resolution",
    ],
  },
  {
    icon: ShieldCheck,
    title: "Accountability & Support",
    color: "bg-slate-100 text-slate-800",
    points: [
      "Dedicated resolution desk via business WhatsApp and email",
      "Manual UPI transaction verification prior to dispatch confirmation",
      "Verified supply sourcing across home, tech, gifting, and packing categories",
      "Direct escalation channel on WhatsApp for urgent dispatch updates",
    ],
  },
];

export default function CareAndQualityPage() {
  const { settings } = useSettings();

  return (
    <div className="container mx-auto px-3 sm:px-4 md:px-6 py-8 md:py-16 max-w-4xl">
      <div className="mb-7 md:mb-12 text-center">
        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-gold">
          Store Standards
        </span>
        <h1 className="text-2xl sm:text-3xl md:text-5xl font-serif font-medium text-foreground mt-1 mb-2.5 md:mb-4">
          Quality Assurance &amp; Unboxing Policy
        </h1>
        <p className="text-xs sm:text-sm md:text-base text-muted-foreground max-w-2xl mx-auto text-balance">
          At {settings.business.companyName}, every wholesale lot and retail parcel undergoes careful pre-dispatch packing, commercial documentation, and clear unboxing claim verification.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mb-8 md:mb-12">
        {standards.map((section) => (
          <div
            key={section.title}
            className="bg-white border border-secondary rounded-xl p-4 sm:p-6 space-y-3 sm:space-y-4 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center ${section.color.split(" ")[0]}`}
              >
                <section.icon className={`w-5 h-5 ${section.color.split(" ")[1]}`} />
              </div>
              <h2 className="font-serif font-bold text-lg">{section.title}</h2>
            </div>
            <ul className="space-y-2.5">
              {section.points.map((point, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                  <span className="w-1.5 h-1.5 rounded-full bg-gold mt-2 flex-shrink-0" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="bg-white border border-secondary rounded-2xl p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xs">
        <div>
          <h2 className="font-serif font-medium text-2xl text-foreground mb-2">
            Need Bulk Sourcing or Dispatch Support?
          </h2>
          <p className="text-muted-foreground text-sm">
            Reach our support desk at {settings.business.supportEmail} or WhatsApp {settings.business.phone} for order assistance.
          </p>
        </div>
        <a
          href={`mailto:${settings.business.supportEmail}`}
          className="bg-navy text-white px-6 py-3 rounded-lg text-sm font-semibold hover:bg-slate-ink transition-colors whitespace-nowrap"
        >
          Contact Support Desk
        </a>
      </div>
    </div>
  );
}
