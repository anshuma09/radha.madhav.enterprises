"use client";

import React from "react";
import Link from "next/link";
import { Minus, Plus, X, Layers } from "lucide-react";
import { CartItem as CartItemType } from "@/types";
import { formatPrice } from "@/lib/utils";
import { getEffectiveUnitPrice, isWholesaleQualified } from "@/lib/pricing";
import { useCart } from "@/context/CartContext";

interface CartItemProps {
  item: CartItemType;
}

export function CartItem({ item }: CartItemProps) {
  const { updateQuantity, removeFromCart } = useCart();
  const { product, quantity } = item;

  const wholesaleApplied = isWholesaleQualified(product, quantity);
  const unitPrice = getEffectiveUnitPrice(product, quantity);
  const lineTotal = unitPrice * quantity;

  return (
    <div className="flex py-5 sm:py-6 border-b border-secondary/70 last:border-0">
      <Link
        href={`/product/${product.id}`}
        className="h-20 w-20 sm:h-24 sm:w-24 md:h-28 md:w-28 flex-shrink-0 overflow-hidden rounded-lg bg-muted border border-secondary"
      >
        {product.images?.[0] ? (
          <img
            src={product.images[0]}
            alt={product.name}
            className="h-full w-full object-cover object-center hover:opacity-85 transition-opacity"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
            No image
          </div>
        )}
      </Link>

      <div className="ml-3.5 sm:ml-4 md:ml-6 flex flex-1 flex-col justify-between gap-2 min-w-0">
        <div className="flex flex-col sm:flex-row sm:justify-between gap-2 sm:gap-4">
          <div className="min-w-0">
            <h3 className="font-serif font-semibold text-sm sm:text-base md:text-lg text-foreground hover:text-navy transition-colors">
              <Link href={`/product/${product.id}`}>{product.name}</Link>
            </h3>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="text-xs text-muted-foreground uppercase tracking-wider">
                {product.category || "Catalog"}
              </span>
              {product.sku && (
                <span className="text-[11px] font-mono text-slate-500">• {product.sku}</span>
              )}
              {wholesaleApplied && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                  <Layers className="w-3 h-3" />
                  Wholesale Rate
                </span>
              )}
            </div>
            {!wholesaleApplied && product.wholesalePrice && product.moq && product.moq > 1 && (
              <p className="text-[11px] text-emerald-700 mt-1">
                Add {product.moq - quantity} more {product.unit || "units"} to unlock bulk rate (
                {formatPrice(product.wholesalePrice)}/{product.unit || "unit"})
              </p>
            )}
          </div>

          <div className="sm:text-right shrink-0 tabular-nums">
            <p className="font-bold text-foreground">{formatPrice(lineTotal)}</p>
            <p className="text-xs text-muted-foreground">
              {formatPrice(unitPrice)} / {product.unit || "unit"}
            </p>
          </div>
        </div>

        <div className="flex flex-1 items-end justify-between text-sm pt-2">
          <div className="flex items-center border border-secondary rounded-md bg-white">
            <button
              type="button"
              onClick={() => updateQuantity(item.id, Math.max(1, quantity - 1))}
              disabled={quantity <= 1}
              className="px-2.5 py-1.5 text-foreground/60 hover:text-foreground hover:bg-muted transition-colors disabled:opacity-40"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                updateQuantity(item.id, Number.isFinite(val) && val > 0 ? val : 1);
              }}
              className="w-12 text-center font-semibold text-sm outline-none"
            />
            <button
              type="button"
              onClick={() => updateQuantity(item.id, quantity + 1)}
              className="px-2.5 py-1.5 text-foreground/60 hover:text-foreground hover:bg-muted transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => removeFromCart(item.id)}
            className="font-medium text-slate-500 hover:text-red-600 transition-colors flex items-center gap-1 text-xs"
          >
            <X className="w-4 h-4" />
            <span>Remove</span>
          </button>
        </div>
      </div>
    </div>
  );
}
