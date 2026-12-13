import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import { categories as fallbackCategories } from "@/lib/data/categories";
import { Category, Subcategory } from "@/types";

export async function fetchCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured) {
    return fallbackCategories;
  }

  const { data, error } = await supabase
    .from("categories")
    .select(`
      *,
      subcategories (*)
    `)
    .order("display_order", { ascending: true });

  if (error) {
    console.error("[fetchCategories] Error:", error.message);
    throw new Error(`Failed to fetch categories: ${error.message}`);
  }

  return (data ?? []).map((cat) => ({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    description: cat.description || "",
    image: cat.image || "",
    displayOrder: cat.display_order,
    subcategories: (cat.subcategories ?? [])
      .map((sub: any) => ({
        id: sub.id,
        categoryId: sub.category_id,
        name: sub.name,
        slug: sub.slug,
        description: sub.description,
        displayOrder: sub.display_order,
      }))
      .sort((a: any, b: any) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
  }));
}

export async function fetchSubcategories(categoryId?: string): Promise<Subcategory[]> {
  if (!isSupabaseConfigured) {
    const allSubs = fallbackCategories.flatMap((c) => c.subcategories || []);
    return categoryId ? allSubs.filter((s) => s.categoryId === categoryId) : allSubs;
  }

  let query = supabase.from("subcategories").select("*");

  if (categoryId) {
    query = query.eq("category_id", categoryId);
  }

  const { data, error } = await query.order("display_order", { ascending: true });

  if (error) {
    console.error("[fetchSubcategories] Error:", error.message);
    throw new Error(`Failed to fetch subcategories: ${error.message}`);
  }

  return (data ?? []).map((sub) => ({
    id: sub.id,
    categoryId: sub.category_id,
    name: sub.name,
    slug: sub.slug,
    description: sub.description,
    displayOrder: sub.display_order,
  }));
}

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w-]+/g, "")
    .replace(/^-+|-+$/g, "");
}

export async function createCategory(cat: Omit<Category, "id">) {
  const baseSlug = cat.slug || toSlug(cat.name) || `category-${Date.now()}`;
  const insertRow = async (slugValue: string) =>
    supabase
      .from("categories")
      .insert([
        {
          name: cat.name.trim(),
          slug: slugValue,
          description: cat.description || "",
          image: cat.image || null,
          display_order: cat.displayOrder || 0,
        },
      ])
      .select()
      .single();

  let { data, error } = await insertRow(baseSlug);
  if (error?.code === "23505") {
    ({ data, error } = await insertRow(`${baseSlug}-${Date.now().toString().slice(-4)}`));
  }

  if (error) throw error;
  return data;
}

export async function updateCategory(id: string, cat: Partial<Category>) {
  const { data, error } = await supabase
    .from("categories")
    .update({
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      image: cat.image,
      display_order: cat.displayOrder,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteCategory(id: string) {
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) throw error;
}

export async function createSubcategory(sub: Omit<Subcategory, "id">) {
  const baseSlug = sub.slug || toSlug(sub.name) || `sub-${Date.now()}`;
  const insertRow = async (slugValue: string) =>
    supabase
      .from("subcategories")
      .insert([
        {
          category_id: sub.categoryId,
          name: sub.name.trim(),
          slug: slugValue,
          description: sub.description || "",
          display_order: sub.displayOrder || 0,
        },
      ])
      .select()
      .single();

  let { data, error } = await insertRow(baseSlug);
  if (error?.code === "23505") {
    ({ data, error } = await insertRow(
      `${baseSlug}-${sub.categoryId.slice(0, 4)}-${Date.now().toString().slice(-3)}`
    ));
  }

  if (error) throw error;
  return data;
}

export async function updateSubcategory(id: string, sub: Partial<Subcategory>) {
  const { data, error } = await supabase
    .from("subcategories")
    .update({
      name: sub.name,
      slug: sub.slug,
      description: sub.description,
      display_order: sub.displayOrder,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteSubcategory(id: string) {
  const { error } = await supabase.from("subcategories").delete().eq("id", id);
  if (error) throw error;
}
