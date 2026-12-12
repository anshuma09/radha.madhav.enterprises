import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import { IS_DEMO_MODE } from "@/lib/demo";
import { getDemoCoupons, saveDemoCoupons } from "@/lib/data/demoData";
import { Coupon } from "@/types";

export interface CouponValidationResult {
  isValid: boolean;
  message?: string;
  coupon?: Coupon;
}

export async function validateCoupon(code: string): Promise<CouponValidationResult> {
  if (!code) {
    return { isValid: false, message: "Partner / promo code is required" };
  }

  if (IS_DEMO_MODE) {
    const found = getDemoCoupons().find(
      (c) => c.code.toUpperCase() === code.trim().toUpperCase()
    );
    if (!found) {
      return { isValid: false, message: "Invalid demo code (try WELCOME10 or PARTNER15)" };
    }
    return { isValid: true, coupon: found };
  }

  if (!isSupabaseConfigured) {
    return { isValid: false, message: "Database not configured yet" };
  }

  const { data, error } = await supabase
    .from("coupons")
    .select("*")
    .eq("code", code.toUpperCase())
    .single();

  if (error || !data) {
    return { isValid: false, message: "Invalid partner / promo code" };
  }

  const coupon: Coupon = {
    id: data.id,
    code: data.code,
    discountPercentage: data.discount_percentage,
    ownerName: data.owner_name,
    expiryDate: data.expiry_date,
    maxUsage: data.max_usage,
    usedCount: data.used_count,
    isFreeShipping: data.is_free_shipping,
    createdAt: data.created_at,
  };

  if (new Date() > new Date(coupon.expiryDate)) {
    return { isValid: false, message: "This code has expired" };
  }
  if (coupon.usedCount >= coupon.maxUsage) {
    return { isValid: false, message: "This code has reached its usage limit" };
  }

  return { isValid: true, coupon };
}

export async function fetchAllCoupons(): Promise<Coupon[]> {
  if (IS_DEMO_MODE) {
    return getDemoCoupons();
  }
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from("coupons")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to fetch coupons:", error);
    return [];
  }

  return data.map((c) => ({
    id: c.id,
    code: c.code,
    discountPercentage: c.discount_percentage,
    ownerName: c.owner_name,
    expiryDate: c.expiry_date,
    maxUsage: c.max_usage,
    usedCount: c.used_count,
    isFreeShipping: c.is_free_shipping,
    createdAt: c.created_at,
  }));
}

export async function createCoupon(
  payload: Omit<Coupon, "id" | "usedCount" | "createdAt">
): Promise<Coupon> {
  if (IS_DEMO_MODE) {
    const created: Coupon = {
      id: `demo-cpn-${Date.now()}`,
      code: payload.code.toUpperCase(),
      discountPercentage: payload.discountPercentage,
      ownerName: payload.ownerName,
      expiryDate: payload.expiryDate,
      maxUsage: payload.maxUsage,
      usedCount: 0,
      isFreeShipping: payload.isFreeShipping || false,
      createdAt: new Date().toISOString(),
    };
    saveDemoCoupons([created, ...getDemoCoupons()]);
    return created;
  }

  const { data, error } = await supabase
    .from("coupons")
    .insert([
      {
        code: payload.code.toUpperCase(),
        discount_percentage: payload.discountPercentage,
        owner_name: payload.ownerName,
        expiry_date: payload.expiryDate,
        max_usage: payload.maxUsage,
        is_free_shipping: payload.isFreeShipping || false,
      },
    ])
    .select()
    .single();

  if (error) throw error;

  return {
    id: data.id,
    code: data.code,
    discountPercentage: data.discount_percentage,
    ownerName: data.owner_name,
    expiryDate: data.expiry_date,
    maxUsage: data.max_usage,
    usedCount: data.used_count,
    isFreeShipping: data.is_free_shipping,
    createdAt: data.created_at,
  };
}

export async function deleteCoupon(id: string): Promise<void> {
  if (IS_DEMO_MODE) {
    saveDemoCoupons(getDemoCoupons().filter((c) => c.id !== id));
    return;
  }
  const { error } = await supabase.from("coupons").delete().eq("id", id);
  if (error) throw error;
}
