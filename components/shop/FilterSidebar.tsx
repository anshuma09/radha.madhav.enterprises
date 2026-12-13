"use client";

import React, { useState, useEffect } from "react";
import { fetchCategories } from "@/lib/api/categories";
import { motion, AnimatePresence } from "framer-motion";
import { categories as staticCategories } from "@/lib/data/categories";
import { Category } from "@/types";
import { Filter, X, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface FilterSidebarProps {
  selectedCategory: string | null;
  onSelectCategory: (category: string | null) => void;
  selectedSubcategory?: string | null;
  onSelectSubcategory?: (subcategory: string | null, category?: string | null) => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  sortBy: string;
  setSortBy: (sort: string) => void;
}

export function FilterSidebar({
  selectedCategory,
  onSelectCategory,
  selectedSubcategory,
  onSelectSubcategory,
  isOpen,
  setIsOpen,
  sortBy,
  setSortBy,
}: FilterSidebarProps) {
  const [categories, setCategories] = useState<Category[]>(staticCategories);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await fetchCategories();
        if (data.length > 0) {
          setCategories(data);
        }
      } catch (error) {
        console.error("[FilterSidebar] Failed to load categories:", error);
      }
    };
    loadCategories();
  }, []);

  const toggleExpand = (slug: string) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [slug]: !prev[slug],
    }));
  };

  const content = (
    <div className="flex flex-col gap-8 h-full">
      <div className="flex items-center justify-between lg:hidden">
        <h3 className="font-serif font-semibold text-lg flex items-center gap-2">
          <Filter className="w-5 h-5" />
          Filters
        </h3>
        <button type="button" onClick={() => setIsOpen(false)} className="text-foreground/50 hover:text-foreground p-1">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div>
        <h4 className="font-semibold mb-4 text-xs tracking-wider uppercase text-muted-foreground">
          Business Categories
        </h4>
        <ul className="space-y-2.5">
          <li>
            <button
              type="button"
              onClick={() => {
                onSelectCategory(null);
                setIsOpen(false);
              }}
              className={cn(
                "text-sm transition-colors text-left w-full py-0.5 cursor-pointer",
                selectedCategory === null
                  ? "text-navy font-semibold"
                  : "text-foreground hover:text-navy"
              )}
            >
              All Catalog Products
            </button>
          </li>
          {categories.map((cat) => (
            <li key={cat.id} className="space-y-1.5">
              <div className="flex items-center justify-between group">
                <button
                  type="button"
                  onClick={() => {
                    onSelectCategory(cat.slug);
                    setIsOpen(false);
                  }}
                  className={cn(
                    "text-sm transition-colors text-left flex-1 py-0.5 cursor-pointer",
                    selectedCategory === cat.slug
                      ? "text-navy font-semibold"
                      : "text-foreground hover:text-navy"
                  )}
                >
                  {cat.name}
                </button>
                {cat.subcategories && cat.subcategories.length > 0 && (
                  <button
                    type="button"
                    onClick={() => toggleExpand(cat.slug)}
                    className="p-1 text-foreground/40 hover:text-foreground/80 transition-colors cursor-pointer"
                    aria-label={`Expand ${cat.name}`}
                  >
                    {expandedCategories[cat.slug] || selectedCategory === cat.slug ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>

              {(expandedCategories[cat.slug] || selectedCategory === cat.slug) &&
                cat.subcategories &&
                cat.subcategories.length > 0 && (
                  <ul className="pl-3.5 space-y-1.5 border-l border-secondary ml-1 py-1">
                    {cat.subcategories.map((sub) => (
                      <li key={sub.id}>
                        <button
                          type="button"
                          onClick={() => {
                            if (onSelectSubcategory) {
                              onSelectSubcategory(sub.slug, cat.slug);
                            } else {
                              onSelectCategory(cat.slug);
                            }
                            setIsOpen(false);
                          }}
                          className={cn(
                            "text-xs transition-colors text-left w-full py-0.5 cursor-pointer",
                            selectedSubcategory === sub.slug
                              ? "text-navy font-semibold"
                              : "text-muted-foreground hover:text-navy"
                          )}
                        >
                          {sub.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
            </li>
          ))}
        </ul>
      </div>

      <div className="pt-6 border-t border-secondary">
        <h4 className="font-semibold mb-4 text-xs tracking-wider uppercase text-muted-foreground">
          Sort Catalog
        </h4>
        <ul className="space-y-2.5">
          {[
            { value: "featured", label: "Featured First" },
            { value: "newest", label: "Latest Additions" },
            { value: "price-asc", label: "Price: Low to High" },
            { value: "price-desc", label: "Price: High to Low" },
          ].map((option) => (
            <li key={option.value}>
              <button
                type="button"
                onClick={() => {
                  setSortBy(option.value);
                  setIsOpen(false);
                }}
                className={cn(
                  "text-sm transition-colors text-left w-full py-0.5 cursor-pointer",
                  sortBy === option.value
                    ? "text-navy font-semibold"
                    : "text-foreground hover:text-navy"
                )}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-68 xl:w-72 flex-shrink-0 pr-6 border-r border-secondary/70">
        <div className="sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto pr-2">{content}</div>
      </aside>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[100] lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 backdrop-blur-xs"
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="absolute inset-y-0 left-0 w-[85vw] max-w-[320px] bg-white shadow-2xl p-6 overflow-y-auto flex flex-col"
            >
              {content}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
