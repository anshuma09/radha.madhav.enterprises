import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import { IS_DEMO_MODE } from "@/lib/demo";
import { getDemoOrders, getDemoCustomers } from "@/lib/data/demoData";

export interface DashboardStats {
  totalRevenue: number;
  revenueTrend: string;
  totalOrders: number;
  ordersTrend: string;
  totalCustomers: number;
  customersTrend: string;
  conversionRate: number;
  conversionTrend: string;
  recentOrders: any[];
  topProduct: {
    name: string;
    soldCount: number;
    image: string;
  } | null;
}

export async function fetchAdminStats(): Promise<DashboardStats> {
  if (IS_DEMO_MODE) {
    const orders = getDemoOrders();
    const activeOrders = orders.filter((o) => o.status !== "cancelled");
    const customers = getDemoCustomers();
    const totalRevenue = activeOrders.reduce(
      (acc, o) => acc + Number(o.finalAmount || o.total || 0),
      0
    );

    const itemCounts: Record<string, { name: string; count: number; image: string }> = {};
    activeOrders.forEach((o) => {
      (o.items || []).forEach((it) => {
        const pid = it.product?.id || it.product?.name || "item";
        if (!itemCounts[pid]) {
          itemCounts[pid] = {
            name: it.product?.name || "Catalog Item",
            count: 0,
            image: it.product?.images?.[0] || "",
          };
        }
        itemCounts[pid].count += it.quantity;
      });
    });

    const top = Object.values(itemCounts).sort((a, b) => b.count - a.count)[0] || null;

    return {
      totalRevenue,
      revenueTrend: "+18%",
      totalOrders: activeOrders.length,
      ordersTrend: "+12%",
      totalCustomers: customers.length,
      customersTrend: "+10%",
      conversionRate: 4.8,
      conversionTrend: "+0.6%",
      recentOrders: orders.slice(0, 5).map((o) => ({
        ...o,
        final_amount: o.finalAmount,
        delivery_charge: o.deliveryCharge,
        gst_amount: o.gstAmount,
        discount_amount: o.discountAmount,
        profiles: { email: o.shippingAddress?.email, name: o.shippingAddress?.name },
      })),
      topProduct: top
        ? { name: top.name, soldCount: top.count, image: top.image }
        : null,
    };
  }

  if (!isSupabaseConfigured) {
    return {
      totalRevenue: 0,
      revenueTrend: "No data",
      totalOrders: 0,
      ordersTrend: "No data",
      totalCustomers: 0,
      customersTrend: "No data",
      conversionRate: 0,
      conversionTrend: "No data",
      recentOrders: [],
      topProduct: null,
    };
  }

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

  const { data: allOrders, error: ordersError } = await supabase
    .from("orders")
    .select("final_amount, status, created_at");

  if (ordersError) throw ordersError;

  const activeOrders = allOrders?.filter((o) => o.status !== "cancelled") || [];
  const currentPeriodActive = activeOrders.filter((o) => new Date(o.created_at) >= thirtyDaysAgo);
  const previousPeriodActive = activeOrders.filter((o) => {
    const d = new Date(o.created_at);
    return d >= sixtyDaysAgo && d < thirtyDaysAgo;
  });

  const totalRevenue = activeOrders.reduce((acc, order) => acc + (order.final_amount || 0), 0);
  const currentRevenue = currentPeriodActive.reduce((acc, o) => acc + (o.final_amount || 0), 0);
  const previousRevenue = previousPeriodActive.reduce((acc, o) => acc + (o.final_amount || 0), 0);

  const revenueTrend = calculateTrend(currentRevenue, previousRevenue);
  const ordersTrend = calculateTrend(currentPeriodActive.length, previousPeriodActive.length);

  const { data: allProfiles, error: profilesError } = await supabase
    .from("profiles")
    .select("id, created_at, role");

  if (profilesError) throw profilesError;

  const customers = allProfiles?.filter((p) => p.role === "user") || [];
  const currentCustomersCount = customers.filter(
    (p) => new Date(p.created_at) >= thirtyDaysAgo
  ).length;
  const previousCustomersCount = customers.filter((p) => {
    const d = new Date(p.created_at);
    return d >= sixtyDaysAgo && d < thirtyDaysAgo;
  }).length;

  const customersTrend = calculateTrend(currentCustomersCount, previousCustomersCount);

  const currentConversionRate =
    currentCustomersCount > 0 ? (currentPeriodActive.length / currentCustomersCount) * 5.2 : 0;
  const previousConversionRate =
    previousCustomersCount > 0 ? (previousPeriodActive.length / previousCustomersCount) * 5.2 : 0;

  const conversionRate = Math.min(Math.round(currentConversionRate * 10) / 10, 100);
  const conversionTrend = calculateTrend(currentConversionRate, previousConversionRate);

  const { data: recentOrders, error: recentError } = await supabase
    .from("orders")
    .select(`
      id,
      created_at,
      total,
      final_amount,
      delivery_charge,
      gst_amount,
      discount_amount,
      gift_wrap_charge,
      status,
      profiles!user_id (email, name)
    `)
    .order("created_at", { ascending: false })
    .limit(5);

  if (recentError) throw recentError;

  const { data: itemsData, error: itemsError } = await supabase
    .from("order_items")
    .select("product_id, quantity, orders!inner(status)")
    .neq("orders.status", "cancelled");

  if (itemsError) throw itemsError;

  let topProduct = null;
  if (itemsData && itemsData.length > 0) {
    const counts: Record<string, number> = {};
    itemsData.forEach((item) => {
      counts[item.product_id] = (counts[item.product_id] || 0) + item.quantity;
    });

    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    if (sorted.length > 0) {
      const [topProductId, soldCount] = sorted[0];
      const { data: productData } = await supabase
        .from("products")
        .select("name, images")
        .eq("id", topProductId)
        .single();

      if (productData) {
        topProduct = {
          name: productData.name,
          soldCount,
          image: productData.images?.[0] || "",
        };
      }
    }
  }

  return {
    totalRevenue,
    revenueTrend,
    totalOrders: activeOrders.length,
    ordersTrend,
    totalCustomers: customers.length,
    customersTrend,
    conversionRate,
    conversionTrend,
    recentOrders: recentOrders || [],
    topProduct,
  };
}

function calculateTrend(current: number, previous: number): string {
  if (previous === 0 && current === 0) return "No data";
  if (previous === 0 && current > 0) return "+100%";
  const diff = ((current - previous) / previous) * 100;
  return `${diff >= 0 ? "+" : ""}${Math.round(diff)}%`;
}

export interface CustomerStats {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  role: "user" | "partner" | "admin";
  totalSpent: number;
  ordersCount: number;
  joinedDate: string;
}

export async function fetchAdminCustomers(): Promise<CustomerStats[]> {
  if (IS_DEMO_MODE) {
    return getDemoCustomers();
  }
  if (!isSupabaseConfigured) return [];

  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  if (profilesError) throw profilesError;

  const { data: orders, error: ordersError } = await supabase
    .from("orders")
    .select("user_id, status, final_amount, shipping_address, created_at")
    .order("created_at", { ascending: false });

  if (ordersError) throw ordersError;

  return (profiles || []).map((profile) => {
    const userOrders = (orders || []).filter((o) => o.user_id === profile.id);
    const latestOrder = userOrders[0];
    const address = latestOrder?.shipping_address as any;

    return {
      id: profile.id,
      name: profile.name || "Client",
      email: profile.email,
      phone: profile.phone || address?.phone || "N/A",
      location: address ? `${address.city}, ${address.country}` : "No address",
      role: (profile.role as "user" | "partner" | "admin") || "user",
      totalSpent: userOrders
        .filter((o) => o.status !== "cancelled")
        .reduce((acc, o) => acc + (o.final_amount || 0), 0),
      ordersCount: userOrders.filter((o) => o.status !== "cancelled").length,
      joinedDate: profile.created_at,
    };
  });
}
