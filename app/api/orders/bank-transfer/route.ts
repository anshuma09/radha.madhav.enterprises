import { NextResponse } from "next/server";
import { createServerOrder } from "@/lib/server/orderPlacement";
import { calculateShippingCost } from "@/lib/delivery";

export async function POST(req: Request) {
  try {
    const { userId, items, shippingDetails, total, paymentMethod, options } = await req.json();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized: Missing User Identity" }, { status: 400 });
    }

    if (!options?.utrNumber || !String(options.utrNumber).trim()) {
      return NextResponse.json(
        { error: "UPI Transaction ID / UTR reference is required." },
        { status: 400 }
      );
    }

    const totalPieces = Array.isArray(items)
      ? items.reduce((sum: number, i: { quantity?: number }) => sum + (Number(i?.quantity) || 0), 0)
      : 0;
    const isFreeShipping = Boolean(options?.isFreeShipping);
    const computedShipping = calculateShippingCost(Number(total) || 0, totalPieces, isFreeShipping);

    const sanitizedOptions = {
      ...options,
      gstAmount: 0,
      deliveryCharge: options?.deliveryCharge ?? computedShipping,
      utrNumber: String(options.utrNumber).trim(),
    };

    const orderId = await createServerOrder({
      userId,
      items,
      shippingDetails,
      total,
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
