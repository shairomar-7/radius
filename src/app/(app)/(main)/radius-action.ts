"use server";

import { currentUser } from "@/lib/auth/session";
import { db } from "@/lib/supabase";
import { clampRadius } from "@/lib/app/geo";

/** Remember the viewer's discovery radius (1–10 mi). */
export async function saveRadius(miles: number): Promise<number> {
  const user = await currentUser();
  if (!user) throw new Error("unauthorized");
  const r = clampRadius(miles);
  const { error } = await db().from("users").update({ search_radius_mi: r }).eq("id", user.id);
  if (error) throw error;
  return r;
}
