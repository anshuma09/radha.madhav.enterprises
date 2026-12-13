"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { StoreSettings } from "@/types/settings";
import { DEFAULT_STORE_SETTINGS } from "@/lib/config";
import { fetchStoreSettings, saveStoreSettings } from "@/lib/api/settings";

interface SettingsContextType {
  settings: StoreSettings;
  isLoading: boolean;
  refreshSettings: () => Promise<void>;
  updateSettings: (next: StoreSettings) => Promise<StoreSettings>;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

const SETTINGS_CACHE_KEY = "rme_store_settings_cache_v1";

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  const normalizeLoaded = (loaded: StoreSettings): StoreSettings => {
    if (loaded.business.logoUrl === "/logo.svg") {
      return { ...loaded, business: { ...loaded.business, logoUrl: "/logo.png" } };
    }
    return loaded;
  };

  const refreshSettings = async () => {
    try {
      const loaded = normalizeLoaded(await fetchStoreSettings());
      setSettings(loaded);
      try {
        localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(loaded));
      } catch {
        // Ignore storage quota errors
      }
    } catch (err) {
      console.warn("[SettingsContext] Failed to load settings, using defaults:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    try {
      const cached = localStorage.getItem(SETTINGS_CACHE_KEY);
      if (cached) {
        const parsed = normalizeLoaded(JSON.parse(cached) as StoreSettings);
        setSettings(parsed);
        setIsLoading(false);
      }
    } catch {
      // Ignore invalid cache
    }
    refreshSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateSettings = async (next: StoreSettings) => {
    const saved = normalizeLoaded(await saveStoreSettings(next));
    setSettings(saved);
    try {
      localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(saved));
    } catch {
      // Ignore storage quota errors
    }
    return saved;
  };

  return (
    <SettingsContext.Provider
      value={{ settings, isLoading, refreshSettings, updateSettings }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    return {
      settings: DEFAULT_STORE_SETTINGS,
      isLoading: false,
      refreshSettings: async () => {},
      updateSettings: async (next: StoreSettings) => next,
    };
  }
  return ctx;
}
