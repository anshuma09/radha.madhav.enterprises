import { createClient } from "@supabase/supabase-js";

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
const rawAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";

export const isSupabaseConfigured =
  Boolean(rawUrl && rawAnonKey && rawUrl.startsWith("http"));

const supabaseUrl = isSupabaseConfigured
  ? rawUrl
  : "https://placeholder-project.supabase.co";
const supabaseAnonKey = isSupabaseConfigured
  ? rawAnonKey
  : "placeholder-anon-key";

if (!isSupabaseConfigured && typeof window !== "undefined") {
  console.warn(
    "[Supabase] NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY is not configured. Running in local fallback/preview mode."
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    detectSessionInUrl: true,
    persistSession: true,
    autoRefreshToken: true,
  },
});
