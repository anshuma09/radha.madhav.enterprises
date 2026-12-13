import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { createServerOrder } from "@/lib/server/orderPlacement";
import { calculateShippingCost } from "@/lib/delivery";
import { getEffectiveUnitPrice } from "@/lib/pricing";
import type { CartItem, Product } from "@/types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export async function POST(req: Request) {
  try {
    if (!isSupabaseAdminConfigured || !supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json(
        { error: "Server payment configuration is incomplete." },
        { status: 503 }
      );
    }

    // 1. Verify caller identity via Supabase JWT
    const authHeader = req.headers.get("authorization") || "";
    const accessToken = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!accessToken) {
      return NextResponse.json(
        { error: "Unauthorized: Please sign in before placing an order." },
        { status: 401 }
      );
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const {
      data: { user: authUser },
      error: authError,
    } = await userClient.auth.getUser(accessToken);

    if (authError || !authUser) {
      return NextResponse.json(
        { error: "Unauthorized: Session expired. Please sign in again." },
        { status: 401 }
      );
    }

    const { items, shippingDetails, paymentMethod, options } = await req.json();

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Your order cart is empty." }, { status: 400 });
    }

    if (!options?.utrNumber || !String(options.utrNumber).trim()) {
      return NextResponse.json(
        { error: "UPI Transaction ID / UTR reference is required." },
        { status: 400 }
      );
    }

    // 2. Authoritative product lookup & server-side pricing
    const normalizedQtyById = new Map<string, number>();
    for (const rawItem of items as Array<{ product?: { id?: string }; quantity?: number }>) {
      const pid = rawItem?.product?.id;
      const qty = Math.floor(Number(rawItem?.quantity) || 0);
      if (!pid || qty <= 0 || qty > 100000) {
        return NextResponse.json({ error: "Invalid cart item or quantity." }, { status: 400 });
      }
      normalizedQtyById.set(pid, (normalizedQtyById.get(pid) || 0) + qty);
    }

    const productIds = Array.from(normalizedQtyById.keys());
    const { data: dbProducts, error: productsError } = await supabaseAdmin
      .from("products")
      .select("id, name, unit, description, price, wholesale_price, moq, images, in_stock")
      .in("id", productIds);

    if (productsError || !dbProducts || dbProducts.length !== productIds.length) {
      return NextResponse.json(
        { error: "One or more products in your cart could not be verified." },
        { status: 400 }
      );
    }

    const verifiedItems: CartItem[] = [];
    let serverSubtotal = 0;
    let totalPieces = 0;

    for (const row of dbProducts) {
      if (row.in_stock === false) {
        return NextResponse.json(
          { error: `"${row.name}" is currently out of stock.` },
          { status: 400 }
        );
      }
      const quantity = normalizedQtyById.get(row.id) || 0;
      const productObj: Product = {
        id: row.id,
        name: row.name,
        unit: row.unit || "Unit",
        description: row.description || "",
        price: Number(row.price),
        wholesalePrice: row.wholesale_price != null ? Number(row.wholesale_price) : undefined,
        moq: row.moq != null ? Number(row.moq) : undefined,
        category: "",
        images: Array.isArray(row.images) ? row.images : [],
        inStock: true,
      };
      const unitPrice = getEffectiveUnitPrice(productObj, quantity);
      serverSubtotal += unitPrice * quantity;
      totalPieces += quantity;
      verifiedItems.push({
        id: `${row.id}-server`,
        product: productObj,
        quantity,
      });
    }

    // 3. Server-side coupon validation (if applied)
    let verifiedCouponDetails:
      | { code: string; discountAmount: number; finalAmount: number; ownerName: string }
      | undefined;
    let isFreeShipping = false;
    let discountAmount = 0;

    const requestedCouponCode = options?.couponDetails?.code
      ? String(options.couponDetails.code).trim().toUpperCase()
      : "";

    if (requestedCouponCode) {
      const { data: couponRow } = await supabaseAdmin
        .from("coupons")
        .select("*")
        .ilike("code", requestedCouponCode)
        .maybeSingle();

      if (!couponRow) {
        return NextResponse.json({ error: "Invalid promo/partner coupon code." }, { status: 400 });
      }
      if (couponRow.expiry_date && new Date(couponRow.expiry_date) < new Date()) {
        return NextResponse.json({ error: "This coupon code has expired." }, { status: 400 });
      }
      if (
        couponRow.max_usage != null &&
        couponRow.used_count != null &&
        Number(couponRow.used_count) >= Number(couponRow.max_usage)
      ) {
        return NextResponse.json(
          { error: "This coupon has reached its usage limit." },
          { status: 400 }
        );
      }

      isFreeShipping = Boolean(couponRow.is_free_shipping);
      discountAmount =
        Math.round(serverSubtotal * (Number(couponRow.discount_percentage || 0) / 100) * 100) /
        100;
      verifiedCouponDetails = {
        code: couponRow.code,
        discountAmount,
        finalAmount: 0, // computed right below
        ownerName: couponRow.owner_name || "General Store",
      };
    }

    // 4. Authoritative corporate packaging & shipping slab calculation
    let packagingFee = 0;
    if (options?.isGift) {
      const { data: settingsRow } = await supabaseAdmin
        .from("store_settings")
        .select("operations")
        .eq("id", "default")
        .maybeSingle();
      if (settingsRow?.operations?.enableCorporatePackaging) {
        packagingFee = Number(settingsRow.operations.corporatePackagingFee || 0);
      }
    }

    const computedShipping = calculateShippingCost(serverSubtotal, totalPieces, isFreeShipping);
    const discountedSubtotal = Math.max(0, serverSubtotal - discountAmount);
    const authoritativeFinalAmount =
      Math.round((discountedSubtotal + computedShipping + packagingFee) * 100) / 100;

    if (verifiedCouponDetails) {
      verifiedCouponDetails.finalAmount = authoritativeFinalAmount;
    }

    const sanitizedOptions = {
      ...options,
      gstAmount: 0,
      deliveryCharge: computedShipping,
      gift_wrap_charge: packagingFee,
      utrNumber: String(options.utrNumber).trim(),
      couponDetails: verifiedCouponDetails,
    };

    const orderId = await createServerOrder({
      userId: authUser.id,
      items: verifiedItems,
      shippingDetails,
      total: serverSubtotal,
      paymentMethod: paymentMethod === "bank_transfer" ? "bank_transfer" : "upi",
      status: "pending",
      options: sanitizedOptions,
    });

    return NextResponse.json({
      success: true,
      orderId,
      message: "UPI order submitted and pending transaction verification.",
    });
  } catch (error: unknown) {
    console.error("UPI / Transfer Order Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error during order placement" },
      { status: 500 }
    );
  }
}
