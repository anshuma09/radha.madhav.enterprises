import { NextResponse } from "next/server";
import { createServerOrder } from "@/lib/server/orderPlacement";

export async function POST(req: Request) {
  try {
    const { userId, items, shippingDetails, total, options } = await req.json();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized: Missing User Identity" }, { status: 400 });
    }

    const orderId = await createServerOrder({
      userId,
      items,
      shippingDetails,
      total,
      paymentMethod: "cod",
      status: "pending",
      options,
    });

    return NextResponse.json({
      success: true,
      orderId,
      message: "COD order placed successfully.",
    });
  } catch (error: any) {
    console.error("COD Order Error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error during order placement" },
      { status: 500 }
    );
  }
}
