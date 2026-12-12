"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { categories as fallbackCategories } from "@/lib/data/categories";
import { fetchCategories } from "@/lib/api/categories";
import { Category } from "@/types";

export function CategoriesSection() {
  const [cats, setCats] = useState<Category[]>(fallbackCategories);

  useEffect(() => {
    fetchCategories()
      .then((data) => {
        if (data && data.length > 0) {
          setCats(
            data.map((c, idx) => ({
              ...c,
              image:
                c.image ||
                fallbackCategories[idx % fallbackCategories.length]?.image ||
                "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=900",
            }))
          );
        }
      })
      .catch(() => {
        // Keep enterprise fallback categories
      });
  }, []);

  return (
    <section className="py-10 sm:py-14 md:py-20 bg-primary border-y border-secondary/80">
      <div className="container mx-auto px-3 sm:px-4 md:px-6">
        <div className="text-center max-w-2xl mx-auto mb-7 md:mb-12">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-secondary text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-navy mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-gold" />
            Product Divisions
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif font-bold text-foreground mt-1 mb-2">
            Explore by Business Category
          </h2>
          <p className="text-muted-foreground text-xs sm:text-sm md:text-base">
            Structured product lines serving corporate procurement teams, institutional buyers, resellers, and retail customers.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
          {cats.map((category) => (
            <Link
              key={category.id}
              href={`/shop?category=${category.slug}`}
              className="group rounded-xl sm:rounded-2xl overflow-hidden flex flex-col border border-secondary bg-white shadow-xs hover:shadow-md hover:border-navy/40 transition-all"
            >
              <div className="relative h-28 sm:h-44 bg-muted overflow-hidden">
                {category.image && (
                  <img
                    src={category.image}
                    alt={category.name}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                )}
                <span className="absolute top-2 right-2 sm:top-3 sm:right-3 w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-white/95 border border-secondary flex items-center justify-center text-navy group-hover:bg-navy group-hover:text-white group-hover:border-navy transition-colors shadow-xs">
                  <ArrowUpRight className="w-3 h-3 sm:w-4 sm:h-4" />
                </span>
              </div>

              <div className="p-3 sm:p-5 flex-1 flex flex-col justify-between bg-white">
                <div>
                  <h3 className="text-xs sm:text-lg font-serif font-bold text-foreground group-hover:text-navy transition-colors mb-1 line-clamp-2 leading-snug">
                    {category.name}
                  </h3>
                  <p className="hidden sm:line-clamp-2 text-xs text-muted-foreground leading-relaxed">
                    {category.description}
                  </p>
                </div>
                <span className="mt-2 sm:mt-4 inline-flex items-center gap-1 text-[9.5px] sm:text-[11px] font-semibold uppercase tracking-wider text-navy">
                  Browse Division
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
