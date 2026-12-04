"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser, startSession } from "@/lib/auth/session";
import { resetDemo } from "@/lib/app/demo";

export async function resetDemoAction(): Promise<{ error?: string }> {
  const user = await currentUser();
  if (!user) redirect("/login");
  try {
    await resetDemo(user);
  } catch (e) {
    console.error("reset failed", e);
    return { error: "Couldn’t reset right now. Try again, or run select app_reset_demo(); in Supabase." };
  }
  // The reset recreates the demo users (same ids), which also clears their sessions — sign back in.
  await startSession(user.id);
  revalidatePath("/", "layout");
  redirect("/?reset=1");
}
