import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import { IS_DEMO_MODE } from "@/lib/demo";
import { getDemoReviews, saveDemoReviews, getDemoProducts } from "@/lib/data/demoData";

export interface Review {
  id: string;
  productId: string;
  userId?: string;
  userName: string;
  rating: number;
  comment: string;
  adminReply?: string;
  adminReplyAt?: string;
  createdAt: string;
  product?: { name: string };
}

export interface ReviewSummary {
  avg: number;
  count: number;
}

const SUMMARY_TTL_MS = 60_000;
let summaryCache: { data: Record<string, ReviewSummary>; expiresAt: number } | null = null;
let summaryPromise: Promise<Record<string, ReviewSummary>> | null = null;

export function invalidateReviewSummaryCache() {
  summaryCache = null;
}

export async function fetchReviewSummaryMap(): Promise<Record<string, ReviewSummary>> {
  if (IS_DEMO_MODE) {
    const map: Record<string, { sum: number; count: number }> = {};
    for (const r of getDemoReviews()) {
      if (!map[r.productId]) map[r.productId] = { sum: 0, count: 0 };
      map[r.productId].sum += r.rating;
      map[r.productId].count += 1;
    }
    const res: Record<string, ReviewSummary> = {};
    for (const [k, v] of Object.entries(map)) {
      res[k] = { avg: v.sum / v.count, count: v.count };
    }
    return res;
  }
  if (!isSupabaseConfigured) return {};

  const now = Date.now();
  if (summaryCache && summaryCache.expiresAt > now) {
    return summaryCache.data;
  }
  if (summaryPromise) {
    return summaryPromise;
  }

  summaryPromise = (async () => {
    try {
      const { data, error } = await supabase.from("reviews").select("product_id, rating");
      if (error || !data) return {};
      const acc: Record<string, { sum: number; count: number }> = {};
      for (const row of data) {
        if (!row.product_id) continue;
        if (!acc[row.product_id]) acc[row.product_id] = { sum: 0, count: 0 };
        acc[row.product_id].sum += Number(row.rating) || 0;
        acc[row.product_id].count += 1;
      }
      const result: Record<string, ReviewSummary> = {};
      for (const [pid, val] of Object.entries(acc)) {
        result[pid] = { avg: val.sum / val.count, count: val.count };
      }
      summaryCache = { data: result, expiresAt: Date.now() + SUMMARY_TTL_MS };
      return result;
    } catch {
      return {};
    } finally {
      summaryPromise = null;
    }
  })();

  return summaryPromise;
}

export async function fetchProductReviews(productId: string): Promise<Review[]> {
  if (IS_DEMO_MODE) {
    return getDemoReviews().filter((r) => r.productId === productId);
  }
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .eq("product_id", productId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching reviews:", error);
    return [];
  }

  return (data || []).map((r) => ({
    id: r.id,
    productId: r.product_id,
    userName: r.user_name,
    rating: r.rating,
    comment: r.comment,
    adminReply: r.admin_reply,
    adminReplyAt: r.admin_reply_at,
    createdAt: r.created_at,
  }));
}

export async function fetchAllReviews(): Promise<Review[]> {
  if (IS_DEMO_MODE) {
    return getDemoReviews();
  }
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from("reviews")
    .select(`
      *,
      products (name)
    `)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching all reviews:", error);
    return [];
  }

  return (data || []).map((r) => ({
    id: r.id,
    productId: r.product_id,
    userName: r.user_name,
    rating: r.rating,
    comment: r.comment,
    adminReply: r.admin_reply,
    adminReplyAt: r.admin_reply_at,
    createdAt: r.created_at,
    product: r.products,
  }));
}

export async function submitReview(
  productId: string,
  userId: string,
  userName: string,
  rating: number,
  comment: string
): Promise<Review> {
  if (IS_DEMO_MODE) {
    const product = getDemoProducts().find((p) => p.id === productId);
    const created: Review = {
      id: `demo-rev-${Date.now()}`,
      productId,
      userId,
      userName,
      rating,
      comment,
      createdAt: new Date().toISOString(),
      product: product ? { name: product.name } : undefined,
    };
    saveDemoReviews([created, ...getDemoReviews()]);
    return created;
  }

  const { data, error } = await supabase
    .from("reviews")
    .insert([
      {
        product_id: productId,
        user_id: userId,
        user_name: userName,
        rating,
        comment,
      },
    ])
    .select()
    .single();

  if (error) throw error;
  invalidateReviewSummaryCache();

  return {
    id: data.id,
    productId: data.product_id,
    userName: data.user_name,
    rating: data.rating,
    comment: data.comment,
    createdAt: data.created_at,
  };
}

export async function updateReviewReply(reviewId: string, reply: string): Promise<void> {
  if (IS_DEMO_MODE) {
    const updated = getDemoReviews().map((r) =>
      r.id === reviewId
        ? { ...r, adminReply: reply, adminReplyAt: new Date().toISOString() }
        : r
    );
    saveDemoReviews(updated);
    return;
  }

  const { error } = await supabase
    .from("reviews")
    .update({
      admin_reply: reply,
      admin_reply_at: new Date().toISOString(),
    })
    .eq("id", reviewId);

  if (error) throw error;
}

export async function deleteReview(reviewId: string): Promise<void> {
  if (IS_DEMO_MODE) {
    saveDemoReviews(getDemoReviews().filter((r) => r.id !== reviewId));
    return;
  }
  const { error } = await supabase.from("reviews").delete().eq("id", reviewId);
  if (error) throw error;
  invalidateReviewSummaryCache();
}
