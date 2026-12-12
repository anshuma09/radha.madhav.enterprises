import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import { DEFAULT_STORE_SETTINGS } from "@/lib/config";
import { StoreSettings } from "@/types/settings";

const LOCAL_STORAGE_KEY_STORE_SETTINGS = "rme_store_settings_v1";

function mergeSettings(partial?: Partial<StoreSettings> | null): StoreSettings {
  if (!partial) return DEFAULT_STORE_SETTINGS;
  return {
    id: partial.id || "default",
    business: {
      ...DEFAULT_STORE_SETTINGS.business,
      ...(partial.business || {}),
      whatsappChannelUrl:
        partial.business?.whatsappChannelUrl?.trim() ||
        DEFAULT_STORE_SETTINGS.business.whatsappChannelUrl,
    },
    tax: {
      ...DEFAULT_STORE_SETTINGS.tax,
      ...(partial.tax || {}),
    },
    shipping: {
      ...DEFAULT_STORE_SETTINGS.shipping,
      ...(partial.shipping || {}),
    },
    payments: {
      ...DEFAULT_STORE_SETTINGS.payments,
      ...(partial.payments || {}),
      bankDetails: {
        ...DEFAULT_STORE_SETTINGS.payments.bankDetails,
        ...(partial.payments?.bankDetails || {}),
      },
    },
    operations: {
      ...DEFAULT_STORE_SETTINGS.operations,
      ...(partial.operations || {}),
    },
    updatedAt: partial.updatedAt || new Date().toISOString(),
  };
}

export async function fetchStoreSettings(): Promise<StoreSettings> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from("store_settings")
        .select("*")
        .eq("id", "default")
        .single();

      if (!error && data) {
        return mergeSettings({
          id: data.id,
          business: data.business,
          tax: data.tax,
          shipping: data.shipping,
          payments: data.payments,
          operations: data.operations,
          updatedAt: data.updated_at,
        });
      }
    } catch (err) {
      console.warn("[fetchStoreSettings] DB fallback to localStorage:", err);
    }
  }

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY_STORE_SETTINGS);
      if (raw) {
        return mergeSettings(JSON.parse(raw));
      }
    } catch (err) {
      console.warn("[fetchStoreSettings] Failed to parse localStorage:", err);
    }
  }

  return DEFAULT_STORE_SETTINGS;
}

export async function saveStoreSettings(
  settings: StoreSettings
): Promise<StoreSettings> {
  const updated = mergeSettings({
    ...settings,
    updatedAt: new Date().toISOString(),
  });

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(
        LOCAL_STORAGE_KEY_STORE_SETTINGS,
        JSON.stringify(updated)
      );
    } catch (err) {
      console.warn("[saveStoreSettings] Failed to cache locally:", err);
    }
  }

  if (isSupabaseConfigured) {
    const { error } = await supabase.from("store_settings").upsert({
      id: "default",
      business: updated.business,
      tax: updated.tax,
      shipping: updated.shipping,
      payments: updated.payments,
      operations: updated.operations,
      updated_at: updated.updatedAt,
    });

    if (error) {
      console.warn("[saveStoreSettings] Supabase upsert warning:", error.message);
    }
  }

  return updated;
}
