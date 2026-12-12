"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { CartItem } from "@/components/cart/CartItem";
import { CartSummary } from "@/components/cart/CartSummary";

export default function CartPage() {
  const { items, itemCount } = useCart();

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 md:px-6 py-24 flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-20 h-20 bg-primary rounded-full border border-secondary flex items-center justify-center mb-6">
          <ShoppingBag className="w-9 h-9 text-gold" />
        </div>
        <h1 className="text-3xl font-serif font-bold text-foreground mb-3">
          Your Order Cart is Empty
        </h1>
        <p className="text-muted-foreground max-w-md mx-auto mb-8 text-balance">
          Explore our wholesale and retail product catalog or submit a custom Bulk Quotation Request (RFQ).
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            href="/shop"
            className="bg-navy text-white px-8 py-3.5 rounded-md font-semibold hover:bg-gold transition-colors"
          >
            Browse Catalog
          </Link>
          <Link
            href="/bulk-order"
            className="bg-white border border-secondary text-foreground px-8 py-3.5 rounded-md font-semibold hover:bg-muted transition-colors"
          >
            Request Bulk Quote
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-3 sm:px-4 md:px-6 py-6 md:py-14">
      <div className="flex items-center justify-between gap-3 mb-5 md:mb-8 border-b border-secondary pb-4 md:pb-6">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-serif font-bold text-foreground">
          Procurement &amp; Order Cart
        </h1>
        <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider bg-muted border border-secondary text-foreground px-2.5 sm:px-3 py-1 rounded-full shrink-0">
          {itemCount} {itemCount === 1 ? "Unit" : "Units"}
        </span>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 md:gap-12 lg:gap-16">
        <div className="w-full lg:w-2/3">
          <div className="hidden md:grid grid-cols-12 gap-4 pb-4 border-b border-secondary text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <div className="col-span-8">Product & Tier</div>
            <div className="col-span-4 text-right">Line Total</div>
          </div>

          <div className="flex flex-col">
            {items.map((item) => (
              <CartItem key={item.id} item={item} />
            ))}
          </div>
        </div>

        <div className="w-full lg:w-1/3">
          <CartSummary />
        </div>
      </div>

      <div className="mt-12 text-center md:text-left">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-gold transition-colors font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Continue Browsing Catalog
        </Link>
      </div>
    </div>
  );
}
