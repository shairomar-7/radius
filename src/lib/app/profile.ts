import "server-only";
import { db } from "../supabase";
import type { AppUser } from "../auth/session";
import { summarizeAttended, summarizeHosted, recentHostReviews, RawActivity, ProfileData } from "./profile-shape";

const ACT_COLS = "id, title, category, starts_at, ends_at, venue_name, recurrence, status, host_id";

export async function getProfile(user: AppUser): Promise<ProfileData> {
  const supa = db();
  const [stats, hosted, attended] = await Promise.all([
    supa.rpc("app_profile_stats", { p_user: user.id }),
    supa
      .from("activities")
      .select(`${ACT_COLS}, attendances (status), ratings (stars, role, comment, ratee_id, rater:users!ratings_rater_id_fkey (display_name, avatar_hue))`)
      .eq("host_id", user.id)
      .eq("status", "completed")
      .order("starts_at", { ascending: false }),
    supa
      .from("attendances")
      .select(
        `status, activities!inner (${ACT_COLS}, host:users!activities_host_id_fkey (display_name, avatar_hue), ratings (stars, role, comment, ratee_id, rater_id))`
      )
      .eq("user_id", user.id)
      .eq("status", "going")
      .eq("activities.status", "completed"),
  ]);
  for (const r of [stats, hosted, attended]) if (r.error) throw r.error;

  const hostedRaw = (hosted.data ?? []) as unknown as RawActivity[];
  const attendedRaw = ((attended.data ?? []) as unknown as { activities: RawActivity }[]).map((x) => x.activities);
  return {
    stats: stats.data,
    hosted: summarizeHosted(hostedRaw, user.id),
    attended: summarizeAttended(attendedRaw, user.id),
    reviews: recentHostReviews(hostedRaw, user.id, 6),
  };
}
