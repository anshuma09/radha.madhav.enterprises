import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import { IS_DEMO_MODE } from "@/lib/demo";
import { getDemoRFQs, saveDemoRFQs } from "@/lib/data/demoData";

export interface BulkQuoteRequest {
  id: string;
  name: string;
  company_name?: string | null;
  email: string;
  phone: string;
  product_category?: string | null;
  quantity?: string | null;
  description: string;
  budget: string;
  timeline: string;
  image_url: string | null;
  status: "pending" | "reviewed" | "quoted" | "accepted" | "rejected";
  created_at: string;
}

export type CustomOrderRequest = BulkQuoteRequest;

export async function submitCustomOrderRequest(
  data: Omit<BulkQuoteRequest, "id" | "status" | "created_at">
) {
  if (IS_DEMO_MODE) {
    const localItem: BulkQuoteRequest = {
      ...data,
      id: `rfq-${Date.now()}`,
      status: "pending",
      created_at: new Date().toISOString(),
    };
    saveDemoRFQs([localItem, ...getDemoRFQs()]);
    return localItem;
  }

  if (!isSupabaseConfigured) {
    throw new Error("Database is not configured yet.");
  }

  const { data: result, error } = await supabase
    .from("custom_orders")
    .insert([data])
    .select()
    .single();

  if (error) throw error;
  return result;
}

export async function fetchAllCustomOrders(): Promise<BulkQuoteRequest[]> {
  if (IS_DEMO_MODE) {
    return getDemoRFQs();
  }
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from("custom_orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function updateCustomOrderStatus(
  id: string,
  status: BulkQuoteRequest["status"]
) {
  if (IS_DEMO_MODE) {
    const updated = getDemoRFQs().map((item) =>
      item.id === id ? { ...item, status } : item
    );
    saveDemoRFQs(updated);
    return updated.find((i) => i.id === id);
  }

  const { data, error } = await supabase
    .from("custom_orders")
    .update({ status })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteCustomOrderRequest(id: string) {
  if (IS_DEMO_MODE) {
    saveDemoRFQs(getDemoRFQs().filter((item) => item.id !== id));
    return;
  }

  const { error } = await supabase.from("custom_orders").delete().eq("id", id);
  if (error) throw error;
}
