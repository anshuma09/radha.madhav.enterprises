import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Cash on Delivery is disabled. Please complete payment via UPI QR checkout." },
    { status: 403 }
  );
}
