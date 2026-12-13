import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import { IS_DEMO_MODE } from "@/lib/demo";
import { getDemoProducts, saveDemoProducts } from "@/lib/data/demoData";
import { Product } from "@/types";

function mapRow(p: Record<string, any>): Product {
  const images = Array.isArray(p.images) ? (p.images as string[]).filter(Boolean) : [];

  const getSlug = (val: any) => {
    if (!val) return "";
    if (Array.isArray(val)) return val[0]?.slug || "";
    return val.slug || "";
  };

  return {
    id: p.id as string,
    name: p.name as string,
    sku: p.sku || undefined,
    unit: p.unit || "Unit",
    description: (p.description as string) || "",
    price: Number(p.price),
    comparePrice: p.compare_price ? Number(p.compare_price) : undefined,
    wholesalePrice: p.wholesale_price ? Number(p.wholesale_price) : undefined,
    moq: p.moq ? Number(p.moq) : undefined,
    gstRate: p.gst_rate != null ? Number(p.gst_rate) : undefined,
    category: p.category_slug || getSlug(p.categories) || "",
    subcategory: getSlug(p.subcategories) || "",
    categoryId: p.category_id,
    subcategoryId: p.subcategory_id,
    images,
    featured: Boolean(p.featured),
    inStock: p.in_stock != null ? Boolean(p.in_stock) : true,
    stockCount: p.stock_count,
    tags: p.tags || [],
  };
}

const PRODUCTS_TTL_MS = 30_000;
let productsCache: { data: Product[]; expiresAt: number } | null = null;
let productsPromise: Promise<Product[]> | null = null;

export function invalidateProductsCache() {
  productsCache = null;
}

export async function fetchProducts(): Promise<Product[]> {
  if (IS_DEMO_MODE) {
    return getDemoProducts();
  }
  if (!isSupabaseConfigured) {
    return [];
  }

  const now = Date.now();
  if (productsCache && productsCache.expiresAt > now) {
    return productsCache.data;
  }
  if (productsPromise) {
    return productsPromise;
  }

  productsPromise = (async () => {
    try {
      const { data, error } = await supabase
        .from("products")
        .select(`
          *,
          categories (slug, name),
          subcategories (slug, name)
        `)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("[fetchProducts] Error:", error.code, error.message);
        throw new Error(`Failed to fetch products: ${error.message}`);
      }

      const mapped = (data ?? []).map(mapRow);
      productsCache = { data: mapped, expiresAt: Date.now() + PRODUCTS_TTL_MS };
      return mapped;
    } finally {
      productsPromise = null;
    }
  })();

  return productsPromise;
}

export async function fetchProductById(id: string): Promise<Product | null> {
  if (IS_DEMO_MODE) {
    return getDemoProducts().find((p) => p.id === id) || null;
  }
  if (!isSupabaseConfigured) {
    return null;
  }

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const { data, error } = await supabase
    .from("products")
    .select(`
      *,
      categories (slug, name),
      subcategories (slug, name)
    `)
    .eq(isUuid ? "id" : "slug", id)
    .maybeSingle();

  if (error) {
    if (error.code === "PGRST116" || error.code === "22P02") return null;
    console.error("[fetchProductById] Error:", error.code, error.message);
    throw new Error(`Failed to fetch product ${id}: ${error.message}`);
  }

  return data ? mapRow(data) : null;
}

export async function createProduct(product: Omit<Product, "id">): Promise<Product> {
  if (IS_DEMO_MODE) {
    const newProd: Product = {
      ...product,
      id: `rme-demo-${Date.now()}`,
    };
    const list = getDemoProducts();
    saveDemoProducts([newProd, ...list]);
    return newProd;
  }

  if (!isSupabaseConfigured) {
    throw new Error("Supabase is not configured.");
  }

  const { data, error } = await supabase
    .from("products")
    .insert([
      {
        name: product.name,
        sku: product.sku || null,
        unit: product.unit || "Unit",
        description: product.description,
        price: product.price,
        compare_price: product.comparePrice ?? null,
        wholesale_price: product.wholesalePrice ?? null,
        moq: product.moq ?? 1,
        gst_rate: product.gstRate ?? null,
        category_id: product.categoryId || null,
        subcategory_id: product.subcategoryId || null,
        images: product.images,
        featured: product.featured ?? false,
        in_stock: product.inStock,
        stock_count: product.stockCount || 0,
        tags: product.tags || [],
        slug: `${product.name.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "")}-${Date.now().toString().slice(-4)}`,
      },
    ])
    .select(`
      *,
      categories (slug, name),
      subcategories (slug, name)
    `)
    .single();

  if (error) throw error;
  invalidateProductsCache();
  return mapRow(data);
}

export async function updateProduct(id: string, updates: Partial<Product>): Promise<Product> {
  if (IS_DEMO_MODE) {
    const list = getDemoProducts();
    const updatedList = list.map((p) => (p.id === id ? { ...p, ...updates } : p));
    saveDemoProducts(updatedList);
    const found = updatedList.find((p) => p.id === id);
    if (!found) throw new Error("Product not found");
    return found;
  }

  if (!isSupabaseConfigured) {
    throw new Error("Supabase is not configured.");
  }

  const payload: Record<string, any> = {};

  if (updates.name !== undefined) payload.name = updates.name;
  if (updates.sku !== undefined) payload.sku = updates.sku || null;
  if (updates.unit !== undefined) payload.unit = updates.unit || "Unit";
  if (updates.description !== undefined) payload.description = updates.description;
  if (updates.price !== undefined) payload.price = updates.price;
  if (updates.comparePrice !== undefined) payload.compare_price = updates.comparePrice ?? null;
  if (updates.wholesalePrice !== undefined) payload.wholesale_price = updates.wholesalePrice ?? null;
  if (updates.moq !== undefined) payload.moq = updates.moq ?? 1;
  if (updates.gstRate !== undefined) payload.gst_rate = updates.gstRate ?? null;
  if (updates.categoryId !== undefined) payload.category_id = updates.categoryId || null;
  if (updates.subcategoryId !== undefined) payload.subcategory_id = updates.subcategoryId || null;
  if (updates.images !== undefined) payload.images = updates.images;
  if (updates.featured !== undefined) payload.featured = updates.featured;
  if (updates.inStock !== undefined) payload.in_stock = updates.inStock;
  if (updates.stockCount !== undefined) payload.stock_count = updates.stockCount;
  if (updates.tags !== undefined) payload.tags = updates.tags;

  const { data, error } = await supabase
    .from("products")
    .update(payload)
    .eq("id", id)
    .select(`
      *,
      categories (slug, name),
      subcategories (slug, name)
    `)
    .single();

  if (error) throw error;
  invalidateProductsCache();
  return mapRow(data);
}

export async function deleteProduct(id: string): Promise<void> {
  if (IS_DEMO_MODE) {
    saveDemoProducts(getDemoProducts().filter((p) => p.id !== id));
    return;
  }
  if (!isSupabaseConfigured) {
    throw new Error("Supabase is not configured.");
  }
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) {
    const details = `${error.code || ""} ${error.message || ""} ${error.details || ""}`.trim();
    throw new Error(details || "Failed to delete product");
  }
  invalidateProductsCache();
}
