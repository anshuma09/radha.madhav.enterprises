import { NextResponse } from "next/server";
import crypto from "crypto";
import { createServerOrder } from "@/lib/server/orderPlacement";

export async function POST(req: Request) {
  try {
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!keySecret) {
      return NextResponse.json(
        { error: "Razorpay secret is not configured on the server." },
        { status: 503 }
      );
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderDetails } =
      await req.json();

    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(body.toString())
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 });
    }

    const { userId, items, shippingDetails, total, options } = orderDetails;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized: Missing User Identity" }, { status: 400 });
    }

    const orderId = await createServerOrder({
      userId,
      items,
      shippingDetails,
      total,
      paymentMethod: "razorpay",
      status: "processing",
      options,
      razorpayMeta: {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
      },
    });

    return NextResponse.json({
      success: true,
      orderId,
      message: "Payment verified and order created successfully.",
    });
  } catch (error: any) {
    console.error("Payment Verification Error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error during verification" },
      { status: 500 }
    );
  }
}
