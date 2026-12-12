"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/ui/ProductCard";
import { Product } from "@/types";
import { fetchProducts } from "@/lib/api/products";
import { Loader } from "@/components/ui/Loader";

export function FeaturedProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProducts = async () => {
      try {
        const allProducts = await fetchProducts();
        const featured = allProducts.filter((p) => p.featured);
        setProducts((featured.length > 0 ? featured : allProducts).slice(0, 4));
      } catch (error) {
        console.error("Failed to fetch featured products", error);
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, []);

  if (!loading && products.length === 0) return null;

  return (
    <section className="py-10 sm:py-14 md:py-20 bg-white">
      <div className="container mx-auto px-3 sm:px-4 md:px-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-6 md:mb-10 border-b border-secondary pb-4 md:pb-6 gap-3">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 text-[10px] sm:text-xs font-bold uppercase tracking-widest text-navy">
              <span className="w-1.5 h-1.5 rounded-full bg-gold" />
              Wholesale &amp; Retail Catalog
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif font-bold text-foreground mt-1 mb-1.5">
              Featured Enterprise Products
            </h2>
            <p className="text-muted-foreground text-xs sm:text-sm md:text-base">
              High-demand inventory available for single-unit retail orders and MOQ-tiered wholesale procurement.
            </p>
          </div>
          <Link
            href="/shop"
            className="group flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-navy hover:text-slate-ink transition-colors whitespace-nowrap"
          >
            View Full Catalog
            <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center">
            <Loader size="lg" />
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 md:gap-8">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
