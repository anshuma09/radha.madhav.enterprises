"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { User as AppUser } from "@/types";
import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import { IS_DEMO_MODE } from "@/lib/demo";
import { DEMO_USERS } from "@/lib/data/demoData";

const DEMO_SESSION_KEY = "rme_dev_demo_role_v1";

interface AuthContextType {
  user: AppUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginAsDemo: (role: "user" | "admin" | "partner") => Promise<void>;
  loginWithGoogle: (redirectPath?: string) => Promise<void>;
  register: (email: string, password: string, name: string, phone: string) => Promise<void>;
  resendVerification: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (name: string, phone: string, companyName?: string, gstin?: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  isAdmin: boolean;
  isPartner: boolean;
  isDemoSession: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Strictly only allow local demo session restore in development when Supabase is not configured
    if (IS_DEMO_MODE) {
      try {
        const storedRole = sessionStorage.getItem(DEMO_SESSION_KEY) as
          | "user"
          | "admin"
          | "partner"
          | null;
        if (storedRole && DEMO_USERS[storedRole]) {
          setUser(DEMO_USERS[storedRole]);
        }
      } catch {
        // Ignore sessionStorage access errors
      }
      setIsLoading(false);
      return;
    }

    if (!isSupabaseConfigured) {
      setIsLoading(false);
      return;
    }

    const initializeAuth = async () => {
      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (error) {
          if (error.message.includes("refresh_token") || error.message.includes("not found")) {
            await supabase.auth.signOut();
          }
          setIsLoading(false);
          return;
        }

        if (session) {
          fetchUserProfile(session.user.id);
        } else {
          setIsLoading(false);
        }
      } catch {
        setIsLoading(false);
      }
    };

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session) {
        fetchUserProfile(session.user.id);
      } else {
        setUser(null);
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          await supabase.auth.signOut();
        }
        setUser(null);
        return;
      }

      setUser({
        id: data.id,
        email: data.email,
        name: data.name,
        phone: data.phone,
        companyName: data.company_name,
        gstin: data.gstin,
        role: data.role,
        createdAt: data.created_at,
      });
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const loginAsDemo = async (role: "user" | "admin" | "partner") => {
    if (!IS_DEMO_MODE) {
      throw new Error("Demo authentication is disabled in production or when live auth is active.");
    }
    const demoUser = DEMO_USERS[role];
    if (!demoUser) throw new Error("Invalid demo role");
    sessionStorage.setItem(DEMO_SESSION_KEY, role);
    setUser(demoUser);
  };

  const login = async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      throw new Error("Supabase auth is not configured yet. Use Demo Access below to preview locally.");
    }
    const cleanEmail = email.trim();
    const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });

    if (error) {
      if (error.message.includes("Email not confirmed")) {
        throw new Error("unverified");
      }
      throw error;
    }
  };

  const register = async (email: string, password: string, name: string, phone: string) => {
    if (!isSupabaseConfigured) {
      throw new Error("Supabase auth is not configured yet. Use Demo Access on Login page to preview locally.");
    }
    const cleanEmail = email.trim();
    const cleanName = name.trim();
    const cleanPhone = phone.replace(/\D/g, "");

    const { error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: cleanName,
          phone: cleanPhone,
        },
      },
    });
    if (error) throw error;
  };

  const loginWithGoogle = async (redirectPath?: string) => {
    if (!isSupabaseConfigured) {
      throw new Error("Google OAuth requires Supabase credentials.");
    }
    const targetUrl =
      redirectPath && redirectPath.startsWith("/")
        ? `${window.location.origin}${redirectPath}`
        : window.location.origin;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: targetUrl,
        queryParams: {
          access_type: "offline",
          prompt: "select_account",
        },
      },
    });
    if (error) {
      if (error.message?.toLowerCase().includes("provider is not enabled")) {
        throw new Error(
          "Google Sign-In is not enabled in Supabase yet. Add Google Client ID & Secret in Supabase Dashboard -> Authentication -> Providers -> Google."
        );
      }
      throw error;
    }
  };

  const resendVerification = async (email: string) => {
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
    });
    if (error) throw error;
  };

  const logout = async () => {
    if (IS_DEMO_MODE) {
      sessionStorage.removeItem(DEMO_SESSION_KEY);
    }
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setUser(null);
  };

  const updateProfile = async (
    name: string,
    phone: string,
    companyName?: string,
    gstin?: string
  ) => {
    if (!user) throw new Error("Not authenticated");

    if (IS_DEMO_MODE) {
      setUser({
        ...user,
        name: name.trim(),
        phone: phone.replace(/\D/g, ""),
        companyName: companyName !== undefined ? companyName.trim() : user.companyName,
        gstin: gstin !== undefined ? gstin.trim().toUpperCase() : user.gstin,
      });
      return;
    }

    const updates: Record<string, string | null> = {
      name: name.trim(),
      phone: phone.replace(/\D/g, ""),
    };
    if (companyName !== undefined) updates.company_name = companyName.trim() || null;
    if (gstin !== undefined) updates.gstin = gstin.trim().toUpperCase() || null;

    const { error } = await supabase.from("profiles").update(updates).eq("id", user.id);

    if (error) throw error;

    await fetchUserProfile(user.id);
  };

  const updatePassword = async (password: string) => {
    if (IS_DEMO_MODE) {
      throw new Error("Password updates are disabled in local demo mode.");
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  };

  const isAdmin = user?.role === "admin";
  const isPartner = user?.role === "partner" || user?.role === "admin";

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        loginAsDemo,
        loginWithGoogle,
        register,
        logout,
        updateProfile,
        updatePassword,
        isAdmin,
        isPartner,
        isDemoSession: IS_DEMO_MODE && Boolean(user),
        resendVerification,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
