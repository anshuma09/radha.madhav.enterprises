import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export async function POST(req: Request) {
  try {
    if (!isSupabaseAdminConfigured) {
      return NextResponse.json(
        { error: "Supabase admin service role key is not configured on the server." },
        { status: 500 }
      );
    }

    const authHeader = req.headers.get("authorization") || "";
    const accessToken = authHeader.replace(/^Bearer\s+/i, "").trim();

    if (!accessToken) {
      return NextResponse.json({ error: "Unauthorized: Missing session token" }, { status: 401 });
    }

    // Verify caller identity & admin role via Supabase JWT
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const {
      data: { user: caller },
      error: authErr,
    } = await userClient.auth.getUser(accessToken);

    if (authErr || !caller) {
      return NextResponse.json({ error: "Unauthorized: Invalid session" }, { status: 401 });
    }

    const { data: callerProfile } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", caller.id)
      .single();

    if (callerProfile?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin privileges required" }, { status: 403 });
    }

    const { userId, role } = await req.json();
    if (!userId || (role !== "partner" && role !== "user")) {
      return NextResponse.json(
        { error: "Invalid request: userId and role ('partner' | 'user') are required" },
        { status: 400 }
      );
    }

    const { data: targetProfile, error: fetchErr } = await supabaseAdmin
      .from("profiles")
      .select("id, role, name, email")
      .eq("id", userId)
      .single();

    if (fetchErr || !targetProfile) {
      return NextResponse.json({ error: "Customer profile not found" }, { status: 404 });
    }

    if (targetProfile.role === "admin") {
      return NextResponse.json(
        { error: "Admin accounts cannot be modified through this toggle." },
        { status: 400 }
      );
    }

    const { data: updated, error: updateErr } = await supabaseAdmin
      .from("profiles")
      .update({ role })
      .eq("id", userId)
      .select("id, name, email, role")
      .single();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, profile: updated });
  } catch (err: unknown) {
    console.error("[Admin Customer Role API Error]:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update customer role" },
      { status: 500 }
    );
  }
}
