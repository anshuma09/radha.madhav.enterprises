import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import { IS_DEMO_MODE } from "@/lib/demo";
import { getDemoOrders, getDemoCustomers } from "@/lib/data/demoData";

export interface DashboardStats {
  totalRevenue: number;
  revenueTrend: string;
  pendingRevenue: number;
  pendingOrdersCount: number;
  confirmedOrdersCount: number;
  totalOrders: number;
  ordersTrend: string;
  totalCustomers: number;
  partnerCount: number;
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
    const verifiedOrders = activeOrders.filter((o) => o.status !== "pending");
    const pendingOrders = activeOrders.filter((o) => o.status === "pending");
    const customers = getDemoCustomers().filter((c) => c.role !== "admin");
    const partnerCount = customers.filter((c) => c.role === "partner").length;
    const totalRevenue = verifiedOrders.reduce(
      (acc, o) => acc + Number(o.finalAmount || o.total || 0),
      0
    );
    const pendingRevenue = pendingOrders.reduce(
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
    const uniqueBuyers = new Set(activeOrders.map((o) => o.userId).filter(Boolean)).size;
    const convRate =
      customers.length > 0 ? Math.min(Math.round((uniqueBuyers / customers.length) * 1000) / 10, 100) : 0;

    return {
      totalRevenue,
      revenueTrend: verifiedOrders.length > 0 ? "+100%" : "No data",
      pendingRevenue,
      pendingOrdersCount: pendingOrders.length,
      confirmedOrdersCount: verifiedOrders.length,
      totalOrders: activeOrders.length,
      ordersTrend: activeOrders.length > 0 ? "+100%" : "No data",
      totalCustomers: customers.length,
      partnerCount,
      customersTrend: customers.length > 0 ? "+100%" : "No data",
      conversionRate: convRate,
      conversionTrend: convRate > 0 ? `${convRate}%` : "No data",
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
      pendingRevenue: 0,
      pendingOrdersCount: 0,
      confirmedOrdersCount: 0,
      totalOrders: 0,
      ordersTrend: "No data",
      totalCustomers: 0,
      partnerCount: 0,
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

  // Run primary queries in parallel instead of a 4-step sequential waterfall
  const [ordersRes, profilesRes, itemsRes] = await Promise.all([
    supabase
      .from("orders")
      .select(
        "id, user_id, created_at, total, final_amount, delivery_charge, gst_amount, discount_amount, gift_wrap_charge, status"
      )
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, email, name, created_at, role"),
    supabase
      .from("order_items")
      .select("product_id, quantity, orders!inner(status)")
      .neq("orders.status", "cancelled"),
  ]);

  if (ordersRes.error) throw ordersRes.error;
  if (profilesRes.error) throw profilesRes.error;
  if (itemsRes.error) throw itemsRes.error;

  const allOrders = ordersRes.data || [];
  const allProfiles = profilesRes.data || [];
  const itemsData = itemsRes.data || [];

  const profileMap = new Map(allProfiles.map((p) => [p.id, p]));

  const activeOrders = allOrders.filter((o) => o.status !== "cancelled");
  const verifiedOrders = activeOrders.filter((o) => o.status !== "pending");
  const pendingOrders = activeOrders.filter((o) => o.status === "pending");

  const getOrderAmount = (o: {
    final_amount?: number | null;
    total?: number | null;
    discount_amount?: number | null;
    delivery_charge?: number | null;
    gift_wrap_charge?: number | null;
  }) =>
    o.final_amount != null
      ? Number(o.final_amount)
      : Number(o.total || 0) -
        Number(o.discount_amount || 0) +
        Number(o.delivery_charge || 0) +
        Number(o.gift_wrap_charge || 0);

  const currentPeriodVerified = verifiedOrders.filter(
    (o) => new Date(o.created_at) >= thirtyDaysAgo
  );
  const previousPeriodVerified = verifiedOrders.filter((o) => {
    const d = new Date(o.created_at);
    return d >= sixtyDaysAgo && d < thirtyDaysAgo;
  });

  const currentPeriodActive = activeOrders.filter(
    (o) => new Date(o.created_at) >= thirtyDaysAgo
  );
  const previousPeriodActive = activeOrders.filter((o) => {
    const d = new Date(o.created_at);
    return d >= sixtyDaysAgo && d < thirtyDaysAgo;
  });

  const totalRevenue =
    Math.round(verifiedOrders.reduce((acc, order) => acc + getOrderAmount(order), 0) * 100) / 100;
  const pendingRevenue =
    Math.round(pendingOrders.reduce((acc, order) => acc + getOrderAmount(order), 0) * 100) / 100;
  const currentRevenue = currentPeriodVerified.reduce((acc, o) => acc + getOrderAmount(o), 0);
  const previousRevenue = previousPeriodVerified.reduce((acc, o) => acc + getOrderAmount(o), 0);

  const revenueTrend = calculateTrend(currentRevenue, previousRevenue);
  const ordersTrend = calculateTrend(currentPeriodActive.length, previousPeriodActive.length);

  // Include both standard Customers ('user') and Partners ('partner'), excluding Admins
  const customers = allProfiles.filter((p) => p.role !== "admin");
  const partnerCount = customers.filter((p) => p.role === "partner").length;
  const customerIdSet = new Set(customers.map((c) => c.id));

  const currentCustomersCount = customers.filter(
    (p) => new Date(p.created_at) >= thirtyDaysAgo
  ).length;
  const previousCustomersCount = customers.filter((p) => {
    const d = new Date(p.created_at);
    return d >= sixtyDaysAgo && d < thirtyDaysAgo;
  }).length;

  const customersTrend = calculateTrend(currentCustomersCount, previousCustomersCount);

  const uniqueOrderingBuyers = new Set(
    activeOrders.map((o) => o.user_id).filter((uid) => uid && customerIdSet.has(uid))
  ).size;
  const conversionRate =
    customers.length > 0
      ? Math.min(Math.round((uniqueOrderingBuyers / customers.length) * 1000) / 10, 100)
      : 0;

  const verifiedPercent =
    activeOrders.length > 0 ? Math.round((verifiedOrders.length / activeOrders.length) * 100) : 0;
  const conversionTrend = activeOrders.length > 0 ? `${verifiedPercent}% verified` : "No data";

  const recentOrders = allOrders.slice(0, 5).map((o) => {
    const prof = profileMap.get(o.user_id);
    return {
      ...o,
      profiles: prof ? { email: prof.email, name: prof.name } : null,
    };
  });

  let topProduct = null;
  if (itemsData.length > 0) {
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
    pendingRevenue,
    pendingOrdersCount: pendingOrders.length,
    confirmedOrdersCount: verifiedOrders.length,
    totalOrders: activeOrders.length,
    ordersTrend,
    totalCustomers: customers.length,
    partnerCount,
    customersTrend,
    conversionRate,
    conversionTrend,
    recentOrders,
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
