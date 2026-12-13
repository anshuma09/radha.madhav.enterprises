"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, Phone, MapPin, CheckCircle2 } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { BrandLogo } from "@/components/layout/BrandLogo";

export function Footer() {
  const { settings } = useSettings();
  const [subscribed, setSubscribed] = useState(false);
  const [emailInput, setEmailInput] = useState("");

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (emailInput.trim()) {
      setSubscribed(true);
      setEmailInput("");
    }
  };

  return (
    <footer className="bg-muted text-foreground pt-10 md:pt-16 pb-6 md:pb-8 border-t border-secondary mt-auto">
      <div className="container mx-auto px-4 md:px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 md:gap-10 mb-8 md:mb-12">
          {/* Brand & Contact */}
          <div className="col-span-2 md:col-span-1 space-y-3 sm:space-y-4">
            <Link href="/" className="inline-block">
              <BrandLogo />
            </Link>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {settings.business.description}
            </p>
            <div className="space-y-2 text-xs text-secondary-foreground pt-1">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-gold flex-shrink-0 mt-0.5" />
                <span>
                  {settings.business.address}, {settings.business.cityStatePin}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-gold flex-shrink-0" />
                <span>{settings.business.phone}</span>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <Mail className="w-4 h-4 text-gold flex-shrink-0" />
                <a
                  href={`mailto:${settings.business.supportEmail}`}
                  className="hover:text-gold transition-colors truncate"
                >
                  {settings.business.supportEmail}
                </a>
              </div>
            </div>
          </div>

          {/* Procurement & Catalog */}
          <div className="col-span-1 md:pl-6">
            <h4 className="font-serif font-semibold mb-3 md:mb-4 text-[11px] sm:text-xs text-foreground uppercase tracking-[0.14em]">
              Catalog &amp; Trade
            </h4>
            <ul className="space-y-2 sm:space-y-3 text-xs sm:text-sm text-muted-foreground">
              <li>
                <Link href="/shop" className="hover:text-foreground transition-colors">
                  All Products
                </Link>
              </li>
              <li>
                <Link href="/shop?category=mobile-and-computer-accessories" className="hover:text-foreground transition-colors">
                  Mobile Accessories
                </Link>
              </li>
              <li>
                <Link href="/shop?category=kitchen-essentials" className="hover:text-foreground transition-colors">
                  Kitchen Essentials
                </Link>
              </li>
              <li>
                <Link href="/shop?category=gifts" className="hover:text-foreground transition-colors">
                  Gifts &amp; Hampers
                </Link>
              </li>
              <li>
                <Link href="/shop?category=packing-materials" className="hover:text-foreground transition-colors">
                  Packing Materials
                </Link>
              </li>
              <li>
                <Link href="/bulk-order" className="hover:text-foreground transition-colors">
                  Bulk Quotation (RFQ)
                </Link>
              </li>
            </ul>
          </div>

          {/* Enterprise Support */}
          <div className="col-span-1 md:pl-4">
            <h4 className="font-serif font-semibold mb-3 md:mb-4 text-[11px] sm:text-xs text-foreground uppercase tracking-[0.14em]">
              Client Services
            </h4>
            <ul className="space-y-2 sm:space-y-3 text-xs sm:text-sm text-muted-foreground">
              <li>
                <Link href="/partner" className="hover:text-foreground transition-colors">
                  Partner Portal
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-foreground transition-colors">
                  Buyer FAQs
                </Link>
              </li>
              <li>
                <Link href="/shipping" className="hover:text-foreground transition-colors">
                  Shipping &amp; Returns
                </Link>
              </li>
              <li>
                <Link href="/care" className="hover:text-foreground transition-colors">
                  Unboxing Policy
                </Link>
              </li>
              <li>
                <a
                  href={`mailto:${settings.business.supportEmail}`}
                  className="hover:text-foreground transition-colors"
                >
                  Support Desk
                </a>
              </li>
            </ul>
          </div>

          {/* Updates & Price Lists */}
          <div className="col-span-2 md:col-span-1">
            <h4 className="font-serif font-semibold mb-3 md:mb-4 text-[11px] sm:text-xs text-foreground uppercase tracking-[0.14em]">
              Trade Bulletins
            </h4>
            <p className="text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4">
              Receive wholesale rate sheets, new product launches, and seasonal procurement offers.
            </p>
            {subscribed ? (
              <div className="flex items-center gap-2 text-xs text-emerald bg-white border border-secondary rounded-lg p-3">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>Subscribed to trade updates.</span>
              </div>
            ) : (
              <form className="flex flex-col space-y-2.5" onSubmit={handleSubscribe}>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="Enter business email"
                  className="w-full bg-white border border-secondary focus:border-gold focus:ring-1 focus:ring-gold rounded-lg px-4 py-2.5 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70"
                />
                <button
                  type="submit"
                  className="bg-navy text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-slate-ink transition-colors w-full shadow-xs"
                >
                  Subscribe for Updates
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="border-t border-secondary pt-6 md:pt-8 flex flex-col md:flex-row items-center justify-between text-xs text-muted-foreground gap-2.5 text-center">
          <p>
            © {new Date().getFullYear()} {settings.business.companyName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <span>Wholesale &amp; Retail Supply</span>
            <span>•</span>
            <a
              href={`mailto:${settings.business.supportEmail}`}
              className="hover:text-foreground transition-colors break-all"
            >
              {settings.business.supportEmail}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
