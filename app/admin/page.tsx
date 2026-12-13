"use client";

import React from "react";
import { IndianRupee, ShoppingBag, Users, TrendingUp } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { fetchAdminStats, DashboardStats } from "@/lib/api/analytics";
import { Loader } from "@/components/ui/Loader";

export default function AdminDashboardPage() {
  const [stats, setStats] = React.useState<DashboardStats | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [lastUpdated, setLastUpdated] = React.useState<string>("");

  React.useEffect(() => {
    async function loadStats() {
      try {
        const data = await fetchAdminStats();
        setStats(data);
        setLastUpdated(new Date().toLocaleString());
      } catch (err) {
        console.error("Failed to load stats", err);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  const confirmedCount = stats?.confirmedOrdersCount ?? 0;
  const pendingCount = stats?.pendingOrdersCount ?? 0;
  const pendingRevenue = stats?.pendingRevenue ?? 0;
  const partnerCount = stats?.partnerCount ?? 0;
  const buyerCount = Math.max(0, (stats?.totalCustomers ?? 0) - partnerCount);

  const dashboardStats = [
    {
      label: "Confirmed Revenue",
      value: stats?.totalRevenue || 0,
      isCurrency: true,
      icon: IndianRupee,
      trend: stats?.revenueTrend || "No data",
      subtext:
        pendingRevenue > 0
          ? `${formatPrice(pendingRevenue)} pending UTR verification`
          : "Verified & paid orders only",
    },
    {
      label: "Active Orders",
      value: stats?.totalOrders || 0,
      isCurrency: false,
      icon: ShoppingBag,
      trend: stats?.ordersTrend || "No data",
      subtext: `${confirmedCount} confirmed • ${pendingCount} pending`,
    },
    {
      label: "Buyers & Partners",
      value: stats?.totalCustomers || 0,
      isCurrency: false,
      icon: Users,
      trend: stats?.customersTrend || "No data",
      subtext: `${partnerCount} partner • ${buyerCount} customer`,
    },
    {
      label: "Buyer Conversion",
      value: stats?.conversionRate || 0,
      isCurrency: false,
      isPercent: true,
      icon: TrendingUp,
      trend: stats?.conversionTrend || "No data",
      subtext: "Registered buyers with orders",
    },
  ];
  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-foreground">Dashboard</h1>
        <div className="text-xs sm:text-sm text-foreground/60">
          Last updated: {lastUpdated || new Date().toLocaleString()}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        {dashboardStats.map((stat, i) => (
          <div key={i} className="bg-white p-4 sm:p-6 rounded-xl border border-secondary shadow-sm">
            <div className="flex justify-between items-start mb-3 sm:mb-4">
              <div className="p-2 sm:p-3 bg-rose/10 rounded-lg text-rose">
                <stat.icon className="w-4 h-4 sm:w-6 sm:h-6" />
              </div>
              <span className="text-[10px] sm:text-sm font-medium text-sage bg-sage/10 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded">
                {stat.trend}
              </span>
            </div>
            <div>
              <p className="text-xs sm:text-sm font-medium text-foreground/60 mb-1 truncate">{stat.label}</p>
              <h3 className="text-lg sm:text-2xl font-semibold tabular-nums">
                {stat.isCurrency ? formatPrice(stat.value) : stat.isPercent ? `${stat.value}%` : stat.value}
              </h3>
              <p className="text-[10.5px] sm:text-xs text-muted-foreground mt-1 truncate" title={stat.subtext}>
                {stat.subtext}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Orders - Live */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-secondary shadow-sm p-6 min-h-64 flex flex-col">
          <h2 className="text-xl font-serif font-bold mb-4 w-full">Recent Orders</h2>
          <div className="space-y-4 w-full">
            {stats?.recentOrders && stats.recentOrders.length > 0 ? (
              stats.recentOrders.map((order: {
                id: string;
                final_amount?: number | null;
                total?: number | null;
                discount_amount?: number | null;
                delivery_charge?: number | null;
                gift_wrap_charge?: number | null;
                status?: string;
                profiles?: { email?: string } | null;
              }) => (
                <div key={order.id} className="flex justify-between items-center py-3 border-b border-secondary last:border-0 last:pb-0">
                  <div className="flex flex-col">
                    <span className="font-semibold text-sm">Order #{order.id}</span>
                    <span className="text-xs text-muted-foreground">{order.profiles?.email || "Client"}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-semibold text-sm">
                      {formatPrice(
                        order.final_amount != null
                          ? Number(order.final_amount)
                          : Number(order.total || 0) -
                            Number(order.discount_amount || 0) +
                            Number(order.delivery_charge || 0) +
                            Number(order.gift_wrap_charge || 0)
                      )}
                    </span>
                    <span className="block text-xs text-emerald-700 font-medium capitalize mt-0.5">{order.status === "processing" ? "Confirmed" : order.status}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <ShoppingBag className="w-12 h-12 text-secondary mx-auto mb-4" />
                <p className="text-foreground/50 font-medium">No orders yet.</p>
                <p className="text-xs text-foreground/30 mt-1 italic">When customers buy your products, they will appear here.</p>
              </div>
            )}
          </div>
        </div>

        {/* Top Product - Mock */}
        <div className="bg-white rounded-xl border border-secondary shadow-sm p-6 flex flex-col items-center">
          <h2 className="text-xl font-serif font-semibold mb-4 w-full">Top Selling Product</h2>
          {stats?.topProduct ? (
            <div className="w-full">
              <div className="aspect-[4/5] rounded-lg bg-secondary overflow-hidden mb-4 relative">
                {stats.topProduct.image ? (
                  <img 
                    src={stats.topProduct.image} 
                    alt={stats.topProduct.name} 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-foreground/20">
                    No image
                  </div>
                )}
                <div className="absolute top-2 right-2 bg-white px-2 py-1 rounded text-xs font-bold text-foreground">
                  TOP
                </div>
              </div>
              <h3 className="font-serif font-medium text-lg">{stats.topProduct.name}</h3>
              <p className="text-sm text-foreground/60 mb-3">{stats.topProduct.soldCount} units sold</p>
              <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                <div className="bg-rose h-full w-[100%]"></div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="w-20 h-20 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="w-10 h-10 text-rose" />
              </div>
              <p className="text-foreground/50 font-medium">Data coming soon.</p>
              <p className="text-xs text-foreground/30 mt-1 italic">Start selling to see your top products here!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
