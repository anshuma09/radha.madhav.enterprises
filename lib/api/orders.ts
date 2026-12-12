import { Order, CartItem } from "@/types";
import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import { IS_DEMO_MODE } from "@/lib/demo";
import { getDemoOrders, saveDemoOrders } from "@/lib/data/demoData";
import { sendAdminCancellationNotification } from "@/lib/utils/email";
import { getEffectiveUnitPrice } from "@/lib/pricing";

export async function placeOrder(
  userId: string,
  items: CartItem[],
  shippingDetails: {
    name: string;
    companyName?: string;
    gstin?: string;
    email: string;
    phone: string;
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  },
  total: number,
  options: {
    orderPrefix?: string;
    orderType?: "retail" | "wholesale";
    paymentMethod: "credit_card" | "cod" | "upi" | "razorpay" | "bank_transfer";
    upiScreenshotUrl?: string;
    deliveryCharge: number;
    gstAmount: number;
    isGift?: boolean;
    giftMessage?: string;
    recipientName?: string;
    isForSomeoneElse?: boolean;
    recipientPhone?: string;
    utrNumber?: string;
    gift_wrap_charge?: number;
    couponDetails?: { code: string; discountAmount: number; finalAmount: number; ownerName: string };
  }
): Promise<Order> {
  const prefix = options.orderPrefix || "RME-";
  const newOrderId = `${prefix}${Math.floor(100000 + Math.random() * 900000)}`;
  const { couponDetails } = options;

  if (IS_DEMO_MODE) {
    const demoOrder: Order = {
      id: newOrderId,
      userId,
      items: items.map((item) => ({
        product: item.product,
        quantity: item.quantity,
        price_at_time: getEffectiveUnitPrice(item.product, item.quantity),
      })),
      total,
      discountAmount: couponDetails?.discountAmount || 0,
      deliveryCharge: options.deliveryCharge,
      gstAmount: options.gstAmount,
      gift_wrap_charge: options.gift_wrap_charge || 0,
      finalAmount:
        couponDetails?.finalAmount ||
        total + (options.deliveryCharge || 0) + (options.gstAmount || 0) + (options.gift_wrap_charge || 0),
      orderType: options.orderType || "retail",
      companyName: shippingDetails.companyName,
      buyerGstin: shippingDetails.gstin,
      paymentMethod: options.paymentMethod,
      utrNumber: options.utrNumber,
      couponCode: couponDetails?.code,
      couponOwner: couponDetails?.ownerName,
      status: options.paymentMethod === "razorpay" ? "processing" : "pending",
      createdAt: new Date().toISOString(),
      shippingAddress: shippingDetails,
    };
    saveDemoOrders([demoOrder, ...getDemoOrders()]);
    return demoOrder;
  }

  if (!isSupabaseConfigured) {
    throw new Error("Supabase database is not configured yet.");
  }

  const { data: orderData, error: orderError } = await supabase
    .from("orders")
    .insert([
      {
        id: newOrderId,
        user_id: userId,
        total: total,
        status: "pending",
        order_type: options.orderType || "retail",
        company_name: shippingDetails.companyName || null,
        buyer_gstin: shippingDetails.gstin || null,
        shipping_address: shippingDetails,
        payment_method: options.paymentMethod,
        upi_screenshot_url: options.upiScreenshotUrl || null,
        delivery_charge: options.deliveryCharge,
        gst_amount: options.gstAmount,
        is_gift: options.isGift || false,
        gift_message: options.giftMessage || null,
        recipient_name: options.recipientName || null,
        is_for_someone_else: options.isForSomeoneElse || false,
        recipient_phone: options.recipientPhone || null,
        utr_number: options.utrNumber || null,
        gift_wrap_charge: options.gift_wrap_charge || 0,
        pincode: shippingDetails.zipCode,
        state: shippingDetails.state,
        coupon_code: couponDetails?.code || null,
        discount_amount: couponDetails?.discountAmount || 0,
        final_amount: couponDetails?.finalAmount || total,
        coupon_owner: couponDetails?.ownerName || null,
      },
    ])
    .select()
    .single();

  if (orderError) {
    console.error(`[placeOrder] DB Error for User ${userId}:`, orderError);
    throw orderError;
  }

  if (couponDetails?.code) {
    await supabase.rpc("increment_coupon_usage", { coupon_code: couponDetails.code });
  }

  const orderItemsPayload = items.map((item) => ({
    order_id: newOrderId,
    product_id: item.product.id,
    quantity: item.quantity,
    price_at_time: getEffectiveUnitPrice(item.product, item.quantity),
  }));

  const { error: itemsError } = await supabase.from("order_items").insert(orderItemsPayload);

  if (itemsError) {
    console.error("Order items failed to write:", itemsError);
  }

  const orderToReturn: Order = {
    id: orderData.id,
    userId: orderData.user_id,
    items: items.map((item) => ({
      product: item.product,
      quantity: item.quantity,
      price_at_time: getEffectiveUnitPrice(item.product, item.quantity),
    })),
    total: orderData.total,
    finalAmount:
      orderData.final_amount ||
      orderData.total +
        (options.deliveryCharge || 0) +
        (options.gstAmount || 0) +
        (options.gift_wrap_charge || 0),
    orderType: orderData.order_type || "retail",
    companyName: orderData.company_name,
    buyerGstin: orderData.buyer_gstin,
    couponOwner: orderData.coupon_owner,
    status: orderData.status,
    createdAt: orderData.created_at,
    shippingAddress: orderData.shipping_address,
    paymentMethod: orderData.payment_method,
    upiScreenshotUrl: orderData.upi_screenshot_url,
    deliveryCharge: orderData.delivery_charge,
    gstAmount: orderData.gst_amount,
    isGift: orderData.is_gift,
    giftMessage: orderData.gift_message,
    recipientName: orderData.recipient_name,
    isForSomeoneElse: orderData.is_for_someone_else,
    recipientPhone: orderData.recipient_phone,
    utrNumber: orderData.utr_number,
    gift_wrap_charge: orderData.gift_wrap_charge ?? 0,
    couponCode: orderData.coupon_code,
    discountAmount: orderData.discount_amount,
  };

  return orderToReturn;
}

export async function fetchUserOrders(userId: string): Promise<Order[]> {
  if (IS_DEMO_MODE) {
    const all = getDemoOrders();
    // Show user's orders (or all demo orders when previewing)
    return userId ? all.filter((o) => o.userId === userId || o.userId === "demo-client-001") : all;
  }
  if (!userId || !isSupabaseConfigured) {
    return [];
  }

  const targetId = String(userId).trim();

  let { data, error } = await supabase
    .from("orders")
    .select(`
      *,
      order_items (
        quantity,
        price_at_time,
        product_id,
        products ( name )
      )
    `)
    .eq("user_id", targetId)
    .order("created_at", { ascending: false });

  if (error) {
    const { data: fallbackData, error: fallbackError } = await supabase
      .from("orders")
      .select(`
        *,
        order_items (
          quantity,
          price_at_time,
          product_id
        )
      `)
      .eq("user_id", targetId)
      .order("created_at", { ascending: false });

    if (!fallbackError && fallbackData) {
      data = fallbackData;
      error = null;
    } else if (fallbackError) {
      error = fallbackError;
    }
  }

  if (error) {
    console.error(`[fetchUserOrders] DB Error:`, error);
    return [];
  }

  return (data || []).map((o: any) => ({
    id: o.id,
    userId: o.user_id,
    items: (o.order_items || []).map((oi: any) => ({
      quantity: oi.quantity,
      price_at_time: oi.price_at_time,
      product: oi.products,
    })),
    total: o.total,
    status: o.status,
    createdAt: o.created_at,
    orderType: o.order_type || "retail",
    companyName: o.company_name,
    buyerGstin: o.buyer_gstin,
    shippingAddress: o.shipping_address,
    paymentMethod: o.payment_method,
    upiScreenshotUrl: o.upi_screenshot_url,
    deliveryCharge: o.delivery_charge,
    gstAmount: o.gst_amount,
    isGift: o.is_gift,
    giftMessage: o.gift_message,
    recipientName: o.recipient_name,
    isForSomeoneElse: o.is_for_someone_else,
    recipientPhone: o.recipient_phone,
    utrNumber: o.utr_number,
    gift_wrap_charge: o.gift_wrap_charge ?? 0,
    couponCode: o.coupon_code,
    discountAmount: o.discount_amount,
    finalAmount: o.final_amount,
    couponOwner: o.coupon_owner,
    cancelledAt: o.cancelled_at,
    refundStatus: o.refund_status,
  }));
}

export async function fetchAllOrders(): Promise<Order[]> {
  if (IS_DEMO_MODE) {
    return getDemoOrders();
  }
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from("orders")
    .select(`
      *,
      order_items (
        quantity,
        price_at_time,
        product_id,
        products ( name, images )
      )
    `)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to load global orders:", error);
    return [];
  }

  return data.map((o) => ({
    id: o.id,
    userId: o.user_id,
    items: (o.order_items || []).map((oi: any) => ({
      quantity: oi.quantity,
      price_at_time: oi.price_at_time,
      product: oi.products,
    })),
    total: o.total,
    status: o.status,
    createdAt: o.created_at,
    orderType: o.order_type || "retail",
    companyName: o.company_name,
    buyerGstin: o.buyer_gstin,
    shippingAddress: o.shipping_address,
    paymentMethod: o.payment_method,
    upiScreenshotUrl: o.upi_screenshot_url,
    deliveryCharge: o.delivery_charge,
    gstAmount: o.gst_amount,
    isGift: o.is_gift,
    giftMessage: o.gift_message,
    recipientName: o.recipient_name,
    isForSomeoneElse: o.is_for_someone_else,
    recipientPhone: o.recipient_phone,
    utrNumber: o.utr_number,
    gift_wrap_charge: o.gift_wrap_charge ?? 0,
    couponCode: o.coupon_code,
    discountAmount: o.discount_amount,
    finalAmount: o.final_amount,
    couponOwner: o.coupon_owner,
  }));
}

export async function updateOrderStatus(orderId: string, status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'returned'): Promise<Order> {
  if (IS_DEMO_MODE) {
    const list = getDemoOrders();
    const updated = list.map((o) => (o.id === orderId ? { ...o, status } : o));
    saveDemoOrders(updated);
    const found = updated.find((o) => o.id === orderId);
    if (!found) throw new Error("Order not found");
    return found;
  }

  const { data, error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', orderId)
    .select(`
      *,
      order_items (
        quantity,
        price_at_time,
        product_id,
        products ( name, images )
      )
    `)
    .single();

  if (error) throw error;

  const orderToReturn = {
    id: data.id,
    userId: data.user_id,
    items: (data.order_items || []).map((oi: any) => ({
      quantity: oi.quantity,
      price_at_time: oi.price_at_time,
      product: oi.products 
    })),
    total: data.total,
    status: data.status,
    createdAt: data.created_at,
    orderType: data.order_type || "retail",
    companyName: data.company_name,
    buyerGstin: data.buyer_gstin,
    shippingAddress: data.shipping_address,
    paymentMethod: data.payment_method,
    upiScreenshotUrl: data.upi_screenshot_url,
    deliveryCharge: data.delivery_charge,
    gstAmount: data.gst_amount,
    isGift: data.is_gift,
    giftMessage: data.gift_message,
    recipientName: data.recipient_name,
    isForSomeoneElse: data.is_for_someone_else,
    recipientPhone: data.recipient_phone,
    utrNumber: data.utr_number,
    gift_wrap_charge: data.gift_wrap_charge ?? 0,
    couponCode: data.coupon_code,
    discountAmount: data.discount_amount,
    finalAmount: data.final_amount,
    couponOwner: data.coupon_owner,
    cancelledAt: data.cancelled_at,
    refundStatus: data.refund_status
  };

  if (status === 'cancelled') {
    sendAdminCancellationNotification(orderId, data.shipping_address.name, "Admin Update").catch(console.error);
  }

  return orderToReturn;
}

export async function cancelOrder(orderId: string, isPrepaid: boolean = false): Promise<void> {
  if (IS_DEMO_MODE) {
    const updated = getDemoOrders().map((o) =>
      o.id === orderId
        ? {
            ...o,
            status: "cancelled" as const,
            cancelledAt: new Date().toISOString(),
            refundStatus: isPrepaid ? "pending" : undefined,
          }
        : o
    );
    saveDemoOrders(updated);
    return;
  }

  const { error } = await supabase
    .from('orders')
    .update({ 
      status: 'cancelled',
      cancelled_at: new Date().toISOString(),
      refund_status: isPrepaid ? 'pending' : null
    })
    .eq('id', orderId);
  
  if (error) {
    console.error("[cancelOrder] Error:", error.message);
    throw error;
  }

  try {
    const { data: orderData } = await supabase
      .from('orders')
      .select('shipping_address')
      .eq('id', orderId)
      .single();
    if (orderData) {
      sendAdminCancellationNotification(orderId, orderData.shipping_address.name).catch(console.error);
    }
  } catch (notifyErr) {
    console.error("Cancellation notification error:", notifyErr);
  }
}
