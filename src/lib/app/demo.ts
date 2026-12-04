import "server-only";
import { db } from "../supabase";
import type { AppUser } from "../auth/session";

/** Reset the demo world (only the demo account may do this). */
export async function resetDemo(user: Pick<AppUser, "is_demo">): Promise<void> {
  if (!user.is_demo) throw new Error("Only the demo account can reset demo data.");
  const { error } = await db().rpc("app_reset_demo");
  if (error) throw error;
}
