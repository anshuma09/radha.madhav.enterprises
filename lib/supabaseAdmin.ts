import { createClient } from "@supabase/supabase-js";

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
const rawServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";

export const isSupabaseAdminConfigured =
  Boolean(rawUrl && rawServiceKey && rawUrl.startsWith("http"));

const supabaseUrl = isSupabaseAdminConfigured
  ? rawUrl
  : "https://placeholder-project.supabase.co";
const supabaseServiceRoleKey = isSupabaseAdminConfigured
  ? rawServiceKey
  : "placeholder-service-role-key";

if (!isSupabaseAdminConfigured && typeof window === "undefined") {
  console.warn(
    "[Supabase Admin] URL or Service Role Key is missing. Server-side admin operations require valid credentials."
  );
}

/**
 * Supabase client initialized with the Service Role key.
 * Never use this on the client side. This client bypasses Row Level Security (RLS).
 */
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});
