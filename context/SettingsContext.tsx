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

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSettings = async () => {
    try {
      const loaded = await fetchStoreSettings();
      if (loaded.business.logoUrl === "/logo.svg") {
        loaded.business.logoUrl = "/logo.png";
      }
      setSettings(loaded);
    } catch (err) {
      console.warn("[SettingsContext] Failed to load settings, using defaults:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshSettings();
  }, []);

  const updateSettings = async (next: StoreSettings) => {
    const saved = await saveStoreSettings(next);
    setSettings(saved);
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
