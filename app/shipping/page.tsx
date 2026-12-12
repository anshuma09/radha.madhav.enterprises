"use client";

import React from "react";
import { Package, AlertCircle, Truck, Ban, Video } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";

export default function ShippingPage() {
  const { settings } = useSettings();
  const { shipping, business } = settings;
  const waDigits = (business.whatsappNumber || "919896832066").replace(/\D/g, "");
  const waClaimUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(
    `Hello ${business.companyName}, I want to report a damaged/wrong item with unboxing video proof within 2 hours of delivery. Order ID: `
  )}`;

  return (
    <div className="container mx-auto px-3 sm:px-4 md:px-6 py-8 md:py-16 max-w-4xl">
      <div className="mb-6 md:mb-10">
        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-gold">
          Dispatch &amp; Store Policies
        </span>
        <h1 className="text-2xl sm:text-3xl md:text-5xl font-serif font-medium text-foreground mt-1 mb-2.5 md:mb-4">
          Shipping Slabs &amp; Return Policy
        </h1>
        <p className="text-xs sm:text-sm md:text-base text-muted-foreground max-w-2xl">
          Transparent shipping rates and strict no-return delivery verification guidelines for retail and wholesale orders from {business.companyName}.
        </p>
      </div>

      {/* Tiered Shipping Slabs */}
      <div className="bg-white border border-secondary rounded-2xl p-4 sm:p-6 md:p-8 mb-6 md:mb-8 shadow-xs space-y-4 sm:space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-primary border border-secondary flex items-center justify-center shrink-0">
            <Truck className="w-4 h-4 sm:w-5 sm:h-5 text-navy" />
          </div>
          <div>
            <h2 className="font-serif font-bold text-lg sm:text-xl">Pan-India Tiered Shipping Rates</h2>
            <p className="text-xs text-muted-foreground">
              Calculated automatically using whichever slab is higher between your order value and total piece count.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border border-secondary rounded-xl overflow-hidden">
            <thead className="bg-primary text-xs uppercase tracking-wider text-muted-foreground border-b border-secondary">
              <tr>
                <th className="px-4 py-3">Order Value Slab</th>
                <th className="px-4 py-3">Quantity Slab</th>
                <th className="px-4 py-3 text-right">Shipping Charge</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary">
              <tr>
                <td className="px-4 py-3 font-medium">Up to ₹1,000</td>
                <td className="px-4 py-3">1 – 10 Pieces</td>
                <td className="px-4 py-3 text-right font-bold text-foreground">₹80</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium">₹1,001 – ₹2,000</td>
                <td className="px-4 py-3">11 – 20 Pieces</td>
                <td className="px-4 py-3 text-right font-bold text-foreground">₹120</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium">₹2,001 – ₹3,000</td>
                <td className="px-4 py-3">21 – 30 Pieces</td>
                <td className="px-4 py-3 text-right font-bold text-foreground">₹140</td>
              </tr>
              <tr className="bg-primary/60">
                <td className="px-4 py-3 font-medium">Every additional +₹1,000</td>
                <td className="px-4 py-3">Every additional +10 Pieces</td>
                <td className="px-4 py-3 text-right font-bold text-navy">+₹20 per slab (no cap)</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
          <span className="inline-flex items-center gap-1.5">
            <Package className="w-4 h-4 text-gold" />
            Processing Time: <strong className="text-foreground">{shipping.processingDaysText}</strong>
          </span>
          <span>•</span>
          <span>
            Estimated Transit: <strong className="text-foreground">{shipping.deliveryDaysText}</strong>
          </span>
        </div>
      </div>

      {/* Strict No Return Policy + 2-Hour Video Proof Rule */}
      <div className="bg-white border border-secondary rounded-2xl p-6 md:p-8 mb-8 shadow-xs space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-red-50 border border-red-200 flex items-center justify-center">
            <Ban className="w-5 h-5 text-red-700" />
          </div>
          <div>
            <h2 className="font-serif font-bold text-xl">No Return Policy</h2>
            <p className="text-xs text-muted-foreground">
              Please review quantities and specifications carefully before confirming your order.
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6 text-sm text-muted-foreground">
          <div className="p-4 rounded-xl bg-primary border border-secondary/80 space-y-2">
            <h3 className="font-semibold text-foreground">General Orders — No Returns</h3>
            <p className="leading-relaxed">
              We follow a strict <strong>No Return / No Exchange Policy</strong> once an order has been delivered in proper condition. Change-of-mind returns or refunds are not accepted.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-accent/60 border border-gold/30 space-y-2">
            <h3 className="font-semibold text-foreground flex items-center gap-1.5">
              <Video className="w-4 h-4 text-gold" />
              Damaged or Wrong Item (2-Hour Rule)
            </h3>
            <p className="leading-relaxed">
              For genuine transit damage or wrong items received, you <strong>must report within 2 hours of delivery</strong> on our WhatsApp number with a clear, continuous <strong>360° unboxing video proof</strong> showing the shipping label.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-secondary flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-muted-foreground">
            WhatsApp Support:{" "}
            <span className="font-semibold text-foreground">{business.phone}</span>
            {" • "}Email:{" "}
            <a href={`mailto:${business.supportEmail}`} className="text-gold hover:underline font-medium">
              {business.supportEmail}
            </a>
          </div>
          <a
            href={waClaimUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-navy text-white text-xs font-semibold hover:bg-slate-ink transition-colors whitespace-nowrap"
          >
            Send Video Proof on WhatsApp
          </a>
        </div>
      </div>

      <div className="flex items-start gap-3 bg-accent border border-gold/30 rounded-xl p-5">
        <AlertCircle className="w-5 h-5 text-gold flex-shrink-0 mt-0.5" />
        <p className="text-sm text-foreground/85 leading-relaxed">
          <strong>Important Notice:</strong> Claims raised after <strong>2 hours from delivery</strong> or without continuous unboxing video proof cannot be verified or processed for replacement/resolution.
        </p>
      </div>
    </div>
  );
}
