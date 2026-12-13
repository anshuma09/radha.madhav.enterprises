"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShoppingBag, ImageOff, Star, Layers } from "lucide-react";
import { Product } from "@/types";
import { formatPrice } from "@/lib/utils";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { fetchReviewSummaryMap } from "@/lib/api/reviews";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [imgError, setImgError] = useState(false);
  const { addToCart } = useCart();
  const { addToast } = useToast();
  const [rating, setRating] = useState<number | null>(null);
  const [reviewCount, setReviewCount] = useState(0);

  React.useEffect(() => {
    let active = true;
    fetchReviewSummaryMap()
      .then((map) => {
        if (!active) return;
        const summary = map[product.id];
        if (summary && summary.count > 0) {
          setRating(summary.avg);
          setReviewCount(summary.count);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [product.id]);

  const primaryImage =
    !imgError && product.images?.length > 0 ? product.images[0] : null;

  const hasWholesale = Boolean(product.wholesalePrice && product.moq && product.moq > 1);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    if (product.inStock) {
      addToCart(product, 1);
      addToast(`Added ${product.name} to cart`, "success");
    } else {
      addToast("This item is currently out of stock", "error");
    }
  };

  return (
    <div className="group flex flex-col bg-white border border-secondary/80 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all">
      <Link
        href={`/product/${product.id}`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="relative aspect-[4/3] overflow-hidden bg-muted block"
      >
        {primaryImage ? (
          <img
            src={primaryImage}
            alt={product.name}
            loading="lazy"
            decoding="async"
            onError={() => setImgError(true)}
            className={`object-cover w-full h-full transition-transform duration-500 ${
              isHovered ? "scale-105" : "scale-100"
            }`}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-400">
            <ImageOff className="w-8 h-8" />
            <span className="text-xs">No image</span>
          </div>
        )}

        <div className="absolute top-2 left-2 sm:top-3 sm:left-3 flex flex-wrap gap-1 sm:gap-1.5">
          {!product.inStock && (
            <span className="bg-slate-900/90 text-white text-[8.5px] sm:text-[10px] px-1.5 sm:px-2.5 py-0.5 sm:py-1 uppercase tracking-wider font-semibold rounded">
              Out of Stock
            </span>
          )}
          {product.featured && product.inStock && (
            <span className={`${hasWholesale ? "hidden sm:inline-flex" : "inline-flex"} bg-navy/90 text-white text-[8.5px] sm:text-[10px] px-1.5 sm:px-2.5 py-0.5 sm:py-1 uppercase tracking-wider font-semibold rounded`}>
              Featured
            </span>
          )}
          {hasWholesale && (
            <span className="bg-emerald-700/95 text-white text-[8.5px] sm:text-[10px] px-1.5 sm:px-2.5 py-0.5 sm:py-1 uppercase tracking-wider font-semibold rounded flex items-center gap-1">
              <Layers className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
              MOQ {product.moq}+
            </span>
          )}
        </div>
      </Link>

      <div className="p-2.5 sm:p-4 flex flex-col flex-1 justify-between gap-2 sm:gap-3">
        <div>
          <div className="flex items-center justify-between text-[9px] sm:text-[11px] text-muted-foreground uppercase tracking-wider mb-1 gap-1">
            <span className="truncate">{product.category || "Enterprise"}</span>
            {product.sku && <span className="hidden sm:inline font-mono text-[10px] shrink-0">{product.sku}</span>}
          </div>

          <Link
            href={`/product/${product.id}`}
            className="font-serif font-semibold text-xs sm:text-base text-foreground hover:text-navy transition-colors line-clamp-2 leading-snug min-h-[2.1rem] sm:min-h-[2.75rem]"
          >
            {product.name}
          </Link>
        </div>

        <div className="space-y-2 pt-2 border-t border-secondary/60">
          <div className="flex items-baseline justify-between gap-1">
            <div className="truncate">
              <span className="text-sm sm:text-lg font-bold text-foreground">
                {formatPrice(product.price)}
              </span>
              {product.unit && (
                <span className="text-[10px] sm:text-xs text-muted-foreground ml-1">/ {product.unit}</span>
              )}
              {product.comparePrice && product.comparePrice > product.price && (
                <span className="text-[10px] sm:text-xs text-slate-400 line-through ml-1.5">
                  {formatPrice(product.comparePrice)}
                </span>
              )}
            </div>

            {rating !== null && (
              <div className="hidden sm:flex items-center gap-1 text-xs shrink-0">
                <Star className="w-3.5 h-3.5 fill-gold text-gold" />
                <span className="font-semibold">{rating.toFixed(1)}</span>
                <span className="text-slate-400">({reviewCount})</span>
              </div>
            )}
          </div>

          {hasWholesale && product.wholesalePrice && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-md px-1.5 sm:px-2.5 py-1 sm:py-1.5 flex items-center justify-between text-[9.5px] sm:text-xs gap-1">
              <span className="text-emerald-800 font-medium truncate">
                MOQ {product.moq}+
              </span>
              <span className="font-bold text-emerald-900 whitespace-nowrap">
                {formatPrice(product.wholesalePrice)}/{product.unit || "pc"}
              </span>
            </div>
          )}

          <button
            onClick={handleAddToCart}
            disabled={!product.inStock}
            className="w-full bg-navy text-white hover:bg-slate-ink disabled:bg-slate-300 disabled:text-slate-500 transition-colors py-2 sm:py-2.5 rounded-lg text-[10.5px] sm:text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 sm:gap-2"
          >
            <ShoppingBag className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            <span>{product.inStock ? "Add to Order" : "Out of Stock"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
