import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createHash, randomBytes } from "crypto";
import { db } from "../supabase";
import { verifyPassword } from "./password";

export const SESSION_COOKIE = "rx_session";
const SESSION_DAYS = 30;

export interface AppUser {
  id: string;
  email: string | null;
  display_name: string;
  bio: string | null;
  interests: string[];
  home_neighborhood: string | null;
  avatar_hue: number;
  is_demo: boolean;
  created_at: string;
  home_address: string | null;
  home_lat: number | null;
  home_lng: number | null;
  search_radius_mi: number;
}

const USER_COLS =
  "id, email, display_name, bio, interests, home_neighborhood, avatar_hue, is_demo, created_at, home_address, home_lat, home_lng, search_radius_mi";

export const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Checks email + password. Returns the user or null. Never reveals which part was wrong. */
export async function authenticate(email: string, password: string): Promise<AppUser | null> {
  const e = (email ?? "").trim().toLowerCase();
  if (!e || !password) return null;
  const { data, error } = await db().from("users").select(`${USER_COLS}, password_hash`).eq("email", e).maybeSingle();
  if (error) throw error;
  if (!data || !verifyPassword(password, data.password_hash)) return null;
  const { password_hash: _ph, ...user } = data;
  void _ph;
  return user as AppUser;
}

/** Creates a session row and returns the raw token (only its hash is stored). */
export async function createSessionToken(userId: string): Promise<{ token: string; expires: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  const { error } = await db().from("auth_sessions").insert({ token_hash: tokenHash(token), user_id: userId, expires_at: expires.toISOString() });
  if (error) throw error;
  return { token, expires };
}

export async function userForToken(token: string | undefined): Promise<AppUser | null> {
  if (!token) return null;
  const { data, error } = await db()
    .from("auth_sessions")
    .select(`expires_at, users (${USER_COLS})`)
    .eq("token_hash", tokenHash(token))
    .maybeSingle();
  if (error) throw error;
  if (!data || new Date(data.expires_at) < new Date()) return null;
  return (data.users as unknown as AppUser) ?? null;
}

export async function revokeToken(token: string | undefined) {
  if (!token) return;
  await db().from("auth_sessions").delete().eq("token_hash", tokenHash(token));
}

// ---- cookie helpers (Next request context only) ----

export async function startSession(userId: string) {
  const { token, expires } = await createSessionToken(userId);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

/** The logged-in user for this request (memoized per request). */
export const currentUser = cache(async (): Promise<AppUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  try {
    return await userForToken(token);
  } catch (e) {
    console.error("session lookup failed", e);
    return null;
  }
});

export async function endSession() {
  const store = await cookies();
  await revokeToken(store.get(SESSION_COOKIE)?.value);
  store.delete(SESSION_COOKIE);
}
