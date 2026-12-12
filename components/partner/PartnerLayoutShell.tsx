"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import { Loader } from "@/components/ui/Loader";
import Link from "next/link";
import { PieChart, LogOut, ShieldAlert, ArrowLeft, MessageCircle } from "lucide-react";

export function PartnerLayoutShell({ children }: { children: React.ReactNode }) {
  const { user, isLoading, logout } = useAuth();
  const { settings } = useSettings();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/auth/login?redirect=/partner");
    }
  }, [user, isLoading, router]);

  if (isLoading || !user) {
    return (
      <div className="flex h-screen items-center justify-center bg-primary">
        <Loader size="lg" />
      </div>
    );
  }

  const isAuthorizedPartner = user.role === "partner" || user.role === "admin";

  if (!isAuthorizedPartner) {
    const cleanPhone = (settings.business.whatsappNumber || "919896832066").replace(/\D/g, "");
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 py-16 bg-primary">
        <div className="max-w-md w-full bg-white rounded-2xl border border-secondary shadow-sm p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto text-amber-700">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-widest text-gold">
              Partner Access Required
            </span>
            <h1 className="text-2xl font-serif font-bold text-foreground">
              Reseller &amp; Partner Portal Restricted
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Hi <strong>{user.name}</strong>, only approved Partner accounts can view partner referral codes and commission earnings. Ask the store admin to enable your Partner access or request onboarding below.
            </p>
          </div>
          <div className="flex flex-col gap-3 pt-2">
            <a
              href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                `Hello ${settings.business.companyName}, please approve my account (${user.email}) for the Reseller & Partner Portal.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors inline-flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              Request Partner Access on WhatsApp
            </a>
            <Link
              href="/shop"
              className="w-full py-3 px-4 rounded-xl border border-secondary bg-white text-foreground text-sm font-medium hover:bg-secondary/40 transition-colors inline-flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  return (
    <div className="flex min-h-screen bg-primary -mt-20 pt-20">
      <aside className="w-64 bg-navy text-white flex-shrink-0 hidden lg:flex flex-col">
        <div className="p-6 border-b border-white/10">
          <Link href="/" className="font-serif text-lg font-bold tracking-tight block text-white">
            {settings.business.companyName}
          </Link>
          <span className="text-[10px] font-bold text-gold tracking-widest uppercase">
            Partner Portal
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <Link
            href="/partner"
            className="flex items-center gap-3 px-4 py-3 rounded-lg bg-white/10 text-gold font-medium text-sm"
          >
            <PieChart className="w-4 h-4" />
            Performance &amp; Payouts
          </Link>
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="mb-4 px-2">
            <p className="text-sm font-medium text-white line-clamp-1">{user.name}</p>
            <p className="text-xs text-white/60 truncate">{user.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-2.5 w-full rounded-lg text-white/80 hover:bg-white/10 hover:text-white transition-colors text-sm"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-4 md:p-8">
        <div className="max-w-6xl mx-auto w-full">{children}</div>
      </main>
    </div>
  );
}
