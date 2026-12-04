"use server";

import { redirect } from "next/navigation";
import { authenticate, endSession, startSession } from "@/lib/auth/session";

export interface LoginState {
  error?: string;
  email?: string;
}

export async function login(_prev: LoginState | undefined, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  const next = String(form.get("next") ?? "/");
  let ok = false;
  try {
    const user = await authenticate(email, password);
    if (user) {
      await startSession(user.id);
      ok = true;
    }
  } catch (e) {
    console.error("login failed", e);
    return { error: "Couldn't reach the app's database. Check /api/health for what's missing.", email };
  }
  if (!ok) {
    await new Promise((r) => setTimeout(r, 400));
    return { error: "That email and password don't match.", email };
  }
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/");
}

export async function logout() {
  await endSession();
  redirect("/login");
}
