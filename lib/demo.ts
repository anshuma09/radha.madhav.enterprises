import { isSupabaseConfigured } from "./supabaseClient";

/**
 * Local Development Demo Mode Flag.
 * Strictly locked to false in production builds (NODE_ENV === "production")
 * and automatically disabled once real Supabase credentials are configured.
 */
export const IS_DEMO_MODE: boolean =
  process.env.NODE_ENV === "development" && !isSupabaseConfigured;
