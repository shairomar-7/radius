import { beforeAll, describe, expect, it } from "vitest";
import { hasDb } from "./setup";
import { db } from "@/lib/supabase";
import { authenticate, createSessionToken, revokeToken, userForToken } from "@/lib/auth/session";
import { getProfile } from "@/lib/app/profile";
import { buildSeed, DEMO_EMAIL, DEMO_PASSWORD, resolveStart } from "@/lib/seed/plan";

describe.skipIf(!hasDb)("auth + profile against the database", () => {
  beforeAll(async () => {
    const { error } = await db().rpc("app_reset_demo");
    if (error) throw error;
  });

  it("logs in the demo account with the right password only (email is case-insensitive)", async () => {
    const u = await authenticate(" OMAR@radius.demo ", DEMO_PASSWORD);
    expect(u?.display_name).toBe("Omar Shair");
    expect(u && "password_hash" in u).toBe(false); // hash never leaves the server helper
    expect(await authenticate(DEMO_EMAIL, "wrong")).toBeNull();
    expect(await authenticate("nobody@radius.demo", DEMO_PASSWORD)).toBeNull();
    expect(await authenticate("maya@radius.demo", "anything")).toBeNull(); // seeded neighbors can't log in
  });

  it("creates, resolves and revokes sessions; stores only the token hash", async () => {
    const u = (await authenticate(DEMO_EMAIL, DEMO_PASSWORD))!;
    const { token } = await createSessionToken(u.id);
    expect((await userForToken(token))?.id).toBe(u.id);
    const { data } = await db().from("auth_sessions").select("token_hash").eq("user_id", u.id);
    expect(data!.some((r) => r.token_hash === token)).toBe(false);
    await revokeToken(token);
    expect(await userForToken(token)).toBeNull();
    expect(await userForToken("garbage")).toBeNull();
    expect(await userForToken(undefined)).toBeNull();
  });

  it("rejects expired sessions", async () => {
    const u = (await authenticate(DEMO_EMAIL, DEMO_PASSWORD))!;
    const { token } = await createSessionToken(u.id);
    const { tokenHash } = await import("@/lib/auth/session");
    await db().from("auth_sessions").update({ expires_at: new Date(Date.now() - 1000).toISOString() }).eq("token_hash", tokenHash(token));
    expect(await userForToken(token)).toBeNull();
  });

  it("returns Omar's profile: ratings, hosted and attended history, reviews", async () => {
    const u = (await authenticate(DEMO_EMAIL, DEMO_PASSWORD))!;
    const p = await getProfile(u);
    expect(p.stats.hosted_count).toBe(8);
    expect(p.stats.attended_count).toBe(10);
    expect(p.stats.upcoming_hosting).toBe(3);
    expect(u.home_address).toContain("223 N 8th St");
    expect(Number(u.search_radius_mi)).toBe(2);
    expect(Number(p.stats.host_rating)).toBeGreaterThan(4.5);
    expect(Number(p.stats.attendee_rating)).toBeGreaterThan(4.5);
    expect(p.hosted).toHaveLength(8);
    expect(p.attended).toHaveLength(10);
    expect(p.attended.every((a) => a.ratingReceived !== null)).toBe(true);
    expect(p.reviews.length).toBeGreaterThan(0);
    expect(p.hosted[0].startsAt >= p.hosted[1].startsAt).toBe(true);
  });

  it("resolves seed dates in SQL exactly like the TypeScript mirror (New York time)", async () => {
    const seed = buildSeed();
    const { data, error } = await db().from("activities").select("id, starts_at").in("id", seed.activities.map((a) => a.id));
    if (error) throw error;
    const nyNow = new Date(new Date().toLocaleString("en-US", { timeZone: "America/New_York" }));
    for (const a of seed.activities) {
      const row = data!.find((r) => r.id === a.id)!;
      const expected = resolveStart(a.when, nyNow);
      const actualNy = new Date(new Date(row.starts_at).toLocaleString("en-US", { timeZone: "America/New_York" }));
      expect(actualNy.getTime(), a.key).toBe(expected.getTime());
    }
  });

  it("reset is repeatable and restores the same world", async () => {
    await db().from("activities").delete().eq("title", "Pickup Soccer");
    const { error } = await db().rpc("app_reset_demo");
    if (error) throw error;
    const { count } = await db().from("activities").select("id", { count: "exact", head: true }).eq("status", "open");
    expect(count).toBe(38);
  });
});
