import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing auth" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Verify caller is admin
    const supabaseUser = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user } } = await supabaseUser.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: callerRole } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (!callerRole) {
      return new Response(JSON.stringify({ error: "Admin only" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { action } = body;

    // ============ LIST USERS ============
    if (action === "list_users") {
      const { data: usersList, error: listErr } = await supabaseAdmin.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });
      if (listErr) throw listErr;

      const userIds = usersList.users.map((u) => u.id);

      const [{ data: roles }, { data: statuses }] = await Promise.all([
        supabaseAdmin.from("user_roles").select("user_id, role").in("user_id", userIds),
        supabaseAdmin.from("user_status").select("user_id, status, approved_at").in("user_id", userIds),
      ]);

      const merged = usersList.users.map((u) => {
        const userRoles = (roles ?? []).filter((r) => r.user_id === u.id).map((r) => r.role);
        const status = (statuses ?? []).find((s) => s.user_id === u.id);
        return {
          id: u.id,
          email: u.email,
          created_at: u.created_at,
          roles: userRoles,
          is_admin: userRoles.includes("admin"),
          status: status?.status ?? "pending",
          approved_at: status?.approved_at ?? null,
        };
      });

      // Sort: pending first, then by created_at desc
      merged.sort((a, b) => {
        if (a.status === "pending" && b.status !== "pending") return -1;
        if (b.status === "pending" && a.status !== "pending") return 1;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });

      return new Response(JSON.stringify({ users: merged }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ============ SET STATUS (approve / reject / pending) ============
    if (action === "set_status") {
      const { target_user_id, status } = body;
      if (!target_user_id || !["approved", "rejected", "pending"].includes(status)) {
        return new Response(JSON.stringify({ error: "Invalid params" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Guard: admins cannot change their own approval status
      if (target_user_id === user.id) {
        return new Response(
          JSON.stringify({ error: "You cannot change your own approval status" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }

      const { error } = await supabaseAdmin
        .from("user_status")
        .upsert(
          {
            user_id: target_user_id,
            status,
            approved_by: status === "approved" ? user.id : null,
            approved_at: status === "approved" ? new Date().toISOString() : null,
          },
          { onConflict: "user_id" }
        );
      if (error) throw error;

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ============ ROLE MANAGEMENT ============
    const { target_user_id, role } = body;

    if (!target_user_id || !role || !["admin", "user"].includes(role)) {
      return new Response(JSON.stringify({ error: "Invalid params" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "assign") {
      const { error } = await supabaseAdmin
        .from("user_roles")
        .upsert({ user_id: target_user_id, role }, { onConflict: "user_id,role" });
      if (error) throw error;
    } else if (action === "remove") {
      // Guard: prevent removing the last remaining admin
      if (role === "admin") {
        const { count, error: countErr } = await supabaseAdmin
          .from("user_roles")
          .select("user_id", { count: "exact", head: true })
          .eq("role", "admin");
        if (countErr) throw countErr;
        if ((count ?? 0) <= 1) {
          return new Response(
            JSON.stringify({ error: "Cannot remove the last admin in the system" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
          );
        }
      }

      const { error } = await supabaseAdmin
        .from("user_roles")
        .delete()
        .eq("user_id", target_user_id)
        .eq("role", role);
      if (error) throw error;
    } else {
      return new Response(JSON.stringify({ error: "Invalid action" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
