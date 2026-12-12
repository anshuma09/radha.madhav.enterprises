"use client";

import React from "react";
import Link from "next/link";
import { formatPrice } from "@/lib/utils";
import { useCart } from "@/context/CartContext";
import { calculateShippingCost } from "@/lib/delivery";

export function CartSummary() {
  const { total, itemCount } = useCart();

  const shipping = calculateShippingCost(total, itemCount, false);
  const grandTotal = total + shipping;

  return (
    <div className="bg-white rounded-2xl p-6 lg:p-8 border border-secondary lg:sticky lg:top-24 shadow-xs">
      <h2 className="text-2xl font-medium text-foreground mb-6">Order Summary</h2>

      <div className="space-y-3.5 mb-6 text-sm tabular-nums">
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Subtotal ({itemCount} {itemCount === 1 ? "pc" : "pcs"})</span>
          <span className="font-semibold text-foreground">{formatPrice(total)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">Shipping (Slab-based)</span>
          <span className="font-semibold text-foreground">
            {total === 0 ? "₹0" : formatPrice(shipping)}
          </span>
        </div>
        <div className="text-xs text-muted-foreground bg-muted/60 rounded-lg p-2.5 leading-relaxed">
          Shipping uses whichever slab is higher between order value and total pieces (₹80 up to ₹1,000 / 10 pcs, ₹120 up to ₹2,000 / 20 pcs, ₹140 up to ₹3,000 / 30 pcs, +₹20 per extra ₹1,000 or 10 pcs).
        </div>
      </div>

      <div className="border-t border-secondary pt-4 mb-6">
        <div className="flex justify-between items-baseline tabular-nums">
          <span className="text-base font-semibold text-foreground">Estimated Total</span>
          <span className="text-xl font-serif font-bold text-foreground">
            {formatPrice(grandTotal)}
          </span>
        </div>
      </div>

      <div className="space-y-3">
        <Link
          href="/checkout"
          className="w-full block text-center bg-navy text-white py-3.5 rounded-lg text-sm font-semibold hover:bg-slate-ink transition-colors shadow-xs"
        >
          Proceed to UPI Checkout
        </Link>
        <Link
          href="/bulk-order"
          className="w-full block text-center bg-white border border-secondary text-foreground py-3 rounded-md text-xs font-semibold hover:bg-muted transition-colors"
        >
          Need a Formal Bulk Quote (RFQ)?
        </Link>
      </div>

      <p className="text-[11px] text-muted-foreground text-center mt-5">
        Dynamic UPI QR Verification • Strict No Return Policy (2h unboxing video for damages)
      </p>
    </div>
  );
}
