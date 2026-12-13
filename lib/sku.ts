import { Category, Product } from "@/types";

const KNOWN_CATEGORY_CODES: Record<string, string> = {
  "mobile-and-computer-accessories": "MOB",
  "mobile-computer-accessories": "MOB",
  "home-and-kitchen": "HOM",
  "home-kitchen": "HOM",
  "kitchen-essentials": "KIT",
  "bathroom-essentials": "BTH",
  "toys-and-games": "TOY",
  "beauty-products": "BTY",
  "baby-products": "BAB",
  "baby-products-and-toys": "BPT",
  "health-and-beauty-products": "HBP",
  "office-and-stationery": "OFF",
  "home-improvement": "HIM",
  gifts: "GFT",
  bags: "BAG",
  "packing-materials": "PKG",
  "spiritual-and-divine": "SPD",
  electronics: "ELE",
  gadgets: "GAD",
  "winter-products": "WIN",
};

const STOP_WORDS = new Set(["AND", "OF", "THE", "FOR", "IN", "WITH", "TO", "A", "AN"]);

/**
 * Derive a deterministic 3-character uppercase SKU code from a category or subcategory name/slug.
 */
export function deriveSkuCode(name?: string, slug?: string, fallback = "GEN"): string {
  const normalizedSlug = (slug || "").toLowerCase().trim();
  if (normalizedSlug && KNOWN_CATEGORY_CODES[normalizedSlug]) {
    return KNOWN_CATEGORY_CODES[normalizedSlug];
  }

  const rawWords = (name || slug || "")
    .toUpperCase()
    .replace(/&/g, " ")
    .replace(/[^A-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const meaningful = rawWords.filter((w) => !STOP_WORDS.has(w));
  const words = meaningful.length > 0 ? meaningful : rawWords;

  if (words.length === 0) return fallback;
  if (words.length === 1) {
    return words[0].slice(0, 3).padEnd(2, "X");
  }
  if (words.length === 2) {
    return `${words[0].slice(0, 2)}${words[1].slice(0, 1)}`;
  }
  return words
    .slice(0, 3)
    .map((w) => w[0])
    .join("");
}

/**
 * Build the SKU prefix for a selected category (and optional subcategory).
 */
export function getCategorySkuPrefix(
  categories: Category[],
  categoryId?: string,
  subcategoryId?: string
): string {
  const category = categories.find((c) => c.id === categoryId);
  if (!category) return "RME-GEN-";

  const catCode = deriveSkuCode(category.name, category.slug, "CAT");
  if (!subcategoryId) {
    return `RME-${catCode}-`;
  }

  const subcategory = category.subcategories?.find((s) => s.id === subcategoryId);
  if (!subcategory) {
    return `RME-${catCode}-`;
  }

  const subCode = deriveSkuCode(subcategory.name, subcategory.slug, "SUB");
  return `RME-${catCode}-${subCode}-`;
}

/**
 * Generate the next sequential, collision-free SKU code for the chosen category/subcategory.
 */
export function generateNextProductSku({
  products,
  categories,
  categoryId,
  subcategoryId,
}: {
  products: Product[];
  categories: Category[];
  categoryId?: string;
  subcategoryId?: string;
}): string {
  const prefix = getCategorySkuPrefix(categories, categoryId, subcategoryId).toUpperCase();
  const existingSkus = new Set(
    products.map((p) => (p.sku || "").trim().toUpperCase()).filter(Boolean)
  );

  let maxNum = 0;

  // Prefer SKUs sharing the exact prefix (e.g. RME-PKG-501 or RME-PKG-BOT-003)
  for (const product of products) {
    const sku = (product.sku || "").trim().toUpperCase();
    if (!sku) continue;
    if (sku.startsWith(prefix)) {
      const tail = sku.slice(prefix.length);
      const match = tail.match(/^(\d+)$/);
      if (match) {
        const parsed = parseInt(match[1], 10);
        if (parsed > maxNum) maxNum = parsed;
      }
    }
  }

  // Fallback: if no SKU uses exact prefix yet, check any SKU in the same category/subcategory ending in digits
  if (maxNum === 0 && categoryId) {
    for (const product of products) {
      const sameCategory = product.categoryId === categoryId;
      const sameSub = subcategoryId ? product.subcategoryId === subcategoryId : !product.subcategoryId;
      if (!sameCategory || !sameSub) continue;

      const sku = (product.sku || "").trim().toUpperCase();
      const tailMatch = sku.match(/-(\d+)$/);
      if (tailMatch) {
        const parsed = parseInt(tailMatch[1], 10);
        if (parsed > maxNum) maxNum = parsed;
      }
    }
  }

  let nextNum = maxNum + 1;
  let candidate = `${prefix}${String(nextNum).padStart(3, "0")}`;
  while (existingSkus.has(candidate)) {
    nextNum += 1;
    candidate = `${prefix}${String(nextNum).padStart(3, "0")}`;
  }

  return candidate;
}
