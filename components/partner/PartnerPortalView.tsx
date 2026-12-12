"use client";

import React, { useEffect, useState } from "react";
import { IndianRupee, Tag, TrendingUp, Users, Handshake } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import { formatPrice } from "@/lib/utils";
import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import { IS_DEMO_MODE } from "@/lib/demo";
import { getDemoOrders, getDemoCoupons } from "@/lib/data/demoData";

interface PartnerOrderRow {
  id: string;
  created_at: string;
  coupon_code?: string | null;
  final_amount?: number;
  total?: number;
}

interface PartnerStats {
  totalRevenue: number;
  totalCommission: number;
  totalOrders: number;
  activeCodes: number;
  recentOrders: PartnerOrderRow[];
}

export function PartnerPortalView() {
  const { user } = useAuth();
  const { settings } = useSettings();
  const [stats, setStats] = useState<PartnerStats | null>(null);
  const [loading, setLoading] = useState(true);

  const commissionRate = settings.operations.partnerCommissionRate || 0.04;

  useEffect(() => {
    if (user?.name || user?.email) {
      loadStats();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, commissionRate]);

  const loadStats = async () => {
    if (!user) return;

    if (IS_DEMO_MODE) {
      const demoOrders = getDemoOrders().filter((o) => o.status !== "cancelled" && o.couponCode);
      const demoCoupons = getDemoCoupons();
      const totalRev = demoOrders.reduce(
        (sum, order) => sum + Number(order.finalAmount || order.total || 0),
        0
      );
      setStats({
        totalRevenue: totalRev,
        totalCommission: totalRev * commissionRate,
        totalOrders: demoOrders.length,
        activeCodes: demoCoupons.length,
        recentOrders: demoOrders.map((o) => ({
          id: o.id,
          created_at: o.createdAt,
          coupon_code: o.couponCode,
          final_amount: o.finalAmount || o.total,
        })),
      });
      setLoading(false);
      return;
    }

    if (!isSupabaseConfigured) {
      setStats({
        totalRevenue: 0,
        totalCommission: 0,
        totalOrders: 0,
        activeCodes: 0,
        recentOrders: [],
      });
      setLoading(false);
      return;
    }

    const identifiers = Array.from(
      new Set([user.name, user.email].filter((v): v is string => Boolean(v && v.trim())))
    );

    try {
      setLoading(true);
      const { data: orders, error: ordersError } = await supabase
        .from("orders")
        .select("*")
        .in("coupon_owner", identifiers)
        .neq("status", "cancelled")
        .order("created_at", { ascending: false });

      if (ordersError) throw ordersError;

      const { data: coupons, error: couponsError } = await supabase
        .from("coupons")
        .select("*")
        .in("owner_name", identifiers);

      if (couponsError) throw couponsError;

      const totalRev = (orders || []).reduce(
        (sum, order) => sum + Number(order.final_amount || order.total || 0),
        0
      );
      const commission = totalRev * commissionRate;

      setStats({
        totalRevenue: totalRev,
        totalCommission: commission,
        totalOrders: (orders || []).length,
        activeCodes: (coupons || []).length,
        recentOrders: (orders || []).slice(0, 10),
      });
    } catch (error) {
      console.error("Failed to load partner stats:", error);
      setStats({
        totalRevenue: 0,
        totalCommission: 0,
        totalOrders: 0,
        activeCodes: 0,
        recentOrders: [],
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading || !stats) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-secondary/50 w-64 rounded" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-secondary/30 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-gold flex items-center gap-1.5">
            <Handshake className="w-3.5 h-3.5" />
            Reseller & Channel Partner Desk
          </span>
          <h1 className="text-3xl font-serif font-bold text-foreground mt-1">
            Welcome, {user?.name}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Track client orders attributed to your reseller partner codes and earned trade commissions.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        <div className="bg-white rounded-xl p-4 sm:p-6 border border-secondary shadow-sm">
          <div className="flex items-center justify-between mb-2.5 sm:mb-3 gap-1">
            <h3 className="font-medium text-muted-foreground text-[10px] sm:text-xs uppercase tracking-wider truncate">
              Commission
            </h3>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
              <IndianRupee className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-700" />
            </div>
          </div>
          <p className="text-xl sm:text-3xl font-bold font-serif text-emerald-700">
            {formatPrice(stats.totalCommission)}
          </p>
          <p className="text-[11px] sm:text-xs text-muted-foreground mt-1">
            At {(commissionRate * 100).toFixed(1)}% partner margin
          </p>
        </div>

        <div className="bg-white rounded-xl p-4 sm:p-6 border border-secondary shadow-sm">
          <div className="flex items-center justify-between mb-2.5 sm:mb-3 gap-1">
            <h3 className="font-medium text-muted-foreground text-[10px] sm:text-xs uppercase tracking-wider truncate">
              Sales
            </h3>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-primary border border-secondary flex items-center justify-center shrink-0">
              <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-navy" />
            </div>
          </div>
          <p className="text-xl sm:text-3xl font-bold font-serif">{formatPrice(stats.totalRevenue)}</p>
        </div>

        <div className="bg-white rounded-xl p-4 sm:p-6 border border-secondary shadow-sm">
          <div className="flex items-center justify-between mb-2.5 sm:mb-3 gap-1">
            <h3 className="font-medium text-muted-foreground text-[10px] sm:text-xs uppercase tracking-wider truncate">
              Orders Closed
            </h3>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-amber-50 flex items-center justify-center shrink-0">
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold" />
            </div>
          </div>
          <p className="text-xl sm:text-3xl font-bold font-serif">{stats.totalOrders}</p>
        </div>

        <div className="bg-white rounded-xl p-4 sm:p-6 border border-secondary shadow-sm">
          <div className="flex items-center justify-between mb-2.5 sm:mb-3 gap-1">
            <h3 className="font-medium text-muted-foreground text-[10px] sm:text-xs uppercase tracking-wider truncate">
              Partner Codes
            </h3>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
              <Tag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-navy" />
            </div>
          </div>
          <p className="text-xl sm:text-3xl font-bold font-serif">{stats.activeCodes}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-secondary shadow-sm overflow-hidden">
        <div className="p-6 border-b border-secondary">
          <h2 className="font-serif font-bold text-xl">Attributed Partner Orders</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-primary uppercase text-xs font-semibold text-muted-foreground">
              <tr>
                <th className="px-6 py-4">Order ID</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Partner Code</th>
                <th className="px-6 py-4">Order Value</th>
                <th className="px-6 py-4 text-emerald-700 font-bold">Commission</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary">
              {stats.recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                    No attributed orders recorded yet. Share your assigned partner code with clients to track sales here.
                  </td>
                </tr>
              ) : (
                stats.recentOrders.map((order, i) => {
                  const val = Number(order.final_amount || order.total || 0);
                  return (
                    <tr key={i} className="hover:bg-primary/60 transition-colors">
                      <td className="px-6 py-4 font-semibold text-foreground">{order.id}</td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {new Date(order.created_at).toLocaleDateString("en-IN")}
                      </td>
                      <td className="px-6 py-4 font-mono font-semibold">{order.coupon_code}</td>
                      <td className="px-6 py-4">{formatPrice(val)}</td>
                      <td className="px-6 py-4 font-semibold text-emerald-700">
                        {formatPrice(val * commissionRate)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
