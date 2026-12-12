"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  Users,
  Settings,
  LogOut,
  Package,
  MessageSquare,
  FileSpreadsheet,
  Gift,
  Layers,
  FileText,
  Receipt,
  ShieldAlert,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import { cn } from "@/lib/utils";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading, logout } = useAuth();
  const { settings } = useSettings();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      const target = pathname ? `?redirect=${encodeURIComponent(pathname)}` : "?redirect=/admin";
      router.push(`/auth/login${target}`);
    }
  }, [user, isLoading, router, pathname]);

  if (isLoading || !user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Loading enterprise admin console...
      </div>
    );
  }

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  const navItems = [
    { icon: LayoutDashboard, label: "Dashboard", href: "/admin" },
    { icon: Package, label: "Products & Tiers", href: "/admin/products" },
    { icon: ShoppingBag, label: "Orders", href: "/admin/orders" },
    { icon: FileText, label: "Billing & Invoices", href: "/admin/billing" },
    { icon: Receipt, label: "Expenses", href: "/admin/expenses" },
    { icon: FileSpreadsheet, label: "Bulk Quotes (RFQ)", href: "/admin/custom-orders" },
    { icon: Gift, label: "Partner & Promo Codes", href: "/admin/coupons" },
    { icon: Layers, label: "Categories", href: "/admin/categories" },
    { icon: MessageSquare, label: "Reviews", href: "/admin/reviews" },
    { icon: Users, label: "Customers & B2B", href: "/admin/customers" },
    { icon: Settings, label: "Enterprise Settings", href: "/admin/settings" },
    { icon: ShieldAlert, label: "Diagnostics", href: "/admin/diagnostics" },
  ];

  const sidebarContent = (
    <>
      <div className="p-6 border-b border-white/15">
        <Link
          href="/"
          onClick={() => setMobileNavOpen(false)}
          className="font-serif text-lg font-bold tracking-tight text-white block"
        >
          {settings.business.companyName}
        </Link>
        <span className="text-[10px] font-bold text-[#D8BC83] tracking-widest uppercase">
          Admin Console
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto p-3.5 space-y-1">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/admin" && pathname?.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileNavOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors",
                isActive
                  ? "bg-white/15 text-white border border-white/25"
                  : "text-slate-100/80 hover:bg-white/10 hover:text-white"
              )}
            >
              <item.icon className="w-4 h-4 flex-shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/15">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-100/80 hover:bg-white/10 hover:text-white transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Exit Admin
        </button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-primary -mt-20 pt-20">
      <aside className="w-64 bg-navy text-white flex-shrink-0 hidden lg:flex flex-col">
        {sidebarContent}
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Admin Bar */}
        <div className="lg:hidden bg-navy text-white px-4 py-3 flex items-center justify-between border-b border-white/15">
          <span className="font-serif font-bold text-sm">{settings.business.companyName} Admin</span>
          <button
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className="p-1.5 rounded-md hover:bg-white/10"
            aria-label="Toggle Admin Navigation"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileNavOpen && (
          <div className="lg:hidden bg-navy text-white border-b border-white/15">
            {sidebarContent}
          </div>
        )}

        <main className="flex-1 overflow-y-auto p-3 sm:p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
