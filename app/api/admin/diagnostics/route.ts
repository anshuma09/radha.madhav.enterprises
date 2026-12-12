import { NextResponse } from "next/server";
import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabaseAdmin";

export async function GET(request: Request) {
  try {
    // 1. Authenticate the requestor as Admin using the Bearer token first
    const authHeader = request.headers.get("Authorization");
    const token = authHeader?.split(" ")[1];

    if (!token) {
      return NextResponse.json({ error: "Unauthorized: No token provided" }, { status: 401 });
    }

    // 2. Verify environment configuration
    if (!isSupabaseAdminConfigured) {
      return NextResponse.json({ 
        error: "Diagnostics API requires configured Supabase credentials." 
      }, { status: 503 });
    }

    const { data: { user: currentUser }, error: authError } = await supabaseAdmin.auth.getUser(token);
    
    if (authError || !currentUser) {
      return NextResponse.json({ error: "Unauthorized: Invalid token" }, { status: 401 });
    }

    // Check if user is admin
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", currentUser.id)
      .single();

    if (profile?.role !== 'admin') {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    // 2. Fetch all orders
    const { data: allOrders, error: ordersError } = await supabaseAdmin
      .from("orders")
      .select("id, user_id, total, final_amount, status, created_at");

    if (ordersError) throw ordersError;

    // 3. Identify orphaned orders and list ALL orders for forensic audit
    const { data: allProfiles } = await supabaseAdmin.from("profiles").select("id, email, name");
    const profileMap = new Map(allProfiles?.map(p => [p.id, p]) || []);

    const ordersAudit = allOrders.map(order => ({
      ...order,
      profileFound: profileMap.has(order.user_id),
      linkedEmail: profileMap.get(order.user_id)?.email,
      linkedName: profileMap.get(order.user_id)?.name
    }));

    const orphanedOrders = ordersAudit.filter(o => !o.profileFound);

    // 4. Fetch the specific orders for the current user
    const userOrders = allOrders.filter(order => order.user_id === currentUser.id);

    return NextResponse.json({
      currentUser: {
        uid: currentUser.id,
        email: currentUser.email,
        role: profile?.role
      },
      totalOrders: allOrders.length,
      ordersAudit,
      orphanedOrders,
      userOrders,
      profileStatus: {
        exists: profileMap.has(currentUser.id),
        data: profile
      }
    });

  } catch (err: any) {
    console.error("[Diagnostics API] Error:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
