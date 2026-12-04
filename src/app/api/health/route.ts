import { NextResponse } from "next/server";
import { db } from "@/lib/supabase";
import { DEMO_EMAIL } from "@/lib/seed/plan";

export const dynamic = "force-dynamic";

// Setup check for the app's database. Reveals only table status and counts — no data, no secrets.
export async function GET() {
  const out: Record<string, unknown> = {};
  let ok = true;
  try {
    const supa = db();
    for (const t of ["users", "auth_sessions", "activities", "attendances", "ratings"]) {
      const { count, error } = await supa.from(t).select("*", { count: "exact", head: true });
      out[t] = error ? `MISSING or error: ${error.message}` : `ok (${count} rows)`;
      if (error) ok = false;
    }
    const demo = await supa.from("users").select("id, password_hash").eq("email", DEMO_EMAIL).maybeSingle();
    out.demo_account = demo.error ? `error: ${demo.error.message}` : !demo.data ? "MISSING — run supabase/seed.sql" : demo.data.password_hash ? "ok" : "no password set";
    if (!demo.data?.password_hash) ok = false;
    const fn = await supa.rpc("app_profile_stats", { p_user: "00000000-0000-0000-0000-000000000000" });
    out.profile_function = fn.error ? `MISSING or error: ${fn.error.message} — run supabase/app.sql` : "ok";
    if (fn.error) ok = false;
    // Joining functions (Step 3): calling with an unknown activity is harmless and returns not_found.
    const join = await supa.rpc("app_join", { p_user: "00000000-0000-0000-0000-000000000000", p_activity: "00000000-0000-0000-0000-000000000000" });
    out.join_functions = join.error ? `MISSING or error: ${join.error.message} — re-run supabase/app.sql` : "ok";
    if (join.error) ok = false;
  } catch (e) {
    ok = false;
    out.connection = `error: ${e instanceof Error ? e.message : String(e)}`;
  }
  out.next_step = ok ? "All good — log in with Continue as Omar." : "Run supabase/app.sql, then supabase/seed.sql, in Supabase → SQL Editor.";
  return NextResponse.json({ ok, ...out }, { status: ok ? 200 : 500 });
}
