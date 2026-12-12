"use client";

import React from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";

export default function FAQPage() {
  const { settings } = useSettings();

  const faqs = [
    {
      q: "How do wholesale pricing and MOQ tiers work?",
      a: "Products with wholesale tiers automatically switch to the discounted bulk unit rate in your cart as soon as your quantity meets or exceeds the Minimum Order Quantity (MOQ) shown on the product card.",
    },
    {
      q: "Are GST or hidden taxes charged on orders?",
      a: "No. All product prices shown across Radha Madhav Enterprises are clean final unit rates with zero GST markups. You can view your full item-wise order summary and live status anytime in your account.",
    },
    {
      q: "How are shipping charges calculated?",
      a: "Shipping is calculated cleanly by slab using whichever is higher between order amount and total pieces: ₹80 up to ₹1,000 (or 1–10 pcs), ₹120 for ₹1,001–₹2,000 (or 11–20 pcs), ₹140 for ₹2,001–₹3,000 (or 21–30 pcs), and +₹20 per additional ₹1,000 or 10 pcs.",
    },
    {
      q: "What payment methods are accepted?",
      a: "Payments are accepted via our verified UPI QR at checkout (auto-filled with your exact payable total), UPI ID, or UPI mobile number. Enter your UPI Transaction ID / UTR after paying to place the order for quick confirmation.",
    },
    {
      q: "How does the Reseller & Partner Portal work?",
      a: "Approved channel partners receive dedicated partner promo codes from the Admin panel and can track attributed sales and 4% commission directly inside the Partner Portal.",
    },
    {
      q: "What is your return & damaged-item claim policy?",
      a: `We maintain a strict No Return Policy once delivered in sound condition. In case of any damaged or wrong item, please message our WhatsApp number (${settings.business.phone}) within 2 hours of delivery along with continuous unboxing video proof.`,
    },
  ];

  return (
    <div className="container mx-auto px-3 sm:px-4 md:px-6 py-8 md:py-16 max-w-3xl">
      <div className="mb-7 md:mb-12 text-center">
        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-gold">
          Help Center
        </span>
        <h1 className="text-2xl sm:text-3xl md:text-5xl font-serif font-medium text-foreground mt-1 mb-2.5 md:mb-4">
          Enterprise &amp; Buyer FAQs
        </h1>
        <p className="text-xs sm:text-sm md:text-base text-muted-foreground text-balance">
          Common questions regarding wholesale tiers, UPI QR payments, shipping slabs, and return policy at {settings.business.companyName}.{" "}
          <a href={`mailto:${settings.business.supportEmail}`} className="text-gold font-semibold hover:underline">
            Email our desk
          </a>
          .
        </p>
      </div>

      <div className="space-y-3 sm:space-y-4">
        {faqs.map((faq, i) => (
          <details
            key={i}
            className="group bg-white border border-secondary rounded-xl overflow-hidden shadow-sm"
          >
            <summary className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 cursor-pointer list-none font-semibold text-sm sm:text-base text-foreground hover:text-gold transition-colors">
              {faq.q}
              <ChevronDown className="w-4 h-4 flex-shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <div className="px-4 sm:px-6 pb-4 sm:pb-5 text-xs sm:text-sm text-muted-foreground leading-relaxed border-t border-secondary pt-3 sm:pt-4">
              {faq.a}
            </div>
          </details>
        ))}
      </div>

      <div className="mt-14 bg-white border border-secondary rounded-2xl p-8 text-center shadow-xs">
        <h2 className="font-serif font-medium text-2xl text-foreground mb-2">
          Need Custom Procurement Assistance?
        </h2>
        <p className="text-muted-foreground text-sm mb-5">
          Reach our support team on WhatsApp ({settings.business.phone}) or submit a bulk quote inquiry.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-3">
          <Link
            href="/bulk-order"
            className="bg-navy text-white px-6 py-3 rounded-lg font-semibold hover:bg-slate-ink transition-colors text-sm"
          >
            Submit Bulk RFQ
          </Link>
          <a
            href={`mailto:${settings.business.supportEmail}`}
            className="bg-primary border border-secondary text-foreground px-6 py-3 rounded-lg font-semibold hover:bg-muted transition-colors text-sm"
          >
            {settings.business.supportEmail}
          </a>
        </div>
      </div>
    </div>
  );
}
