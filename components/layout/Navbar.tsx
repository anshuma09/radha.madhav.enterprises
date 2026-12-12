"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag, Menu, X, User, Building2, AlertTriangle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { cn } from "@/lib/utils";

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const { itemCount } = useCart();
  const { user } = useAuth();
  const { settings } = useSettings();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [mobileMenuOpen]);

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Catalog", href: "/shop" },
    ...(settings.operations.enableBulkQuotes
      ? [{ label: "Bulk Quotes", href: "/bulk-order" }]
      : []),
    ...(settings.operations.enablePartnerPortal
      ? [{ label: "Partners", href: "/partner" }]
      : []),
    { label: "Shipping", href: "/shipping" },
  ];

  const isMaintenance = settings.operations.maintenanceMode && !pathname.startsWith("/admin");

  return (
    <>
      <header
        className={cn(
          "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
          isScrolled ? "glass py-2.5 sm:py-3" : "bg-primary/95 border-b border-secondary py-3 sm:py-4"
        )}
      >
        {isMaintenance && (
          <div className="bg-amber-600 text-white text-xs py-1.5 px-4 text-center font-medium flex items-center justify-center gap-2 -mt-3 sm:-mt-4 mb-2.5 sm:mb-3">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>Storefront is currently in scheduled maintenance mode. Please contact {settings.business.supportEmail} for urgent bulk inquiries.</span>
          </div>
        )}

        <div className="container mx-auto px-4 md:px-6 flex items-center justify-between gap-3 sm:gap-6">
          <Link href="/" className="hover:opacity-90 transition-opacity shrink-0">
            <BrandLogo />
          </Link>

          <nav className="hidden lg:flex items-center gap-6 xl:gap-7 whitespace-nowrap">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "text-[13px] font-medium whitespace-nowrap transition-colors hover:text-navy",
                  pathname === link.href ? "text-navy font-semibold" : "text-muted-foreground"
                )}
              >
                {link.label}
              </Link>
            ))}
            {user?.role === "admin" && (
              <Link
                href="/admin"
                className={cn(
                  "text-xs font-semibold whitespace-nowrap px-3 py-1 rounded-full border transition-colors",
                  pathname.startsWith("/admin")
                    ? "bg-navy text-white border-navy"
                    : "bg-accent text-accent-foreground border-gold/30 hover:border-navy/40"
                )}
              >
                Admin
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0 whitespace-nowrap">
            <Link
              href={user ? "/profile" : "/auth/login"}
              className="flex items-center gap-1.5 text-xs font-semibold text-foreground/85 hover:text-navy transition-colors whitespace-nowrap p-1.5 sm:p-0"
              title={user ? "Account & Orders" : "Sign In"}
            >
              <User className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span className="hidden sm:inline">
                {user ? user.name?.split(" ")[0] || "Account" : "Sign In"}
              </span>
            </Link>
            <Link
              href="/cart"
              className="text-foreground/85 hover:text-navy transition-colors relative group p-1.5 rounded-md hover:bg-muted shrink-0"
              title="Order Cart"
            >
              <ShoppingBag className="w-5 h-5" strokeWidth={1.75} />
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-navy text-white text-[10px] font-bold h-4 min-w-4 px-1 rounded-full flex items-center justify-center transition-transform group-hover:scale-110">
                  {itemCount}
                </span>
              )}
            </Link>
            <Link
              href="/shop"
              className="hidden sm:inline-flex items-center px-4 py-2 rounded-lg bg-navy text-white text-xs font-semibold hover:bg-slate-ink transition-colors shadow-xs whitespace-nowrap"
            >
              Get Started
            </Link>
            <button
              className="lg:hidden text-foreground/80 z-[101] p-1.5 rounded-md hover:bg-muted"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Drawer */}
      <div
        className={cn(
          "fixed inset-0 z-[100] bg-navy text-white transition-all duration-300 ease-in-out lg:hidden overflow-y-auto",
          mobileMenuOpen
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 -translate-y-4 pointer-events-none"
        )}
      >
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close Menu"
          className="fixed top-4 right-4 p-2 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center justify-center min-h-full space-y-8 px-6 py-16 text-center">
          <BrandLogo dark />

          <nav className="flex flex-col space-y-5 w-full max-w-xs">
            <AnimatePresence>
              {mobileMenuOpen && (
                <>
                  {navLinks.map((link, i) => (
                    <motion.div
                      key={link.href}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.08 + i * 0.05, duration: 0.3 }}
                    >
                      <Link
                        href={link.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={cn(
                          "block py-1 text-2xl font-[family-name:var(--font-editorial)] font-medium transition-colors",
                          pathname === link.href ? "text-[#DFC47C]" : "text-white/90 hover:text-[#DFC47C]"
                        )}
                      >
                        {link.label}
                      </Link>
                    </motion.div>
                  ))}
                  {user?.role === "admin" && (
                    <Link
                      href="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block py-1 text-2xl font-[family-name:var(--font-editorial)] font-medium text-[#DFC47C]"
                    >
                      Admin Console
                    </Link>
                  )}
                </>
              )}
            </AnimatePresence>

            <div className="pt-6 flex flex-col items-center space-y-4 border-t border-white/15">
              <Link
                href={user ? "/profile" : "/auth/login"}
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-3 px-6 bg-gold text-white rounded-lg text-sm font-semibold transition-all active:scale-95"
              >
                {user ? "My Account & Orders" : "Client Sign In"}
              </Link>
              <Link
                href="/shop"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-3 px-6 bg-white/10 border border-white/20 text-white rounded-lg text-sm font-semibold transition-all"
              >
                Browse Product Catalog
              </Link>
              <div className="flex items-center gap-2 text-slate-300 text-[11px] uppercase tracking-widest pt-1">
                <Building2 className="w-3.5 h-3.5" />
                <span>Wholesale &amp; Retail Supply</span>
              </div>
            </div>
          </nav>
        </div>
      </div>
    </>
  );
}
