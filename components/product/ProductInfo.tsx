"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Truck, RefreshCw, ShieldCheck, Minus, Plus, Layers, FileSpreadsheet } from "lucide-react";
import { Product } from "@/types";
import { formatPrice } from "@/lib/utils";
import { getEffectiveUnitPrice, isWholesaleQualified } from "@/lib/pricing";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { useSettings } from "@/context/SettingsContext";

interface ProductInfoProps {
  product: Product;
}

export function ProductInfo({ product }: ProductInfoProps) {
  const [quantity, setQuantity] = useState(1);
  const { addToCart } = useCart();
  const { addToast } = useToast();
  const { settings } = useSettings();

  const hasWholesale = Boolean(product.wholesalePrice && product.moq && product.moq > 1);
  const wholesaleActive = isWholesaleQualified(product, quantity);
  const unitPrice = getEffectiveUnitPrice(product, quantity);

  const handleAddToCart = () => {
    if (product.inStock) {
      addToCart(product, quantity);
      addToast(
        `Added ${quantity} × ${product.name} (${wholesaleActive ? "Wholesale Rate" : "Retail Rate"})`,
        "success"
      );
    } else {
      addToast("This item is currently out of stock", "error");
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {product.sku && (
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-600 bg-muted px-2.5 py-1 rounded border border-secondary">
            SKU: {product.sku}
          </span>
        )}
        {product.featured && (
          <span className="text-[11px] font-semibold uppercase tracking-wider text-navy bg-secondary px-2.5 py-1 rounded">
            Featured Supply
          </span>
        )}
        {!product.inStock && (
          <span className="text-[11px] font-semibold uppercase tracking-wider text-red-700 bg-red-50 px-2.5 py-1 rounded border border-red-200">
            Out of Stock
          </span>
        )}
      </div>

      <h1 className="text-2xl sm:text-3xl md:text-4xl font-serif font-bold text-foreground mb-2 sm:mb-3 text-balance">
        {product.name}
      </h1>

      {/* Pricing Summary */}
      <div className="flex flex-wrap items-baseline gap-2.5 sm:gap-3 mb-4 sm:mb-5">
        <span className="text-2xl sm:text-3xl font-bold text-foreground font-serif">
          {formatPrice(unitPrice)}
        </span>
        <span className="text-xs sm:text-sm text-muted-foreground">/ {product.unit || "Unit"}</span>
        {wholesaleActive && (
          <span className="text-xs font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full">
            Wholesale Tier Active
          </span>
        )}
        {!wholesaleActive && product.comparePrice && product.comparePrice > product.price && (
          <span className="text-xs sm:text-sm text-slate-400 line-through">
            {formatPrice(product.comparePrice)}
          </span>
        )}
      </div>

      {/* Wholesale Tier Card */}
      {hasWholesale && product.wholesalePrice && product.moq && (
        <div className="mb-4 sm:mb-6 bg-emerald-50/80 border border-emerald-200 rounded-xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-emerald-900 font-semibold text-xs sm:text-sm">
              <Layers className="w-4 h-4 text-emerald-700" />
              Wholesale Volume Pricing
            </div>
            <p className="text-xs text-emerald-800">
              Order <strong>{product.moq}+ {product.unit || "units"}</strong> at{" "}
              <strong>{formatPrice(product.wholesalePrice)}</strong> per {product.unit || "unit"} (Save{" "}
              {Math.round(((product.price - product.wholesalePrice) / product.price) * 100)}%)
            </p>
          </div>
          {!wholesaleActive && (
            <button
              type="button"
              onClick={() => setQuantity(product.moq!)}
              className="px-3.5 py-2 bg-emerald-700 text-white text-xs font-semibold rounded-md hover:bg-emerald-800 transition-colors whitespace-nowrap"
            >
              Apply MOQ ({product.moq})
            </button>
          )}
        </div>
      )}

      <div className="prose prose-sm text-muted-foreground mb-4 sm:mb-6 text-balance leading-relaxed text-xs sm:text-sm">
        <p>{product.description}</p>
        <p className="mt-2 sm:mt-3 text-xs text-slate-500">
          Every order is carefully inspected before dispatch.
        </p>
      </div>

      <div className="border-t border-b border-secondary py-4 sm:py-5 mb-4 sm:mb-6 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3 sm:gap-4">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Qty ({product.unit || "Units"})
            </span>
            <div className="flex items-center border border-secondary rounded-md bg-white">
              <button
                type="button"
                className="p-2 sm:p-2.5 text-foreground/60 hover:text-foreground hover:bg-muted transition-colors disabled:opacity-40"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={quantity <= 1}
              >
                <Minus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setQuantity(Number.isFinite(val) && val > 0 ? val : 1);
                }}
                className="w-12 sm:w-16 text-center font-semibold text-sm outline-none"
              />
              <button
                type="button"
                className="p-2 sm:p-2.5 text-foreground/60 hover:text-foreground hover:bg-muted transition-colors"
                onClick={() => setQuantity(quantity + 1)}
              >
                <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>
          </div>

          <div className="text-right tabular-nums">
            <span className="text-[11px] sm:text-xs text-muted-foreground block">Line Subtotal</span>
            <span className="text-base sm:text-lg font-bold text-foreground">
              {formatPrice(unitPrice * quantity)}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:flex sm:flex-row gap-2.5 sm:gap-3 mb-6">
        <button
          onClick={handleAddToCart}
          disabled={!product.inStock}
          className="sm:flex-1 bg-navy text-white py-3 sm:py-3.5 px-3 sm:px-6 rounded-lg text-xs sm:text-sm font-semibold hover:bg-slate-ink disabled:bg-slate-300 disabled:cursor-not-allowed transition-all shadow-xs"
        >
          {product.inStock ? "Add to Order Cart" : "Out of Stock"}
        </button>
        <Link
          href={`/bulk-order?product=${encodeURIComponent(product.name)}`}
          className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-3 sm:py-3.5 bg-white border border-secondary rounded-lg text-xs sm:text-sm font-semibold text-foreground hover:border-navy hover:bg-muted transition-colors"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold" />
          <span>Bulk Quote</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 text-xs text-muted-foreground mt-auto bg-primary p-5 rounded-xl border border-secondary">
        <div className="flex items-center gap-3">
          <Truck className="w-4 h-4 text-gold flex-shrink-0" />
          <span>
            Slab Shipping from ₹80 ({settings.shipping.deliveryDaysText})
          </span>
        </div>
        <div className="flex items-center gap-3">
          <RefreshCw className="w-4 h-4 text-gold flex-shrink-0" />
          <span>No Return Policy • Report wrong/damaged item on WhatsApp within 2 hrs with unboxing video</span>
        </div>
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-4 h-4 text-gold flex-shrink-0" />
          <span>Dynamic UPI QR verified checkout • Careful Dispatch</span>
        </div>
      </div>
    </div>
  );
}
