import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";
import { sendOrderConfirmationEmail, sendAdminNewOrderNotification } from "@/lib/utils/email";
import { getEffectiveUnitPrice } from "@/lib/pricing";

import { CartItem } from "@/types";

export interface ServerOrderInput {
  userId: string;
  items: CartItem[];
  shippingDetails: {
    name: string;
    companyName?: string;
    gstin?: string;
    email?: string;
    phone?: string;
    street: string;
    city: string;
    state?: string;
    zipCode: string;
    country?: string;
  };
  total: number;
  paymentMethod: "cod" | "razorpay" | "bank_transfer" | "upi";
  status: "pending" | "processing";
  options?: {
    orderPrefix?: string;
    orderType?: "retail" | "wholesale";
    deliveryCharge?: number;
    gstAmount?: number;
    gift_wrap_charge?: number;
    isGift?: boolean;
    giftMessage?: string;
    recipientName?: string;
    isForSomeoneElse?: boolean;
    recipientPhone?: string;
    utrNumber?: string;
    upiScreenshotUrl?: string;
    couponDetails?: {
      code: string;
      discountAmount: number;
      finalAmount: number;
      ownerName: string;
    };
  };
  razorpayMeta?: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  };
}

export async function createServerOrder(input: ServerOrderInput) {
  if (!isSupabaseAdminConfigured) {
    throw new Error("Supabase Admin credentials are not configured in .env.local.");
  }

  const { userId, items, shippingDetails, total, paymentMethod, status, options = {}, razorpayMeta } =
    input;

  if (!userId) {
    throw new Error("Unauthorized: Missing User Identity");
  }

  // Pull active prefix/email defaults from store_settings if available
  let storeBusiness: { companyName?: string; supportEmail?: string; website?: string } = {};
  let orderPrefix = options.orderPrefix || "RME-";

  try {
    const { data: settingsRow } = await supabaseAdmin
      .from("store_settings")
      .select("business, operations")
      .eq("id", "default")
      .single();

    if (settingsRow) {
      storeBusiness = settingsRow.business || {};
      if (!options.orderPrefix && settingsRow.operations?.orderPrefix) {
        orderPrefix = settingsRow.operations.orderPrefix;
      }
    }
  } catch {
    // Fallback to defaults silently if store_settings table hasn't been seeded yet
  }

  const newOrderId = `${orderPrefix}${Math.floor(100000 + Math.random() * 900000)}`;
  const { couponDetails } = options;

  const calculatedFinalAmount =
    couponDetails?.finalAmount ??
    total +
      (options.deliveryCharge || 0) +
      (options.gift_wrap_charge || 0);

  const insertPayload: Record<string, unknown> = {
    id: newOrderId,
    user_id: userId,
    total,
    status,
    order_type: options.orderType || "retail",
    company_name: shippingDetails.companyName || null,
    buyer_gstin: null,
    shipping_address: shippingDetails,
    payment_method: paymentMethod,
    upi_screenshot_url: options.upiScreenshotUrl || null,
    delivery_charge: options.deliveryCharge || 0,
    gst_amount: 0,
    is_gift: options.isGift || false,
    gift_message: options.giftMessage || null,
    recipient_name: options.recipientName || null,
    is_for_someone_else: options.isForSomeoneElse || false,
    recipient_phone: options.recipientPhone || null,
    utr_number: options.utrNumber || null,
    gift_wrap_charge: options.gift_wrap_charge || 0,
    pincode: shippingDetails.zipCode,
    state: shippingDetails.state || "",
    coupon_code: couponDetails?.code || null,
    discount_amount: couponDetails?.discountAmount || 0,
    final_amount: calculatedFinalAmount,
    coupon_owner: couponDetails?.ownerName || null,
  };

  if (razorpayMeta) {
    insertPayload.razorpay_order_id = razorpayMeta.razorpay_order_id;
    insertPayload.razorpay_payment_id = razorpayMeta.razorpay_payment_id;
    insertPayload.razorpay_signature = razorpayMeta.razorpay_signature;
  }

  const { error: orderError } = await supabaseAdmin
    .from("orders")
    .insert([insertPayload])
    .select()
    .single();

  if (orderError) {
    console.error(`[ServerOrder] DB Insert Error:`, orderError);
    throw orderError;
  }

  const orderItemsPayload = items.map((item: CartItem) => ({
    order_id: newOrderId,
    product_id: item.product.id,
    quantity: item.quantity,
    price_at_time: getEffectiveUnitPrice(item.product, item.quantity),
  }));

  const { error: itemsError } = await supabaseAdmin
    .from("order_items")
    .insert(orderItemsPayload);

  if (itemsError) {
    console.error("[ServerOrder] Order items insert warning:", itemsError);
  }

  if (couponDetails?.code) {
    await supabaseAdmin.rpc("increment_coupon_usage", {
      coupon_code: couponDetails.code,
    });
  }

  const customerEmail = shippingDetails.email;
  if (customerEmail) {
    try {
      await sendOrderConfirmationEmail({
        orderId: newOrderId,
        customerName: shippingDetails.name,
        items: items.map((item) => ({
          ...item,
          price_at_time: getEffectiveUnitPrice(item.product, item.quantity),
        })),
        total: calculatedFinalAmount,
        address: `${shippingDetails.street}, ${shippingDetails.city}, ${shippingDetails.state || ""} - ${shippingDetails.zipCode}`,
        customerEmail,
        paymentMethod,
        subtotal: total,
        shipping: options.deliveryCharge || 0,
        tax: options.gstAmount || 0,
        discount: couponDetails?.discountAmount || 0,
        giftWrap: options.gift_wrap_charge || 0,
        companyName: storeBusiness.companyName,
        supportEmail: storeBusiness.supportEmail,
        website: storeBusiness.website,
      });
    } catch (emailErr) {
      console.error(`[ServerOrder] Email send error for ${newOrderId}:`, emailErr);
    }
  }

  sendAdminNewOrderNotification({
    id: newOrderId,
    orderType: options.orderType || "retail",
    companyName: shippingDetails.companyName,
    buyerGstin: shippingDetails.gstin,
    items: items.map((item) => ({
      ...item,
      price_at_time: getEffectiveUnitPrice(item.product, item.quantity),
    })),
    total,
    finalAmount: calculatedFinalAmount,
    shippingAddress: shippingDetails,
    paymentMethod,
    createdAt: new Date().toISOString(),
  }).catch(console.error);

  return newOrderId;
}
