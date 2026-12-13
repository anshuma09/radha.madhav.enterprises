"use client";

import React, { useState, useEffect, Suspense, useCallback } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { FilterSidebar } from "@/components/shop/FilterSidebar";
import { ProductGrid } from "@/components/shop/ProductGrid";
import { SearchBar } from "@/components/shop/SearchBar";
import { Filter, Layers } from "lucide-react";
import { Product } from "@/types";
import { fetchProducts } from "@/lib/api/products";

function ShopContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [wholesaleOnly, setWholesaleOnly] = useState(false);

  const selectedCategory = searchParams?.get("category") || null;
  const selectedSubcategory = searchParams?.get("subcategory") || null;
  const sortBy = searchParams?.get("sort") || "featured";
  const searchQuery = searchParams?.get("q") || "";

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const updateFilters = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams?.toString() || "");
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null) {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      });
      const query = params.toString();
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [searchParams, pathname, router]
  );

  useEffect(() => {
    const loadProducts = async () => {
      try {
        setLoading(true);
        setFetchError(null);
        const data = await fetchProducts();
        setProducts(data);
      } catch (error) {
        const msg = error instanceof Error ? error.message : "Unknown error";
        console.error("[Shop] Failed to load products:", msg);
        setFetchError(msg);
      } finally {
        setLoading(false);
      }
    };
    loadProducts();
  }, []);

  useEffect(() => {
    let result = [...products];

    if (selectedCategory) {
      result = result.filter((p) => p.category === selectedCategory);
    }

    if (selectedSubcategory) {
      result = result.filter((p) => p.subcategory === selectedSubcategory);
    }

    if (wholesaleOnly) {
      result = result.filter((p) => Boolean(p.wholesalePrice && p.moq && p.moq > 1));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.sku && p.sku.toLowerCase().includes(q))
      );
    }

    switch (sortBy) {
      case "price-asc":
        result.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        result.sort((a, b) => b.price - a.price);
        break;
      case "newest":
        result.sort((a, b) => b.id.localeCompare(a.id));
        break;
      case "featured":
      default:
        result.sort((a, b) => (a.featured === b.featured ? 0 : a.featured ? -1 : 1));
        break;
    }

    setFilteredProducts(result);
  }, [products, selectedCategory, selectedSubcategory, searchQuery, sortBy, wholesaleOnly]);

  const getPageTitle = () => {
    if (selectedSubcategory) {
      return selectedSubcategory
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
    }
    if (selectedCategory) {
      return selectedCategory
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
    }
    return "Product Catalog";
  };

  return (
    <div className="container mx-auto px-3 sm:px-4 md:px-6 py-6 md:py-12">
      <div className="mb-6 md:mb-10 border-b border-secondary pb-5 md:pb-8">
        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-gold">
          Wholesale &amp; Retail Procurement
        </span>
        <h1 className="text-2xl sm:text-3xl md:text-5xl font-serif font-bold text-foreground mt-1 mb-2.5 md:mb-4">
          {getPageTitle()}
        </h1>
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3.5 md:gap-4">
          <p className="text-muted-foreground text-balance max-w-xl text-xs sm:text-sm md:text-base">
            Order individual retail quantities or unlock automatic wholesale pricing tiers by meeting product MOQs.
          </p>
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
            <SearchBar
              searchQuery={searchQuery}
              setSearchQuery={(q) => updateFilters({ q: q || null })}
            />
            <div className="grid grid-cols-2 sm:flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setWholesaleOnly(!wholesaleOnly)}
                className={`px-3 sm:px-3.5 py-2.5 rounded-md border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  wholesaleOnly
                    ? "bg-emerald-700 text-white border-emerald-700"
                    : "bg-white text-foreground border-secondary hover:bg-muted"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Wholesale MOQ</span>
              </button>
              <button
                className="lg:hidden px-3 sm:px-3.5 py-2.5 border border-secondary rounded-lg bg-white text-foreground/85 hover:text-navy flex items-center justify-center gap-1.5 text-xs font-semibold"
                onClick={() => setIsMobileSidebarOpen(true)}
                aria-label="Open Catalog Filters"
              >
                <Filter className="w-4 h-4" />
                <span>Filters</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 lg:gap-10">
        <FilterSidebar
          selectedCategory={selectedCategory}
          onSelectCategory={(cat) => updateFilters({ category: cat, subcategory: null })}
          selectedSubcategory={selectedSubcategory}
          onSelectSubcategory={(sub, cat) =>
            updateFilters({ ...(cat !== undefined ? { category: cat } : {}), subcategory: sub })
          }
          isOpen={isMobileSidebarOpen}
          setIsOpen={setIsMobileSidebarOpen}
          sortBy={sortBy}
          setSortBy={(s) => updateFilters({ sort: s })}
        />

        <div className="flex-1 w-full relative min-h-[500px]">
          {fetchError ? (
            <div className="flex flex-col items-center justify-center min-h-[400px] text-center gap-4">
              <p className="text-gold font-medium">Could not load products</p>
              <p className="text-sm text-muted-foreground max-w-sm">{fetchError}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-2 px-4 py-2 border border-secondary rounded-md text-sm hover:bg-muted transition-colors"
              >
                Try again
              </button>
            </div>
          ) : (
            <ProductGrid products={filteredProducts} isLoading={loading} />
          )}
        </div>
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="h-screen" />}>
      <ShopContent />
    </Suspense>
  );
}
